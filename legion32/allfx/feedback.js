/* AllFXFeedback - pure render overlay for the whole game (v1).
 *
 * API (all read-only; never writes s / s.fx / s.party / s.enemies / s.log):
 *   AllFXFeedback.drawWorld(ctx, s, now, low, env)   // inside Art.render, world transform active
 *   AllFXFeedback.drawOverlay(ctx, s, now, low, env) // after Art.render, screen transform
 *   AllFXFeedback.configure({ ... })                 // toggles / caps, see cfg below
 *   AllFXFeedback.stats() / reset() / resetStats()
 *
 * What it draws:
 *   drawWorld   damage / heal / xp / block numbers, hit flash stars, hero + enemy status markers
 *   drawOverlay screen shake, visual hitstop (held frame), hurt edge ticks
 *
 * Data sources (all existing fields, nothing invented):
 *   s.log     kind 'hit'    {time,target,amount,skill,x,y,by}        enemy damage
 *             kind 'damage' {time,amount,uid,reason,x,y}               player damage
 *             kind 'block'  {time,by,actionId}                         shield block
 *   s.fx      kind 'heal'   {actionId,owner,start,amount}            healed amount (core.heal)
 *   s.stats.xp cumulative count -> positive delta per state           xp pickup
 *   e.hitAt / e.lastMeta.kind / e.r / e.type / e.hp / e.height / ...  hit flash + status
 *   m.*       fields read by collectHeroStatus() only (see table below)
 *
 * Discipline: no Math.random / Date / performance.now; deterministic hash(a,b);
 * no ctx.filter / shadowBlur; save/restore balanced; caps on every layer.
 * Presentation memory lives in module-local WeakMap(state) / counters only, is
 * never saved, and resets on time rewind (load / replay / seek).
 */
