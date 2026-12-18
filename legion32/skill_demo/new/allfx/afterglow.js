/* AllFXAfterglow - visual-only post-effect dissipation layer (v1, v0.3 feedback).
 *
 * API:
 *   AllFXAfterglow.draw(ctx, state, now, low, env) -> boolean   // once per Art.render, world coords
 *   AllFXAfterglow.configure({...}) / stats() / snapshot() / reset() / resetStats()
 *
 * Contract:
 *   - Reads live fx fields while fx.start <= now < fx.end and copies a tiny frozen snapshot.
 *   - Never writes state, state.fx, party, enemies, world, logs or timers. No gameplay calls.
 *   - Deterministic hash(actionId, index) only; no random, wall-clock, or timer APIs.
 *   - Cache is WeakMap(state) -> WeakMap(world) -> bucket; ring-capped residues and active snapshots.
 *   - Time rewind clears the bucket; a replay gets a fresh state and therefore a fresh bucket.
 *   - Draw happens BEFORE Art30.strikes in Art.render so warnings, foot marker and fresh
 *     active strikes stay above the residue. No stock re-draw: dead fx are not in s.fx.
 *   - ctx save/restore paired in outer and every rotated helper; all ops use fillRect only.
 */
(function (root) {
  'use strict';

  var VERSION = 'allfx-afterglow-1';
  var TAU = Math.PI * 2;
  var HALF_PI = Math.PI * 0.5;

  var DEFAULTS = {
    enabled: true,
    maxActive: 28,             // live fx snapshots kept per state/world bucket
    maxResiduesCache: 20,      // ring cap for finished snapshots
    maxResiduesNormal: 14,     // draw cap per frame, normal
    maxResiduesLow: 8,         // draw cap per frame, low
    maxOpsNormal: 240,         // fillRect calls per frame, normal
    maxOpsLow: 120             // fillRect calls per frame, low
  };
  var cfg = copyCfg(DEFAULTS);

  /* Tier timing (seconds) and counts. Low halves particles and keeps 2-3 core embers. */
  var TIER = { basic: 0, skill: 1, np: 2 };
  var DUR = [[0.27, 0.38], [0.46, 0.72], [0.88, 1.34]];
  var PARTICLES = [24, 36, 56];          // 2px particles, normal (all even)
  var CORES = [3, 5, 6];                 // core ember shapes, normal
  var LOW_CORES = [2, 3, 3];             // core embers kept in low
  var TIER_ALPHA = [0.62, 0.68, 0.72];

  /* Deliberately a little desaturated and lifted from the source palettes (v0.3 colour note).
   * Each kind family gets a distinct deep/body/edge/white-core/accent ramp. */
  var PAL = {
    light:  { deep: '#476080', body: '#7695bc', edge: '#c0d6e5', core: '#f8fbfe', accent: '#e4d5b2' },
    black:  { deep: '#4c3c58', body: '#785d86', edge: '#bca1c7', core: '#f8f3fa', accent: '#d7bedf' },
    fire:   { deep: '#875444', body: '#c98c60', edge: '#e9c091', core: '#fef6e7', accent: '#e7c598' },
    curse:  { deep: '#64476a', body: '#97729e', edge: '#d2b2d0', core: '#fcf6fb', accent: '#e4c2d4' },
    star:   { deep: '#7c7359', body: '#b7a678', edge: '#e6d7a7', core: '#fefdf1', accent: '#c4dde0' },
    water:  { deep: '#486b7b', body: '#79a7b4', edge: '#bedde2', core: '#f7fdff', accent: '#d7e8e3' },
    wind:   { deep: '#4e6f6b', body: '#88b2a6', edge: '#cbe3d6', core: '#f9fdf9', accent: '#dfe6cf' },
    bloom:  { deep: '#815d6c', body: '#c593a2', edge: '#e9c9d0', core: '#fffbf6', accent: '#ead9bc' },
    note:   { deep: '#476e81', body: '#80a6b6', edge: '#bedce3', core: '#f7fcff', accent: '#e7c7d6' },
    holy:   { deep: '#7f6f4f', body: '#bfa97d', edge: '#e8d9ae', core: '#fefdf4', accent: '#d5e3de' },
    neutral:{ deep: '#556776', body: '#8fa3b0', edge: '#cad8df', core: '#f8fafc', accent: '#e2d7c7' }
  };

  var KIND_GROUP = {
    light: 'light', lightline: 'light', lightbeam: 'light', holy: 'holy', ray: 'light',
    lance: 'light', flash: 'light', holybeam: 'holy',
    black: 'black', blackline: 'black', dark: 'black', darkbeam: 'black', alter: 'black',
    shadow: 'black', void: 'black', ash: 'black', blackflame: 'black', darkflame: 'black',
    fire: 'fire', flame: 'fire', flames: 'fire', burn: 'fire', ember: 'fire', lava: 'fire',
    breath: 'fire', dragon: 'fire', dragonbreath: 'fire', ignite: 'fire',
    curse: 'curse', curseburst: 'curse', cursline: 'curse', cursline: 'curse',
    curse_line: 'curse', brand: 'curse', hex: 'curse', jmark: 'curse', darkcurse: 'curse',
    star: 'star', stars: 'star', bell: 'star', rune: 'star', wish: 'star', dew: 'star',
    sparkle: 'star', spark: 'star', starfall: 'star', constell: 'star',
    water: 'water', tide: 'water', wave: 'water', ice: 'water', frost: 'water', snow: 'water',
    bubble: 'water', aqua: 'water', sea: 'water',
    wind: 'wind', windline: 'wind', windfan: 'wind', gale: 'wind', sweep: 'wind',
    gust: 'wind', cyclone: 'wind', pegasus: 'wind', trump: 'wind',
    bloom: 'bloom', lily: 'bloom', petal: 'bloom', flower: 'bloom', bouquet: 'bloom',
    note: 'note', notes: 'note', concert: 'note', song: 'note', music: 'note',
    holy: 'holy', ward: 'holy', heal: 'holy', guard: 'holy', safe: 'holy', flag: 'holy',
    mirror: 'holy', horse: 'holy', stage: 'holy', rescue: 'holy'
  };

  /* Utility / telegraph / already-tailed kinds do not get an extra residue layer. */
  var SKIP_KINDS = {
    chain: 1, residue: 1, heal: 1, ascend: 1, rescue: 1, repel: 1, guard: 1, echo: 1,
    crack: 1, steam: 1, fall: 1, timber: 1, order: 1, gaze: 1, ward: 1, safe: 1,
    flag: 1, rune: 1, mirror: 1, stage: 1, wish: 1, pulse: 1, qmark: 1
  };

  /* ---------- deterministic helpers ---------- */
  function copyCfg(o) {
    var r = {};
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k];
    return r;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function snap2(v) { return Math.round(v / 2) * 2; }
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function seedOf(actionId, kind, start) {
    if (typeof actionId === 'number' && isFinite(actionId)) return actionId | 0;
    var str = String(actionId == null ? '' : actionId) + '|' + String(kind || '') + '|' + String(start == null ? '' : start);
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h | 0;
  }
  function keyOf(fx, kind, shape, start) {
    var id = fx.actionId;
    if (id == null) id = [fx.owner == null ? '' : fx.owner, kind, shape, start].join(':');
    return String(id) + '|' + kind + '|' + shape + '|' + start;
  }

  /* ---------- palette resolution ---------- */
  var hexCache = {};
  function parseHex(hex) {
    if (typeof hex !== 'string') return null;
    var s = hex.trim();
    if (s.charAt(0) === '#') s = s.slice(1);
    if (s.length === 3) s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  function hex2(v) {
    var n = clamp(Math.round(v), 0, 255);
    return (n < 16 ? '0' : '') + n.toString(16);
  }
  function tone(hex, desat, lift, seed) {
    var c = parseHex(hex);
    if (!c) return hex;
    var r = c[0], g = c[1], b = c[2];
    var gray = 0.30 * r + 0.59 * g + 0.11 * b;
    r = r + (gray - r) * desat;
    g = g + (gray - g) * desat;
    b = b + (gray - b) * desat;
    r = r + (255 - r) * lift;
    g = g + (255 - g) * lift;
    b = b + (255 - b) * lift;
    // deterministic per-kind tiny channel bias so unknown kinds never collapse to identical gray
    var bias = (seed | 0) % 3;
    if (bias === 0) { b += 6; } else if (bias === 1) { g += 4; } else { r += 4; }
    return '#' + hex2(r) + hex2(g) + hex2(b);
  }
  function paletteOf(kind, color) {
    var k = String(kind || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
    var grp = KIND_GROUP[k] || null;
    if (grp) return PAL[grp];
    var c = typeof color === 'string' ? color.trim() : '';
    if (/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(c)) {
      if (hexCache[c]) return hexCache[c];
      var sd = c.length;
      var p = {
        deep: tone(c, 0.34, 0.06, sd), body: tone(c, 0.28, 0.18, sd + 1),
        edge: tone(c, 0.24, 0.48, sd + 2), core: '#f8fafc', accent: tone(c, 0.40, 0.55, sd + 3)
      };
      hexCache[c] = p;
      return p;
    }
    return PAL.neutral;
  }

  /* ---------- snapshot helpers ---------- */
  function eligible(fx) {
    if (!fx || typeof fx !== 'object') return false;
    if (fx.danger === true || fx.foe === true || fx.boss === true) return false;
    var kind = String(fx.kind || '').toLowerCase();
    if (!kind || SKIP_KINDS[kind]) return false;
    if (!isNum(fx.x) || !isNum(fx.y)) return false;
    if (!isNum(fx.start) || !isNum(fx.end) || !(fx.end > fx.start)) return false;
    return true;
  }
  function normalizeShape(fx) {
    var sh = (typeof fx.shape === 'string' && fx.shape) ? fx.shape : '';
    if (!sh) {
      var dx = (fx.x2 == null ? fx.x : fx.x2) - fx.x;
      var dy = (fx.y2 == null ? fx.y : fx.y2) - fx.y;
      sh = Math.abs(dx) + Math.abs(dy) > 1e-6 ? 'line' : 'circle';
    }
    if (sh === 'line' || sh === 'beam' || sh === 'band' || sh === 'fan' || sh === 'cone' ||
        sh === 'ring' || sh === 'circle') return sh;
    return 'circle';
  }
  function isAxis(shape) { return shape === 'line' || shape === 'beam' || shape === 'band'; }
  function isRim(shape) { return shape === 'fan' || shape === 'cone'; }
  function tierOf(fx, kind, shape, w, r, arc) {
    if (fx.tier === 'np' || fx.tier === 'NP' || fx.np === true) return 2;
    if (fx.tier === 'basic' || fx.tier === 'Basic') return 0;
    if (fx.tier === 'skill' || fx.tier === 'Skill') return 1;
    if (kind === 'pegasus') return 2;
    if (isAxis(shape)) {
      if (w >= 170) return 2;
      if (kind === 'fire' && w >= 150) return 2;
      if (w >= 38) return 1;
      return 0;
    }
    if (isRim(shape)) {
      // Saber A3's 130-degree base fan stays basic at both R125 and range-boosted R177+.
      if (kind === 'light' && Math.abs(arc - 2.268928) < 0.012 && r <= 280) return 0;
      if (r >= 320 || (kind === 'bloom' && r >= 400) || (kind === 'concert' && r >= 400)) return 2;
      if (arc >= 2.45 || r >= 155) return 1;
      return 0;
    }
    // ring / circle
    if ((kind === 'curseBurst' && r >= 180) || (kind === 'bloom' && r >= 440) ||
        (kind === 'concert' && r >= 400) || (kind === 'pegasus' && r >= 150)) return 2;
    if (r >= 82) return 1;
    return 0;
  }
  function captureFx(fx, state, key) {
    var kind = String(fx.kind || 'effect');
    var shape = normalizeShape(fx);
    var x = num(fx.x, 2825), y = num(fx.y, 0);
    var x2 = isNum(fx.x2) ? fx.x2 : x;
    var y2 = isNum(fx.y2) ? fx.y2 : y;
    var dx = x2 - x, dy = y2 - y;
    var L = Math.sqrt(dx * dx + dy * dy);
    var angle = num(fx.angle, NaN);
    if (!isFinite(angle)) angle = (Math.abs(dx) + Math.abs(dy) > 1e-6) ? Math.atan2(dy, dx) : 0;
    if (!isFinite(angle)) angle = 0;
    var width = Math.max(2, num(fx.width, 8));
    var radius = Math.max(4, num(fx.radius, 20));
    var arc = num(fx.arc, 0);
    if (shape === 'fan' || shape === 'cone') {
      if (!(arc > 0.05)) arc = shape === 'cone' ? Math.PI / 3 : Math.PI * 0.9;
      arc = Math.min(TAU, Math.max(0.25, arc));
    } else if (shape === 'ring' || shape === 'circle') {
      if (!(arc > 0.05)) arc = TAU;
      arc = Math.min(TAU, Math.max(0.25, arc));
    } else {
      arc = 0;
    }
    if (isAxis(shape) && !(L > 2)) {
      // a malformed line has no axis; keep a small circular ember at its origin instead
      shape = 'circle';
      x2 = x; y2 = y; L = 0;
      if (!(arc > 0.05)) arc = TAU;
    }
    var tier = tierOf(fx, kind, shape, width, radius, arc);
    var start = fx.start, end = fx.end;
    var seed = seedOf(fx.actionId, kind, start);
    var span = DUR[tier][1] - DUR[tier][0];
    var dur = DUR[tier][0] + span * hash(seed, 31);
    // beam-class NP reads a little longer; still inside 0.8-1.4s
    if (tier === 2 && isAxis(shape)) dur = Math.min(1.38, dur + 0.04);
    return {
      key: key, kind: kind, shape: shape, tier: tier,
      x: x, y: y, x2: x2, y2: y2, L: L, angle: angle, width: width, radius: radius, arc: arc,
      start: start, end: end, seed: seed, duration: dur,
      particles: PARTICLES[tier], cores: CORES[tier], lowCores: LOW_CORES[tier],
      palette: paletteOf(kind, fx.color), ended: false, touched: 0, seen: 0
    };
  }

  /* ---------- state/world-isolated, bounded cache ---------- */
  var store = (typeof WeakMap === 'function') ? new WeakMap() : null;
  var fallbackState = null, fallbackBucket = null;
  var lastBucket = null, lastLow = false;

  function newBucket() {
    return {
      active: new Map(), residues: [], lastNow: -1e12, observeSeq: 255,
      rewinds: 0, resets: 0
    };
  }
  function entryOf(state) {
    if (!store) return null;
    var e = store.get(state);
    if (!e) {
      e = { worlds: (typeof WeakMap === 'function') ? new WeakMap() : null, none: null };
      store.set(state, e);
    }
    return e;
  }
  function bucketFor(state) {
    if (store) {
      var e = entryOf(state);
      var w = state.world;
      if (w && (typeof w === 'object' || typeof w === 'function')) {
        var b = e.worlds.get(w);
        if (!b) { b = newBucket(); e.worlds.set(w, b); }
        return b;
      }
      if (!e.none) e.none = newBucket();
      return e.none;
    }
    if (fallbackState !== state) { fallbackState = state; fallbackBucket = newBucket(); }
    return fallbackBucket;
  }
  function clearBucket(b, reason) {
    b.active.clear();
    b.residues.length = 0;
    if (reason === 'rewind') b.rewinds++;
    else if (reason === 'reset') b.resets++;
  }
  function finalize(b, rec) {
    if (rec.ended) return;
    rec.ended = true;
    b.active.delete(rec.key);
    b.residues.push(rec);
    if (b.residues.length > cfg.maxResiduesCache) b.residues.shift();
    totalStats.emitted++;
  }
  function observe(b, state, now) {
    var seq = (++b.observeSeq) & 0x7fffffff;
    var list = (state && state.fx && state.fx.length) ? state.fx : null;
    var i, fx, key, rec, active;
    if (list) {
      for (i = 0; i < list.length; i++) {
        fx = list[i];
        if (!eligible(fx)) continue;
        if (now < fx.start || fx.end <= now) continue;
        key = keyOf(fx, String(fx.kind || 'effect').toLowerCase(), normalizeShape(fx), fx.start);
        rec = b.active.get(key);
        if (!rec) {
          if (b.active.size >= cfg.maxActive) { totalStats.skipped++; continue; }
          rec = captureFx(fx, state, key);
          b.active.set(key, rec);
          totalStats.observed++;
        }
        rec.touched = seq;
        rec.seen = now;
      }
    }
    var toFinish = [];
    b.active.forEach(function (r, k) {
      if (r.touched !== seq && now >= r.end) toFinish.push(r);
    });
    for (i = 0; i < toFinish.length; i++) finalize(b, toFinish[i]);
    // drop expired residues from the ring
    if (b.residues.length) {
      var keep = [];
      for (i = 0; i < b.residues.length; i++) {
        rec = b.residues[i];
        if (now >= rec.end && now - rec.end < rec.duration) keep.push(rec);
      }
      if (keep.length !== b.residues.length) b.residues = keep;
    }
  }

  /* ---------- read-only wind + view-bound helpers ---------- */
  function windOf(state, now) {
    var wx = 0.24;
    try {
      var w = state && state.world;
      var fronts = w && w.fronts;
      var got = false;
      if (fronts && fronts.length) {
        for (var i = fronts.length - 1; i >= 0; i--) {
          var f = fronts[i];
          if (f && isNum(f.dir) && num(f.left, 0) > 0) {
            wx = 0.55 * Math.cos(f.dir * TAU / 4);
            got = true;
            break;
          }
        }
      }
      if (!got) {
        var sd = state && isNum(state.seed) ? state.seed : 0;
        wx = 0.34 * Math.sin(now * 0.48 + (sd % 19));
      }
    } catch (e) {}
    wx = clamp(wx + 0.12 * Math.sin(now * 1.31), -1, 1);
    return { x: wx, y: -0.06 };
  }

  /* ---------- bounded pixel ops ---------- */
  function putRect(S, x, y, w, h, color, alpha) {
    if (!(alpha > 0.004) || S.ops >= S.budget) { if (alpha > 0.004) S.blocked++; return false; }
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    S.ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    S.ctx.fillStyle = color;
    S.ctx.fillRect(Math.round(x), Math.round(y), w, h);
    S.ops++;
    return true;
  }
  function putPixel(S, x, y, size, color, alpha) {
    var sz = size >= 4 ? 4 : 2;
    return putRect(S, snap2(x - sz * 0.5), snap2(y - sz * 0.5), sz, sz, color, alpha);
  }
  function particleColor(pal, h) {
    if (h > 0.87) return pal.core;
    if (h > 0.66) return pal.edge;
    if (h > 0.22) return pal.body;
    return pal.accent;
  }

  /* ---------- axial dissipation: tapered core + wind particles ---------- */
  function drawAxis(S, rec, v, fade) {
    var pal = rec.palette, c = S.ctx;
    var seed = rec.seed;
    var ux = rec.L > 0 ? (rec.x2 - rec.x) / rec.L : Math.cos(rec.angle);
    var uy = rec.L > 0 ? (rec.y2 - rec.y) / rec.L : Math.sin(rec.angle);
    var nx = -uy, ny = ux, L = rec.L;
    var baseW = Math.min(18, Math.max(3, rec.width * 0.11));
    if (S.low) baseW = Math.min(12, baseW);
    var outerW = Math.max(2, snap2(baseW * (1 - 0.90 * v)));
    var edgeW = Math.max(2, snap2(outerW * 0.50));
    var coreW = Math.max(2, snap2(edgeW * 0.42));
    var chunks = S.low ? 2 : 3;

    c.save();
    try {
      c.translate(Math.round(rec.x), Math.round(rec.y));
      c.rotate(rec.L > 0 ? Math.atan2(rec.y2 - rec.y, rec.x2 - rec.x) : rec.angle);
      for (var j = 0; j < chunks; j++) {
        var lead = j / chunks + 0.02;
        var tail = (j + 1) / chunks - (0.025 + 0.11 * v * (1 + j * 0.35));
        if (tail <= lead + 0.025) continue;
        var sx = lead * L + L * 0.05 * v;
        var sw = L * (tail - lead) * (1 - 0.10 * v);
        putRect(S, sx, -outerW * 0.5, sw, outerW, pal.body, fade * 0.32);
        // a thin brighter inner fleck on alternating chunks keeps the axis readable as pixels
        if (j % 2 === 0) putRect(S, sx + sw * 0.18, -Math.max(2, outerW * 0.24), sw * 0.55, Math.max(2, outerW * 0.48), pal.edge, fade * 0.24);
      }
      var c0 = 0.025 + 0.035 * v;
      var c1 = 0.88 - 0.62 * v;
      if (c1 > c0 + 0.05) {
        var cl = L * (c1 - c0);
        var cs = L * c0;
        putRect(S, cs, -edgeW * 0.5, cl, edgeW, pal.edge, fade * 0.38);
        if (v < 0.68) putRect(S, cs + cl * 0.06, -coreW * 0.5, cl * 0.82, coreW, pal.core, fade * 0.58);
        // separated tip pixel kept as a small accent, not a full-width bar
        if (v < 0.35) putRect(S, cs + cl * 0.93, -1, 6, 2, pal.accent, fade * 0.44);
      }
    } finally {
      c.restore();
    }

    var cores = S.low ? rec.lowCores : rec.cores;
    for (var i = 0; i < cores; i++) {
      var h1 = hash(seed + 53, i * 17 + 1), h2 = hash(seed + 59, i * 17 + 3);
      var h3 = hash(seed + 61, i * 17 + 5);
      var f = 0.10 + 0.80 * h1;
      var lat = (h2 - 0.5) * Math.min(40, rec.width * 0.25);
      var up = (12 + 22 * h3) * Math.pow(v, 0.9);
      var windShift = S.wind.x * (18 + 28 * h3) * Math.pow(v, 1.1);
      var px = rec.x + ux * L * f + nx * lat + windShift + Math.sin(v * 4.2 + i * 1.3 + seed) * 4.5 * v;
      var py = rec.y + uy * L * f + ny * lat - up + Math.sin(v * 3.1 + i * 2.1) * 3.0 * v;
      var size = (i === 0 || (i % 2 === 0 && !S.low)) ? 4 : 2;
      var col = i === 0 ? pal.core : (i % 2 ? pal.accent : pal.edge);
      var a = fade * (0.78 + 0.20 * h2);
      if (putPixel(S, px, py, size, col, a)) S.cores++;
    }

    var n = Math.floor(rec.particles / (S.low ? 2 : 1));
    for (var p = 0; p < n; p++) {
      var q1 = hash(seed + 71, p * 23 + 1), q2 = hash(seed + 73, p * 23 + 3), q3 = hash(seed + 79, p * 23 + 5);
      var t = 0.04 + 0.92 * q1;
      var lateral = (q2 - 0.5) * Math.min(80, rec.width * 0.74);
      var age = Math.pow(v, 1.05);
      var drift = S.wind.x * (24 + 40 * q3) * age;
      var rise = (10 + 28 * q3) * Math.pow(v, 0.95);
      var jx = Math.sin(v * 5.3 + p * 1.71 + seed) * 6.5 * v;
      var jy = Math.sin(v * 4.1 + p * 2.37 + seed * 0.7) * 3.5 * v;
      var x = rec.x + ux * L * t + nx * lateral + drift + jx;
      var y = rec.y + uy * L * t + ny * lateral - rise + jy + S.wind.y * 15 * age;
      var colp = particleColor(pal, hash(seed + 83, p * 23 + 7));
      var ap = fade * (0.66 + 0.34 * q3);
      if (putPixel(S, x, y, 2, colp, ap)) S.particles++;
    }
  }

  /* ---------- arc/ring dissipation: rim fragments + wind-scattered edge particles ---------- */
  function drawRim(S, rec, v, fade) {
    var pal = rec.palette, c = S.ctx, seed = rec.seed;
    var a0 = rec.angle - rec.arc * 0.5, arc = rec.arc, R = rec.radius;
    var frags = S.low ? 3 : (rec.tier === 2 ? 8 : (rec.tier === 1 ? 6 : 5));
    var i, h1, h2, h3, a, rr, px, py, size, col, alpha;

    /* Rim fragments are short stepped pixel arcs, not rotated bars: 3-5 blocks of 2/4px
     * follow the original circumference, then pull outward and drift with the wind. */
    for (i = 0; i < frags; i++) {
      h1 = hash(seed + 101, i * 13 + 1); h2 = hash(seed + 103, i * 13 + 3); h3 = hash(seed + 107, i * 13 + 5);
      var ac = a0 + arc * (0.05 + 0.90 * ((i + 0.5 + (h1 - 0.5) * 0.42) / frags));
      var da = Math.min(arc * 0.20, 0.16 + 0.14 * h1) * (1 - 0.30 * v);
      var blocks = S.low ? 4 : (rec.tier === 2 ? 9 : 8);
      var rb = R * (0.90 + 0.055 * h2) + (4 + 9 * h3) * Math.pow(v, 0.92);
      var fw = S.wind.x * (12 + 20 * h3) * Math.pow(v, 1.05);
      var fu = -(6 + 14 * h2) * Math.pow(v, 0.95);
      for (var b = 0; b < blocks; b++) {
        var af = ac + ((blocks === 1) ? 0 : ((b / (blocks - 1)) - 0.5)) * da;
        var rj = rb + (b % 2 ? 0 : 2);
        var bx = rec.x + Math.cos(af) * rj + fw + Math.sin(v * 4.2 + i * 1.7 + b) * 2.2 * v;
        var by = rec.y + Math.sin(af) * rj + fu + Math.cos(v * 3.8 + i * 1.1 + b) * 1.8 * v;
        var edgeBlock = (b === 0 || b === blocks - 1);
        var bcol = (b === Math.floor(blocks * 0.5)) ? pal.core : (i % 2 === 0 ? pal.edge : pal.body);
        putPixel(S, bx, by, edgeBlock ? 2 : 4, bcol, fade * (edgeBlock ? 0.62 : 0.82));
      }
    }

    var cores = S.low ? rec.lowCores : rec.cores;
    for (i = 0; i < cores; i++) {
      h1 = hash(seed + 113, i * 19 + 1); h2 = hash(seed + 127, i * 19 + 3); h3 = hash(seed + 131, i * 19 + 5);
      a = a0 + arc * (0.10 + 0.80 * ((i + 0.5) / cores) + (h1 - 0.5) * 0.06);
      rr = R * (0.93 + 0.05 * h2) + (3 + 8 * h3) * v;
      px = rec.x + Math.cos(a) * rr + S.wind.x * (16 + 24 * h3) * Math.pow(v, 1.05);
      py = rec.y + Math.sin(a) * rr - (10 + 22 * h3) * Math.pow(v, 0.95);
      px += Math.sin(v * 4.8 + i * 1.9 + seed) * 4 * v;
      py += Math.cos(v * 3.7 + i * 1.1) * 2.8 * v;
      size = (i === 0 || (i % 2 === 0 && !S.low)) ? 4 : 2;
      col = i === 0 ? pal.core : (i % 2 ? pal.accent : pal.edge);
      alpha = fade * (0.78 + 0.20 * h2);
      if (putPixel(S, px, py, size, col, alpha)) S.cores++;
    }

    var n = Math.floor(rec.particles / (S.low ? 2 : 1));
    for (var p = 0; p < n; p++) {
      var q1 = hash(seed + 137, p * 29 + 1), q2 = hash(seed + 139, p * 29 + 3), q3 = hash(seed + 149, p * 29 + 5);
      a = a0 + arc * (0.03 + 0.94 * q1);
      rr = R * (0.78 + 0.20 * q2) + (12 + 25 * q3) * Math.pow(v, 0.9);
      var tan = (q1 - 0.5) * 16 * v;
      var tx = -Math.sin(a) * tan, ty = Math.cos(a) * tan;
      px = rec.x + Math.cos(a) * rr + tx + S.wind.x * (22 + 36 * q3) * Math.pow(v, 1.05);
      py = rec.y + Math.sin(a) * rr + ty - (10 + 22 * q2) * Math.pow(v, 0.95) + S.wind.y * 15 * v;
      px += Math.sin(v * 5.1 + p * 1.61 + seed) * 5.5 * v;
      py += Math.sin(v * 4.3 + p * 2.11 + seed * 0.5) * 3.0 * v;
      col = particleColor(pal, hash(seed + 151, p * 29 + 7));
      alpha = fade * (0.66 + 0.34 * q3);
      if (putPixel(S, px, py, 2, col, alpha)) S.particles++;
    }
  }

  function drawResidue(S, rec) {
    var v = (S.now - rec.end) / rec.duration;
    if (!(v >= 0) || v >= 1) return false;
    var fade = Math.pow(1 - v, 1.22) * TIER_ALPHA[rec.tier];
    if (fade <= 0.004) return false;
    var c = S.ctx;
    c.save();
    try {
      c.globalCompositeOperation = 'source-over';
      if (isAxis(rec.shape)) drawAxis(S, rec, v, fade);
      else drawRim(S, rec, v, fade);
    } finally {
      c.restore();
    }
    S.drawn++;
    return true;
  }

  /* ---------- stats / public API ---------- */
  var frameStats = newFrame();
  var totalStats = { frames: 0, observed: 0, emitted: 0, rewinds: 0, resets: 0, skipped: 0, maxOps: 0, maxParticles: 0 };
  function newFrame() {
    return {
      now: null, enabled: cfg.enabled, active: 0, residues: 0, due: 0, drawn: 0,
      particles: 0, cores: 0, ops: 0, budget: 0, low: false, blocked: 0
    };
  }

  function draw(ctx, state, now, low, env) {
    frameStats = newFrame();
    now = +now;
    low = !!low;
    frameStats.now = isFinite(now) ? now : null;
    frameStats.low = low;
    frameStats.budget = low ? cfg.maxOpsLow : cfg.maxOpsNormal;
    if (!cfg.enabled || !ctx || !state || (typeof state !== 'object') || !isFinite(now)) return false;

    var b = bucketFor(state);
    if (!b) return false;
    if (now + 1e-6 < b.lastNow) {
      clearBucket(b, 'rewind');
      totalStats.rewinds++;
    }
    b.lastNow = now;
    lastBucket = b; lastLow = low;

    observe(b, state, now);
    frameStats.active = b.active.size;
    var liveList = b.residues;
    var due = 0;
    for (var i = 0; i < liveList.length; i++) {
      if (now >= liveList[i].end && now - liveList[i].end < liveList[i].duration) due++;
    }
    frameStats.residues = liveList.length;
    frameStats.due = due;

    var cap = low ? cfg.maxResiduesLow : cfg.maxResiduesNormal;
    var start = Math.max(0, liveList.length - cap);
    var S = {
      ctx: ctx, state: state, now: now, low: low, wind: windOf(state, now),
      ops: 0, budget: frameStats.budget, blocked: 0, particles: 0, cores: 0, drawn: 0
    };
    if (due > 0) {
      ctx.save();
      try {
        ctx.globalCompositeOperation = 'source-over';
        for (i = start; i < liveList.length; i++) drawResidue(S, liveList[i]);
      } finally {
        ctx.restore();
      }
    }
    frameStats.ops = S.ops;
    frameStats.blocked = S.blocked;
    frameStats.particles = S.particles;
    frameStats.cores = S.cores;
    frameStats.drawn = S.drawn;
    totalStats.frames++;
    if (S.ops > totalStats.maxOps) totalStats.maxOps = S.ops;
    if (S.particles > totalStats.maxParticles) totalStats.maxParticles = S.particles;
    return S.drawn > 0;
  }

  function configure(opts) {
    if (!opts || typeof opts !== 'object') return api;
    for (var k in DEFAULTS) {
      if (Object.prototype.hasOwnProperty.call(opts, k) && opts[k] != null) cfg[k] = typeof DEFAULTS[k] === 'boolean' ? !!opts[k] : Math.max(0, +opts[k] | 0);
    }
    return api;
  }

  function reset() {
    if (store) store = new WeakMap();
    fallbackState = null; fallbackBucket = null; lastBucket = null;
    totalStats.resets++;
    frameStats = newFrame();
    return api;
  }
  function resetStats() {
    totalStats = { frames: 0, observed: 0, emitted: 0, rewinds: 0, resets: 0, skipped: 0, maxOps: 0, maxParticles: 0 };
    frameStats = newFrame();
    return api;
  }

  function stats() {
    var f = {};
    for (var k in frameStats) f[k] = frameStats[k];
    return {
      version: VERSION, enabled: cfg.enabled,
      frame: f, totals: copyCfg(totalStats),
      caps: { active: cfg.maxActive, residuesCache: cfg.maxResiduesCache, residuesNormal: cfg.maxResiduesNormal, residuesLow: cfg.maxResiduesLow, opsNormal: cfg.maxOpsNormal, opsLow: cfg.maxOpsLow },
      active: f.active, residues: f.residues, due: f.due, drawn: f.drawn,
      particles: f.particles, cores: f.cores, ops: f.ops, budget: f.budget, low: f.low
    };
  }

  function snapshot() {
    var b = lastBucket;
    if (!b) return { active: [], residues: [], low: lastLow };
    var out = [];
    for (var i = 0; i < b.residues.length; i++) {
      var r = b.residues[i];
      out.push({
        key: r.key, kind: r.kind, shape: r.shape, tier: r.tier, tierName: ['basic', 'skill', 'np'][r.tier],
        end: r.end, duration: r.duration, particles: r.particles, lowParticles: Math.floor(r.particles / 2),
        cores: r.cores, lowCores: r.lowCores, age: b.lastNow - r.end,
        x: r.x, y: r.y, x2: r.x2, y2: r.y2, L: r.L, width: r.width, radius: r.radius, arc: r.arc, angle: r.angle
      });
    }
    return { active: Array.from(b.active.keys()), residues: out, low: lastLow, rewinds: b.rewinds, resets: b.resets, lastNow: b.lastNow };
  }

  var api = {
    version: VERSION,
    draw: draw, configure: configure, stats: stats, snapshot: snapshot,
    reset: reset, resetStats: resetStats,
    paletteOf: paletteOf, _cfg: function () { return copyCfg(cfg); }
  };
  root.AllFXAfterglow = root.AllFXAfterglow || api;
})(typeof window !== 'undefined' ? window : globalThis);
