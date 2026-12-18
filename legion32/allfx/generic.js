/* AllFX generic lane — ownerless world/core feedback upgrades (pure render).
 * Load after allfx/core.js. Browser and Node (module.exports).
 * Routes: heal / echo / repel / ascend / rescue / guard / crack / steam.
 * Ownerless kinds (echo, rescue, steam, crack, guard) are claimed by AllFX.claim() when lanes.generic===true.
 * Party-owned generics (heal, repel, ascend) are claimed through the same route when lanes.generic===true
 * and CFG.heroOwned is true (default); otherwise stock draws them. All routes honour lanes.generic.
 * Geometry (unchanged from L):
 *   heal/echo/crack/steam: all paint inside radius (steam clipped); fan: n/a.
 *   repel/rescue/guard-ring: stroke stays inside radius.
 *   guard-line: along fx.x,y -> fx.x2,y2; stroke <= width+1; head stays <= endpoint.
 *   ascend: horizontal <= 0.72*radius, pillar height = min(260, 150*(1-0.4u)*(radius/74)).
 * No Math.random / Date / performance.now; fx/state are read-only; ctx save/restore balanced; no filter/shadowBlur.
 * v2: redrawn with layered 2px pixel motifs; source radii, ownership, timing and fades unchanged.
 */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, PI = Math.PI;
  var CFG = { enabled: true, requireLane: true, heroOwned: true };
  var KINDS = { heal: 1, echo: 1, repel: 1, ascend: 1, rescue: 1, guard: 1, crack: 1, steam: 1 };
  var OWNED = { heal: 1, repel: 1, ascend: 1 };
  var SHAPES = {
    heal: ['circle'], echo: ['circle'], repel: ['ring'], ascend: ['circle', 'ring'],
    rescue: ['ring'], guard: ['line', 'ring'], crack: ['circle'], steam: ['circle']
  };
  var PAL = {
    heal: ['#145841', '#38a073', '#9af2c7', '#f5fef9'],
    echo: ['#1a4468', '#4b80b9', '#9ad1fa', '#ffffff'],
    repel: ['#1a4368', '#4b80b9', '#a5d9fa', '#ffffff'],
    ascend: ['#4d2f0e', '#ae7d2c', '#f9d287', '#fefdf1'],
    rescue: ['#126559', '#28937e', '#81eac6', '#ecfef6'],
    rescueGold: ['#5c410e', '#b58329', '#f8d582', '#fefaea'],
    guard: ['#1f466a', '#467aa3', '#9ad1f4', '#f3fbfe'],
    guardWarn: ['#69330f', '#a66226', '#eeaf61', '#fdf1df'],
    crack: ['#3c2b1b', '#b8a580', '#d3c4a0', '#fdf6df'],
    steam: ['#3d5f6d', '#739aa4', '#cde6ed', '#ffffff']
  };
  var installedFX = null;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.4); }
  function frac(x) { return x - Math.floor(x); }
  function snap(v) { return Math.round(v / 2) * 2; }
  /* Same mix as art30c.js hash(a,b). */
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function colStr(v) { return typeof v === 'string' ? v.toLowerCase() : ''; }
  function laneReady() {
    if (!CFG.enabled) return false;
    if (!CFG.requireLane) return true;
    var fx = root.AllFX;
    if (!fx || typeof fx.config !== 'function') return false;
    var cfg = fx.config();
    return !!(cfg && cfg.lanes && cfg.lanes.generic === true);
  }
  function palFor(kind, fx) {
    var col = colStr(fx && fx.color);
    if (kind === 'rescue' && col === '#f8d582') return PAL.rescueGold;
    if (kind === 'guard' && col === '#eeaf61') return PAL.guardWarn;
    if (kind === 'crack' && col) return [PAL.crack[0], col, PAL.crack[2], PAL.crack[3]];
    if (kind === 'steam' && col) return [PAL.steam[0], PAL.steam[1], col, PAL.steam[3]];
    return PAL[kind] || PAL.echo;
  }

  /* ---------- crisp primitives (2px grid) ---------- */
  function bx(c, x, y, w, h, col, a) {
    c.globalAlpha = clamp(a == null ? 1 : a, 0, 1); c.fillStyle = col;
    c.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  function line(c, x1, y1, x2, y2, col, lw, a) {
    c.globalAlpha = clamp(a == null ? 1 : a, 0, 1); c.strokeStyle = col; c.lineWidth = lw;
    c.lineCap = 'butt'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function poly(c, pts, col, lw, a, fill) {
    c.globalAlpha = clamp(a == null ? 1 : a, 0, 1);
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    if (fill) { c.fillStyle = col; c.fill(); }
    else { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.stroke(); }
  }
  function arc(c, r, a0, a1, col, lw, a) {
    if (!(r > 0)) return;
    c.globalAlpha = clamp(a == null ? 1 : a, 0, 1); c.strokeStyle = col; c.lineWidth = lw;
    c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke();
  }
  function arcAt(c, x, y, r, a0, a1, col, lw, a) {
    if (!(r > 0)) return;
    c.globalAlpha = clamp(a == null ? 1 : a, 0, 1); c.strokeStyle = col; c.lineWidth = lw;
    c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke();
  }
  function brokenArc(c, r, col, lw, a, segs, gapFrac, phase) {
    if (!(r > 0) || !(segs > 0)) return;
    var step = TAU / segs, span = step * (1 - (gapFrac || 0));
    for (var i = 0; i < segs; i++) arc(c, r, (phase || 0) + i * step, (phase || 0) + i * step + span, col, lw, a);
  }
  function polar(ang, r) { return [Math.cos(ang) * r, Math.sin(ang) * r]; }
  function starPx(c, x, y, r, col, core, a) {
    a = clamp(a == null ? 1 : a, 0, 1);
    c.globalAlpha = a; c.fillStyle = col;
    c.fillRect(Math.round((x - r) / 2) * 2, Math.round((y - 1) / 2) * 2, Math.max(2, Math.round((2 * r + 1) / 2) * 2), 2);
    c.fillRect(Math.round((x - 1) / 2) * 2, Math.round((y - r) / 2) * 2, 2, Math.max(2, Math.round((2 * r + 1) / 2) * 2));
    if (core) { c.fillStyle = core; c.fillRect(Math.round(x / 2) * 2 - 2, Math.round(y / 2) * 2 - 2, 4, 4); }
  }
  function diaPx(c, x, y, rx, ry, col, lw, a, fill) {
    poly(c, [x, y - ry, x + rx, y, x, y + ry, x - rx, y], col, lw, a, !!fill);
  }
  /* Tapered crescent arc, thick white-hot head, thin tail. */
  function taperedArc(c, r, a0, sweep, wHead, deep, edge, core, alpha, coreFrac) {
    var n = 9, i, ox = [], oy = [], ix = [], iy = [], pts = [];
    if (!(r > 0)) return;
    for (i = 0; i <= n; i++) {
      var s = i / n, a = a0 + sweep * s, w = Math.max(2, wHead * Math.pow(1 - s, 0.8) + 1.5);
      var po = polar(a, r + w * 0.5), pi = polar(a, r - w * 0.5);
      ox.push(po[0]); oy.push(po[1]); ix.push(pi[0]); iy.push(pi[1]);
    }
    for (i = 0; i <= n; i++) pts.push(ox[i], oy[i]);
    for (i = n; i >= 0; i--) pts.push(ix[i], iy[i]);
    poly(c, pts, deep, 2, alpha * 0.72, true);
    poly(c, pts, edge, 2, alpha * 0.9, false);
    if (core) {
      var m = 5, cp = [], s1 = coreFrac == null ? 0.46 : coreFrac, cox = [], coy = [], cix = [], ciy = [];
      for (i = 0; i <= m; i++) {
        var ss = s1 * i / m, aa = a0 + sweep * ss, ww = Math.max(2, wHead * Math.pow(1 - ss, 0.8) * 0.42);
        var p1 = polar(aa, r + ww * 0.5), p2 = polar(aa, r - ww * 0.5);
        cox.push(p1[0]); coy.push(p1[1]); cix.push(p2[0]); ciy.push(p2[1]);
      }
      for (i = 0; i <= m; i++) cp.push(cox[i], coy[i]);
      for (i = m; i >= 0; i--) cp.push(cix[i], ciy[i]);
      poly(c, cp, core, 2, alpha, true);
    }
    var hp = polar(a0, r);
    starPx(c, hp[0], hp[1], Math.max(4, Math.min(10, wHead * 0.55)), core || edge, core || edge, alpha * 0.9);
  }
  function leafPx(c, x, y, ang, len, wid, deep, mid, hi, core, a) {
    c.save(); c.translate(x, y); c.rotate(ang);
    var pts = [0, 0, len * 0.34, -wid, len * 0.72, -wid * 0.62, len, 0, len * 0.72, wid * 0.62, len * 0.34, wid];
    poly(c, pts, deep, 4, a * 0.62, true);
    poly(c, pts, mid, 2, a * 0.88, false);
    line(c, 1, 0, len * 0.86, 0, hi, 2, a * 0.78);
    line(c, len * 0.34, -wid * 0.5, len * 0.52, 0, deep, 2, a * 0.5);
    if (core) bx(c, len * 0.22, -1, 3, 2, core, a * 0.9);
    c.restore();
  }
  function flameTongue(c, ang, r0, r1, half, sway, phase, now, deep, mid, edge, core, alpha, coreStart) {
    function band(scale, rs, fillCol, strokeCol, lw, a) {
      var n = 8, lx = [], ly = [], rx = [], ry = [], i, pts = [];
      for (i = 0; i <= n; i++) {
        var s = i / n, rr = rs + (r1 - rs) * s;
        var aa = ang + sway * Math.pow(s, 1.15) + Math.sin(s * PI * 1.7 + phase + (now || 0) * 3.1) * 0.02 * s;
        var ha = half * scale * Math.pow(1 - s, 0.60) + 0.003;
        var p1 = polar(aa - ha, rr), p2 = polar(aa + ha, rr);
        lx.push(p1[0]); ly.push(p1[1]); rx.push(p2[0]); ry.push(p2[1]);
      }
      for (i = 0; i <= n; i++) pts.push(lx[i], ly[i]);
      for (i = n; i >= 0; i--) pts.push(rx[i], ry[i]);
      poly(c, pts, fillCol, lw, a, true);
      if (strokeCol) poly(c, pts, strokeCol, lw, a, false);
    }
    band(1.0, r0, deep, deep, 4, alpha * 0.84);
    band(0.70, r0 + (r1 - r0) * 0.015, mid, edge, 2, alpha * 0.95);
    if (core) band(0.30, r0 + (r1 - r0) * (coreStart == null ? 0.38 : coreStart), core, null, 0, Math.min(1, alpha * 1.06));
    var tip = polar(ang + sway + Math.sin(PI * 1.7 + phase + (now || 0) * 3.1) * 0.02, r1);
    starPx(c, tip[0], tip[1], Math.max(4, Math.min(8, half * 30 + 3)), core || edge, core || edge, alpha * 0.85);
  }
  function spiralRibbon(c, r0, r1, a0, turn, deep, edge, core, alpha, coreFrom, phase) {
    var n = 18, i;
    function stroke(w, col, a, fromS) {
      c.globalAlpha = clamp(a, 0, 1); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'miter';
      c.beginPath();
      for (i = 0; i <= n; i++) {
        var s = fromS + (1 - fromS) * i / n, rr = r0 + (r1 - r0) * s;
        var aa = a0 + turn * s + Math.sin(s * PI * 1.8 + phase) * 0.10, p = polar(aa, rr);
        if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]);
      }
      c.stroke();
    }
    stroke(6, deep, alpha * 0.62, 0);
    stroke(3, edge, alpha * 0.86, 0);
    if (core) stroke(2, core, alpha * 0.82, coreFrom == null ? 0.46 : coreFrom);
  }
  function endFade(u) { return 1 - smooth(0.84, 1, u); }

  /* ---------- heal: open leaf wreath + layered green cross + rising motes (r46) ---------- */
  function drawHeal(c, o, u, low) {
    var pal = PAL.heal, r = Math.max(10, num(o.radius) ? o.radius : 46), s = r / 46;
    var fade = 1 - smooth(0.84, 1, u);
    if (fade <= 0.002) return;
    var grow = easeOut(Math.min(1, u / 0.55)), seed = (o.actionId | 0) || 1, i;
    c.save(); c.translate(snap(o.x), snap(o.y));
    /* open wreath: leaves on an arc with a top gap, asymmetric sizes and tilt */
    var n = low ? 3 : 7, a0 = -PI / 2 + 0.58, span = TAU - 1.16, rad = r * (0.74 + 0.05 * grow);
    for (i = 0; i < n; i++) {
      var la = a0 + span * (i + 0.5) / n;
      var lx = Math.cos(la) * rad, ly = Math.sin(la) * rad;
      var llen = (low ? 13 : 12.5) * s * (i % 2 ? 0.86 : 1);
      leafPx(c, lx, ly, la + PI / 2 + (i % 2 ? 0.42 : -0.34), llen, 5.2 * s, pal[0], pal[1], pal[2], pal[3], fade * (0.72 + 0.22 * grow));
      if (!low) {
        var stem = polar(la, rad + 7 * s);
        line(c, lx, ly, stem[0], stem[1], pal[1], 2, 0.6 * fade);
      }
    }
    /* two unequal shoulder crescents instead of a full circle */
    taperedArc(c, r * 0.86, 0.50, 0.98, 9 * s, pal[0], pal[1], null, 0.80 * fade, 0.45);
    taperedArc(c, r * 0.81, PI - 0.34, -1.04, 9 * s, pal[0], pal[1], pal[2], 0.72 * fade, 0.45);
    /* rising layered cross: green silhouette + leaf serifs + white core */
    var cy = r * 0.25 - r * 0.54 * grow, vh = 15 * s, aw = 14 * s;
    bx(c, -6 * s, cy - vh, 12 * s, vh * 2, pal[0], 0.84 * fade);
    bx(c, -4 * s, cy - vh + 2 * s, 8 * s, vh * 2 - 2 * s, pal[1], 0.93 * fade);
    bx(c, -1.2 * s, cy - vh + 4 * s, 2.4 * s, vh * 2 - 5 * s, pal[3], 0.97 * fade);
    bx(c, -aw, cy - 5 * s, aw * 2, 10 * s, pal[0], 0.84 * fade);
    bx(c, -aw + 2.5 * s, cy - 3 * s, aw * 2 - 5 * s, 6 * s, pal[1], 0.93 * fade);
    bx(c, -aw + 5 * s, cy - 1 * s, aw * 2 - 10 * s, 2 * s, pal[3], 0.97 * fade);
    leafPx(c, -aw - 5 * s, cy, PI * 1.05, 9 * s, 4 * s, pal[0], pal[1], pal[2], pal[3], 0.88 * fade);
    leafPx(c, aw + 5 * s, cy, -0.05, 9 * s, 4 * s, pal[0], pal[1], pal[2], pal[3], 0.88 * fade);
    leafPx(c, 0, cy - vh - 3 * s, -PI / 2, 8 * s, 4 * s, pal[0], pal[1], pal[2], pal[3], 0.9 * fade);
    leafPx(c, -5 * s, cy + vh - 3 * s, 0.85, 9 * s, 4 * s, pal[0], pal[1], pal[2], pal[3], 0.82 * fade);
    leafPx(c, 5 * s, cy + vh - 3 * s, PI - 0.85, 9 * s, 4 * s, pal[0], pal[1], pal[2], pal[3], 0.82 * fade);
    diaPx(c, 0, cy - vh - 13 * s, 4 * s, 6 * s, pal[0], 4, 0.76 * fade, true);
    diaPx(c, 0, cy - vh - 13 * s, 3 * s, 5 * s, pal[2], 2, 0.94 * fade, false);
    bx(c, -1, cy - vh - 14 * s, 3, 3, pal[3], 0.95 * fade);
    starPx(c, 0, cy, 8 * s, pal[2], pal[3], 0.94 * fade);
    starPx(c, 0, cy, 4 * s, pal[3], pal[3], 0.96 * fade);
    /* rising motes, clipped to the healing radius */
    var motes = low ? 2 : 8;
    for (i = 0; i < motes; i++) {
      var ph = frac(u * 1.1 + hash(i + 5, seed) + i * 0.17);
      var mx = (hash(i + 1, seed) - 0.5) * r * 1.30;
      var my = r * 0.48 - r * 1.18 * ph;
      if (Math.hypot(mx, my) > r * 0.90) continue;
      var ms = i % 3 === 0 ? 4 : 2;
      bx(c, mx - ms / 2, my - ms / 2, ms, ms, i % 2 ? pal[2] : pal[3], 0.64 * fade * (1 - ph * 0.5));
      if (i % 3 === 0) { bx(c, mx - 3, my - 1, 7, 2, pal[2], 0.64 * fade * (1 - ph * 0.5)); bx(c, mx - 1, my - 3, 2, 7, pal[2], 0.64 * fade * (1 - ph * 0.5)); }
    }
    if (!low) {
      for (i = 0; i < 4; i++) {
        var sa = i * TAU / 4 + 0.65, sp = polar(sa, r * 0.64);
        starPx(c, sp[0], sp[1], 3, pal[3], pal[3], 0.52 * fade);
      }
    }
    c.restore();
  }

  /* ---------- echo: two lagging crescent wavefronts + clock sigil (r105) ---------- */
  function drawEcho(c, o, u, low) {
    var pal = PAL.echo, r = Math.max(14, num(o.radius) ? o.radius : 105), s = r / 105;
    var fade = 1 - smooth(0.80, 1, u);
    if (fade <= 0.002) return;
    var p = easeOut(Math.min(1, u / 0.68)), seed = (o.actionId | 0) || 1, dir = (seed & 1) ? 1 : -1, i;
    c.save(); c.translate(snap(o.x), snap(o.y));
    var rr = r * (0.14 + 0.64 * p), a0 = seed * 0.61 + p * 0.42 * dir, sweep = 1.48 * dir;
    /* fading blocks behind the head, echo of the previous frames */
    var blocks = low ? 2 : 7;
    for (i = 0; i < blocks; i++) {
      var fa = (i + 1) / (blocks + 1), ba = a0 - dir * (0.12 + fa * 1.55), br = rr + Math.sin(i * 1.3 + seed) * 2;
      var bp = polar(ba, br);
      var bs = Math.max(2, (low ? 4 : 6) * s * (1 - fa * 0.6));
      bx(c, bp[0] - bs / 2, bp[1] - bs / 2, bs, bs, i % 2 ? pal[2] : pal[1], 0.62 * fade * (1 - fa * 0.55));
      if (i % 2 === 0) bx(c, bp[0] + 4, bp[1] - 1, 3, 2, pal[3], 0.46 * fade);
    }
    /* lagging crescents, each with a distinct radius, sweep and width */
    taperedArc(c, rr * 0.86, a0 + dir * 0.34, sweep * 0.70, 16 * s, pal[0], pal[2], pal[1], 0.76 * fade, 0.44);
    taperedArc(c, rr, a0, sweep, 22 * s, pal[0], pal[1], pal[3], 0.96 * fade, 0.46);
    if (!low) taperedArc(c, rr * 1.02, a0 + dir * 0.74, sweep * 0.48, 12 * s, pal[0], pal[2], null, 0.58 * fade, 0.44);
    /* hourglass / echo sigil with an afterimage diamond */
    diaPx(c, -13 * s * dir, 9 * s, 12 * s, 19 * s, pal[0], 4, 0.5 * fade, true);
    diaPx(c, 0, 0, 14 * s, 22 * s, pal[0], 5, 0.86 * fade, true);
    diaPx(c, 0, 0, 10 * s, 17 * s, pal[1], 3, 0.9 * fade, false);
    diaPx(c, 0, 0, 4 * s, 8 * s, pal[3], 2, 0.95 * fade, true);
    line(c, 0, -7 * s, 0, 3 * s, pal[3], 2, 0.92 * fade);
    line(c, 0, 0, 6 * s, 3 * s, pal[2], 2, 0.86 * fade);
    line(c, 0, 4 * s, -5 * s, 7 * s, pal[2], 2, 0.7 * fade);
    starPx(c, 0, -17 * s, 4 * s, pal[3], pal[3], 0.9 * fade);
    /* four rotating after-ticks, low keeps two */
    var ticks = low ? 2 : 4;
    for (i = 0; i < ticks; i++) {
      var ta = seed * 0.31 + i * TAU / ticks + u * 0.45 * dir, tp = polar(ta, r * (0.66 + (i % 2) * 0.08));
      diaPx(c, tp[0], tp[1], 4 * s, 7 * s, pal[0], 4, 0.7 * fade, true);
      diaPx(c, tp[0], tp[1], 2 * s, 5 * s, i % 2 ? pal[2] : pal[3], 2, 0.86 * fade, false);
    }
    c.restore();
  }

  /* ---------- repel: asymmetric blow-out waves + push chevrons + air shards (r120/145/235) ---------- */
  function drawRepel(c, o, u, low) {
    var pal = PAL.repel, r = Math.max(16, num(o.radius) ? o.radius : 100), s = clamp(r / 120, 0.65, 1.65);
    var fade = 1 - smooth(0.68, 1, u);
    if (fade <= 0.002) return;
    var p = u < 0.55 ? easeOut(u / 0.55) : 1, rr = r * (0.30 + 0.60 * p);
    var seed = (o.actionId | 0) || 1, a0 = seed * 0.29, i;
    c.save(); c.translate(snap(o.x), snap(o.y));
    /* three waves of different radius / span / weight */
    taperedArc(c, rr, a0, 1.58, 22 * s, pal[0], pal[1], pal[3], 0.95 * fade, 0.45);
    taperedArc(c, rr * 0.91, a0 + 1.92, 1.02, 17 * s, pal[0], pal[2], pal[3], 0.86 * fade, 0.44);
    if (!low) taperedArc(c, rr * 0.82, a0 + 3.76, 0.66, 12 * s, pal[0], pal[1], null, 0.72 * fade, 0.44);
    /* wave tail blocks */
    var blocks = low ? 2 : 5;
    for (i = 0; i < blocks; i++) {
      var ba = a0 - 0.18 - i * 0.23, br = rr * (0.97 - i * 0.012), bp = polar(ba, br);
      var bs = Math.max(2, 5 * s * (1 - i * 0.13));
      bx(c, bp[0] - bs / 2, bp[1] - bs / 2, bs, bs, i % 2 ? pal[2] : pal[1], 0.54 * fade * (1 - i * 0.13));
    }
    /* outward crest chevrons */
    var chev = low ? 2 : 5;
    for (i = 0; i < chev; i++) {
      var ca = i * TAU / chev + 0.25 + p * 0.08, r1 = rr * (0.66 + (i % 2) * 0.08) + 2 * s, r2 = r1 + r * 0.15;
      if (r2 > r * 0.88) r2 = r * 0.88;
      var o1 = polar(ca, r1), tip = polar(ca, r2), o2 = polar(ca + 0.16, r1), perp = polar(ca + PI / 2, 4 * s);
      poly(c, [o1[0] + perp[0], o1[1] + perp[1], tip[0], tip[1], o1[0] - perp[0], o1[1] - perp[1], o2[0], o2[1]], pal[0], 5, 0.54 * fade, true);
      poly(c, [o1[0] + perp[0] * 0.7, o1[1] + perp[1] * 0.7, tip[0], tip[1], o1[0] - perp[0] * 0.7, o1[1] - perp[1] * 0.7], i % 2 ? pal[2] : pal[3], 2, 0.84 * fade, false);
      bx(c, tip[0] - 1, tip[1] - 1, 3, 3, pal[3], 0.86 * fade);
    }
    /* air speed shards */
    var sh = low ? 2 : 8;
    for (i = 0; i < sh; i++) {
      var sa = hash(i + 15, seed) * TAU, r1s = r * (0.50 + 0.30 * hash(i + 19, seed)), r2s = r1s + r * 0.10;
      var p1s = polar(sa, r1s), p2s = polar(sa, Math.min(r * 0.90, r2s));
      line(c, p1s[0], p1s[1], p2s[0], p2s[1], pal[0], 4, 0.5 * fade);
      line(c, p1s[0], p1s[1], p2s[0], p2s[1], i % 2 ? pal[2] : pal[3], 2, 0.74 * fade);
      bx(c, p2s[0] - 1, p2s[1] - 1, 3, 3, pal[3], 0.84 * fade);
    }
    /* centre crest, no filled disc over the hero's foot marker */
    starPx(c, 0, 0, 10 * s, pal[2], pal[3], 0.9 * fade);
    diaPx(c, 0, 0, 6 * s, 10 * s, pal[0], 4, 0.78 * fade, true);
    diaPx(c, 0, 0, 3 * s, 6 * s, pal[3], 2, 0.95 * fade, true);
    bx(c, -1, 1, 3, 3, pal[3], 0.9 * fade);
    c.restore();
  }

  /* ---------- ascend: stepped gold pillar + leaf seal + crown star (r74, H150) ---------- */
  function drawAscend(c, o, u, low) {
    var pal = PAL.ascend, r = Math.max(18, num(o.radius) ? o.radius : 74), s = r / 74;
    var H = Math.min(260, 150 * s * (1 - 0.4 * u)), fade = 1 - smooth(0.86, 1, u);
    if (fade <= 0.002) return;
    var seed = (o.actionId | 0) || 1, grow = easeOut(Math.min(1, u / 0.22)), i;
    c.save(); c.translate(snap(o.x), snap(o.y));
    /* ground seal: leaf plumes + two unequal arcs + 4 rune diamonds, horizontal <= .62r */
    taperedArc(c, r * 0.56, 0.48, 0.98, 9 * s, pal[0], pal[1], pal[3], 0.84 * fade, 0.45);
    if (!low) taperedArc(c, r * 0.56, PI - 0.28, -0.98, 9 * s, pal[0], pal[1], pal[2], 0.76 * fade, 0.45);
    var leaves = low ? 2 : 4;
    for (i = 0; i < leaves; i++) {
      var la = -PI / 2 + i * PI / 2 + (i % 2 ? 0.28 : -0.28);
      var lp = polar(la, r * 0.44);
      leafPx(c, lp[0], lp[1], la, 10 * s, 4.4 * s, pal[0], pal[1], pal[2], pal[3], 0.88 * fade);
      if (!low) {
        var rp = polar(la + PI / 4, r * 0.48);
        diaPx(c, rp[0], rp[1], 4 * s, 6 * s, pal[0], 4, 0.74 * fade, true);
        diaPx(c, rp[0], rp[1], 2 * s, 4 * s, pal[3], 2, 0.9 * fade, false);
      }
    }
    /* stepped base slabs */
    bx(c, -18 * s, -2 * s, 36 * s, 5 * s, pal[0], 0.78 * fade);
    bx(c, -14 * s, -7 * s, 28 * s, 5 * s, pal[1], 0.82 * fade);
    bx(c, -10 * s, -11 * s, 20 * s, 4 * s, pal[2], 0.86 * fade);
    /* segmented pillar: 7 stair slices, not one flat bar */
    var slices = 7;
    for (i = 0; i < slices; i++) {
      var f0 = i / slices, f1 = (i + 1) / slices, y0 = -H + H * f0, y1 = -H + H * f1;
      var wOut = (10 + 14 * (1 - f0)) * s, wMid = wOut * 0.55, wCore = (low ? 2 : 4) * s;
      var a = fade * (0.68 + 0.32 * grow) * (0.86 + 0.14 * (i % 2));
      bx(c, -wOut / 2, y0 + 1, wOut, y1 - y0, pal[0], a * 0.78);
      bx(c, -wMid / 2, y0 + 2, wMid, y1 - y0 - 2, pal[1], a * 0.86);
      bx(c, -wCore / 2, y0 + 3, wCore, y1 - y0 - 3, pal[3], Math.min(1, a * 1.12));
      /* shadow notch on alternating segments */
      if (i % 2 === 1) bx(c, -wOut / 2, y1 - 2, wOut, 2, pal[0], a * 0.72);
      /* stair shoulders */
      if (i < slices - 1) {
        bx(c, -wOut / 2 - 2, y1 - 2, 3, 3, pal[2], a * 0.82);
        bx(c, wOut / 2 - 1, y1 - 2, 3, 3, pal[2], a * 0.82);
      }
    }
    /* 2px rune notches along the shaft, brighter near the top */
    if (!low) {
      for (i = 0; i < 4; i++) {
        var ry = -H * (0.20 + 0.19 * i), rx0 = (i % 2 ? -1 : 1) * (3 + 1.2 * i) * s;
        bx(c, rx0, ry, 5 * s, 2 * s, pal[2], 0.72 * fade);
        bx(c, rx0 + (i % 2 ? 5 : -2) * s, ry - 2, 2 * s, 6 * s, pal[3], 0.74 * fade);
      }
    }
    /* horizontal gold bands / breaks */
    var bands = low ? 2 : 4;
    for (i = 0; i < bands; i++) {
      var by = -H * (0.18 + 0.22 * i), bw = (10 + 14 * (1 + by / Math.max(1, H))) * s;
      bx(c, -bw / 2 - 1, by, bw + 2, 2, pal[2], 0.86 * fade);
      bx(c, -bw / 4, by + 2, Math.max(2, bw / 5), 2, pal[3], 0.64 * fade);
    }
    /* spiraling light ribbons (low: one) */
    var ribbons = low ? 1 : 2;
    for (var rb = 0; rb < ribbons; rb++) {
      c.beginPath();
      for (i = 0; i <= 10; i++) {
        var t = i / 10, yy = -H * (0.06 + 0.86 * t);
        var xx = Math.sin(t * PI * (ribbons === 1 ? 2 : 3) + rb * PI + u * 1.4) * r * (0.20 + 0.08 * t);
        if (i === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
      }
      c.globalAlpha = 0.5 * fade; c.strokeStyle = pal[0]; c.lineWidth = 5; c.stroke();
      c.globalAlpha = 0.84 * fade; c.strokeStyle = rb ? pal[2] : pal[3]; c.lineWidth = 2; c.stroke();
    }
    /* crown head: 3-point crown + white star, sits above the pillar top */
    var hy = -H - 4 * s;
    poly(c, [-12 * s, hy + 7 * s, -12 * s, hy - 3 * s, -6 * s, hy + 1 * s, 0, hy - 11 * s, 6 * s, hy + 1 * s, 12 * s, hy - 3 * s, 12 * s, hy + 7 * s], pal[0], 5, 0.84 * fade, true);
    poly(c, [-9 * s, hy + 5 * s, -9 * s, hy - 1 * s, -4 * s, hy + 2 * s, 0, hy - 6 * s, 4 * s, hy + 2 * s, 9 * s, hy - 1 * s, 9 * s, hy + 5 * s], pal[2], 2, 0.94 * fade, false);
    diaPx(c, 0, hy, 4 * s, 6 * s, pal[3], 2, 0.96 * fade, true);
    starPx(c, 0, hy - 3 * s, 8 * s, pal[2], pal[3], 0.94 * fade);
    /* rising motes and tiny diamonds */
    var motes = low ? 2 : 8;
    for (i = 0; i < motes; i++) {
      var ph = frac(u * 1.2 + hash(i + 5, seed) + i * 0.15), mx = (hash(i + 1, seed) - 0.5) * r * 0.86, my = -H * (0.08 + 0.82 * ph);
      if (Math.abs(mx) > r * 0.56) continue;
      bx(c, mx - 1, my - 2, 2, 4, i % 2 ? pal[3] : pal[2], 0.66 * fade * (1 - ph * 0.55));
      if (i % 3 === 0) bx(c, mx - 3, my - 1, 6, 2, pal[2], 0.58 * fade * (1 - ph * 0.55));
    }
    for (i = 0; i < (low ? 1 : 4); i++) {
      var sa = i * 1.2 + 0.5, sp = polar(sa, r * 0.50), sy = -H * (0.20 + 0.2 * i);
      diaPx(c, sp[0], sy, 3 * s, 5 * s, pal[0], 3, 0.66 * fade, true);
      diaPx(c, sp[0], sy, 2 * s, 3 * s, pal[2], 2, 0.84 * fade, false);
    }
    c.restore();
  }

  /* ---------- rescue: camp arrival flag / teal hand-off lantern (r59 / r80) ---------- */
  function drawRescue(c, o, u, low) {
    var col = colStr(o.color), gold = col === '#f8d582', pal = palFor('rescue', o);
    var r = Math.max(16, num(o.radius) ? o.radius : 68), s = Math.min(1.15, r / 68);
    var fade = 1 - smooth(0.80, 1, u);
    if (fade <= 0.002) return;
    var p = easeOut(Math.min(1, u / 0.58)), rr = r * (0.58 + 0.31 * p), seed = (o.actionId | 0) || 1, i;
    c.save(); c.translate(snap(o.x), snap(o.y));
    /* two unequal ground crescents, low keeps one */
    taperedArc(c, rr, 0.52, 1.16, 10 * s, pal[0], pal[1], pal[3], 0.86 * fade, 0.45);
    if (!low) taperedArc(c, rr * 0.92, PI + 0.22, -0.92, 9 * s, pal[0], pal[1], null, 0.74 * fade, 0.45);
    if (gold) {
      /* arrival pennant: pole, layered swallow-tail cloth, tassels, finial star */
      var px0 = -11 * s, top = -35 * s, bot = 24 * s;
      line(c, px0, top, px0, bot, pal[0], 6, 0.8 * fade);
      line(c, px0 + 1, top + 2, px0 + 1, bot - 2, pal[2], 2, 0.94 * fade);
      line(c, px0 - 1, top + 4, px0 - 1, bot * 0.35, pal[3], 2, 0.8 * fade);
      var bx0 = px0 + 2 * s, ty = top + 3 * s;
      var cloth = [bx0, ty, bx0 + 30 * s, ty + 9 * s, bx0 + 19 * s, ty + 16 * s, bx0 + 33 * s, ty + 25 * s, bx0 + 21 * s, ty + 29 * s, bx0 + 2 * s, ty + 31 * s];
      poly(c, cloth, pal[0], 5, 0.86 * fade, true);
      poly(c, cloth, pal[1], 2.4, 0.92 * fade, false);
      poly(c, [bx0 + 3 * s, ty + 5 * s, bx0 + 25 * s, ty + 11 * s, bx0 + 15 * s, ty + 16 * s, bx0 + 26 * s, ty + 22 * s, bx0 + 16 * s, ty + 24 * s, bx0 + 3 * s, ty + 26 * s], pal[2], 2, 0.86 * fade, false);
      line(c, bx0 + 4 * s, ty + 6 * s, bx0 + 25 * s, ty + 12 * s, pal[3], 2, 0.8 * fade);
      line(c, bx0 + 8 * s, ty + 12 * s, bx0 + 8 * s, ty + 26 * s, pal[0], 3, 0.56 * fade);
      line(c, bx0 + 14 * s, ty + 15 * s, bx0 + 22 * s, ty + 22 * s, pal[0], 2, 0.54 * fade);
      diaPx(c, bx0 + 12 * s, ty + 16 * s, 4 * s, 6 * s, pal[0], 3, 0.72 * fade, true);
      diaPx(c, bx0 + 12 * s, ty + 16 * s, 2.5 * s, 4 * s, pal[3], 2, 0.92 * fade, true);
      /* tassels at the pole foot */
      line(c, px0 - 2 * s, bot - 2 * s, px0 - 9 * s, bot + 8 * s, pal[1], 3, 0.72 * fade);
      line(c, px0 + 2 * s, bot - 2 * s, px0 + 8 * s, bot + 7 * s, pal[2], 2, 0.78 * fade);
      diaPx(c, px0 - 10 * s, bot + 9 * s, 3 * s, 5 * s, pal[3], 2, 0.86 * fade, true);
      diaPx(c, px0 + 9 * s, bot + 8 * s, 3 * s, 5 * s, pal[3], 2, 0.86 * fade, true);
      starPx(c, px0, top - 5 * s, 7 * s, pal[2], pal[3], 0.94 * fade);
      /* arrival diamonds at diagonal points */
      for (i = 0; i < (low ? 2 : 4); i++) {
        var da = PI / 4 + i * PI / 2 + 0.1, dp = polar(da, rr * 0.98);
        diaPx(c, dp[0], dp[1], 4 * s, 6 * s, pal[0], 4, 0.74 * fade, true);
        diaPx(c, dp[0], dp[1], 2 * s, 4 * s, pal[3], 2, 0.9 * fade, false);
      }
      for (i = 0; i < (low ? 1 : 6); i++) {
        var ma = hash(i + 21, seed) * TAU, mp = polar(ma, r * (0.30 + 0.46 * hash(i + 23, seed)));
        var ph = frac(u * 1.1 + hash(i + 25, seed));
        bx(c, mp[0], mp[1] - 10 * s * ph, 3 * s, 5 * s, i % 2 ? pal[3] : pal[2], 0.62 * fade * (1 - ph * 0.5));
      }
    } else {
      /* teal safe hand-off: brackets + lantern diamond + double chevron */
      var bs = 30 * s;
      /* left open hand bracket */
      poly(c, [-16 * s, 9 * s, -21 * s, 2 * s, -19 * s, -8 * s, -11 * s, -15 * s, -2 * s, -16 * s], pal[0], 6, 0.56 * fade, true);
      poly(c, [-16 * s, 7 * s, -19 * s, 1 * s, -17 * s, -7 * s, -10 * s, -13 * s, -2 * s, -14 * s], pal[2], 2, 0.9 * fade, false);
      poly(c, [16 * s, -9 * s, 21 * s, -2 * s, 19 * s, 8 * s, 11 * s, 15 * s, 2 * s, 16 * s], pal[0], 6, 0.56 * fade, true);
      poly(c, [16 * s, -7 * s, 19 * s, -1 * s, 17 * s, 7 * s, 10 * s, 13 * s, 2 * s, 14 * s], pal[2], 2, 0.9 * fade, false);
      /* fingers / clasp tips */
      for (i = 0; i < 3; i++) {
        var fy = -9 * s + i * 8 * s;
        line(c, -20 * s, fy, -27 * s, fy + 2 * s, pal[0], 4, 0.6 * fade);
        line(c, -20 * s, fy, -26 * s, fy + 2 * s, pal[3], 2, 0.84 * fade);
        line(c, 20 * s, fy, 27 * s, fy - 2 * s, pal[0], 4, 0.6 * fade);
        line(c, 20 * s, fy, 26 * s, fy - 2 * s, pal[3], 2, 0.84 * fade);
      }
      /* central beacon-lantern: nested diamonds + white core + cross star */
      diaPx(c, 0, 0, 15 * s, 23 * s, pal[0], 6, 0.86 * fade, true);
      diaPx(c, 0, 0, 13 * s, 21 * s, pal[1], 3, 0.92 * fade, false);
      diaPx(c, 0, 0, 8 * s, 14 * s, pal[2], 2, 0.9 * fade, false);
      diaPx(c, 0, 0, 4 * s, 8 * s, pal[3], 2, 0.96 * fade, true);
      starPx(c, 0, 0, 6 * s, pal[3], pal[3], 0.96 * fade);
      line(c, 0, -23 * s, 0, -29 * s, pal[0], 4, 0.68 * fade);
      line(c, 0, -23 * s, 0, -28 * s, pal[2], 2, 0.84 * fade);
      starPx(c, 0, -31 * s, 5 * s, pal[2], pal[3], 0.9 * fade);
      line(c, -10 * s, 0, -18 * s, 0, pal[2], 2, 0.82 * fade);
      line(c, 10 * s, 0, 18 * s, 0, pal[2], 2, 0.82 * fade);
      /* hand-off chevrons right/left */
      poly(c, [25 * s, -6 * s, 32 * s, 0, 25 * s, 6 * s], pal[0], 4, 0.56 * fade, false);
      poly(c, [25 * s, -5 * s, 31 * s, 0, 25 * s, 5 * s], pal[3], 2, 0.86 * fade, false);
      poly(c, [-25 * s, -6 * s, -32 * s, 0, -25 * s, 6 * s], pal[0], 4, 0.56 * fade, false);
      poly(c, [-25 * s, -5 * s, -31 * s, 0, -25 * s, 5 * s], pal[2], 2, 0.84 * fade, false);
      for (i = 0; i < (low ? 1 : 4); i++) {
        var ta = i * TAU / 4 + 0.45, tp = polar(ta, rr * 0.97);
        diaPx(c, tp[0], tp[1], 4 * s, 6 * s, pal[0], 4, 0.7 * fade, true);
        diaPx(c, tp[0], tp[1], 2 * s, 4 * s, i % 2 ? pal[3] : pal[1], 2, 0.88 * fade, false);
      }
      for (i = 0; i < (low ? 1 : 5); i++) {
        var ma2 = hash(i + 31, seed) * TAU, mp2 = polar(ma2, r * (0.34 + 0.48 * hash(i + 33, seed)));
        var ph2 = frac(u * 1.1 + hash(i + 35, seed));
        bx(c, mp2[0], mp2[1] - 8 * s * ph2, 3 * s, 3 * s, i % 2 ? pal[3] : pal[2], 0.58 * fade * (1 - ph2 * 0.5));
      }
    }
    c.restore();
  }

  /* ---------- guard: thin blue tether (soldier -> target) ---------- */
  function drawGuardLine(c, o, u, low) {
    var pal = PAL.guard, x = +o.x, y = +o.y, x2 = +o.x2, y2 = +o.y2;
    if (!num(x + y + x2 + y2)) return false;
    var dx = x2 - x, dy = y2 - y, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 4)) return false;
    var fade = 1 - smooth(0.86, 1, u), h = clamp(u / 0.72, 0, 1) * L;
    var seed = (o.actionId | 0) || 1, s = clamp(L / 110, 0.85, 1.5), i;
    c.save(); c.translate(snap(x), snap(y)); c.rotate(Math.atan2(dy, dx));
    /* continuous deep rail */
    line(c, 0, 0, L, 0, pal[0], 3, 0.52 * fade);
    if (h > 1) line(c, 0, 0, h, 0, pal[0], 2, 0.74 * fade);
    /* braided pale thread up to the moving head */
    var segs = Math.max(1, Math.ceil(h / 14));
    for (i = 0; i < segs; i++) {
      var s0 = i * h / segs, s1 = Math.min(h, s0 + 11);
      line(c, s0, i % 2 ? -2 : 2, s1, i % 2 ? -2 : 2, pal[2], 2, (i % 2 ? 0.5 : 0.72) * fade);
      line(c, s0 + 1, 0, s1 - 1, 0, pal[1], 2, 0.56 * fade);
    }
    /* white-hot leading segment, capped at the endpoint */
    var from = Math.max(0, h - Math.min(48, L * 0.34));
    line(c, from, 0, h, 0, pal[3], 2, 0.94 * fade);
    /* spear head: never past the target endpoint (h+4 <= L) */
    var tipX = Math.min(L, h + 4);
    poly(c, [tipX, 0, Math.max(0, h - 4), -5, Math.max(0, h - 1), 0, Math.max(0, h - 4), 5], pal[0], 4, 0.7 * fade, true);
    poly(c, [tipX, 0, Math.max(0, h - 4), -4, Math.max(0, h - 2), 0, Math.max(0, h - 4), 4], pal[3], 2, 0.92 * fade, true);
    bx(c, h - 2, -2, 4, 4, pal[3], 0.96 * fade);
    /* small shield emblems riding behind the head, low keeps one */
    var shields = low ? 1 : 3;
    for (i = 0; i < shields; i++) {
      var px = h - 24 - i * 34 * s;
      if (px < 8 || px > h - 10) continue;
      diaPx(c, px, 0, 5 * s, 8 * s, pal[0], 4, 0.62 * fade, true);
      diaPx(c, px, 0, 3.5 * s, 6 * s, pal[2], 2, 0.86 * fade, false);
      line(c, px - 2 * s, 0, px + 2 * s, 0, pal[3], 2, 0.92 * fade);
      line(c, px, -3 * s, px, 3 * s, pal[3], 2, 0.8 * fade);
    }
    /* endpoint plus markers */
    var ep = smooth(0.75, 1, h / L);
    plusMark(c, 0, 0, 5, pal[0], pal[3], 0.65 * fade);
    if (ep > 0.02) plusMark(c, L, 0, 6 * s, pal[0], pal[3], 0.84 * fade * ep);
    /* seed spark at the tail, deterministic */
    if (!low) bx(c, 6 + (seed % 13), -1, 3, 2, pal[3], 0.58 * fade * (0.5 + 0.5 * u));
    c.restore();
    return true;
  }
  function plusMark(c, x, y, r, deep, core, a) {
    line(c, x - r, y, x + r, y, deep, 5, a * 0.64);
    line(c, x, y - r, x, y + r, deep, 5, a * 0.64);
    line(c, x - r + 1, y, x + r - 1, y, core, 2, a);
    line(c, x, y - r + 1, x, y + r - 1, core, 2, a);
    bx(c, x - 1, y - 1, 3, 3, core, a);
  }

  /* ---------- guard ring: watchtower + brazier/ward star + shield arcs (r139) ---------- */
  function drawGuardRing(c, o, u, low) {
    var amber = colStr(o.color) === '#eeaf61', pal = amber ? PAL.guardWarn : PAL.guard;
    var r = Math.max(20, num(o.radius) ? o.radius : 139), s = clamp(r / 139, 0.7, 1.3);
    var fade = 1 - smooth(0.80, 1, u);
    if (fade <= 0.002) return;
    var p = easeOut(Math.min(1, u / 0.5)), rr = r * (0.72 + 0.20 * p), seed = (o.actionId | 0) || 1, i;
    var ph = (o.start || 0) + u * ((o.end || 0) - (o.start || 0));
    c.save(); c.translate(snap(o.x), snap(o.y));
    /* four detached shield arcs, low keeps two */
    var arcs = low ? 2 : 4;
    for (i = 0; i < arcs; i++) {
      var a0 = PI / 4 + i * TAU / arcs + 0.16, sp = (TAU / arcs) * 0.58;
      taperedArc(c, rr, a0, sp, 11 * s, amber ? '#4a210e' : '#173552', pal[1], pal[3], 0.88 * fade, 0.45);
      var hp = polar(a0 + sp, rr);
      diaPx(c, hp[0], hp[1], 4 * s, 6 * s, pal[0], 4, 0.74 * fade, true);
      diaPx(c, hp[0], hp[1], 2 * s, 4 * s, pal[3], 2, 0.9 * fade, false);
    }
    /* watchtower: stone base, crenels, tiled roof, brazier / ward star, hanging shield */
    bx(c, -26 * s, 17 * s, 52 * s, 7 * s, amber ? '#4a210e' : '#173552', 0.82 * fade);
    bx(c, -23 * s, 14 * s, 46 * s, 4 * s, pal[1], 0.76 * fade);
    bx(c, -18 * s, 10 * s, 36 * s, 4 * s, pal[0], 0.8 * fade);
    /* tower body */
    bx(c, -10 * s, -8 * s, 20 * s, 18 * s, amber ? '#4a210e' : '#173552', 0.86 * fade);
    bx(c, -8 * s, -7 * s, 16 * s, 17 * s, pal[1], 0.72 * fade);
    bx(c, -3 * s, 2 * s, 6 * s, 8 * s, pal[0], 0.8 * fade);
    bx(c, -1 * s, -3 * s, 2 * s, 6 * s, pal[3], 0.78 * fade);
    /* crenellations */
    for (i = -1; i <= 1; i++) {
      bx(c, i * 8 * s - 3 * s, -12 * s, 6 * s, 6 * s, amber ? '#4a210e' : '#173552', 0.86 * fade);
      bx(c, i * 8 * s - 2 * s, -11 * s, 4 * s, 4 * s, pal[1], 0.72 * fade);
    }
    /* tiled roof, two stacked layers with upturned eaves */
    poly(c, [-17 * s, -12 * s, 0, -26 * s, 17 * s, -12 * s, 13 * s, -10 * s, 0, -20 * s, -13 * s, -10 * s], amber ? '#4a210e' : '#173552', 5, 0.84 * fade, true);
    poly(c, [-15 * s, -12 * s, 0, -24 * s, 15 * s, -12 * s], pal[1], 2, 0.9 * fade, false);
    poly(c, [-9 * s, -19 * s, 0, -28 * s, 9 * s, -19 * s], pal[2], 2, 0.86 * fade, false);
    /* roof ribs */
    for (i = -1; i <= 1; i++) {
      line(c, i * 6 * s, -13 * s, i * 2 * s, -22 * s, pal[0], 2, 0.58 * fade);
      line(c, i * 6 * s + 1, -14 * s, i * 2 * s + 1, -21 * s, pal[2], 2, 0.46 * fade);
    }
    if (amber) {
      /* brazier flame: layered gold/white, flicker from progress only */
      var fl = 0.78 + 0.22 * Math.sin(ph * 9.0 + seed);
      poly(c, [-5 * s, -29 * s, 0, (-42 - 4 * fl) * s, 5 * s, -29 * s, 3 * s, -25 * s, -3 * s, -25 * s], '#4a210e', 4, 0.86 * fade, true);
      poly(c, [-3 * s, -29 * s, 0, (-38 - 3 * fl) * s, 3 * s, -29 * s], pal[2], 2, 0.94 * fade, true);
      poly(c, [-1.5 * s, -29 * s, 0, (-34 - 2 * fl) * s, 1.5 * s, -29 * s], pal[3], 2, 0.95 * fade, true);
      for (i = 0; i < 2; i++) arcAt(c, 0, -30 * s, (17 + i * 7) * s, -PI / 2 - 0.55, -PI / 2 - 0.18, i ? pal[2] : pal[3], 2, (0.54 - i * 0.12) * fade);
      for (i = 0; i < 2; i++) arcAt(c, 0, -30 * s, (17 + i * 7) * s, -PI / 2 + 0.18, -PI / 2 + 0.55, i ? pal[2] : pal[3], 2, (0.54 - i * 0.12) * fade);
    } else {
      /* ward star crystal + side wing crescents */
      diaPx(c, 0, -31 * s, 6 * s, 10 * s, pal[0], 4, 0.82 * fade, true);
      diaPx(c, 0, -31 * s, 4 * s, 8 * s, pal[2], 2, 0.94 * fade, false);
      starPx(c, 0, -31 * s, 6 * s, pal[3], pal[3], 0.94 * fade);
      taperedArc(c, 19 * s, -PI / 2 - 0.9, -0.62, 6 * s, pal[0], pal[2], pal[3], 0.8 * fade, 0.45);
      taperedArc(c, 19 * s, -PI / 2 + 0.9, 0.62, 6 * s, pal[0], pal[2], pal[3], 0.8 * fade, 0.45);
    }
    /* hanging shield on the tower: kite outline + chevron */
    poly(c, [0, -8 * s, 10 * s, -2 * s, 8 * s, 7 * s, 0, 13 * s, -8 * s, 7 * s, -10 * s, -2 * s], pal[0], 5, 0.72 * fade, true);
    poly(c, [0, -6 * s, 8 * s, -1 * s, 6.5 * s, 6 * s, 0, 11 * s, -6.5 * s, 6 * s, -8 * s, -1 * s], pal[2], 2, 0.86 * fade, false);
    line(c, -4 * s, -1 * s, 0, 4 * s, pal[3], 2, 0.9 * fade);
    line(c, 0, 4 * s, 4 * s, -1 * s, pal[3], 2, 0.9 * fade);
    bx(c, -1, 7 * s, 3, 3 * s, pal[3], 0.86 * fade);
    /* rising sparks, low keeps a few */
    for (i = 0; i < (low ? 2 : 8); i++) {
      var ma = hash(i + 15, seed) * TAU, mp = polar(ma, r * (0.30 + 0.52 * hash(i + 19, seed)));
      var pp = frac(u * 1.1 + hash(i + 21, seed));
      bx(c, mp[0], mp[1] - 16 * s * pp, i % 3 ? 2 : 4, i % 3 ? 4 : 2, i % 2 ? pal[2] : pal[3], 0.62 * fade * (1 - pp * 0.55));
    }
    c.restore();
  }

  /* ---------- crack: jagged radial ground cracks + white hot core + chips (r44/132) ---------- */
  function drawCrack(c, o, u, low) {
    var pal = palFor('crack', o), r = Math.max(9, num(o.radius) ? o.radius : 40);
    var fade = 1 - smooth(0.82, 1, u);
    if (fade <= 0.002) return;
    var grow = 0.30 + 0.65 * easeOut(Math.min(1, u / 0.55));
    var seed = (o.actionId | 0) || 1, R = r * 0.92 * grow, s = clamp(r / 44, 0.72, 1.8), i;
    c.save(); c.translate(snap(o.x), snap(o.y));
    c.lineJoin = 'miter'; c.lineCap = 'butt';
    function jag(pts, deepW, midW, coreW, alpha) {
      poly(c, pts, pal[0], deepW, alpha * 0.62, false);
      poly(c, pts, pal[1], midW, alpha * 0.9, false);
      if (coreW > 0) poly(c, pts, pal[3], coreW, alpha * 0.82, false);
    }
    var mains = low ? 3 : 6;
    for (i = 0; i < mains; i++) {
      var baseA = i * TAU / mains + (hash(i + 3, seed) - 0.5) * 0.70;
      var lenF = 0.62 + 0.36 * hash(i + 8, seed);
      var pts = [0, 0];
      var prevR = 0;
      for (var k = 1; k <= 4; k++) {
        var rr = R * lenF * k / 4;
        var ang = baseA + (k < 2 ? 0.06 : 0.20) * (hash(i * 7 + k, seed) - 0.5) * (k > 1 ? 1.6 : 0.6);
        var pp = polar(ang, rr);
        pts.push(pp[0], pp[1]);
        if (!low && k === 3) {
          var br = rr + R * 0.23, ba = ang + (i % 2 ? 0.52 : -0.52);
          var bp = polar(ba, Math.min(R * 0.98, br));
          poly(c, [pp[0], pp[1], bp[0], bp[1]], pal[0], 4 * Math.sqrt(s), 0.54 * fade, false);
          poly(c, [pp[0], pp[1], bp[0], bp[1]], pal[1], 2 * Math.sqrt(s), 0.76 * fade, false);
          bx(c, bp[0] - 1, bp[1] - 1, 3, 3, pal[2], 0.82 * fade);
        }
        prevR = rr;
      }
      /* main crack tapers: draw full path then a short white-hot inner path */
      jag(pts, 5.6 * Math.sqrt(s), 3.2 * Math.sqrt(s), Math.max(2, 1.7 * Math.sqrt(s)), fade);
      var midPts = [pts[4], pts[5], pts[6], pts[7], pts[8], pts[9]];
      if (midPts.length >= 4) {
        poly(c, midPts, pal[0], 4 * Math.sqrt(s), 0.46 * fade, false);
        poly(c, midPts, pal[2], 2, 0.72 * fade, false);
      }
      bx(c, pts[pts.length - 2] - 2, pts[pts.length - 1] - 2, 4, 4, pal[3], 0.84 * fade);
    }
    /* chips and dust: scattered, deterministic, inside R */
    var chips = low ? 2 : 7;
    for (i = 0; i < chips; i++) {
      var ca = hash(i + 31, seed) * TAU, cr = R * (0.48 + 0.42 * hash(i + 33, seed));
      var cp = polar(ca, cr), cs = (i % 3 === 0 ? 4 : 2) * Math.sqrt(s);
      bx(c, cp[0], cp[1], cs, cs, i % 2 ? pal[2] : pal[3], 0.68 * fade);
      if (!low && i < 3) line(c, cp[0], cp[1], cp[0] + Math.sin(ca) * 7 * s, cp[1] + Math.cos(ca) * 7 * s, pal[1], 2, 0.42 * fade);
    }
    /* centre pit and star guarantees a readable first frame at u=0 */
    diaPx(c, 0, 0, Math.min(14, r * 0.12), Math.min(20, r * 0.17), pal[0], 5, 0.72 * fade, true);
    diaPx(c, 0, 0, Math.min(9, r * 0.08), Math.min(14, r * 0.11), pal[2], 2, 0.78 * fade, false);
    starPx(c, 0, 0, Math.min(9, r * 0.18), pal[3], pal[3], 0.94 * fade);
    plus(c, 0, 0, Math.min(11, r * 0.22), pal[0], 3, 0.46 * fade);
    c.restore();
  }
  function plus(c, x, y, s, col, lw, a) {
    line(c, x - s, y, x + s, y, col, lw, a);
    line(c, x, y - s, x, y + s, col, lw, a);
  }

  /* ---------- steam: curling S-plume clusters, droplets, vent bars (clipped inside r42) ---------- */
  function drawSteam(c, o, u, low) {
    var pal = palFor('steam', o), r = Math.max(10, num(o.radius) ? o.radius : 42), s = clamp(r / 42, 0.8, 1.35);
    var fade = 1 - smooth(0.80, 1, u);
    if (fade <= 0.002) return;
    var rise = easeOut(Math.min(1, u / 0.7)), seed = (o.actionId | 0) || 1, i, j;
    c.save(); c.translate(snap(o.x), snap(o.y));
    c.beginPath(); c.arc(0, 0, r - 2, 0, TAU); c.clip();
    c.lineJoin = 'miter'; c.lineCap = 'butt';
    var plumes = low ? [
      { x: -r * 0.22, h: r * 1.00, w: r * 0.34, ph: 0.4, n: 2 },
      { x: r * 0.20, h: r * 0.86, w: r * 0.30, ph: 2.4, n: 2 }
    ] : [
      { x: -r * 0.30, h: r * 0.90, w: r * 0.30, ph: 0.4, n: 3 },
      { x: 0, h: r * 1.26, w: r * 0.32, ph: 2.1, n: 3 },
      { x: r * 0.30, h: r * 0.84, w: r * 0.28, ph: 4.0, n: 3 }
    ];
    for (i = 0; i < plumes.length; i++) {
      var pl = plumes[i], baseY = r * 0.58 - rise * r * 0.18;
      for (j = 0; j < pl.n; j++) {
        var f = j / pl.n, cy = baseY - pl.h * (0.18 + 0.66 * f) - 2 * s, rad = pl.w * (0.50 + 0.30 * Math.sin(f * PI + pl.ph)), cx = pl.x + Math.sin(j * 2.1 + pl.ph + u * 2.4) * r * 0.08;
        var a0 = -PI * 0.5 + 0.32 * Math.sin(pl.ph + j * 1.7 + u * 3.0), asw = 4.25;
        /* curled C-puff: dark silhouette, mid body, partial white highlight, inward hook */
        c.globalAlpha = 0.55 * fade; c.strokeStyle = pal[0]; c.lineWidth = 7 * s; c.beginPath(); c.arc(cx, cy, rad, a0, a0 + asw); c.stroke();
        c.globalAlpha = 0.86 * fade; c.strokeStyle = pal[2]; c.lineWidth = 4 * s; c.beginPath(); c.arc(cx, cy, rad, a0 + 0.05, a0 + asw - 0.05); c.stroke();
        c.globalAlpha = 0.72 * fade; c.strokeStyle = pal[1]; c.lineWidth = 2 * s; c.beginPath(); c.arc(cx, cy, rad * 0.80, -PI * 0.5 + 0.05, PI * 0.45); c.stroke();
        c.globalAlpha = 0.92 * fade; c.strokeStyle = pal[3]; c.lineWidth = 2 * s; c.beginPath(); c.arc(cx - rad * 0.1, cy - rad * 0.12, rad * 0.76, -PI * 0.86, -PI * 0.34); c.stroke();
        /* tight inner curl and a broken edge so it never reads as a clean ring */
        c.globalAlpha = 0.72 * fade; c.strokeStyle = pal[3]; c.lineWidth = 2 * s; c.beginPath(); c.arc(cx + rad * 0.22, cy + rad * 0.12, rad * 0.34, PI * 0.15, PI * 1.46); c.stroke();
        bx(c, cx - rad * 0.15, cy - rad * 0.2, 3 * s, 3 * s, pal[3], 0.86 * fade);
        if (j === 0) {
          /* root vent curl */
          c.globalAlpha = 0.58 * fade; c.strokeStyle = pal[1]; c.lineWidth = 2 * s; c.beginPath(); c.arc(cx + rad * 0.25, cy + rad * 0.5, rad * 0.25, PI * 0.1, PI * 1.35); c.stroke();
        }
      }
      /* droplets rising from the base of each plume */
      if (!low || i === 0) {
        var dph = frac(u * 1.25 + hash(i + 3, seed));
        bx(c, pl.x + (i === 1 ? 3 : -2) * s, baseY - dph * pl.h * 0.45, 2 * s, 4 * s, pal[3], 0.72 * fade * (1 - dph * 0.45));
        bx(c, pl.x + (i === 1 ? -5 : 4) * s, baseY + 3 * r * 0.1 - dph * pl.h * 0.30, 2 * s, 3 * s, pal[2], 0.62 * fade * (1 - dph * 0.5));
      }
    }
    /* bottom vent bars + an open curly root, not a full disc */
    for (i = 0; i < (low ? 2 : 4); i++) {
      var vx = -r * 0.42 + i * r * 0.28, vw = r * (0.18 + (i % 2) * 0.07);
      bx(c, vx, r * 0.68, vw, 3 * s, pal[0], 0.62 * fade);
      bx(c, vx + 2, r * 0.68, Math.max(2, vw - 5), 2 * s, i % 2 ? pal[2] : pal[3], 0.7 * fade);
    }
    arcAt(c, 0, r * 0.72, r * 0.20, 0.12, PI - 0.25, pal[0], 4 * s, 0.44 * fade);
    arcAt(c, 0, r * 0.72, r * 0.20, 0.28, PI - 0.40, pal[2], 2 * s, 0.62 * fade);
    c.restore();
  }

  function drawKind(ctx, fx, u, low, state) {
    if (!ctx || !fx) return false;
    var k = fx.kind;
    if (!KINDS[k]) return false;
    u = +u; if (!num(u)) u = 0; u = clamp(u, 0, 1);
    ctx.save();
    try {
      switch (k) {
        case 'heal': drawHeal(ctx, fx, u, !!low); break;
        case 'echo': drawEcho(ctx, fx, u, !!low); break;
        case 'repel': drawRepel(ctx, fx, u, !!low); break;
        case 'ascend': drawAscend(ctx, fx, u, !!low); break;
        case 'rescue': drawRescue(ctx, fx, u, !!low); break;
        case 'guard': {
          var sh = shapeOf(fx);
          if (sh === 'line') { if (!drawGuardLine(ctx, fx, u, !!low)) return false; }
          else if (sh === 'ring') drawGuardRing(ctx, fx, u, !!low);
          else return false;
          break;
        }
        case 'crack': drawCrack(ctx, fx, u, !!low); break;
        case 'steam': drawSteam(ctx, fx, u, !!low); break;
      }
    } finally { ctx.restore(); }
    return true;
  }

  function shapeOf(fx) {
    var FX = root.AllFX;
    if (FX && typeof FX.shapeOf === 'function') return FX.shapeOf(fx);
    if (fx && typeof fx.shape === 'string' && fx.shape) return fx.shape;
    var dx = (fx.x2 == null ? fx.x : fx.x2) - fx.x, dy = (fx.y2 == null ? fx.y : fx.y2) - fx.y;
    return dx * dx + dy * dy > 1e-12 ? 'line' : 'circle';
  }
  function supported(kind, shape) {
    var list = SHAPES[kind];
    if (!list) return false;
    for (var i = 0; i < list.length; i++) if (list[i] === shape) return true;
    return false;
  }

  /* Direct hook alternative. With the core claim route in place this is optional; it handles hero-lane heal/repel/ascend too. */
  function claimGeneric(ctx, fx, now, low, state, strike) {
    if (!ctx || !fx || !laneReady() || fx.danger === true) return false;
    var k = fx.kind;
    if (!KINDS[k] || fx.foe === true || fx.boss === true) return false;
    if (!num(now) || !num(+fx.x + +fx.y) || !num(+fx.start) || !num(+fx.end)) return false;
    if (now < fx.start || fx.end <= now) return false;
    var shape = shapeOf(fx);
    if (!supported(k, shape)) return false;
    var isStrike = shape === 'line' || shape === 'beam' || shape === 'band' || shape === 'fan' || shape === 'cone';
    if (isStrike !== !!strike) return false;
    var FX = root.AllFX;
    if (FX && typeof FX.classify === 'function') {
      var info = FX.classify(fx, state);
      if (info.lane === 'enemy') return false;
      if (info.lane === 'hero' && !(CFG.heroOwned && OWNED[k])) return false;
    }
    var u = clamp((now - fx.start) / Math.max(0.001, fx.end - fx.start), 0, 1);
    ctx.save();
    try { return drawKind(ctx, fx, u, low, state); }
    finally { ctx.restore(); }
  }

  function registerRoutes(FX) {
    FX = FX || root.AllFX;
    if (!FX || typeof FX.register !== 'function') return false;
    if (installedFX === FX) return true;
    installedFX = FX;
    for (var k in KINDS) {
      (function (kind) {
        var shapes = SHAPES[kind];
        var lanes = kind === 'guard' ? ['strike', 'effect'] : ['effect'];
        FX.register({
          id: 'generic.' + kind + '.' + (kind === 'guard' ? 'lineRing' : 'shape'),
          kinds: [kind], shapes: shapes, lanes: lanes, tier: 'skill', priority: 55,
          replaceStock: true,
          when: function (fx, info, env) {
            if (!CFG.enabled || !laneReady()) return false;
            if (!info) return true;
            if (info.lane === 'generic') return true;
            if (info.lane === 'hero') return !!(CFG.heroOwned && OWNED[kind]);
            return false;
          },
          draw: function (ctx, fx, u, low, state, env) { return drawKind(ctx, fx, u, low, state); }
        });
      })(k);
    }
    return true;
  }

  function install(FX) {
    FX = FX || root.AllFX;
    if (!FX) return false;
    if (!FX.claimGeneric || !FX.claimGeneric.__allfxGeneric) {
      claimGeneric.__allfxGeneric = true;
      FX.claimGeneric = claimGeneric;
    }
    FX.generic = api;
    FX.drawGeneric = drawKind;
    registerRoutes(FX);
    return true;
  }

  function configure(opts) {
    if (opts) for (var k in opts) if (Object.prototype.hasOwnProperty.call(CFG, k)) CFG[k] = !!opts[k];
    return api;
  }
  function config() { return { enabled: CFG.enabled, requireLane: CFG.requireLane, heroOwned: CFG.heroOwned }; }

  var api = {
    version: 'allfx-generic-2',
    kinds: KINDS, shapes: SHAPES, palettes: PAL,
    drawKind: drawKind, claimGeneric: claimGeneric, registerRoutes: registerRoutes, install: install,
    configure: configure, config: config, hash: hash
  };
  root.AllFXGeneric = api;
  install(root.AllFX);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