(function (root) {
  'use strict';

  var VERSION = 'allfx-feedback-1';
  var CATCHUP = 1.25;      /* seconds of log re-scanned on a fresh/state-less call */
  var MAX_LIFE = 1.06;     /* longest event display life */
  var SHAKE_SEC = 0.16;
  var STOP_SEC = 0.05;
  var STOP_COOLDOWN = 0.12;
  var SHAKE_COOLDOWN = 0.2;

  var cfg = {
    enabled: true,
    numbers: true,
    damage: true,
    heal: true,
    xp: true,
    status: true,
    hitFlash: true,
    hitStop: true,
    shake: true,
    hurtEdge: true,
    lowShake: false,
    lowHitStop: false,
    lowHurtEdge: false,
    tinyTicks: false,        /* draw burn/poison tick numbers below 1 damage */
    triggerRange: 620,       /* world px: hits farther than this from the leader never shake */
    caps: {
      events: 48,
      numbersNormal: 28,
      numbersLow: 14,
      hitStarsNormal: 12,
      hitStarsLow: 6,
      heroIconsNormal: 5,
      heroIconsLow: 4,
      enemyIconsNormal: 16,
      enemyIconsLow: 8
    },
    heavy: { enemy: 18, big: 30, huge: 60, boss: 10, player: 2, playerBig: 6, playerHuge: 12 },
    stopSec: STOP_SEC,
    stopCooldown: STOP_COOLDOWN,
    shakeSec: SHAKE_SEC,
    shakeCooldown: SHAKE_COOLDOWN
  };

  /* ------------------------------------------------------------------ */
  /* deterministic helpers                                               */
  /* ------------------------------------------------------------------ */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function hashStr(str) {
    var h = 2166136261 | 0;
    for (var i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return (h >>> 0) || 1;
  }

  /* ------------------------------------------------------------------ */
  /* pixel glyphs (3x5 @ cell px)                                        */
  /* ------------------------------------------------------------------ */
  var GLYPHS = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111',
    '3': '111001111001111', '4': '101101111001001', '5': '111100111001111',
    '6': '111100111101111', '7': '111001001010010', '8': '111101111101111',
    '9': '111101111001111', '-': '000000111000000', '+': '000010111010000',
    '.': '000000000000010'
  };
  var GLYPH_PTS = {};
  (function () {
    for (var k in GLYPHS) {
      if (!Object.prototype.hasOwnProperty.call(GLYPHS, k)) continue;
      var bits = GLYPHS[k], pts = [];
      for (var i = 0; i < 15; i++) if (bits.charAt(i) === '1') pts.push(i % 3, (i / 3) | 0);
      GLYPH_PTS[k] = pts;
    }
  })();

  function paintGlyphs(ctx, text, x0, y0, cell, color, alpha) {
    if (!(alpha > 0.004)) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < text.length; i++) {
      var pts = GLYPH_PTS[text.charAt(i)];
      if (!pts) continue;
      var gx = x0 + i * 4 * cell;
      for (var j = 0; j < pts.length; j += 2) {
        ctx.rect(gx + pts[j] * cell, y0 + pts[j + 1] * cell, cell, cell);
      }
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawNumberText(ctx, text, cx, topY, cell, color, alpha) {
    var w = (text.length * 4 - 1) * cell;
    var x0 = Math.round(cx - w * 0.5), y0 = Math.round(topY);
    paintGlyphs(ctx, text, x0 + cell, y0 + cell, cell, '#111c34', Math.min(1, alpha * 0.85));
    paintGlyphs(ctx, text, x0, y0, cell, color, alpha);
  }

  /* ------------------------------------------------------------------ */
  /* pixel status icons (7x7 @ cell px): k=dark, a=accent, w=white      */
  /* ------------------------------------------------------------------ */
  var ICON_ROWS = {
    flame: ['..a....', '..aa...', '.aaa...', '.aawa..', 'aawwaa.', 'aawwaa.', '.aaaa..'],
    bolt: ['....aa.', '...aa..', '..aa...', '.aaaa..', '...aa..', '..aa...', '.aa....'],
    shield: ['.kkkkk.', 'kwwwwwk', 'kwaaawk', 'kwaaawk', '.kwaak.', '..kak..', '...k...'],
    star: ['...w...', '..www..', 'wwaaaww', '.waaaw.', 'wwaaaww', '..www..', '...w...'],
    note: ['..aaa..', '..a.a..', '..a.a..', '..a.aa.', '..a..a.', '.aaa.a.', '.aaa.a.'],
    flag: ['aaaa...', 'aaaaa..', 'aaaaaa.', 'aaaaa..', 'aaaa...', 'a......', 'a......'],
    eye: ['..aaa..', '.a...a.', 'a..w..a', 'a.www.a', 'a..w..a', '.a...a.', '..aaa..'],
    cross: ['...a...', '...a...', 'aaaaaaa', 'aawwwaa', 'aaaaaaa', '...a...', '...a...'],
    heart: ['.aa.aa.', 'aawawaa', 'aaawaaa', '.aaaaa.', '..aaa..', '...a...', '.......'],
    diamond: ['...a...', '..aaa..', '.aawaa.', 'aawwwaa', '.aawaa.', '..aaa..', '...a...'],
    chain: ['aaa....', 'a.a....', 'a.aaaa.', '.a.a..a', '..a.a.a', '..a.a.a', '...aaa.'],
    crown: ['a..a..a', 'aa.a.aa', 'aaaaaaa', 'awwwwwa', 'aaaaaaa', '.aaaaa.', '.......'],
    swirl: ['..aaaa.', '.a....a', 'a..aa..', 'a.a....', 'a..aa..', '.a....a', '..aaaa.'],
    pause: ['.aa.aa.', '.aa.aa.', '.aa.aa.', '.aa.aa.', '.aa.aa.', '.aa.aa.', '.aa.aa.']
  };
  var ICON_PTS = {};
  (function () {
    for (var name in ICON_ROWS) {
      if (!Object.prototype.hasOwnProperty.call(ICON_ROWS, name)) continue;
      var rows = ICON_ROWS[name], def = { k: [], a: [], w: [] };
      for (var r = 0; r < 7; r++) {
        var row = rows[r];
        for (var c = 0; c < 7; c++) {
          var ch = row.charAt(c);
          if (ch === 'k' || ch === 'a' || ch === 'w') { def[ch].push(c, r); }
        }
      }
      ICON_PTS[name] = def;
    }
  })();
  var ICON_COLORS_EDGE = '#06101c';
  var ICON_COLORS_K = '#0f1d32';
  var ICON_COLORS_W = '#fef9ea';
  /* One 2px texel ring around each icon's occupied cells -> readable outline on any tile,
   * with every corner outside the silhouette left fully transparent (no backing plate). */
  var ICON_EDGE_PTS = {};
  (function () {
    var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (var name in ICON_PTS) {
      if (!Object.prototype.hasOwnProperty.call(ICON_PTS, name)) continue;
      var def = ICON_PTS[name], occupied = {}, edges = {}, parts = [def.k, def.a, def.w], p, j;
      for (p = 0; p < 3; p++) {
        for (j = 0; j < parts[p].length; j += 2) occupied[parts[p][j] + ',' + parts[p][j + 1]] = 1;
      }
      for (var key in occupied) {
        if (!Object.prototype.hasOwnProperty.call(occupied, key)) continue;
        var rc = key.split(','), c = +rc[0], r = +rc[1];
        for (var d = 0; d < 4; d++) {
          var nc = c + dirs[d][0], nr = r + dirs[d][1], nk = nc + ',' + nr;
          if (!occupied[nk]) edges[nk] = [nc, nr];
        }
      }
      var pts = [];
      for (var e in edges) {
        if (!Object.prototype.hasOwnProperty.call(edges, e)) continue;
        pts.push(edges[e][0], edges[e][1]);
      }
      ICON_EDGE_PTS[name] = pts;
    }
  })();

  function drawIcon(ctx, name, x, y, cell, color, alpha) {
    var def = ICON_PTS[name];
    if (!def) return;
    var x0 = Math.round(x), y0 = Math.round(y);
    var p, j, pts, edge = ICON_EDGE_PTS[name];
    if (edge && edge.length) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ICON_COLORS_EDGE;
      ctx.beginPath();
      for (j = 0; j < edge.length; j += 2) ctx.rect(x0 + edge[j] * cell, y0 + edge[j + 1] * cell, cell, cell);
      ctx.fill();
    }
    for (p = 0; p < 3; p++) {
      pts = def[p === 0 ? 'k' : p === 1 ? 'a' : 'w'];
      if (!pts || !pts.length) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p === 0 ? ICON_COLORS_K : p === 1 ? color : ICON_COLORS_W;
      ctx.beginPath();
      for (j = 0; j < pts.length; j += 2) ctx.rect(x0 + pts[j] * cell, y0 + pts[j + 1] * cell, cell, cell);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* one status slot: transparent 14x14 icon (18x18 with its texel outline) at (left, top),
   * plus a 14x2 time bar / count pips with a 1px dark rim at top+18. No backing plate. */
  function drawSlot(ctx, left, top, icon, color, rem, total, count, low) {
    var timed = rem > 0 && total > 0;
    drawIcon(ctx, icon, left, top, 2, color, 1);
    if (timed) {
      var w = Math.round(14 * clamp(rem / total, 0, 1));
      ctx.fillStyle = '#06101c';
      ctx.fillRect(left - 1, top + 17, 16, 4);
      ctx.fillStyle = '#24364b';
      ctx.fillRect(left, top + 18, 14, 2);
      if (w > 0) { ctx.fillStyle = color; ctx.fillRect(left, top + 18, w, 2); }
    } else if (count > 1) {
      var n = Math.min(count, 4), k;
      /* dark rims first so adjacent pips merge into one crisp rail */
      ctx.fillStyle = '#06101c';
      for (k = 0; k < n; k++) ctx.fillRect(left + k * 4 - 1, top + 17, 4, 4);
      ctx.fillStyle = color;
      for (k = 0; k < n; k++) ctx.fillRect(left + k * 4, top + 18, 2, 2);
    }
    void low;
  }

  /* ------------------------------------------------------------------ */
  /* kind colour table (damage numbers / hit star)                       */
  /* ------------------------------------------------------------------ */
  var KIND_COLOR = {
    light: '#fbe8b0', black: '#f98b9e', curse: '#ed97fa', curseBurst: '#ed97fa', curseLine: '#ed97fa',
    flame: '#f7af66', fire: '#f7af66', burn: '#f8be75', sweep: '#fceec8', note: '#faa5d6',
    concert: '#faa5d6', star: '#a6f1fa', rune: '#a6f1fa', chain: '#f0d8fd', gaze: '#dab2fb',
    wind: '#cef3ed', horse: '#f3f8fe', bloom: '#fcced9', pegasus: '#d6bafb', ward: '#beeefc',
    pulse: '#fdf3d8'
  };
  function damageColor(kind) {
    return (kind && KIND_COLOR[kind]) || '#fdf1d4';
  }
  var DOT_KINDS = { burn: 1, poison: 1 };

  /* ------------------------------------------------------------------ */
  /* module state (presentation only)                                    */
  /* ------------------------------------------------------------------ */
  var st = {
    frames: 0, world: 0, overlay: 0, numbers: 0, stars: 0, heroIcons: 0, enemyIcons: 0,
    shakes: 0, holds: 0, events: 0, evictions: 0, lowFrames: 0
  };
  var last = { numbers: 0, stars: 0, heroIcons: 0, enemyIcons: 0, shakes: 0, holds: 0 };
  function resetLast() {
    last.numbers = 0; last.stars = 0; last.heroIcons = 0; last.enemyIcons = 0;
    last.shakes = 0; last.holds = 0;
  }
  function resetWorldLast() {
    last.numbers = 0; last.stars = 0; last.heroIcons = 0; last.enemyIcons = 0;
  }
  function resetOverlayLast() {
    last.shakes = 0; last.holds = 0;
  }

  var records = typeof WeakMap === 'function' ? new WeakMap() : null;
  function recOf(s) {
    var rec = records.get(s);
    if (!rec) {
      rec = {
        events: [], prevXp: null, lastNow: -1,
        stopUntil: -1, stopAt: -1e9, stopKey: null, heldKey: null,
        shakeUntil: -1, shakeAt: -1e9, shakeKey: null, shakeAmp: 0, shakeSeed: 1,
        shakeUntil2: -1, shakeAmp2: 0, shakeSeed2: 1,
        buf: null, bctx: null, held: null, hctx: null
      };
      records.set(s, rec);
    }
    return rec;
  }

  function findEnemy(s, uid) {
    var a = s.enemies;
    if (!a || uid == null) return null;
    for (var i = 0; i < a.length; i++) if (a[i] && a[i].uid === uid) return a[i];
    return null;
  }
  function findParty(s, uid) {
    var a = s.party;
    if (!a || uid == null) return null;
    for (var i = 0; i < a.length; i++) if (a[i] && a[i].uid === uid) return a[i];
    return null;
  }
  function playerOf(s) { return s && s.party && s.party.length ? s.party[0] : null; }

  /* ------------------------------------------------------------------ */
  /* event harvest                                                       */
  /* ------------------------------------------------------------------ */
  function fmtAmount(v) {
    if (!(v > 0) || !isFinite(v)) return '';
    var n = v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
    if (n === 0) n = 0.1;
    if (n > 99999) n = 99999;
    return n % 1 === 0 ? String(n) : n.toFixed(1);
  }

  function pushEvent(rec, ev) {
    var evs = rec.events, i;
    for (i = 0; i < evs.length; i++) if (evs[i].key === ev.key) return;
    ev.seed = hashStr(ev.key);
    evs.push(ev);
    st.events++;
    var cap = cfg.caps.events;
    while (evs.length > cap) { evs.shift(); st.evictions++; }
  }

  function harvest(rec, s, now) {
    var evs = rec.events, i;
    /* rewind / load / seek: drop display memory, re-baseline xp */
    if (now < rec.lastNow - 0.0001) {
      evs.length = 0;
      rec.logTail=null;rec.prevXp = null;
      rec.stopUntil = -1; rec.stopKey = null; rec.heldKey = null; rec.stopAt = -1e9;
      rec.shakeUntil = -1; rec.shakeKey = null; rec.shakeAt = -1e9;
    }
    rec.lastNow = now;

    /* prune expired */
    var w = 0;
    for (i = 0; i < evs.length; i++) {
      var old = evs[i];
      if (old.t > now + 0.001) continue;
      if (now - old.t > old.life) continue;
      evs[w++] = old;
    }
    evs.length = w;

    // The world and overlay share a harvest. Avoid replaying a crowd's evicted hits.
    var from = now - CATCHUP;

    /* 1) damage / hurt / block from s.log (chronological forward scan of the tail) */
    var log = s.log;
    var lastLog=rec.logTail;
    if (log && log.length && lastLog!==log[log.length-1]) {
      rec.logTail=log[log.length-1];
      var start = log.length;
      for (i = log.length - 1; i >= 0; i--) {
        var le = log[i];
        if (!le || typeof le.time !== 'number') continue;
        if (le===lastLog || le.time < from) break;
        start = i;
      }
      var p0 = playerOf(s);
      for (i = start; i < log.length; i++) {
        var e = log[i];
        if (!e || typeof e.time !== 'number' || e.time > now + 0.001 || e.time < from) continue;
        if (e.kind === 'hit' && cfg.damage) {
          var amt = +e.amount;
          if (!(amt > 0) || !isFinite(amt)) continue;
          if (!cfg.tinyTicks && amt < 1 && DOT_KINDS[e.skill]) continue;
          var enemy = findEnemy(s, e.target);
          var big = !!(enemy && (enemy.boss || enemy.elite));
          var hv = cfg.heavy;
          var amp = amt >= hv.huge ? 3 : (amt >= hv.big || (big && amt >= hv.boss)) ? 2 : (amt >= hv.enemy ? 1 : 0);
          if (big && amt >= hv.boss && amp < 2) amp = 2;
          pushEvent(rec, {
            key: 'h|' + e.time + '|' + e.target + '|' + amt, t: e.time, type: 'dmg',
            text: fmtAmount(amt), color: damageColor(e.skill), uid: e.target,
            x: +e.x, y: +e.y, amt: amt, big: amt >= 25 || (big && amt >= 12) || amt >= 40,
            amp: window.Impact32 ? 0 : amp, stop: !window.Impact32 && amp >= 2, life: 0.66
          });
        } else if (e.kind === 'damage' && cfg.damage) {
          var damt = +e.amount;
          if (!(damt > 0) || !isFinite(damt)) continue;
          var hv2 = cfg.heavy;
          var pamp = damt >= hv2.playerHuge ? 3 : damt >= hv2.playerBig ? 2 : damt >= hv2.player ? 1 : 0;
          pushEvent(rec, {
            key: 'd|' + e.time + '|' + e.uid + '|' + damt, t: e.time, type: 'hurt',
            text: '-' + fmtAmount(damt), color: '#f88979', uid: p0 ? p0.uid : null,
            x: +e.x, y: +e.y, amt: damt, big: damt >= 10,
            amp: pamp, stop: damt >= hv2.playerBig, life: 0.95
          });
        } else if (e.kind === 'block' && cfg.damage) {
          pushEvent(rec, {
            key: 'b|' + e.time + '|' + (e.by == null ? 0 : e.by), t: e.time, type: 'block',
            text: '', color: '#b1ecfb', uid: p0 ? p0.uid : null, x: 0, y: 0, amt: 0,
            big: false, amp: 0, stop: false, life: 0.45
          });
        }
      }
    }

    /* 2) heal fx (core.heal creates kind 'heal' with the exact healed amount) */
    if (cfg.heal && s.fx && s.fx.length) {
      for (i = 0; i < s.fx.length; i++) {
        var o = s.fx[i];
        if (!o || o.kind !== 'heal' || !o.amount) continue;
        if (!(o.start <= now) || now - o.start > CATCHUP) continue;
        var ha = +o.amount;
        if (!(ha > 0)) continue;
        pushEvent(rec, {
          key: 'hl|' + o.actionId, t: o.start, type: 'heal', text: '+' + fmtAmount(ha),
          color: '#92f9c4', uid: o.owner == null ? (playerOf(s) || {}).uid : o.owner,
          x: +o.x, y: +o.y, amt: ha, big: false, amp: 0, stop: false, life: 0.95
        });
      }
    }

    /* 3) xp pickup: only cumulative s.stats.xp exists -> positive delta per frame */
    if (cfg.xp && s.stats && isNum(s.stats.xp)) {
      var xp = s.stats.xp;
      if (rec.prevXp == null || xp < rec.prevXp) rec.prevXp = xp;
      else if (xp > rec.prevXp + 1e-9) {
        var dxp = xp - rec.prevXp;
        rec.prevXp = xp;
        var pp = playerOf(s);
        pushEvent(rec, {
          key: 'xp|' + now + '|' + xp, t: now, type: 'xp', text: '+' + fmtAmount(dxp),
          color: '#9af3fa', uid: pp ? pp.uid : null, x: pp ? pp.x : 0, y: pp ? pp.y : 0,
          amt: dxp, big: false, amp: 0, stop: false, life: 0.85
        });
      }
    }
  }

  function visible(env, x, y, pad) {
    if (!env) return true;
    if (!isNum(env.camX + env.camY + env.vw + env.vh)) return true;
    return x > env.camX - pad && x < env.camX + env.vw + pad && y > env.camY - pad && y < env.camY + env.vh + pad;
  }

  /* ------------------------------------------------------------------ */
  /* floating numbers / block icon (world)                               */
  /* ------------------------------------------------------------------ */
  function drawNumbers(ctx, s, now, low, env, rec) {
    var evs = rec.events;
    var cap = low ? cfg.caps.numbersLow : cfg.caps.numbersNormal;
    var spots=[],shown=0;
    var n = 0;
    for (var i = evs.length - 1; i >= 0 && n < cap; i--) {
      var ev = evs[i];
      var age = now - ev.t;
      if (age < 0 || age >= ev.life) continue;
      var u = age / ev.life;
      var x = ev.x, y = ev.y;
      if (ev.uid != null) {
        if (ev.type === 'dmg') {
          var en = findEnemy(s, ev.uid);
          if (en) { x = en.x; y = en.y - (en.height || 0); }
          else { y = (isNum(y) ? y : 0) - 0; }
        } else {
          var pm = ev.type === 'heal' ? findParty(s, ev.uid) : null;
          if (!pm) pm = findParty(s, ev.uid) || playerOf(s);
          if (pm) { x = pm.x; y = pm.y; }
        }
      }
      if (!isNum(x + y)) continue;
      if (ev.type === 'dmg') y -= 36;
      else if (ev.type === 'hurt') y -= 66;
      else y -= 78;
      if (!visible(env, x, y, 160)) continue;
      var pop=ev.type==='dmg'?Math.min(1,age/.11):0;
      var rise = Math.round(6+22*u+(ev.type==='dmg'?15+15*pop*(2-pop):0));
      var drift = Math.round((hash(ev.seed, 3) - 0.5) * 14 * u);
      var px = Math.round(x + drift), py = Math.round(y - rise);
      var alpha = u < 0.68 ? 1 : clamp((1 - u) / 0.32, 0, 1);
      if (ev.type === 'block') {
        drawSlot(ctx, px - 7, py - 7, 'shield', '#b1ecfb', 0, 0, 0, low);
        n++; last.numbers++;
        continue;
      }
      var cell = (!low && ev.big && (ev.type === 'dmg' || ev.type === 'hurt')) ? 4 : 2;
      if(ev.type==='dmg'){
        if(shown>=(low?4:6) || age<.033 || spots.some(v=>Math.abs(px-v.x)<56 && Math.abs(py-v.y)<37))continue;
        if(ev.amt<1&&env?.impact)continue;
        if(age<.104 && shown<2)cell+=1;
        spots.push({x:px,y:py});shown++;
      }
      drawNumberText(ctx, ev.text, px, py, cell, ev.color, alpha);
      n++; last.numbers++;
    }
    st.numbers += last.numbers;
  }

  /* ------------------------------------------------------------------ */
  /* hit flash stars (world)                                             */
  /* ------------------------------------------------------------------ */
  function drawHitStar(ctx, x, y, age, color, low, seed) {
    var u = clamp(age / 0.14, 0, 1);
    var f = 1 - u;
    var L = Math.round((low ? 5 : 13) * (0.3 + 0.7 * f));
    x = Math.round(x); y = Math.round(y);
    ctx.globalAlpha = 1 - u * 0.8;
    /* white core cross, tapered by two blocks */
    ctx.fillStyle = '#fefbeb';
    ctx.fillRect(x - L, y - 1, 2 * L + 2, 2);
    ctx.fillRect(x - 1, y - L, 2, 2 * L + 2);
    ctx.fillRect(x - 2, y - 2, 5, 5);
    /* colour tips */
    ctx.fillStyle = color;
    ctx.fillRect(x - L - 2, y - 2, 3, 4);
    ctx.fillRect(x + L, y - 2, 3, 4);
    ctx.fillRect(x - 2, y - L - 2, 4, 3);
    ctx.fillRect(x - 2, y + L, 4, 3);
    if (!low) {
      /* four diagonal shards, deterministic direction from uid/seed */
      for (var k = 0; k < 4; k++) {
        var dxs = (k & 1) ? 1 : -1, dys = (k & 2) ? 1 : -1;
        var d = 6 + Math.round(8 * f);
        ctx.fillRect(x + dxs * d - 1, y + dys * d - 1, 3, 3);
      }
      /* two flying fragments */
      for (var q = 0; q < 2; q++) {
        var a = hash(seed, q + 5) * 6.2831853;
        var dd = 8 + 14 * u;
        ctx.fillRect(Math.round(x + Math.cos(a) * dd) - 1, Math.round(y + Math.sin(a) * dd) - 1, 2, 2);
      }
      /* corner flash brackets for the first 80 ms */
      if (age < 0.08) {
        var r = 15 + Math.round(8 * f), b = 7;
        ctx.globalAlpha = (1 - age / 0.08) * 0.9;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - r - b, y - r - 1, b, 2); ctx.fillRect(x - r - 1, y - r - b, 2, b);
        ctx.fillRect(x + r + 1, y - r - 1, b, 2); ctx.fillRect(x + r - 1, y - r - b, 2, b);
        ctx.fillRect(x - r - b, y + r - 1, b, 2); ctx.fillRect(x - r - 1, y + r - 1, 2, b);
        ctx.fillRect(x + r + 1, y + r - 1, b, 2); ctx.fillRect(x + r - 1, y + r - 1, 2, b);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawHitFlash(ctx, s, now, low, env, rec) {
    var cap = low ? cfg.caps.hitStarsLow : cfg.caps.hitStarsNormal;
    var n = 0, i;
    var party = s.party || [];
    for (i = 0; i < party.length && n < cap; i++) {
      var m = party[i];
      if (!m || !isNum(m.x + m.y) || !visible(env, m.x, m.y - 60, 120)) continue;
      var ha = now - (m.hitAt == null ? -9 : m.hitAt);
      if (ha >= 0 && ha < 0.14) {
        drawHitStar(ctx, m.x, m.y - 62, ha, '#fcd9ce', low, hashStr('ph' + m.uid));
        n++; last.stars++;
      }
      var sa = now - (m.shieldFlash == null ? -9 : m.shieldFlash);
      if (sa >= 0 && sa < 0.1) {
        drawSlot(ctx, Math.round(m.x - 7), Math.round(m.y - 70), 'shield', '#b1ecfb', 0, 0, 0, low);
        last.stars++;
      }
    }
    if(env?.impact){st.stars+=last.stars;return}
    var enemies = s.enemies || [];
    for (i = 0; i < enemies.length && n < cap; i++) {
      var e = enemies[i];
      if (!e || !(e.hitAt > 0) || !isNum(e.x + e.y)) continue;
      var age = now - e.hitAt;
      if (age < 0 || age >= 0.14) continue;
      if (!visible(env, e.x, e.y - 40, 120)) continue;
      var color = damageColor(e.lastMeta && e.lastMeta.kind);
      drawHitStar(ctx, e.x, e.y - (e.height || 0) - 28, age, color, low, e.uid | 0);
      n++; last.stars++;
    }
    st.stars += last.stars;
  }

  /* ------------------------------------------------------------------ */
  /* status markers                                                      */
  /* ------------------------------------------------------------------ */
  var SLOTS = [];
  (function () {
    for (var i = 0; i < 12; i++) SLOTS.push({ icon: 'star', color: '#fdf1d4', rem: 0, total: 0, count: 0 });
  })();
  var slotN = 0;
  function slot(icon, color, rem, total, count) {
    if (slotN >= SLOTS.length) return;
    var z = SLOTS[slotN++];
    z.icon = icon; z.color = color; z.rem = rem || 0; z.total = total || 0; z.count = count || 0;
  }

  /* Only fields that exist in live/heroes.js are read here. */
  function collectHeroStatus(m, now, want) {
    slotN = 0;
    if (m.shield > 0) slot('shield', '#b1ecfb', 0, 0, 0);
    if (m.invUntil > now) slot('star', '#cdf5fc', m.invUntil - now, 1.2, 0);
    var id = m.defId;
    if (id === 'artoria') {
      if (m.pride > now) slot('bolt', '#f8d679', m.pride - now, 6, 0);
      if (m.furnace > now) slot('flame', '#f9df95', m.furnace - now, 4, 0);
      if (m.path && m.path.end > now) slot('flag', '#c0effc', m.path.end - now, 8, 0);
    } else if (id === 'alter') {
      if (m.overload > now) slot('bolt', '#d697fa', m.overload - now, 6, 0);
      if (m.marks && m.marks.length) slot('diamond', '#b37cdc', 0, 0, m.marks.length);
    } else if (id === 'medusa') {
      if (m.unsealed) slot('eye', '#d7acfb', 0, 0, 0);
      if (m.gazes && m.gazes.length) slot('eye', '#fbe8b0', 0, 0, m.gazes.length);
    } else if (id === 'kiyohime') {
      if (m.fix) slot('flame', '#f7b367', 0, 0, 0);
      if (m.scales) slot('shield', '#f7b367', 0, 0, 0);
      if (m.snake > now) slot('bolt', '#f7a05e', m.snake - now, 2, 0);
    } else if (id === 'elizabeth') {
      if (m.show && m.show.end > now) {
        var z = m.show;
        slot('note', '#faa7d7', z.end - now, Math.max(0.1, z.end - (z.at == null ? now : z.at)), 0);
      }
      if (m.saved) slot('heart', '#fdd6e7', 0, 0, 0);
    } else if (id === 'jeanne') {
      if (m.prayUntil > now) slot('cross', '#fbe8af', m.prayUntil - now, 2.6, 0);
      if (m.flag && m.flag.end > now) slot('flag', '#fbe8af', m.flag.end - now, Math.max(0.2, m.flag.end - (m.flag.at == null ? now : m.flag.at)), 0);
      if (m.fixed && m.fixed.end > now) slot('flag', '#cdbefc', m.fixed.end - now, 4, 0);
      if (m.prayers) slot('star', '#f9e395', 0, 0, m.prayers);
      if (m.rearguard) slot('shield', '#a8e7fa', 0, 0, m.rearguard);
    } else if (id === 'castoria') {
      if (m.stars) slot('star', '#a8effa', 0, 0, m.stars);
      if (m.stash && m.stash.end > now) slot('diamond', '#acf2e5', m.stash.end - now, 0.64, 0);
      if (m.savedStar) slot('diamond', '#e6fcfe', 0, 0, 0);
    } else if (id === 'marie') {
      if (m.notes) slot('note', '#fbb8da', 0, 0, m.notes);
      if (m.savedNotes) slot('note', '#fcefc8', 0, 0, m.savedNotes);
      if (m.petals) slot('heart', '#fccade', 0, 0, 0);
      if (m.path && m.path.end > now) slot('flag', '#fccade', m.path.end - now, 2, 0);
    } else if (id === 'jalter') {
      if (m.overload > now) slot('bolt', '#e397fa', m.overload - now, 6, 0);
      if (m.blackGuard) slot('shield', '#bc83f8', 0, 0, 0);
      if (m.jmarks && m.jmarks.length) slot('chain', '#e0affb', 0, 0, m.jmarks.length);
    }
    if (slotN > want) slotN = want;
    return slotN;
  }

  /* Topmost pixel each hero can draw, in world px above the feet, from the read-only sprite
   * frame tables (CS.frames23 + corrected CS.frames26). Cached once per defId.
   * Current values: artoria 111, alter 113, castoria 133, elizabeth 120, jeanne 145,
   * kiyohime 113, marie 125, medusa 143, jalter 154. */
  var HERO_TOP_CACHE = {};
  function heroDrawnTop(id) {
    if (Object.prototype.hasOwnProperty.call(HERO_TOP_CACHE, id)) return HERO_TOP_CACHE[id];
    var top = 0, found = false;
    if (root.CS && id) {
      var tables = [root.CS.frames23 && root.CS.frames23[id], root.CS.frames26 && root.CS.frames26[id]];
      for (var t = 0; t < tables.length; t++) {
        var db = tables[t];
        if (!db) continue;
        for (var tag in db) {
          if (!Object.prototype.hasOwnProperty.call(db, tag)) continue;
          var frames = db[tag];
          if (!frames || !frames.length) continue;
          for (var i = 0; i < frames.length; i++) {
            var fr = frames[i];
            if (fr && isNum(fr[5])) { var y = fr[5]; if (y > top) { top = y; found = true; } }
          }
        }
      }
    }
    if (!found) top = 120;
    HERO_TOP_CACHE[id] = top;
    return top;
  }

  /* Lowest anchor that clears every drawn frame: slot bottom is origin+21, so top+29 leaves
   * 8 world px of air. Cap at the old fixed 176 so no hero's row moves upward; Jalter (top 154)
   * stays at 176 with 1 world px of air above her tallest frame, while Artoria drops from
   * 176 to 140 (36 px closer to the character). */
  function heroBuffLift(m) {
    return Math.min(176, Math.max(136, Math.round(heroDrawnTop(m && m.defId)) + 29));
  }

  function drawHeroStatus(ctx, s, now, low, env) {
    var party = s.party || [];
    var want = low ? cfg.caps.heroIconsLow : cfg.caps.heroIconsNormal;
    for (var p = 0; p < party.length; p++) {
      var m = party[p];
      if (!m || !isNum(m.x + m.y) || !visible(env, m.x, m.y - 150, 190)) continue;
      var n = collectHeroStatus(m, now, want);
      if (!n) continue;
      var SLOT_PITCH = 20;
      var x0 = Math.round(m.x - (n - 1) * (SLOT_PITCH / 2)) - 7;
      var top = Math.round(m.y - heroBuffLift(m));
      for (var i = 0; i < n; i++) {
        var z = SLOTS[i];
        drawSlot(ctx, x0 + i * SLOT_PITCH, top, z.icon, z.color, z.rem, z.total, z.count, low);
      }
      last.heroIcons += n;
    }
    st.heroIcons += last.heroIcons;
  }

  /* returns true and fills es* for one enemy marker (highest priority only) */
  var esIcon = '', esColor = '#fdf1d4', esRem = 0, esTotal = 0, esCount = 0;
  function eset(icon, color, rem, total, count) {
    esIcon = icon; esColor = color; esRem = rem || 0; esTotal = total || 0; esCount = count || 0;
    return true;
  }
  function enemyStatusFor(e, now) {
    if (e.state === 'absorb' && e.boss) return eset('swirl', '#d797fa', 0, 0, 0);
    if (e.empowered && e.boss) return eset('crown', '#f8a279', 0, 0, 0);
    if (e.vulnerableUntil > now) {
      var vt = e.vulnerableUntil - (isNum(e.exposedAt) ? e.exposedAt : e.vulnerableUntil - 1.15);
      return eset('cross', '#9afae3', e.vulnerableUntil - now, Math.max(0.2, vt), 0);
    }
    if (e.stunUntil > now) return eset('star', '#f9e395', e.stunUntil - now, 1.2, 0);
    if (e.holdUntil > now) return eset('pause', '#fadaa9', e.holdUntil - now, 1, 0);
    if (e.bindUntil > now) return eset('chain', '#a8cbfa', e.bindUntil - now, 0.7, 0);
    if (e.obsessionUntil > now) return eset('flame', '#f7a05e', 0, 0, 0);
    if (e.scorch > now) return eset('flame', (e.heat || 0) >= 10 ? '#f7cf6a' : '#f6a057', 0, 0, 0);
    if (e.frailUntil > now) return eset('cross', '#fa9797', e.frailUntil - now, 4, 0);
    if (e.weakUntil > now) return eset('bolt', '#cbc5bb', e.weakUntil - now, 2, 0);
    if (e.slowUntil > now) return eset('diamond', '#a8ddfa', e.slowUntil - now, 1, 0);
    if ((e.heat || 0) >= 4) return eset('flame', '#f7b367', 0, 0, Math.min(4, e.heat));
    return false;
  }

  var selE = [], selD = [];
  (function () { for (var i = 0; i < 32; i++) { selE.push(null); selD.push(0); } })();

  function drawEnemyStatus(ctx, s, now, low, env) {
    var enemies = s.enemies;
    if (!enemies || !enemies.length) return;
    var cap = Math.min(32, low ? cfg.caps.enemyIconsLow : cfg.caps.enemyIconsNormal);
    var p0 = playerOf(s);
    var mx = p0 ? p0.x : 0, my = p0 ? p0.y : 0;
    var cnt = 0, i, o;
    for (i = 0; i < enemies.length; i++) {
      o = enemies[i];
      if (!o || o.hp <= 0) continue;
      if (!enemyStatusFor(o, now)) continue;
      if (!isNum(o.x + o.y)) continue;
      if (!visible(env, o.x, o.y - 140, 190)) continue;
      var dx = o.x - mx, dy = o.y - my, d2 = dx * dx + dy * dy;
      var pos;
      if (cnt < cap) {
        pos = cnt;
        while (pos > 0 && selD[pos - 1] > d2) { selE[pos] = selE[pos - 1]; selD[pos] = selD[pos - 1]; pos--; }
        selE[pos] = o; selD[pos] = d2; cnt++;
      } else if (d2 < selD[cap - 1]) {
        pos = cap - 1;
        while (pos > 0 && selD[pos - 1] > d2) { selE[pos] = selE[pos - 1]; selD[pos] = selD[pos - 1]; pos--; }
        selE[pos] = o; selD[pos] = d2;
      }
    }
    for (i = 0; i < cnt; i++) {
      o = selE[i];
      if (!enemyStatusFor(o, now)) continue;
      var h = o.boss ? 155 : o.elite ? 125 : 83;
      var top = Math.round(o.y - (o.height || 0) - h - 62);
      drawSlot(ctx, Math.round(o.x) - 7, top, esIcon, esColor, esRem, esTotal, esCount, low);
      last.enemyIcons++;
    }
    st.enemyIcons += last.enemyIcons;
  }

  /* ------------------------------------------------------------------ */
  /* world entry                                                         */
  /* ------------------------------------------------------------------ */
  function drawWorld(ctx, s, now, low, env) {
    if (!ctx || !s || !cfg.enabled) return;
    if (!isNum(now)) now = +s.time;
    if (!isNum(now)) return;
    var lw = !!low;
    var rec = recOf(s);
    harvest(rec, s, now);
    resetWorldLast();
    st.world++;
    ctx.save();
    try {
      if (cfg.hitFlash) drawHitFlash(ctx, s, now, lw, env, rec);
      if (cfg.status) { drawHeroStatus(ctx, s, now, lw, env); drawEnemyStatus(ctx, s, now, lw, env); }
      if (cfg.numbers) drawNumbers(ctx, s, now, lw, env, rec);
    } finally { ctx.restore(); }
    if (lw) st.lowFrames++;
  }

  /* ------------------------------------------------------------------ */
  /* screen overlay: shake / visual hitstop / hurt edge                  */
  /* ------------------------------------------------------------------ */
  function ensureBuf(rec, w, h) {
    if (typeof document === 'undefined' || !document.createElement) return false;
    try {
      if (!rec.buf) { rec.buf = document.createElement('canvas'); rec.bctx = rec.buf.getContext('2d'); }
      if (!rec.held) { rec.held = document.createElement('canvas'); rec.hctx = rec.held.getContext('2d'); }
    } catch (err) { return false; }
    if (!rec.bctx || !rec.hctx) return false;
    fitBuffer(rec.buf, rec.bctx, w, h);
    fitBuffer(rec.held, rec.hctx, w, h);
    return true;
  }

  /* Resize + wipe an offscreen buffer only when its dimensions change. Per-frame copies keep
   * their own clearRect before drawing, so an unchanged held frame is never erased here. */
  function fitBuffer(canvas, bctx, w, h) {
    var changed = canvas.width !== w || canvas.height !== h;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (changed) {
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.globalAlpha = 1;
      bctx.globalCompositeOperation = 'source-over';
      bctx.clearRect(0, 0, w, h);
    }
  }

  function latestTrigger(rec, now, keyName, minAmp, s) {
    var evs = rec.events, best = null;
    var p0 = s && s.party && s.party.length ? s.party[0] : null;
    var range = cfg.triggerRange;
    for (var i = 0; i < evs.length; i++) {
      var ev = evs[i];
      if (!(ev[keyName] >= minAmp)) continue;
      var age = now - ev.t;
      if (age < 0 || age > 0.05) continue;
      /* off-screen hits do not shake the camera; player hurt always counts */
      if (ev.type !== 'hurt' && p0 && isNum(ev.x + ev.y + p0.x + p0.y) && range > 0) {
        var dx = ev.x - p0.x, dy = ev.y - p0.y;
        if (dx * dx + dy * dy > range * range) continue;
      }
      if (!best || ev.t >= best.t) best = ev;
    }
    return best;
  }

  function drawHurtEdge(ctx, s, now, low, rec, w, h) {
    if (!(cfg.hurtEdge && (!low || cfg.lowHurtEdge))) return;
    var evs = rec.events, hit = null;
    for (var i = 0; i < evs.length; i++) {
      var ev = evs[i];
      if (ev.type !== 'hurt') continue;
      var age = now - ev.t;
      if (age >= 0 && age < 0.2 && (!hit || ev.t > hit.t)) hit = ev;
    }
    if (!hit) return;
    var a = (1 - (now - hit.t) / 0.2) * 0.32;
    if (!(a > 0.01)) return;
    var t = Math.max(2, Math.round(w * 0.004));
    var L = Math.round(h * 0.09);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#f76a5e';
    ctx.fillRect(0, 0, t + L, t); ctx.fillRect(w - t - L, 0, t + L, t);
    ctx.fillRect(0, h - t, t + L, t); ctx.fillRect(w - t - L, h - t, t + L, t);
    ctx.fillRect(0, 0, t, t + L); ctx.fillRect(w - t, 0, t, t + L);
    ctx.fillRect(0, h - t - L, t, t + L); ctx.fillRect(w - t, h - t - L, t, t + L);
    ctx.restore();
  }

  function drawOverlay(ctx, s, now, low, env) {
    if (!ctx || !s || !cfg.enabled) return;
    if (!isNum(now)) now = +s.time;
    if (!isNum(now)) return;
    var lw = !!low;
    var rec = recOf(s);
    harvest(rec, s, now);
    resetOverlayLast();
    st.overlay++;
    if (!(cfg.hitStop || cfg.shake || cfg.hurtEdge)) return;

    var canvas = ctx.canvas;
    if (!canvas || !(canvas.width > 0) || !(canvas.height > 0)) return;  /* fake ctx / headless */
    var w = canvas.width, h = canvas.height;
    var allowStop = cfg.hitStop && (!lw || cfg.lowHitStop);
    var allowShake = cfg.shake && (!lw || cfg.lowShake);

    /* trigger visual hitstop on a fresh heavy event, with cooldown */
    if (allowStop) {
      var stv = latestTrigger(rec, now, 'stop', true, s);
      if (stv && stv.key !== rec.stopKey) {
        if (now - rec.stopAt >= cfg.stopCooldown) {
          rec.stopKey = stv.key; rec.stopAt = now; rec.stopUntil = now + cfg.stopSec;
          rec.heldKey = null;
        }
      }
    }
    var frozen = allowStop && now < rec.stopUntil && rec.stopKey !== null;
    if (frozen && rec.heldKey === rec.stopKey) {
      if (!ensureBuf(rec, w, h)) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(rec.held, 0, 0);
      ctx.restore();
      last.holds++; st.holds++;
      return;
    }

    /* trigger shake with cooldown, then draw the decaying offset */
    var shook = false;
    if (allowShake) {
      var sh = latestTrigger(rec, now, 'amp', 1, s);
      if (sh && sh.key !== rec.shakeKey) {
        if (now - rec.shakeAt >= cfg.shakeCooldown) {
          rec.shakeKey = sh.key; rec.shakeAt = now; rec.shakeUntil = now + cfg.shakeSec;
          rec.shakeAmp = sh.amp; rec.shakeSeed = sh.seed;
        }
      }
      if (rec.shakeUntil > now && rec.shakeAmp >= 1) {
        var f = (rec.shakeUntil - now) / cfg.shakeSec;
        var amp = Math.max(1, Math.round(rec.shakeAmp * f));
        var tick = Math.floor(now * 60);
        var dx = Math.round((hash(tick, rec.shakeSeed) * 2 - 1) * amp);
        var dy = Math.round((hash(tick + 7919, rec.shakeSeed + 17) * 2 - 1) * amp);
        if (dx === 0 && dy === 0) dy = amp;
        if (ensureBuf(rec, w, h)) {
          var bc = rec.bctx;
          bc.setTransform(1, 0, 0, 1, 0, 0);
          bc.globalAlpha = 1; bc.globalCompositeOperation = 'source-over'; bc.imageSmoothingEnabled = false;
          bc.clearRect(0, 0, w, h);
          bc.drawImage(canvas, 0, 0);
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, w, h);
          /* cover margin = 2*amp so the shift never reveals empty edges */
          ctx.drawImage(rec.buf, 0, 0, w, h, -2 * amp + dx, -2 * amp + dy, w + 4 * amp, h + 4 * amp);
          ctx.restore();
          last.shakes++; st.shakes++;
          shook = true;
        }
      }
    }

    drawHurtEdge(ctx, s, now, lw, rec, w, h);

    /* first frame of a freeze: keep the post-shake frame for the next ticks */
    if (frozen && rec.heldKey !== rec.stopKey && ensureBuf(rec, w, h)) {
      var hc = rec.hctx;
      hc.setTransform(1, 0, 0, 1, 0, 0);
      hc.globalAlpha = 1; hc.globalCompositeOperation = 'source-over'; hc.imageSmoothingEnabled = false;
      hc.clearRect(0, 0, w, h);
      hc.drawImage(canvas, 0, 0);
      rec.heldKey = rec.stopKey;
    }
    void shook;
  }

  /* ------------------------------------------------------------------ */
  /* config / stats                                                      */
  /* ------------------------------------------------------------------ */
  var BOOL_KEYS = ['enabled', 'numbers', 'damage', 'heal', 'xp', 'status', 'hitFlash',
    'hitStop', 'shake', 'hurtEdge', 'lowShake', 'lowHitStop', 'lowHurtEdge', 'tinyTicks'];

  function configure(opts) {
    if (!opts) return api;
    var i, k;
    for (i = 0; i < BOOL_KEYS.length; i++) {
      k = BOOL_KEYS[i];
      if (opts[k] != null) cfg[k] = !!opts[k];
    }
    if (opts.caps) for (k in opts.caps) if (Object.prototype.hasOwnProperty.call(cfg.caps, k)) cfg.caps[k] = opts.caps[k] | 0;
    if (opts.heavy) for (k in opts.heavy) if (Object.prototype.hasOwnProperty.call(cfg.heavy, k)) cfg.heavy[k] = +opts.heavy[k];
    if (opts.stopSec != null) cfg.stopSec = +opts.stopSec;
    if (opts.stopCooldown != null) cfg.stopCooldown = +opts.stopCooldown;
    if (opts.shakeSec != null) cfg.shakeSec = +opts.shakeSec;
    if (opts.shakeCooldown != null) cfg.shakeCooldown = +opts.shakeCooldown;
    if (opts.triggerRange != null) cfg.triggerRange = +opts.triggerRange;
    return api;
  }

  function reset(state) {
    if (state && records) records.delete(state);
    else if (typeof WeakMap === 'function') records = new WeakMap();
  }

  function resetStats() {
    for (var k in st) if (Object.prototype.hasOwnProperty.call(st, k)) st[k] = 0;
    resetLast();
  }

  function stats() {
    var o = {}, k;
    for (k in st) if (Object.prototype.hasOwnProperty.call(st, k)) o[k] = st[k];
    o.last = {};
    for (k in last) if (Object.prototype.hasOwnProperty.call(last, k)) o.last[k] = last[k];
    o.version = VERSION;
    return o;
  }

  function config() {
    var o = {}, k;
    for (k in cfg) if (Object.prototype.hasOwnProperty.call(cfg, k)) o[k] = cfg[k];
    o.caps = {};
    for (k in cfg.caps) o.caps[k] = cfg.caps[k];
    o.heavy = {};
    for (k in cfg.heavy) o.heavy[k] = cfg.heavy[k];
    return o;
  }

  var api = {
    version: VERSION,
    drawWorld: drawWorld,
    drawOverlay: drawOverlay,
    configure: configure,
    config: config,
    stats: stats,
    resetStats: resetStats,
    reset: reset,
    hash: hash,
    hashStr: hashStr
  };

  /* optional boot opt-out: ?feedback=0 or localStorage orleans32_feedback_mode='off' */
  try {
    if (typeof location !== 'undefined' && location && location.search) {
      var q = new URLSearchParams(location.search);
      if (q.get('feedback') === '0') cfg.enabled = false;
    }
    if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('orleans32_feedback_mode') === 'off') cfg.enabled = false;
  } catch (e) { /* file:// / sandboxed storage: keep enabled */ }

  root.AllFXFeedback = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
