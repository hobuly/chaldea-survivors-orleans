/* AllFX fire interaction layer v2 — crisp 2px pixel contact overlay against read-only state.world.fires.
 * Spec: FIRE_INTERACTION.md (2026-12-18). Shared by kiyohime / elizabeth / jalter.
 *
 * Hard rules implemented here:
 *   - reads state.world.fires only (x,y,r,kind,flame,start,hit,end,source); never writes state/fx/fires.
 *   - ground fire stays owned by art.js firePass + Particles32 v5; this file draws ONLY the local contact layer.
 *   - visibility: f.end > state.time && f.hit <= state.time && f.kind !== 'steam' (warn phase never lights).
 *   - contact count: normal <= 8, low <= 2; per contact <= 4 tongues + 4 sparks.
 *   - deterministic hash(actionId, index, fire.source); no Math.random / Date / performance.now.
 *   - no gradients / no filter / no shadowBlur; 2px pixel grid, v5 palette for positive fire, jalter dark palette,
 *     alpha <= 0.85; every contact is computed from fx geometry + fire fields + hash only, never per-frame state.
 */
(function (root) {
  'use strict';
  var A = root.AllFX;
  if (!A || typeof A.register !== 'function') throw new Error('AllFX core must load before fire_interaction.js');

  var PI = Math.PI, TAU = PI * 2, G = 2;
  var LIMIT_NORMAL = 8, LIMIT_LOW = 2;
  var MAX_TONGUES = 4, MAX_SPARKS = 4;
  var FIELDS = ['x', 'y', 'r', 'kind', 'flame', 'start', 'hit', 'end', 'source'];

  /* v5 ground-fire ramp, top (white-hot) to bottom (deep red). */
  var PAL = {
    core: '#fbf2b8', hi: '#f7cf6a', mid: '#f59341', deep: '#b93128',
    ember: '#f6b559', white: '#fdf8da'
  };
  /* jalter black-purple ramp + white-hot pin core. */
  var DARK = {
    deep: '#371443', ink: '#260d23', mid: '#66205f', rose: '#c0498b',
    core: '#fef4e5', pale: '#f5c3fc', gold: '#f7cf6a'
  };

  /* Fire-hero kinds allowed to open a contact layer (FIRE_INTERACTION.md §接触判定). */
  var OWN = {
    kiyohime: { flame: 1, fire: 1, breath: 1 },
    /* elizabeth has no `fire` kind — her note/concert/stage beats are the fire-hero lane. */
    elizabeth: { note: 1, concert: 1, stage: 1, flame: 1, fire: 1, breath: 1 },
    jalter: { curse: 1, curseLine: 1, curseBurst: 1, black: 1 }
  };

  var lastInfo = null;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function snap(v) { return Math.round(v / G) * G; }
  function setA(ctx, a) { ctx.globalAlpha = clamp(a, 0, 0.85); }

  function strSeed(s) {
    var h = 2166136261;
    if (s == null) return h >>> 0;
    var str = String(s);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mix32(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  /* hash(actionId, index, fire.source) -> [0,1). Pure function of its three arguments. */
  function hash3(actionId, index, source) {
    var s = strSeed(source);
    var h = mix32((actionId | 0) ^ 0x9e3779b1, s);
    h = mix32(h ^ Math.imul((index | 0) + 1, 0x27d4eb2f), (s >>> 13) ^ 0x51ed270b);
    return (h >>> 0) / 4294967296;
  }

  function enabledFor(ownerDef, kind) {
    var t = OWN[ownerDef];
    return !!(t && kind && t[kind]);
  }
  function defIdOf(fx, state, env) {
    if (env && env.defId) return env.defId;
    var party = state && state.party;
    if (party && fx && fx.owner != null) {
      for (var i = 0; i < party.length; i++) {
        var m = party[i];
        if (m && m.uid === fx.owner) return m.defId || null;
      }
    }
    return null;
  }
  function shapeOf(fx, env) {
    if (env && typeof env.shape === 'string' && env.shape) return env.shape;
    if (fx && typeof fx.shape === 'string' && fx.shape) return fx.shape;
    if (A && typeof A.shapeOf === 'function') return A.shapeOf(fx);
    return 'circle';
  }

  /* Character-fire geometry straight from the fx (no writes). */
  function geoOf(fx, shape) {
    var x = +fx.x, y = +fx.y;
    var g = {
      shape: shape, x: x, y: y,
      angle: isNum(fx.angle) ? fx.angle : 0,
      radius: isNum(fx.radius) ? fx.radius : 0,
      width: isNum(fx.width) ? fx.width : 0,
      arc: isNum(fx.arc) ? fx.arc : 0,
      x2: x, y2: y
    };
    if (shape === 'line' || shape === 'beam' || shape === 'band') {
      var x2 = +fx.x2, y2 = +fx.y2;
      if (!isFinite(x2) || !isFinite(y2)) {
        var len = isNum(fx.distance) ? fx.distance : (isNum(fx.length) ? fx.length : 320);
        x2 = x + Math.cos(g.angle) * len;
        y2 = y + Math.sin(g.angle) * len;
      }
      g.x2 = x2; g.y2 = y2;
    } else if (shape === 'fan') {
      if (!(g.radius > 0)) g.radius = 100;
      if (!(g.arc > 0)) g.arc = 2.5;
      g.arc = Math.min(g.arc, TAU);
    } else {
      if (!(g.radius > 0)) g.radius = 20;
    }
    return g;
  }

  /* Nearest point on the character-fire shape to the fire centre; d = distance to the shape. */
  function nearestOnGeo(g, cx, cy) {
    if (g.shape === 'line' || g.shape === 'beam' || g.shape === 'band') {
      var vx = g.x2 - g.x, vy = g.y2 - g.y, wx = cx - g.x, wy = cy - g.y;
      var l2 = vx * vx + vy * vy;
      var t = l2 > 1e-9 ? clamp((wx * vx + wy * vy) / l2, 0, 1) : 0;
      var px = g.x + vx * t, py = g.y + vy * t;
      return { x: px, y: py, d: Math.sqrt((cx - px) * (cx - px) + (cy - py) * (cy - py)) };
    }
    if (g.shape === 'fan' || g.shape === 'cone') {
      var dx = cx - g.x, dy = cy - g.y;
      var dl = Math.sqrt(dx * dx + dy * dy);
      var half = g.arc * 0.5;
      var theta = Math.atan2(dy, dx);
      var rel = theta - g.angle;
      while (rel > PI) rel -= TAU;
      while (rel < -PI) rel += TAU;
      if (Math.abs(rel) <= half) {
        if (dl <= g.radius) return { x: cx, y: cy, d: 0 };
        var ax = g.x + Math.cos(theta) * g.radius, ay = g.y + Math.sin(theta) * g.radius;
        return { x: ax, y: ay, d: Math.max(0, dl - g.radius) };
      }
      var sgn = rel < 0 ? -1 : 1;
      var ea = g.angle + sgn * half;
      var ex = Math.cos(ea), ey = Math.sin(ea);
      var proj = clamp(dx * ex + dy * ey, 0, g.radius);
      var bx = g.x + ex * proj, by = g.y + ey * proj;
      return { x: bx, y: by, d: Math.sqrt((cx - bx) * (cx - bx) + (cy - by) * (cy - by)) };
    }
    /* ring / circle: radius band is the disc of radius fx.radius. */
    var r = g.radius > 0 ? g.radius : 20;
    var ddx = cx - g.x, ddy = cy - g.y;
    var dd = Math.sqrt(ddx * ddx + ddy * ddy);
    if (dd <= r) return { x: cx, y: cy, d: 0 };
    return { x: g.x + ddx / dd * r, y: g.y + ddy / dd * r, d: dd - r };
  }

  function contactROf(fx, g) {
    var w = isNum(fx.width) ? fx.width : 0;
    var base = w > 0 ? w * 0.55 : g.radius * 0.18;
    return Math.min(80, Math.max(26, base));
  }

  /* Pure contact resolution. Returns the kept contacts (already sorted and capped). */
  function resolveContacts(fx, state, env, low) {
    var out = [];
    var fires = state && state.world && Array.isArray(state.world.fires) ? state.world.fires : null;
    if (!fx || !fires) return out;
    var defId = defIdOf(fx, state, env);
    if (!enabledFor(defId, fx.kind)) return out;
    var time = state && typeof state.time === 'number' && isFinite(state.time) ? state.time : NaN;
    if (!isFinite(time)) return out;
    var g = geoOf(fx, shapeOf(fx, env));
    var cr = contactROf(fx, g);
    var actionId = (fx.actionId == null ? 0 : fx.actionId) | 0;
    var list = [];

    for (var i = 0; i < fires.length; i++) {
      var f = fires[i];
      if (!f) continue;
      /* only the nine read-only fire fields below are touched */
      var fxv = f.x, fyv = f.y, fr = f.r, fkind = f.kind, fflame = f.flame;
      var fstart = f.start, fhit = f.hit, fend = f.end, fsource = f.source;
      if (!isNum(fxv) || !isNum(fyv) || !isNum(fr)) continue;
      if (fkind === 'steam') continue;                     /* steam never contacts */
      if (!(fend > time && fhit <= time)) continue;        /* expiry / pre-warn excluded */
      var near = nearestOnGeo(g, fxv, fyv);
      if (near.d > cr) continue;
      var key = near.d * near.d + hash3(actionId, i, fsource) * 0.001;
      list.push({
        i: i, key: key, d: near.d, px: near.x, py: near.y,
        cx: fxv, cy: fyv, r: fr, kind: fkind, flame: fflame,
        start: fstart, hit: fhit, end: fend, source: fsource, hero: defId
      });
    }
    list.sort(function (a, b) { return a.key - b.key || a.i - b.i; });
    var lim = low ? LIMIT_LOW : LIMIT_NORMAL;
    if (list.length > lim) list.length = lim;

    for (var j = 0; j < list.length; j++) {
      var c = list[j];
      /* contact origin stays inside the existing ground fire (positive <= .55r, dark <= .30r from centre). */
      var maxOff = c.r * (c.hero === 'jalter' ? 0.30 : 0.55);
      var off = c.d > 0.001 ? Math.min(1, maxOff / c.d) : 0;
      c.ox = c.cx + (c.px - c.cx) * off;
      c.oy = c.cy + (c.py - c.cy) * off;
      out.push(c);
    }
    return out;
  }

  /* ---------------------------------------------------------------- pixel primitives (fillRect only) */
  function rectPx(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    var sw = Math.max(2, Math.round(w / 2) * 2), sh = Math.max(2, Math.round(h / 2) * 2);
    setA(ctx, alpha); ctx.fillStyle = color;
    ctx.fillRect(snap(x), snap(y), sw, sh);
  }
  function box(ctx, x, y, w, h, color, alpha) {
    rectPx(ctx, x - w * 0.5, y - h * 0.5, w, h, color, alpha);
  }
  function dot(ctx, x, y, size, color, alpha) {
    if (alpha <= 0.004) return;
    box(ctx, x, y, size, size, color, alpha);
  }
  function pixelLine(ctx, x0, y0, x1, y1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.6) return;
    var n = Math.max(1, Math.min(36, Math.ceil(len / 2)));
    var t = Math.max(2, Math.round((th || 2) / 2) * 2);
    setA(ctx, alpha); ctx.fillStyle = color;
    for (var i = 0; i <= n; i++) {
      var q = i / n;
      ctx.fillRect(snap(x0 + dx * q) - t * 0.5, snap(y0 + dy * q) - t * 0.5, t, t);
    }
  }
  /* Stepped 2px arc, optionally split into dashes. */
  function pixelArc(ctx, cx, cy, r, a0, a1, color, alpha, th, gaps) {
    if (alpha <= 0.004 || !(r > 1) || Math.abs(a1 - a0) < 0.01) return;
    var n = Math.max(2, Math.min(46, Math.ceil(Math.abs(a1 - a0) * r / 2)));
    var t = Math.max(2, Math.round((th || 2) / 2) * 2);
    setA(ctx, alpha); ctx.fillStyle = color;
    for (var i = 0; i <= n; i++) {
      var q = i / n;
      if (gaps && gaps(q)) continue;
      var a = a0 + (a1 - a0) * q;
      ctx.fillRect(snap(cx + Math.cos(a) * r) - t * 0.5, snap(cy + Math.sin(a) * r) - t * 0.5, t, t);
    }
  }
  /* Stepped pixel disc with optional dither holes (keeps the ground fire readable through dark cores). */
  function pixelDisc(ctx, cx, cy, r, color, alpha, seed, holeRate) {
    if (alpha <= 0.004 || r < 2) return;
    for (var yy = -r + 1; yy <= r - 1; yy += 2) {
      var half = Math.sqrt(Math.max(0, r * r - yy * yy));
      var x0 = snap(cx - half), x1 = snap(cx + half);
      for (var xx = x0; xx < x1; xx += 2) {
        if (holeRate && Math.abs(xx - cx) > half * 0.66) {
          var v = (Math.imul((xx | 0) + 13, 73856093) ^ Math.imul((yy | 0) - 7, 19349663) ^ (seed | 0)) >>> 0;
          if ((v % 1000) / 1000 < holeRate) continue;
        }
        setA(ctx, alpha); ctx.fillStyle = color;
        ctx.fillRect(xx, snap(cy + yy), 2, 2);
      }
    }
  }

  /* A crisp stepped tongue: outer deep -> mid -> hi -> core, 2px wide, stepped every 2px. */
  function positiveTongue(ctx, bx, by, ang, len, alpha, bend, trail) {
    if (len < 3 || alpha <= 0.004) return;
    var dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    function path(t0, t1, col, a) {
      var l0 = len * t0, l1 = len * t1;
      var n = Math.max(2, Math.ceil((l1 - l0) / 2));
      setA(ctx, a); ctx.fillStyle = col;
      for (var s = 0; s <= n; s++) {
        var q = s / n, t = lerp(l0, l1, q) / len;
        var off = bend * Math.sin(q * PI * 0.9);
        var x = bx + dx * (l0 + (l1 - l0) * q) + nx * off;
        var y = by + dy * (l0 + (l1 - l0) * q) + ny * off;
        ctx.fillRect(snap(x) - 1, snap(y) - 1, 2, 2);
      }
    }
    path(0, 1.0, PAL.deep, alpha * 0.80);
    path(0.10, 0.92, PAL.mid, alpha * 0.86);
    path(0.34, 0.88, PAL.hi, alpha * 0.86);
    path(0.55, 0.80, PAL.core, alpha * 0.86);
    if (trail) {
      /* kiyohime longer tail: detached rising ember dashes behind the tongue root */
      setA(ctx, alpha * 0.62); ctx.fillStyle = PAL.mid;
      for (var k = 1; k <= 3; k++) {
        ctx.fillRect(snap(bx - dx * (3 + k * 3) - 1) - 1, snap(by - dy * (3 + k * 3) - 1) - 1, 2, 2);
      }
      dot(ctx, bx - dy * 4, by + dx * 4, 2, PAL.core, alpha * 0.70);
    }
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function darkTongue(ctx, bx, by, ang, len, alpha, bend) {
    if (len < 3 || alpha <= 0.004) return;
    var dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    function path(t0, t1, col, a) {
      var l0 = len * t0, l1 = len * t1;
      var n = Math.max(2, Math.ceil((l1 - l0) / 2));
      setA(ctx, a); ctx.fillStyle = col;
      for (var s = 0; s <= n; s++) {
        var q = s / n, t = t0 + (t1 - t0) * q;
        var off = bend * Math.sin(q * PI * 0.9);
        ctx.fillRect(snap(bx + dx * len * t + nx * off) - 1, snap(by + dy * len * t + ny * off) - 1, 2, 2);
      }
    }
    path(0, 1.0, DARK.ink, alpha * 0.84);
    path(0.06, 0.94, DARK.mid, alpha * 0.86);
    path(0.32, 0.82, DARK.rose, alpha * 0.82);
    path(0.54, 0.76, DARK.pale, alpha * 0.82);
  }

  /* ---------------------------------------------------------------- positive contact (kiyohime / elizabeth) */
  function drawPositive(ctx, fx, c, i, u, low, life, actionId, info) {
    var hero = c.hero;
    var x = snap(c.ox), y = snap(c.oy);
    var e = life;
    var h0 = hash3(actionId, i * 17 + 1, c.source);
    var h1 = hash3(actionId, i * 17 + 2, c.source);
    var h2 = hash3(actionId, i * 17 + 3, c.source);
    var h3 = hash3(actionId, i * 17 + 4, c.source);

    ctx.translate(x, y);

    /* heated highlight on the character-fire side: 2px arc segments + stepped radial tick, no fill */
    var ox = c.ox - c.cx, oy = c.oy - c.cy;
    var outward = (Math.abs(ox) + Math.abs(oy) > 0.5) ? Math.atan2(oy, ox) : -PI * 0.5;
    var hr = hero === 'kiyohime' ? 12 : 10;
    var gaps = function (q) { return q > 0.42 && q < 0.58; };
    pixelArc(ctx, 0, 0, hr, outward - 0.62, outward + 0.62, PAL.deep, e * 0.62, 2, gaps);
    pixelArc(ctx, 0, 0, hr + 2, outward - 0.45, outward + 0.45, PAL.hi, e * 0.78, 2, gaps);
    var tickLen = hero === 'kiyohime' ? 15 : 11;
    pixelLine(ctx, Math.cos(outward) * 7, Math.sin(outward) * 7,
      Math.cos(outward) * tickLen, Math.sin(outward) * tickLen, PAL.core, e * 0.82, 2);

    /* 4px yellow-white core point with stepped deep edge (all 2px units) */
    box(ctx, 0, 0, 8, 8, PAL.deep, e * 0.66);
    box(ctx, 0, 0, 6, 6, PAL.hi, e * 0.85);
    box(ctx, 0, 0, 4, 4, PAL.core, e * 0.85);
    box(ctx, 0, 0, 2, 2, PAL.white, e * 0.85);
    /* a 2px shoulder pixel keeps the core asymmetric */
    box(ctx, 3, -3, 2, 2, PAL.core, e * 0.72);

    /* 2-4 stepped side tongues (low: 2) */
    var tongues = low ? 2 : 2 + Math.floor(h0 * 3);
    if (tongues > MAX_TONGUES) tongues = MAX_TONGUES;
    var phase = u * TAU * 1.25;
    for (var t = 0; t < tongues; t++) {
      var th = hash3(actionId, i * 17 + 10 + t, c.source);
      var th2 = hash3(actionId, i * 17 + 20 + t, c.source);
      var ang = -PI * 0.5 + (t - (tongues - 1) * 0.5) * 0.40 + (th - 0.5) * 0.30;
      var baseLen = hero === 'kiyohime' ? 8 + th2 * 8 : 5 + th2 * 5;
      if (low) baseLen *= 0.84;
      var len = baseLen * (0.94 + 0.06 * Math.sin(phase + th * TAU));
      var bx = (t - (tongues - 1) * 0.5) * 3 + (th - 0.5) * 2;
      var by = -2 + (th2 - 0.5) * 2;
      positiveTongue(ctx, bx, by, ang, len, e, (th - 0.5) * 3.2, hero === 'kiyohime');
    }
    info.tongues += tongues;

    /* 2-4 rising 2px sparks (low: 2) */
    var sparks = low ? 2 : 2 + Math.floor(h1 * 3);
    if (sparks > MAX_SPARKS) sparks = MAX_SPARKS;
    var riseT = 0.30 + 0.70 * smooth(0.06, 0.86, u);
    for (var s = 0; s < sparks; s++) {
      var sh = hash3(actionId, i * 17 + 30 + s, c.source);
      var sh2 = hash3(actionId, i * 17 + 40 + s, c.source);
      var sx = (sh - 0.5) * 12 + Math.sin(phase * 0.8 + sh2 * TAU) * 1.5;
      var sy = -3 - (6 + 8 * sh2) * riseT * (low ? 0.8 : 1);
      var col = sh < 0.38 ? PAL.core : (sh < 0.72 ? PAL.hi : PAL.mid);
      dot(ctx, sx, sy, 2, col, e * (0.80 - 0.30 * smooth(0.80, 1, u)));
    }
    info.sparks += sparks;

    /* elizabeth: 1-2 tiny golden note glints (low: 1), flame contact stays primary */
    if (hero === 'elizabeth') {
      var notes = low ? 1 : 1 + (h3 > 0.45 ? 1 : 0);
      for (var n = 0; n < notes; n++) {
        var nh = hash3(actionId, i * 17 + 50 + n, c.source);
        var nx = snap((n === 0 ? -1 : 1) * (7 + nh * 4));
        var ny = snap(-11 - nh * 7 + Math.sin(u * TAU + nh * TAU) * 2);
        box(ctx, nx, ny + 1, 9, 4, PAL.deep, e * 0.56);
        box(ctx, nx + 3, ny - 5, 3, 10, PAL.deep, e * 0.56);
        box(ctx, nx, ny, 4, 4, PAL.hi, e * 0.759);
        box(ctx, nx + 2, ny - 8, 2, 8, PAL.hi, e * 0.759);
        box(ctx, nx + 2, ny - 8, 2, 2, PAL.core, e * 0.759);
        box(ctx, nx, ny, 2, 2, PAL.core, e * 0.759);
      }
      info.notes = (info.notes || 0) + notes;
    }
  }

  /* ---------------------------------------------------------------- jalter dark-flame suppression */
  function drawDark(ctx, fx, c, i, u, low, life, actionId, info) {
    var x = snap(c.ox), y = snap(c.oy);
    var e = life;
    var h0 = hash3(actionId, i * 19 + 1, c.source);
    var h1 = hash3(actionId, i * 19 + 2, c.source);
    var h2 = hash3(actionId, i * 19 + 3, c.source);

    ctx.translate(x, y);

    /* semi-transparent dark-purple core, radius min(38, f.r*.42), dithered 2px rows */
    var rcore = clamp(c.r * 0.42, 10, 38);
    var pulse = 1 + 0.03 * Math.sin(u * TAU * 1.1 + h0 * TAU);
    var rr = Math.round(rcore * pulse / 2) * 2;
    pixelDisc(ctx, 0, -1, rr, DARK.deep, e * 0.36, actionId + i * 7, 0.16);
    pixelDisc(ctx, 0, -1, Math.max(4, Math.round(rr * 0.62 / 2) * 2), DARK.ink, e * 0.32, actionId + i * 11, 0.10);

    /* broken rose rim, never a full ring */
    var a0 = -PI * 0.88 + (h1 - 0.5) * 0.35 + u * 0.25;
    pixelArc(ctx, 0, -1, Math.max(4, Math.round(rr * 0.80 / 2) * 2), a0, a0 + PI * 0.78, DARK.rose, e * 0.74, 2, function (q) { return q > 0.44 && q < 0.56; });
    pixelArc(ctx, 0, -1, Math.max(4, Math.round(rr * 0.80 / 2) * 2), a0 + PI * 0.98, a0 + PI * 1.30, DARK.mid, e * 0.70, 2, function (q) { return q > 0.35 && q < 0.55; });

    /* white-hot pin core, 2px stepped */
    box(ctx, 0, 0, 8, 8, DARK.deep, e * 0.60);
    box(ctx, 0, 0, 6, 6, DARK.rose, e * 0.76);
    box(ctx, 0, 0, 4, 4, DARK.core, e * 0.85);
    box(ctx, 0, 0, 2, 2, '#ffffff', e * 0.85);

    /* 1-3 purple-red/black tongues rising (low: 1) */
    var tongues = low ? 1 : 1 + Math.floor(h0 * 3);
    if (tongues > 3) tongues = 3;
    var phase = u * TAU * 1.25;
    for (var t = 0; t < tongues; t++) {
      var th = hash3(actionId, i * 19 + 10 + t, c.source);
      var th2 = hash3(actionId, i * 19 + 20 + t, c.source);
      var ang = -PI * 0.5 + (t - (tongues - 1) * 0.5) * 0.38 + (th - 0.5) * 0.28;
      var baseLen = 6 + th2 * 8;
      if (low) baseLen *= 0.82;
      var len = baseLen * (0.94 + 0.06 * Math.sin(phase + th * TAU));
      var bx = (t - (tongues - 1) * 0.5) * 3 + (th - 0.5) * 2;
      darkTongue(ctx, bx, -2, ang, len, e, (th - 0.5) * 3.0);
    }
    info.tongues += tongues;

    /* 2-4 purple-white sparks (low: 2) */
    var sparks = low ? 2 : 2 + Math.floor(h1 * 3);
    if (sparks > MAX_SPARKS) sparks = MAX_SPARKS;
    var riseT = 0.30 + 0.70 * smooth(0.06, 0.86, u);
    for (var s = 0; s < sparks; s++) {
      var sh = hash3(actionId, i * 19 + 30 + s, c.source);
      var sh2 = hash3(actionId, i * 19 + 40 + s, c.source);
      var sx = (sh - 0.5) * 12 + Math.sin(phase * 0.8 + sh2 * TAU) * 1.5;
      var sy = -3 - (6 + 8 * sh2) * riseT * (low ? 0.8 : 1);
      var col = sh < 0.40 ? DARK.core : (sh < 0.75 ? DARK.pale : DARK.rose);
      dot(ctx, sx, sy, 2, col, e * (0.80 - 0.30 * smooth(0.80, 1, u)));
    }
    info.sparks += sparks;

    /* edge gold flecks: one 2px gold glint on every 4th contact at most; none in low */
    if (!low && (i & 3) === 3) {
      var gh = hash3(actionId, i * 19 + 60, c.source);
      dot(ctx, Math.cos(gh * TAU) * rr * 0.92, Math.sin(gh * TAU) * rr * 0.92, 2, DARK.gold, e * 0.72);
      info.gold = (info.gold || 0) + 1;
    }
  }

  /* ---------------------------------------------------------------- public entry */
  function draw(ctx, fx, u, low, state, env) {
    var info = {
      count: 0, low: !!low, tongues: 0, sparks: 0, notes: 0, gold: 0,
      hero: null, kind: null, fields: FIELDS, points: []
    };
    lastInfo = info;
    if (!ctx || !fx) return 0;
    u = +u; if (!isFinite(u)) u = 0; u = clamp(u, 0, 1);
    var defId = defIdOf(fx, state, env);
    info.hero = defId;
    info.kind = fx.kind;
    if (!enabledFor(defId, fx.kind)) return 0;
    var endFade = 1 - smooth(0.88, 1, u);
    if (endFade <= 0.002) return 0;
    var contacts = resolveContacts(fx, state, env, low);
    if (!contacts.length) return 0;

    var actionId = (fx.actionId == null ? 0 : fx.actionId) | 0;
    var life = (0.60 + 0.40 * smooth(0, 0.10, u)) * endFade;
    var dark = defId === 'jalter';

    ctx.save();
    try {
      for (var i = 0; i < contacts.length; i++) {
        var c = contacts[i];
        ctx.save();
        try {
          if (dark) drawDark(ctx, fx, c, i, u, low, life, actionId, info);
          else drawPositive(ctx, fx, c, i, u, low, life, actionId, info);
        } finally {
          ctx.restore();
        }
        info.points.push({
          x: Math.round(c.ox), y: Math.round(c.oy), d: Math.round(c.d * 100) / 100,
          r: c.r, kind: c.kind, source: c.source
        });
      }
    } finally {
      ctx.restore();
    }
    info.count = contacts.length;
    return contacts.length;
  }

  function last() {
    if (!lastInfo) return null;
    return {
      count: lastInfo.count, low: lastInfo.low, tongues: lastInfo.tongues, sparks: lastInfo.sparks,
      notes: lastInfo.notes, gold: lastInfo.gold, hero: lastInfo.hero, kind: lastInfo.kind,
      fields: lastInfo.fields.slice(), points: lastInfo.points.slice()
    };
  }

  var api = {
    version: 'allfx-fire-interaction-2',
    draw: draw,
    resolve: resolveContacts,
    last: last,
    enabledFor: enabledFor,
    hash3: hash3,
    LIMIT_NORMAL: LIMIT_NORMAL,
    LIMIT_LOW: LIMIT_LOW,
    MAX_TONGUES: MAX_TONGUES,
    MAX_SPARKS: MAX_SPARKS,
    PAL: PAL,
    DARK: DARK,
    OWN: OWN,
    FIELDS: FIELDS
  };
  A.fire = api;
  root.AllFXFire = api;
})(typeof window !== 'undefined' ? window : globalThis);
