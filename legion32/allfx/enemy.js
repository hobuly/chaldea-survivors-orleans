/* AllFX enemy lane — danger telegraph themes + boss phase layers (pure render).
 * Load after allfx/core.js. Browser and Node (module.exports).
 * Contract:
 *   AllFX.claimDanger(ctx, fx, state, now, low) -> boolean   // replaces stock danger effect ONLY when lanes.enemy===true
 *   AllFX.drawEnemyBoss(ctx, state, now, low, view) -> number // boss ground/phase layer, call BELOW danger layer
 *   AllFX.claim(ctx, fx, now, low, state, strike) via registered routes for non-danger enemy fx: order / banner
 * No Math.random / Date / performance.now; no writes to fx/state; writes nothing to DOM; ctx save/restore balanced.
 * Danger base geometry and colour semantics mirror baseline art.js effect() lines 1106-1173 exactly.
 * Theme accents are clipped INSIDE the stock warning region, never enlarge fill/outline, and always sit under the stock edges.
 * v2: stock base untouched; accent art and boss phase layers redrawn with layered 2px pixel motifs.
 */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, PI = Math.PI;
  var CFG = {
    enabled: true,
    requireLane: true,        // honour AllFX.config().lanes.enemy === true (style contract)
    dangerAccents: true,
    bossLayer: true,
    nonDangerRoutes: true
  };
  var C = {
    danger: '#f78166', poison: '#cc90f9', ink: '#f2abeb',
    deep: '#6e2f3e', shadow: '#5d1e2d', edge: '#f8bd7f', edgeHit: '#fbf1b7',
    arrow: '#fae5a8', ringLine: '#f9d98e', ringStar: '#bbfbe3', core: '#fcf0c8',
    rot: '#d4c785', rotDim: '#918345', rotDeep: '#524728',
    timberDeep: '#392114', timber: '#ad6234', timberHi: '#f9d395',
    wyvernSky: '#daf2fd', fearPale: '#f1dffd', demonRose: '#f98aa8',
    fafnirDeep: '#3e0e13', fafnirDark: '#671c17', fafnirRed: '#c6422a',
    fafnir: '#f6964d', fafnirHi: '#f9d287', fafnirCore: '#fdf3d5',
    gillesDeep: '#2c132c', gillesDark: '#4b2247', gilles: '#905385',
    gillesHi: '#f2abeb', gillesPale: '#fddaf6', gillesWick: '#824576',
    page: '#fce9ca', pageDim: '#663a5e', pageLine: '#824576',
    rulerDeep: '#330e1f', rulerDark: '#49164d', ruler: '#f75e7a',
    rulerViolet: '#ca90f9', rulerCore: '#fee6f1',
    empDeep: '#37124c', empViolet: '#d485dc', empGold: '#fadfa7',
    bannerDeep: '#602922', bannerMid: '#a04431', bannerCore: '#fdf3d8',
    orderDeep: '#582313'
  };
  var LINE_THEME = {
    skSword: 'sword', spear: 'spear', zombie: 'zombie', wolf: 'wolf', alpha: 'alpha',
    wyvernLow: 'wyvern', wyvernFear: 'wyvern', wyvernDemon: 'wyvern', crown: 'crown',
    shade: 'shade', ram: 'ram', blackRush: 'rush', timber: 'timber'
  };
  var RING_THEME = { swing: 'swing', fury: 'fury', bell: 'bell' };
  var FAN_THEME = { breath: 'breath', scorch: 'scorch' };
  var CIRCLE_THEME = { poison: 'poison', ink: 'ink', brand: 'brand', arrow: 'arrow', fall: 'fall' };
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
  function laneReady() {
    if (!CFG.enabled) return false;
    if (!CFG.requireLane) return true;
    var fx = root.AllFX;
    if (!fx || typeof fx.config !== 'function') return false;
    var cfg = fx.config();
    return !!(cfg && cfg.lanes && cfg.lanes.enemy === true);
  }
  function findEnemy(state, uid) {
    if (uid == null || !state || !state.enemies || !state.enemies.length) return null;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e && e.uid === uid) return e;
    }
    return null;
  }

  /* ---------- primitive helpers (stock-equivalent rounding for base warnings) ---------- */
  function rbox(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function rpath(c, pts, col, lw, fill) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    if (fill) { c.fillStyle = col; c.fill(); }
    else { c.lineWidth = lw; c.strokeStyle = col; c.stroke(); }
  }
  function rstar(c, x, y, r, col) {
    rbox(c, x - r, y - 1, 2 * r + 1, 2, col);
    rbox(c, x - 1, y - r, 2, r * 2 + 1, col);
    rbox(c, x - 2, y - 2, 5, 5, '#fdf6df');
  }
  function roval(c, x, y, w, h, col, edge) {
    c.beginPath(); c.ellipse(x, y, Math.max(0, w), Math.max(0, h), 0, 0, TAU);
    if (edge) { c.strokeStyle = col; c.lineWidth = edge; c.stroke(); }
    else { c.fillStyle = col; c.fill(); }
  }
  function rlabel(c, s, x, y, size, col) {
    c.font = 'bold ' + size + 'px "Microsoft YaHei",sans-serif'; c.textAlign = 'center';
    c.lineWidth = 3; c.strokeStyle = '#142138cf'; c.strokeText(s, x, y);
    c.fillStyle = col; c.fillText(s, x, y);
  }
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
    for (var i = 0; i < segs; i++) {
      var s = (phase || 0) + i * step;
      arc(c, r, s, s + span, col, lw, a);
    }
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
  function clawSet(c, x, y0, y1, deep, edge, core, a, wide) {
    wide = wide || 1;
    for (var j = -1; j <= 1; j++) {
      var off = j * 5.5 * wide;
      var sx = x + off - 5 * wide, ex = x + off + 8 * wide;
      poly(c, [sx, y0, sx + 4 * wide, y0 - 1, ex + 1, y1, ex - 4 * wide, y1 + 1], deep, 4, a * 0.58, true);
      line(c, sx + 2 * wide, y0 + 1, ex - 1, y1 - 1, edge, 2, a * 0.86);
      line(c, sx + 4 * wide, y0 + 2, ex - 1, y1 - 3, core, 2, a * 0.58);
    }
  }
  function crownIcon(c, cx, cy, s, deep, edge, core, gem, a) {
    var pts = [cx - s, cy + s * 0.62, cx - s, cy - s * 0.18, cx - s * 0.56, cy + s * 0.12, cx - s * 0.30, cy - s * 0.78,
      cx, cy - s * 0.10, cx + s * 0.30, cy - s * 0.78, cx + s * 0.56, cy + s * 0.12, cx + s, cy - s * 0.18, cx + s, cy + s * 0.62];
    poly(c, pts, deep, 5, a * 0.82, true);
    poly(c, pts, edge, 2, a, false);
    line(c, cx - s * 0.92, cy + s * 0.48, cx + s * 0.92, cy + s * 0.48, core, 2, a * 0.9);
    bx(c, cx - 2, cy - s * 0.12, 4, 4, gem || core, a * 0.95);
    bx(c, cx - s * 0.62, cy + s * 0.14, 2, 2, core, a * 0.75);
    bx(c, cx + s * 0.50, cy + s * 0.08, 2, 2, core, a * 0.75);
  }
  function bellIcon(c, cx, cy, s, deep, body, edge, core, a) {
    c.globalAlpha = a * 0.9; c.fillStyle = edge; c.fillRect(Math.round(cx - 2), Math.round(cy - s * 1.12), 4, 4);
    /* top crown loop */
    arcAt(c, cx, cy - s * 1.02, s * 0.20, PI, TAU, deep, 4, a * 0.7);
    arcAt(c, cx, cy - s * 1.02, s * 0.20, PI + 0.08, TAU - 0.08, edge, 2, a * 0.9);
    var pts = [cx - s * 0.34, cy - s * 0.92, cx + s * 0.34, cy - s * 0.92, cx + s * 0.44, cy - s * 0.22,
      cx + s * 0.80, cy + s * 0.54, cx + s * 0.98, cy + s * 0.68, cx - s * 0.98, cy + s * 0.68,
      cx - s * 0.80, cy + s * 0.54, cx - s * 0.44, cy - s * 0.22];
    poly(c, pts, deep, 5, a * 0.86, true);
    /* inner fafnir-orange bell face so the silhouette reads as a bell, not a brown wedge */
    poly(c, [cx - s * 0.24, cy - s * 0.78, cx + s * 0.24, cy - s * 0.78, cx + s * 0.34, cy - s * 0.16,
      cx + s * 0.68, cy + s * 0.44, cx - s * 0.68, cy + s * 0.44, cx - s * 0.34, cy - s * 0.16], body, 2, a * 0.42, true);
    poly(c, pts, edge, 2, a, false);
    /* lip, double band and white-hot highlight / clapper */
    line(c, cx - s * 0.86, cy + s * 0.50, cx + s * 0.86, cy + s * 0.50, core, 2, a * 0.88);
    line(c, cx - s * 0.40, cy + s * 0.18, cx + s * 0.40, cy + s * 0.18, body, 2, a * 0.8);
    line(c, cx - s * 0.40, cy + s * 0.22, cx + s * 0.40, cy + s * 0.22, deep, 2, a * 0.6);
    line(c, cx - s * 0.32, cy - s * 0.58, cx - s * 0.40, cy + s * 0.08, core, 2, a * 0.8);
    line(c, cx + s * 0.30, cy - s * 0.54, cx + s * 0.42, cy + s * 0.20, core, 2, a * 0.42);
    diaPx(c, cx, cy - s * 0.30, Math.max(2, s * 0.10), Math.max(3, s * 0.16), deep, 3, a * 0.72, true);
    diaPx(c, cx, cy - s * 0.30, Math.max(1.5, s * 0.06), Math.max(2, s * 0.10), edge, 2, a * 0.9, true);
    bx(c, cx - 3, cy + s * 0.80, 6, 6, core, a * 0.95);
    bx(c, cx - 1, cy + s * 1.10, 2, 4, body, a * 0.8);
  }
  function dragonFin(c, ang, rBase, rTip, half, skew, deep, edge, hi, core, a) {
    var pL = polar(ang - half, rBase), pR = polar(ang + half, rBase), pT = polar(ang + skew, rTip);
    var pS1 = polar(ang + half * 0.45 + skew * 0.4, rBase + (rTip - rBase) * 0.48);
    var pS2 = polar(ang - half * 0.50 + skew * 0.5, rBase + (rTip - rBase) * 0.58);
    var pts = [pL[0], pL[1], pR[0], pR[1], pS1[0], pS1[1], pT[0], pT[1], pS2[0], pS2[1]];
    poly(c, pts, deep, 4, a * 0.72, true);
    poly(c, pts, edge, 2, a * 0.92, false);
    line(c, pS2[0], pS2[1], pT[0], pT[1], hi, 2, a * 0.82);
    starPx(c, pT[0], pT[1], 4, core, core, a * 0.9);
  }
  /* Tapered polar tongue used by ring flames, fan ribbons and circle brands. */
  function flameTongue(c, ang, r0, r1, half, sway, phase, now, deep, mid, edge, core, alpha, coreStart) {
    function band(scale, rs, fillCol, strokeCol, lw, a) {
      var n = 8, lx = [], ly = [], rx = [], ry = [], i, pts = [];
      for (i = 0; i <= n; i++) {
        var s = i / n, rr = rs + (r1 - rs) * s;
        var aa = ang + sway * Math.pow(s, 1.15) + Math.sin(s * PI * 1.7 + phase + (now || 0) * 3.1) * 0.020 * s;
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
    var tip = polar(ang + sway + Math.sin(PI * 1.7 + phase + (now || 0) * 3.1) * 0.020, r1);
    starPx(c, tip[0], tip[1], Math.max(4, Math.min(8, half * 30 + 3)), core || edge, core || edge, alpha * 0.85);
  }
  /* Tapered crescent arc: thick white-hot head, thin tail. Origin at (0,0). */
  function taperedArc(c, r, a0, sweep, wHead, deep, edge, core, alpha, coreFrac) {
    var n = 9, i, outerX = [], outerY = [], innerX = [], innerY = [], pts = [];
    for (i = 0; i <= n; i++) {
      var s = i / n, a = a0 + sweep * s;
      var w = Math.max(2, wHead * Math.pow(1 - s, 0.8) + 1.5);
      var po = polar(a, r + w * 0.5), pi = polar(a, r - w * 0.5);
      outerX.push(po[0]); outerY.push(po[1]); innerX.push(pi[0]); innerY.push(pi[1]);
    }
    for (i = 0; i <= n; i++) pts.push(outerX[i], outerY[i]);
    for (i = n; i >= 0; i--) pts.push(innerX[i], innerY[i]);
    poly(c, pts, deep, 2, alpha * 0.72, true);
    poly(c, pts, edge, 2, alpha * 0.9, false);
    if (core) {
      var m = 5, cp = [], s1 = coreFrac == null ? 0.46 : coreFrac, cox = [], coy = [], cix = [], ciy = [];
      for (i = 0; i <= m; i++) {
        var ss = s1 * i / m, aa = a0 + sweep * ss;
        var ww = Math.max(2, wHead * Math.pow(1 - ss, 0.8) * 0.42);
        var p1 = polar(aa, r + ww * 0.5), p2 = polar(aa, r - ww * 0.5);
        cox.push(p1[0]); coy.push(p1[1]); cix.push(p2[0]); ciy.push(p2[1]);
      }
      for (i = 0; i <= m; i++) cp.push(cox[i], coy[i]);
      for (i = m; i >= 0; i--) cp.push(cix[i], ciy[i]);
      poly(c, cp, core, 2, alpha, true);
    }
    var hp = polar(a0, r);
    starPx(c, hp[0], hp[1], Math.max(4, Math.min(9, wHead * 0.55)), core || edge, core || edge, alpha * 0.9);
  }
  function spiralRibbon(c, r0, r1, a0, turn, deep, edge, core, alpha, coreFrom, phase) {
    var n = 18, i;
    function stroke(w, col, a, fromS) {
      c.globalAlpha = clamp(a, 0, 1); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'miter';
      c.beginPath();
      for (i = 0; i <= n; i++) {
        var s = fromS + (1 - fromS) * i / n;
        var rr = r0 + (r1 - r0) * s;
        var aa = a0 + turn * s + Math.sin(s * PI * 1.8 + phase) * 0.10;
        var p = polar(aa, rr);
        if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]);
      }
      c.stroke();
    }
    stroke(6, deep, alpha * 0.62, 0);
    stroke(3, edge, alpha * 0.86, 0);
    if (core) stroke(2, core, alpha * 0.82, coreFrom == null ? 0.46 : coreFrom);
  }
  function quillIcon(c, cx, cy, len, ang, pale, core, deep, a) {
    c.save(); c.translate(cx, cy); c.rotate(ang);
    line(c, -len * 0.50, 0, len * 0.50, 0, deep, 5, a * 0.7);
    line(c, -len * 0.48, 0, len * 0.47, 0, pale, 2, a * 0.9);
    for (var i = 0; i < 6; i++) {
      var bx0 = -len * 0.34 + i * len * 0.14, bl = len * 0.16;
      line(c, bx0, -1, bx0 + bl * 0.58, -bl * 0.82, deep, 4, a * 0.42);
      line(c, bx0 + 1, -2, bx0 + bl * 0.58, -bl * 0.82, pale, 2, a * 0.86);
      line(c, bx0, 1, bx0 + bl * 0.38, bl * 0.72, deep, 3, a * 0.38);
      line(c, bx0 + 1, 1, bx0 + bl * 0.38, bl * 0.72, pale, 2, a * 0.8);
    }
    poly(c, [len * 0.32, -4, len * 0.54, 0, len * 0.32, 4, len * 0.40, 0], core, 2, a * 0.9, true);
    c.restore();
  }
  function pageIcon(c, cx, cy, w, h, rot, active, cast, a) {
    c.save(); c.translate(cx, cy); c.rotate(rot);
    c.globalAlpha = a * 0.68; c.fillStyle = C.gillesDeep; c.fillRect(-w / 2 + 3, -h / 2 + 3, w, h);
    c.globalAlpha = a;
    /* every leaf is parchment; active/casting leaves brighten, inactive leaves stay tan (never a dark purple card) */
    var paper = active ? (cast ? '#fdefd4' : '#f1ddb9') : (cast ? '#e1c6a5' : '#c8ab8b');
    c.fillStyle = paper; c.fillRect(-w / 2, -h / 2, w, h);
    c.globalAlpha = a * 0.34; c.fillStyle = C.gillesDeep; c.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, 3);
    c.globalAlpha = a; c.strokeStyle = active ? C.gillesPale : (cast ? C.gilles : '#94735a'); c.lineWidth = active ? 3 : 2;
    c.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
    /* dog-eared corner */
    c.fillStyle = active ? '#fef7e8' : '#e7d1b0';
    c.beginPath(); c.moveTo(w / 2 - 8, -h / 2); c.lineTo(w / 2, -h / 2 + 8); c.lineTo(w / 2 - 8, -h / 2 + 8); c.closePath(); c.fill();
    c.strokeStyle = C.gillesDeep; c.lineWidth = 2; c.stroke();
    /* ink lines and a small gutter rune on each leaf */
    c.globalAlpha = a * (active ? 0.9 : (cast ? 0.72 : 0.58)); c.fillStyle = C.gillesDeep;
    var lines = cast ? 4 : 3;
    for (var i = 0; i < lines; i++) c.fillRect(-w / 2 + 4, -h / 2 + 8 + i * 5, w - 12 - (i === 1 ? 5 : (i === 3 ? 3 : 0)), 2);
    c.globalAlpha = a * 0.8; c.fillStyle = active ? C.gillesHi : (cast ? C.gilles : C.gillesWick);
    c.fillRect(-w / 2 + 4, h / 2 - 5, Math.max(4, w * 0.28), 2);
    if (active) {
      /* bookmark ribbon + corner seal */
      c.globalAlpha = a * 0.94; c.fillStyle = C.gillesHi; c.fillRect(w / 2 - 7, -h / 2 - 3, 2, h * 0.58);
      c.fillRect(w / 2 - 10, -h / 2 - 3, 6, 2); c.fillRect(w / 2 - 9, h / 2 + h * 0.4, 6, 2);
      diaPx(c, -w / 2 + 6, -h / 2 + 6, 3, 4, C.gillesPale, 2, 0.9 * a, true);
      bx(c, -w / 2 + 5, -h / 2 + 5, 2, 2, C.gillesDeep, 0.9 * a);
    } else if (cast) {
      /* moving chant bar: every casting leaf carries a bright chapter tick */
      c.globalAlpha = a * 0.86; c.fillStyle = C.gillesHi;
      c.fillRect(w / 2 - 5, -h / 2 + 10 + (Math.floor((cx + cy + h) / 12) % 2) * 4, 2, 7);
    }
    c.restore();
  }

  /* ---------- danger base: exact art.js effect() danger branches ---------- */
  function dangerBaseAlpha(warn) { return warn ? 0.92 : 0.82; }

  function drawDanger(ctx, o, state, now, low) {
    if (!o || o.danger !== true) return false;
    var k = o.kind || '';
    if (k === 'chain' || k === 'residue') return false;
    var x = +o.x, y = +o.y, start = +o.start, end = +o.end;
    if (!num(now) || !num(x + y) || !num(start) || !num(end) || now < start || end <= now) return false;
    var hit = +o.hit, warn = now < hit;
    var q = warn ? clamp((now - start) / Math.max(0.001, hit - start), 0, 1) : 1;
    var col = k === 'poison' ? C.poison : k === 'ink' ? C.ink : C.danger;
    var r = Math.max(2, o.radius || 20), w = Math.max(2, o.width || 8);
    var x2 = o.x2 == null ? x : o.x2, y2 = o.y2 == null ? y : o.y2;
    var dx = x2 - x, dy = y2 - y, L = Math.sqrt(dx * dx + dy * dy);
    var ang = o.angle == null ? Math.atan2(dy, dx) : o.angle;
    var shape = o.shape || (L ? 'line' : 'circle');
    var e = findEnemy(state, o.owner);
    var ownerType = e && e.type ? e.type : (o.enemyType || null);
    var boss = !!(o.boss || (e && e.boss));
    var empowered = !!(o.empowered || (e && e.empowered));
    var fafnirP2 = !!(e && e.type === 'fafnir' && e.maxHp > 0 && e.hp / e.maxHp <= 0.5);
    var seed = (o.actionId | 0) || 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = dangerBaseAlpha(warn);
    var accents = CFG.dangerAccents;

    if (shape === 'line' || shape === 'beam' || shape === 'band') {
      ctx.rotate(L ? Math.atan2(dy, dx) : ang);
      var len = L || o.length || r;
      /* --- stock line geometry, colours, progress q --- */
      rbox(ctx, 0, -w / 2, len, w, '#c73b3e38');
      rbox(ctx, 0, -w / 2, len * q, w, '#f05f4840');
      for (var sg = -1; sg <= 1; sg += 2) {
        rbox(ctx, 0, sg * w * 0.5 - 2, len, 5, C.deep);
        rbox(ctx, 0, sg * w * 0.5 - 1, len, 2, warn ? C.edge : C.edgeHit);
      }
      for (var j = 22; j < len - 5; j += 54) rpath(ctx, [j - 7, -5, j, 0, j - 7, 5], C.arrow, 2);
      if (accents) {
        ctx.lineJoin = 'miter';
        accentLine(ctx, LINE_THEME[k] || 'ticks', o, {
          len: len, w: w, q: q, warn: warn, low: !!low, now: now, seed: seed,
          ownerType: ownerType, boss: boss, empowered: empowered, p2: fafnirP2, kind: k
        });
      }
    } else if (shape === 'ring' && o.gap) {
      ctx.rotate(ang);
      var a = o.gap / 2, b = TAU - a, inner = o.inner || 1;
      /* --- stock ring+gap geometry --- */
      ctx.beginPath(); ctx.arc(0, 0, r, a, b); ctx.arc(0, 0, inner, b, a, true); ctx.closePath();
      ctx.fillStyle = '#a5323333'; ctx.fill();
      ctx.strokeStyle = C.shadow; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
      if (warn) {
        ctx.beginPath(); ctx.arc(0, 0, r - (r - inner) * q, a, b);
        ctx.strokeStyle = C.ringLine; ctx.lineWidth = 2; ctx.stroke();
      }
      var ends = [a, b];
      for (var ei = 0; ei < 2; ei++) {
        var ga = ends[ei];
        rstar(ctx, r * Math.cos(ga), r * Math.sin(ga), 7, C.ringStar);
        rstar(ctx, inner * Math.cos(ga), inner * Math.sin(ga), 4, C.ringStar);
      }
      var lr = [inner + 24, inner + 42];
      for (var li = 0; li < 2; li++) rpath(ctx, [lr[li] - 9, -8, lr[li], 0, lr[li] - 9, 8], '#bdfcdc', 3);
      if (accents) {
        accentRing(ctx, RING_THEME[k] || 'ticks', o, {
          r: r, inner: inner, a: a, b: b, q: q, warn: warn, low: !!low, now: now, seed: seed,
          ownerType: ownerType, boss: boss, empowered: empowered, kind: k
        });
      }
    } else if (shape === 'fan' || shape === 'cone') {
      ctx.rotate(ang);
      var half = (o.arc || Math.PI * 0.5) / 2;
      function wedge(rad) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, Math.max(0, rad), -half, half); ctx.closePath();
      }
      /* --- stock fan geometry --- */
      wedge(r); ctx.fillStyle = '#c7373a40'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.stroke();
      wedge(r * q); ctx.strokeStyle = '#fbe1ae'; ctx.lineWidth = 2.5; ctx.stroke();
      if (accents) {
        accentFan(ctx, FAN_THEME[k] || 'rays', o, {
          r: r, a: half, q: q, warn: warn, low: !!low, now: now, seed: seed,
          ownerType: ownerType, boss: boss, empowered: empowered, p2: fafnirP2, kind: k
        });
      }
    } else {
      /* --- stock circle branches; rr === r for danger --- */
      if (k === 'arrow' && warn && Number.isFinite(o.fromX)) {
        var ax = (o.fromX - x) * (1 - q), ay = (o.fromY - y) * (1 - q) - 396 * q * (1 - q);
        ctx.save(); ctx.translate(Math.round(ax), Math.round(ay));
        ctx.rotate(Math.atan2(y - o.fromY + 396 * (2 * q - 1), x - o.fromX));
        rbox(ctx, -29, -2, 30, 4, '#57283c'); rbox(ctx, -28, -1, 27, 2, '#f6b55d');
        rpath(ctx, [-7, -4, 2, 0, -7, 4], '#fcf4c8', 0, true);
        ctx.restore();
      }
      if (k === 'poison' || k === 'ink') {
        roval(ctx, 0, 0, r, r, k === 'ink' ? '#321a38b6' : '#803fa180');
        roval(ctx, 0, 0, r, r, '#2d203c', 5);
        ctx.setLineDash([5, 6]); roval(ctx, 0, 0, r, r, col, 3); ctx.setLineDash([]);
        if (warn) roval(ctx, 0, 0, r * (1 - q), r * (1 - q), '#fef4f1', 2);
        if (accents) accentCircle(ctx, CIRCLE_THEME[k], o, {
          r: r, q: q, warn: warn, low: !!low, now: now, seed: seed,
          ownerType: ownerType, boss: boss, empowered: empowered, p2: fafnirP2, kind: k
        });
        if (k === 'ink') rlabel(ctx, String(o.order || '墨'), 0, 5, 18, '#fff7fc');
        ctx.restore();
        return true;
      }
      roval(ctx, 0, 0, r, r, '#ae2a3938');
      roval(ctx, 0, 0, r, r, '#6f2b3e', 5);
      roval(ctx, 0, 0, r, r, col, 2.5);
      roval(ctx, 0, 0, r * (1 - q), r * (1 - q), '#fbe6b1', 2);
      for (var ca = 0; ca < 6.28; ca += PI / 4) rbox(ctx, Math.cos(ca) * r - 2, Math.sin(ca) * r - 2, 4, 4, '#fbe8bb');
      if (accents) accentCircle(ctx, CIRCLE_THEME[k] || 'ticks', o, {
        r: r, q: q, warn: warn, low: !!low, now: now, seed: seed,
        ownerType: ownerType, boss: boss, empowered: empowered, p2: fafnirP2, kind: k
      });
    }
    ctx.restore();
    return true;
  }

  /* ---------- line accents (clipped inside the lane and inside progress q) ---------- */
  function accentLine(c, theme, o, a) {
    var len = a.warn ? a.len * a.q : a.len;
    if (!(len > 12) || a.w < 12) return;
    var w = a.w, low = a.low, seed = a.seed, now = a.now, vis = len - 1;
    var hw = w * 0.5 - 4, hx = Math.max(14, vis - 12), i, j, k, x, n, xx, yy;
    if (hw < 5) return;
    c.save();
    c.beginPath(); c.rect(3, -w / 2 + 3, Math.max(0, vis - 4), w - 6); c.clip();
    c.lineJoin = 'miter'; c.lineCap = 'butt';

    if (theme === 'sword') {
      n = low ? 2 : Math.min(6, Math.max(2, Math.floor((vis - 52) / 40) + 1));
      for (i = 0; i < n; i++) {
        x = 26 + i * 40 + (i % 2 ? 5 : 0);
        if (x + 14 > hx) break;
        var sdir = i % 2 ? 1 : -1, top = sdir * hw * 0.72, bot = -sdir * hw * 0.72;
        line(c, x - 12, top, x + 10, bot, C.deep, 6, 0.52);
        line(c, x - 11, top * 0.92, x + 9, bot * 0.92, C.edge, 2, 0.62);
        line(c, x - 5, top * 0.72, x + 5, bot * 0.72, C.core, 2, 0.72);
        line(c, x - 2, -hw * 0.46, x - 2, hw * 0.46, C.fafnirHi, 2, 0.46);
        if (!low) bx(c, x + 8, bot - 3, 2, 2, C.core, 0.85);
      }
      var gx = hx - 12;
      poly(c, [gx - 12, 0, gx - 2, -hw * 0.42, Math.min(vis - 2, gx + 16), 0, gx - 2, hw * 0.42], C.deep, 6, 0.76, true);
      poly(c, [gx - 10, 0, gx - 2, -hw * 0.30, Math.min(vis - 3, gx + 13), 0, gx - 2, hw * 0.30], C.edge, 2, 0.9, true);
      poly(c, [gx - 4, 0, gx, -hw * 0.12, Math.min(vis - 4, gx + 9), 0, gx, hw * 0.12], C.core, 2, 0.95, true);
      line(c, gx - 4, -hw * 0.72, gx - 4, hw * 0.72, C.deep, 6, 0.8);
      line(c, gx - 4, -hw * 0.72, gx - 4, hw * 0.72, C.fafnirHi, 2, 0.9);
      line(c, gx - 17, 0, gx - 4, 0, C.deep, 5, 0.8);
      line(c, gx - 16, 0, gx - 5, 0, C.edge, 2, 0.85);
      bx(c, gx - 19, -2, 4, 4, C.core, 0.8);
      starPx(c, Math.min(vis - 4, gx + 15), 0, Math.min(7, hw * 0.38), C.core, C.core, 0.88);
    } else if (theme === 'spear') {
      n = low ? 1 : Math.min(5, Math.max(2, Math.floor((vis - 34) / 38)));
      for (i = 0; i < n; i++) {
        x = 28 + i * 38;
        if (x + 12 > hx) break;
        for (j = -1; j <= 1; j++) {
          yy = j * hw * 0.50 + (i % 2 ? 2 : -2);
          line(c, x - 10, yy, x + 4, yy, C.deep, 4, 0.55);
          line(c, x - 9, yy, x + 3, yy, C.edge, 2, 0.62);
          poly(c, [x + 1, yy - 3, x + 12, yy, x + 1, yy + 3], C.core, 2, 0.74, true);
          if (!low) bx(c, x + 4, yy - 1, 2, 2, '#fefdf3', 0.8);
        }
      }
      var shx = hx - 26;
      line(c, shx - 2, 0, hx + 1, 0, C.deep, 5, 0.8);
      line(c, shx, 0, hx - 3, 0, C.edge, 2, 0.86);
      poly(c, [shx, -hw * 0.16, shx + 12, -hw * 0.52, Math.min(vis - 3, hx + 7), 0, shx + 12, hw * 0.52], C.deep, 6, 0.82, true);
      poly(c, [shx + 4, -hw * 0.12, shx + 13, -hw * 0.38, Math.min(vis - 4, hx + 5), 0, shx + 13, hw * 0.38], C.edge, 2, 0.9, true);
      poly(c, [shx + 12, -hw * 0.08, shx + 17, -hw * 0.17, Math.min(vis - 5, hx + 3), 0, shx + 17, hw * 0.17], C.core, 2, 0.95, true);
      line(c, shx - 2, 0, shx - 11, -hw * 0.32, C.danger, 3, 0.6);
      line(c, shx - 2, 0, shx - 11, hw * 0.32, C.edge, 2, 0.66);
      starPx(c, Math.min(vis - 4, hx + 4), 0, 6, C.core, C.core, 0.9);
    } else if (theme === 'zombie') {
      n = low ? 1 : Math.min(4, Math.max(1, Math.floor((hx - 14) / 48)));
      for (i = 0; i < n; i++) {
        x = 27 + i * 48;
        for (j = -1; j <= 1; j++) {
          var zdx = x + j * 7, lean = (j === 0 ? 4 : j * 2);
          poly(c, [zdx - 4, hw * 0.74, zdx - 2, hw * 0.18, zdx + lean + 4, -hw * 0.58, zdx + lean + 1, -hw * 0.82, zdx + 7, -hw * 0.42, zdx + 3, hw * 0.52], C.rotDeep, 4, 0.56, true);
          line(c, zdx, hw * 0.60, zdx + lean + 4, -hw * 0.58, C.rot, 2, 0.76);
          line(c, zdx + lean + 2, -hw * 0.46, zdx + lean + 3, -hw * 0.80, C.core, 2, 0.76);
        }
        bx(c, x - 8, hw * 0.38, 16, 6, C.rotDeep, 0.48);
        bx(c, x - 5, hw * 0.40, 10, 2, C.rot, 0.48);
        if (!low) { bx(c, x - 2, hw * 0.60, 2, 4, C.rot, 0.42); bx(c, x + 8, hw * 0.20, 2, 6, C.rotDim, 0.5); }
      }
      var zhx = hx - 18;
      bx(c, zhx - 5, -hw * 0.34, 14, 12, C.rotDeep, 0.76);
      bx(c, zhx - 2, -hw * 0.30, 10, 8, C.rot, 0.7);
      for (j = -1; j <= 1; j++) {
        var zy = j * hw * 0.45;
        line(c, zhx + 5, zy * 0.5, zhx + 16, zy, C.rotDeep, 5, 0.7);
        line(c, zhx + 6, zy * 0.5, zhx + 15, zy, C.rot, 2, 0.85);
        starPx(c, zhx + 16, zy, 3, C.core, C.core, 0.9);
      }
      bx(c, zhx + 2, hw * 0.16, 2, 6, C.rotDim, 0.6);
    } else if (theme === 'wolf' || theme === 'alpha') {
      var sets = low ? 2 : (theme === 'alpha' ? 4 : 3);
      var wide = theme === 'alpha' ? 1.25 : 1;
      for (i = 0; i < sets; i++) {
        x = hx - 30 - i * (theme === 'alpha' ? 34 : 30);
        if (x < 14) break;
        var flip = i % 2 ? 1 : -1;
        clawSet(c, x, flip * hw * 0.62, -flip * hw * 0.66, C.deep, theme === 'alpha' ? C.fafnirHi : C.edge, C.core, 0.78, wide);
        if (!low && i < sets - 1) {
          /* small paw pads link the claw sets without a flat filler */
          bx(c, x + 14, flip * hw * 0.16 - 3, 4, 6, C.edge, 0.34);
          bx(c, x + 21, flip * hw * 0.16 - 5, 2, 2, C.core, 0.42);
        }
      }
      var whx = hx - (theme === 'alpha' ? 28 : 22);
      var ear = theme === 'alpha' ? 0.86 : 0.72;
      poly(c, [whx - 4, 0, whx - 2, -hw * 0.42, whx + 5, -hw * ear, whx + 10, -hw * 0.28, whx + 18, -hw * 0.16, whx + 6, hw * 0.08, whx + 10, hw * 0.34, whx + 2, hw * 0.32, whx - 2, hw * ear, whx - 7, hw * 0.38], C.deep, 5, 0.84, true);
      poly(c, [whx - 1, -hw * 0.1, whx + 15, -hw * 0.16, whx + 6, hw * 0.04, whx + 9, hw * 0.28, whx + 1, hw * 0.28], C.fafnirHi, 2, 0.86, false);
      bx(c, whx + 3, -hw * 0.10, 5, 3, C.core, 0.95);
      bx(c, whx + 5, -hw * 0.10, 2, 3, '#f6764f', 0.95);
      line(c, whx + 8, hw * 0.18, whx + 17, hw * 0.12, C.core, 2, 0.85);
      line(c, whx + 12, hw * 0.16, whx + 12, hw * 0.34, C.core, 2, 0.86);
      if (theme === 'alpha') {
        /* mane spikes, not a crown: asymmetric alpha crest */
        for (j = 0; j < 3; j++) {
          var my = j === 0 ? -hw * 0.72 : j === 1 ? hw * 0.70 : -hw * 0.28;
          poly(c, [whx - 8, my * 0.55, whx - 19, my, whx - 7, my * 0.22], C.deep, 4, 0.7, true);
          line(c, whx - 9, my * 0.5, whx - 18, my, j === 0 ? C.rulerViolet : C.edge, 2, 0.7);
        }
        line(c, whx + 1, -hw * 0.30, whx + 5, -hw * 0.42, C.core, 2, 0.72);
      }
    } else if (theme === 'wyvern') {
      var ot = String(a.ownerType || a.kind || '');
      var variant = ot.indexOf('Fear') >= 0 || ot.indexOf('fear') >= 0 ? 'fear' : ot.indexOf('Demon') >= 0 || ot.indexOf('demon') >= 0 ? 'demon' : 'low';
      var wDeep = variant === 'demon' ? '#431824' : C.deep;
      var wEdge = variant === 'demon' ? C.demonRose : variant === 'fear' ? C.fearPale : C.wyvernSky;
      var wFill = variant === 'demon' ? C.fafnirRed : C.fafnir;
      n = low ? 3 : Math.min(10, Math.max(3, Math.floor((hx - 18) / 23)));
      for (i = 0; i < n; i++) {
        x = 21 + i * 23;
        if (x > hx - 8) break;
        yy = ((i % 2) ? 1 : -1) * hw * 0.36 + Math.sin(i * 1.2 + seed) * hw * 0.08;
        diaPx(c, x, yy, 7, Math.min(9, hw * 0.46), wDeep, 5, 0.62, true);
        diaPx(c, x, yy, 6, Math.min(8, hw * 0.42), wEdge, 2, 0.67, false);
        bx(c, x + 1, yy - 3, 2, 2, C.core, 0.82);
        if (!low && i % 3 === 1) line(c, x, yy, x + 5, yy * 0.2, wFill, 2, 0.6);
      }
      var wvCount = low ? 1 : 2;
      for (i = 0; i < wvCount; i++) {
        x = vis * (0.40 + i * 0.27);
        if (x > hx - 26) continue;
        line(c, x - 17, -hw * 0.60, x + 3, 0, wDeep, 5, 0.56);
        line(c, x - 17, hw * 0.60, x + 3, 0, wDeep, 5, 0.56);
        line(c, x - 16, -hw * 0.58, x + 2, 0, wEdge, 2, 0.72);
        line(c, x - 16, hw * 0.58, x + 2, 0, wEdge, 2, 0.72);
        bx(c, x + 1, -1, 4, 4, C.core, 0.85);
      }
      var dhx = hx - 22;
      if (variant === 'fear') {
        /* open eye socket + radiating fear arcs */
        poly(c, [dhx - 10, 0, dhx, -hw * 0.42, dhx + 16, 0, dhx, hw * 0.42], wDeep, 5, 0.8, true);
        poly(c, [dhx - 7, 0, dhx, -hw * 0.32, dhx + 12, 0, dhx, hw * 0.32], wEdge, 2, 0.9, false);
        poly(c, [dhx - 1, 0, dhx + 2, -hw * 0.24, dhx + 5, 0, dhx + 2, hw * 0.24], C.core, 2, 0.95, true);
        bx(c, dhx + 1, -2, 2, 4, C.rulerDeep, 0.9);
        for (i = 0; i < (low ? 2 : 3); i++) {
          arcAt(c, dhx, 0, 12 + i * 6, -hw * 0.01 + i * 0.30, 0.40 + i * 0.30, i === 0 ? C.core : wEdge, 2, 0.55);
          arcAt(c, dhx, 0, 12 + i * 6, PI - 0.40 - i * 0.30, PI - i * 0.30, i === 0 ? C.core : wEdge, 2, 0.5);
        }
      } else if (variant === 'demon') {
        /* swept horns, flame crest and fangs */
        for (j = -1; j <= 1; j += 2) {
          poly(c, [dhx - 8, j * hw * 0.16, dhx - 26, j * hw * 0.72, dhx - 16, j * hw * 0.86, dhx - 4, j * hw * 0.44], wDeep, 5, 0.8, true);
          line(c, dhx - 9, j * hw * 0.22, dhx - 23, j * hw * 0.70, C.fafnirHi, 2, 0.82);
          starPx(c, dhx - 25, j * hw * 0.74, 4, C.core, C.core, 0.8);
        }
        poly(c, [dhx - 8, 0, dhx - 2, -hw * 0.36, dhx + 12, -hw * 0.14, dhx + 15, 0, dhx + 8, hw * 0.30, dhx - 8, hw * 0.34], wDeep, 5, 0.82, true);
        poly(c, [dhx - 2, 0, dhx + 2, -hw * 0.26, dhx + 10, -hw * 0.10, dhx + 12, 0], wEdge, 2, 0.86, false);
        bx(c, dhx + 2, -hw * 0.08, 5, 3, C.core, 0.96);
        line(c, dhx + 2, hw * 0.18, dhx + 14, hw * 0.10, C.core, 2, 0.86);
        for (i = 0; i < 2; i++) bx(c, dhx + 3 + i * 5, hw * 0.12, 2, 5, C.core, 0.86);
      } else {
        /* low wyvern: wing crest + cuttlebone snout */
        poly(c, [dhx - 8, 0, dhx - 16, -hw * 0.58, dhx - 4, -hw * 0.28, dhx + 4, -hw * 0.46, dhx + 8, -hw * 0.12, dhx + 17, 0, dhx + 8, hw * 0.22, dhx - 2, hw * 0.36, dhx - 10, hw * 0.22], wDeep, 5, 0.82, true);
        poly(c, [dhx - 2, -hw * 0.08, dhx + 10, -hw * 0.14, dhx + 7, hw * 0.10, dhx - 2, hw * 0.22], wEdge, 2, 0.86, false);
        bx(c, dhx + 1, -hw * 0.06, 4, 3, C.core, 0.95);
        line(c, dhx + 4, hw * 0.14, dhx + 13, hw * 0.06, C.core, 2, 0.85);
      }
    } else if (theme === 'crown') {
      n = low ? 1 : Math.min(5, Math.max(2, Math.floor((hx - 20) / 46)));
      for (i = 0; i < n; i++) {
        x = 24 + i * 46;
        if (x + 14 > hx - 34) break;
        var cy0 = (i % 2 ? 1 : -1) * hw * 0.22;
        crownIcon(c, x, cy0, Math.min(11, hw * 0.46), C.rulerDeep, C.fafnirHi, C.core, i % 2 ? C.ruler : C.fafnir, 0.84);
        if (!low) {
          diaPx(c, x + 22, -cy0 * 0.8, 3, 5, C.fafnirHi, 2, 0.62, false);
          starPx(c, x + 22, -cy0 * 0.8, 4, C.core, C.core, 0.78);
        }
      }
      var chx = hx - 14, cs = Math.min(14, hw * 0.55);
      crownIcon(c, chx, 0, cs, C.rulerDeep, C.fafnirHi, C.core, C.ruler, 0.94);
      /* trailing ribbons + gems */
      line(c, chx - cs, 2, chx - cs - 18, -hw * 0.46, C.danger, 4, 0.56);
      line(c, chx - cs + 2, 2, chx - cs - 15, -hw * 0.44, C.fafnirHi, 2, 0.7);
      line(c, chx - cs, 4, chx - cs - 22, hw * 0.42, C.fafnir, 3, 0.5);
      if (!low) starPx(c, chx + cs * 0.55, 0, 6, C.core, C.core, 0.9);
    } else if (theme === 'shade') {
      function ribbonShade(yb, amp, phase, thick, alpha) {
        var n2 = 18, tx = [], ty = [], ux = [], uy = [], pts = [];
        for (j = 0; j <= n2; j++) {
          xx = 8 + (vis - 14) * j / n2;
          yy = yb + Math.sin(j * 0.72 + phase + now * 1.5) * amp;
          tx.push(xx); ty.push(yy - thick * 0.5); ux.push(xx); uy.push(yy + thick * 0.5);
        }
        for (j = 0; j <= n2; j++) pts.push(tx[j], ty[j]);
        for (j = n2; j >= 0; j--) pts.push(ux[j], uy[j]);
        poly(c, pts, '#401842', 2, alpha * 0.46, true);
        poly(c, tx.map(function (v, idx) { return [v, ty[idx]]; }).reduce(function (acc, p) { return acc.concat(p); }, []), '#fdd6f3', 2, alpha * 0.74, false);
        poly(c, ux.map(function (v, idx) { return [v, uy[idx]]; }).reduce(function (acc, p) { return acc.concat(p); }, []), '#944683', 2, alpha * 0.58, false);
        for (var d = 0; d < 5; d++) {
          var ti = 3 + d * 3; if (ti >= n2) break;
          bx(c, tx[ti] + 1, ty[ti] - 2, 4, 2, d % 2 ? '#fff6fc' : '#fdd6f3', alpha * 0.7);
        }
      }
      ribbonShade(-hw * 0.26, hw * 0.23, seed * 0.7, 5, 0.95);
      if (!low) ribbonShade(hw * 0.30, hw * 0.19, seed * 0.7 + 2.4, 5, 0.82);
      for (i = 0; i < (low ? 1 : 3); i++) {
        xx = vis * (0.34 + i * 0.19); yy = (i % 2 ? 1 : -1) * hw * 0.44;
        bx(c, xx - 3, yy - 1, 2, 3, '#fdd6f3', 0.7); bx(c, xx + 3, yy - 1, 2, 3, '#fdd6f3', 0.7);
      }
      var mhx = hx - 22;
      poly(c, [mhx - 10, 0, mhx - 5, -hw * 0.58, mhx + 4, -hw * 0.42, mhx + 9, -hw * 0.12, mhx + 15, 0, mhx + 7, hw * 0.26, mhx - 2, hw * 0.46, mhx - 8, hw * 0.30], '#401842', 5, 0.82, true);
      poly(c, [mhx - 4, -hw * 0.26, mhx + 8, -hw * 0.16, mhx + 4, hw * 0.10, mhx - 4, hw * 0.20], '#fdd6f3', 2, 0.82, false);
      bx(c, mhx - 1, -hw * 0.16, 4, 3, '#fff6fc', 0.95); bx(c, mhx + 6, -hw * 0.14, 3, 3, '#faa5e0', 0.9);
      bx(c, mhx + 3, hw * 0.16, 2, 4, '#fff6fc', 0.7);
    } else if (theme === 'timber') {
      n = low ? 1 : 3;
      for (i = 0; i < n; i++) {
        x = vis * (0.28 + i * 0.23);
        if (x > hx - 22) break;
        var kr = Math.min(10, hw * 0.5);
        for (j = 0; j < 3; j++) {
          arcAt(c, x, 0, kr * (0.55 + j * 0.24), j * 1.1 + seed * 0.1, j * 1.1 + seed * 0.1 + 1.35, C.timberDeep, 5, 0.6);
          arcAt(c, x, 0, kr * (0.55 + j * 0.24), j * 1.1 + seed * 0.1 + 0.04, j * 1.1 + seed * 0.1 + 1.31, C.timber, 2, 0.72);
        }
        bx(c, x - 2, -3, 5, 5, C.timberDeep, 0.74); bx(c, x - 1, -2, 3, 3, C.timberHi, 0.8);
        line(c, x - kr, 0, x - kr * 1.35, -hw * 0.3, C.timber, 2, 0.56);
        line(c, x + kr * 0.5, kr * 0.2, x + kr * 1.25, hw * 0.35, C.timber, 2, 0.52);
        if (!low) {
          diaPx(c, x - 20, hw * 0.58, 3, 5, C.timberHi, 2, 0.58, true);
          diaPx(c, x + 22, -hw * 0.1, 4, 3, C.timber, 2, 0.56, true);
        }
      }
      var thx = hx - 20;
      poly(c, [thx - 14, -hw * 0.28, thx - 2, -hw * 0.44, thx + 11, -hw * 0.18, thx + 4, 0, thx + 14, hw * 0.20, thx - 2, hw * 0.42, thx - 16, hw * 0.20, thx - 6, 0], C.timberDeep, 6, 0.82, true);
      poly(c, [thx - 10, -hw * 0.16, thx - 1, -hw * 0.28, thx + 7, -hw * 0.12, thx + 1, 0, thx + 9, hw * 0.12, thx - 2, hw * 0.28, thx - 11, hw * 0.14], C.timber, 2, 0.9, false);
      poly(c, [thx - 4, -hw * 0.08, thx + 1, -hw * 0.18, thx + 5, 0, thx + 2, hw * 0.14], C.timberHi, 2, 0.86, false);
      starPx(c, thx + 2, 0, 6, C.core, C.core, 0.86);
      if (!low) {
        poly(c, [thx - 20, -hw * 0.5, thx - 31, -hw * 0.74, thx - 15, -hw * 0.30], C.timberDeep, 4, 0.62, true);
        line(c, thx - 19, -hw * 0.5, thx - 30, -hw * 0.72, C.timberHi, 2, 0.7);
      }
    } else if (theme === 'ram') {
      /* Fafnir charge: spinal spine scales + wings/claws + horned dragon skull at the head. */
      var p2 = !!a.p2;
      n = low ? 2 : Math.max(3, Math.floor((hx - 26) / 46));
      for (i = 0; i < n; i++) {
        x = 30 + i * ((hx - 64 - 30) / Math.max(1, n - 1));
        yy = Math.sin(i * 1.15 + seed * 0.31) * hw * 0.16;
        var sc = Math.min(16, hw * 0.42);
        diaPx(c, x, yy, sc, sc * 0.86, C.fafnirDeep, 5, 0.72, true);
        diaPx(c, x, yy, sc - 2, sc * 0.86 - 2, p2 ? C.fafnirHi : C.fafnir, 2, 0.72, false);
        bx(c, x - 1, yy - 2, 3, 3, C.fafnirCore, 0.72);
        /* dorsal blade fins */
        for (j = -1; j <= 1; j += 2) {
          poly(c, [x - 8, yy + j * sc * 0.55, x - 2, yy + j * hw * 0.74, x + 8, yy + j * sc * 0.36], C.fafnirDeep, 4, 0.6, true);
          line(c, x - 3, yy + j * hw * 0.62, x + 6, yy + j * sc * 0.42, p2 ? C.fafnirHi : C.fafnir, 2, 0.66);
        }
      }
      for (i = 0; i < (low ? 1 : 3); i++) {
        x = 44 + i * 36;
        if (x + 14 > hx - 42) break;
        for (j = -1; j <= 1; j += 2) {
          line(c, x - 10, j * hw * 0.42, x + 9, j * hw * 0.68, C.fafnirDeep, 5, 0.5);
          line(c, x - 9, j * hw * 0.42, x + 8, j * hw * 0.68, C.fafnirHi, 2, 0.68);
        }
      }
      var rhx = hx - 28, hs = hw;
      /* sweeping horns behind the skull */
      for (j = -1; j <= 1; j += 2) {
        var h1 = polar(j * 1.2, hs * 0.96), h2 = polar(j * 2.25, hs * 1.68);
        var bx0 = rhx - 8, by0 = j * hs * 0.30;
        poly(c, [bx0, by0, rhx - 26, j * hs * 0.62, rhx - 40, j * hs * 0.96, rhx - 22, j * hs * 0.88, rhx - 4, j * hs * 0.55], C.fafnirDeep, 6, 0.82, true);
        line(c, rhx - 8, j * hs * 0.30, rhx - 36, j * hs * 0.88, C.fafnir, 3, 0.86);
        line(c, rhx - 14, j * hs * 0.38, rhx - 38, j * hs * 0.88, C.fafnirHi, 2, 0.78);
        starPx(c, rhx - 39, j * hs * 0.88, 5, C.fafnirCore, C.fafnirCore, 0.84);
      }
      poly(c, [rhx - 18, 0, rhx - 12, -hs * 0.42, rhx + 4, -hs * 0.54, rhx + 18, -hs * 0.28, Math.min(vis - 4, rhx + 22), 0, rhx + 15, hs * 0.30, rhx - 2, hs * 0.46, rhx - 16, hs * 0.34], C.fafnirDeep, 7, 0.86, true);
      poly(c, [rhx - 14, 0, rhx - 9, -hs * 0.30, rhx + 3, -hs * 0.40, rhx + 14, -hs * 0.20, rhx + 16, 0], C.fafnir, 3, 0.9, false);
      poly(c, [rhx - 2, -hs * 0.08, rhx + 3, -hs * 0.20, rhx + 11, -hs * 0.12, rhx + 6, -hs * 0.02], C.fafnirHi, 2, 0.92, false);
      bx(c, rhx + 3, -hs * 0.10, 6, 4, C.fafnirCore, 0.96);
      bx(c, rhx + 7, -hs * 0.10, 2, 4, '#842218', 0.9);
      line(c, rhx - 4, hs * 0.20, rhx + 17, hs * 0.12, C.fafnirCore, 2, 0.88);
      for (i = 0; i < (low ? 2 : 4); i++) poly(c, [rhx + 2 + i * 4, hs * 0.16, rhx + 4 + i * 4, hs * 0.34, rhx + 6 + i * 4, hs * 0.15], C.core, 2, 0.86, true);
      if (p2) {
        crownIcon(c, rhx - 2, -hs * 0.44, Math.min(12, hs * 0.34), C.fafnirDeep, C.fafnirHi, C.fafnirCore, C.fafnir, 0.92);
        for (i = 0; i < 4; i++) bx(c, rhx + 20 + i * 11, ((i % 2) ? 1 : -1) * hs * 0.36, 2, 4, C.fafnirHi, 0.55);
      }
      starPx(c, Math.min(vis - 4, rhx + 21), 0, 6, C.fafnirCore, C.fafnirCore, 0.9);
    } else if (theme === 'rush') {
      var emp = !!a.empowered;
      var rDeep = C.rulerDeep, rMid = emp ? C.rulerDark : '#3f1948', rEdge = emp ? C.empViolet : C.ruler, rHi = emp ? C.rulerCore : '#fa9ab9', rGold = C.empGold;
      function warBanner(x0, dir, len, hh, yOff, alpha) {
        var wav = Math.sin(now * 2.2 + x0 * 0.11 + seed) * hh * 0.15;
        var pts = [x0, yOff - hh, x0 + dir * len * 0.58, yOff - hh + wav, x0 + dir * len * 0.86, yOff - hh * 0.58 + wav * 0.7,
          x0 + dir * len * 0.70, yOff - hh * 0.10, x0 + dir * len * 0.98, yOff + hh * 0.24 + wav * 0.5,
          x0 + dir * len * 0.62, yOff + hh * 0.50 + wav * 0.4, x0 + dir * len * 0.82, yOff + hh * 0.90 - wav * 0.3, x0, yOff + hh];
        poly(c, pts, rDeep, 4, alpha * 0.82, true);
        poly(c, pts, rEdge, 2, alpha * 0.96, false);
        line(c, x0 + dir * 2, yOff - hh * 0.82, x0 + dir * len * 0.62, yOff - hh * 0.72 + wav, rHi, 2, alpha * 0.8);
        line(c, x0 + dir * 1, yOff, x0 + dir * len * 0.74, yOff - wav * 0.3, rMid, 2, alpha * 0.8);
        diaPx(c, x0 + dir * len * 0.34, yOff, 4, 5, rHi, 2, alpha * 0.8, false);
        starPx(c, x0 + dir * len * 0.60, yOff - hh + wav, 4, rHi, rHi, alpha * 0.72);
      }
      n = low ? 2 : Math.min(5, Math.max(2, Math.floor((hx - 36) / 50)));
      for (i = 0; i < n; i++) {
        x = 26 + i * 50;
        if (x + 14 > hx - 38) break;
        var up = i % 2 ? 1 : -1;
        line(c, x, -hw * 0.72, x, hw * 0.58, rDeep, 4, 0.65);
        line(c, x, -hw * 0.66, x, hw * 0.50, rEdge, 2, 0.72);
        warBanner(x, -1, 32 + (i % 3) * 4, hw * 0.46, up * hw * 0.20, 0.84);
        clawSet(c, x + 22, up * hw * 0.60, -up * hw * 0.40, rDeep, rEdge, rHi, 0.6, 0.85);
      }
      var bhx = hx - 22;
      line(c, bhx - 12, -hw * 0.82, bhx - 12, hw * 0.78, rDeep, 5, 0.8);
      line(c, bhx - 12, -hw * 0.78, bhx - 12, hw * 0.72, rHi, 2, 0.9);
      warBanner(bhx - 12, -1, 42, hw * 0.64, -hw * 0.18, 0.92);
      poly(c, [bhx - 12, -hw * 0.92, bhx - 2, -hw * 1.06, bhx + 6, -hw * 0.80, bhx - 4, -hw * 0.72], rDeep, 4, 0.85, true);
      poly(c, [bhx - 8, -hw * 0.86, bhx - 1, -hw * 0.94, bhx + 2, -hw * 0.80, bhx - 3, -hw * 0.76], rEdge, 2, 0.9, false);
      poly(c, [bhx, -hw * 0.26, Math.min(vis - 4, bhx + 15), 0, bhx, hw * 0.26, bhx + 4, 0], rDeep, 5, 0.86, true);
      poly(c, [bhx + 3, -hw * 0.16, Math.min(vis - 5, bhx + 12), 0, bhx + 3, hw * 0.16, bhx + 5, 0], C.core, 2, 0.95, true);
      starPx(c, Math.min(vis - 4, bhx + 13), 0, 6, C.core, C.core, 0.92);
      if (emp) {
        for (i = 0; i < (low ? 2 : 5); i++) {
          xx = 24 + hash(i + 7, seed) * Math.max(8, hx - 30);
          yy = (hash(i + 11, seed) - 0.5) * hw * 1.1;
          bx(c, xx, yy, 2, 4, i % 2 ? rGold : C.rulerCore, 0.6);
        }
      }
    } else {
      n = low ? 1 : Math.min(8, Math.max(2, Math.floor((vis - 14) / 36)));
      for (i = 0; i < n; i++) {
        x = 22 + i * 36;
        if (x + 10 > hx) break;
        poly(c, [x - 6, -hw * 0.28, x + 2, 0, x - 6, hw * 0.28], C.deep, 4, 0.45, true);
        poly(c, [x - 6, -hw * 0.22, x, 0, x - 6, hw * 0.22], C.edge, 2, 0.62, false);
        bx(c, x + 1, -1, 3, 3, C.core, 0.72);
      }
      starPx(c, hx - 2, 0, 6, C.core, C.core, 0.86);
    }
    c.restore();
  }

  /* ---------- ring+gap accents (clipped to the annular warning band) ---------- */
  function accentRing(c, theme, o, a) {
    var band = a.r - a.inner;
    if (band < 14) return;
    var sa = a.a + 0.10, sb = a.b - 0.10;
    if (sb - sa < 0.1) return;
    var low = a.low, mid = a.inner + band * 0.5, i, j, ang, n, rr, p, span = sb - sa;
    c.save();
    c.beginPath(); c.arc(0, 0, a.r - 1, a.a, a.b); c.arc(0, 0, a.inner + 1, a.b, a.a, true); c.closePath(); c.clip();
    c.lineJoin = 'miter'; c.lineCap = 'butt';
    var pulse = 0.5 + 0.5 * Math.sin(a.now * 5 + a.seed);

    if (theme === 'swing') {
      /* Fafnir swing: asymmetric dragon fins + a tapering scale tail, no concentric ring stack. */
      var fins = low ? 3 : 5;
      for (i = 0; i < fins; i++) {
        ang = sa + span * (0.10 + 0.78 * (i + 0.5) / fins);
        var finHalf = 0.060 + 0.024 * hash(i + 3, a.seed);
        var tipIn = a.inner + band * (0.26 + 0.12 * (i % 3) / 2);
        dragonFin(c, ang, a.r - band * 0.04, tipIn, finHalf, (i % 2 ? 1 : -1) * (0.045 + 0.014 * hash(i, a.seed)), C.fafnirDeep, C.fafnir, C.fafnirHi, C.fafnirCore, 0.92);
        var basePt = polar(ang - finHalf, a.r - band * 0.04), basePt2 = polar(ang + finHalf, a.r - band * 0.04);
        line(c, basePt[0], basePt[1], basePt2[0], basePt2[1], C.fafnirHi, 3, 0.78);
        var midFin = polar(ang + (i % 2 ? 1 : -1) * finHalf * 0.7, a.inner + band * (0.42 + 0.06 * (i % 2)));
        line(c, basePt2[0], basePt2[1], midFin[0], midFin[1], C.fafnir, 2, 0.66);
      }
      var scN = low ? 5 : 11;
      for (i = 0; i < scN; i++) {
        var f = 0.10 + 0.78 * i / Math.max(1, scN - 1);
        ang = sa + span * f;
        rr = mid + Math.sin(i * 1.35 + a.seed * 0.7) * band * 0.13;
        var sw = Math.max(6, 14 - (i % 3) * 2);
        diaPx(c, Math.cos(ang) * rr, Math.sin(ang) * rr, sw * 0.8, sw, C.fafnirDeep, 5, 0.68, true);
        diaPx(c, Math.cos(ang) * rr, Math.sin(ang) * rr, sw * 0.7, sw - 2, i === scN - 1 ? C.fafnirCore : (a.p2 ? C.fafnirHi : C.fafnir), 2.4, 0.8, false);
        bx(c, Math.cos(ang) * rr + 1, Math.sin(ang) * rr - 2, 3, 3, C.fafnirCore, 0.84);
        if (!low && i % 3 === 1) {
          var tp = polar(ang + 0.04, rr + band * 0.16);
          line(c, Math.cos(ang) * rr, Math.sin(ang) * rr, tp[0], tp[1], C.fafnirDeep, 4, 0.5);
          line(c, Math.cos(ang) * rr, Math.sin(ang) * rr, tp[0], tp[1], C.fafnir, 2, 0.7);
          bx(c, tp[0] - 1, tp[1] - 1, 3, 3, C.fafnirHi, 0.7);
        }
      }
      var emN = low ? 2 : 6;
      for (i = 0; i < emN; i++) {
        ang = sa + span * hash(i + 20, a.seed);
        rr = a.inner + band * (0.18 + 0.64 * hash(i + 30, a.seed));
        bx(c, Math.cos(ang) * rr, Math.sin(ang) * rr, 3, 3, i % 2 ? C.fafnirHi : C.fafnirCore, 0.5 + 0.2 * Math.sin(a.now * 4 + i));
      }
    } else if (theme === 'fury') {
      /* rulerAlter fury: a garden of slim black-violet tongues. Narrower + shorter than v1 so the orange
         warning band stays readable at real scale; side licks and sparks carry the density. */
      var emp2 = !!a.empowered;
      var deep = C.rulerDeep, body = emp2 ? C.rulerDark : '#481c45', edge = emp2 ? C.empViolet : C.ruler, core = C.rulerCore;
      var plumes = low ? 3 : 7;
      for (i = 0; i < plumes; i++) {
        ang = sa + span * ((i + 0.5) / plumes) + (hash(i + 9, a.seed) - 0.5) * 0.025;
        rr = a.inner + band * (0.18 + 0.05 * (i % 2));
        var rTip2 = a.inner + band * (0.71 + 0.18 * hash(i + 1, a.seed));
        var half2 = Math.min(0.072, span / (plumes * 1.75)) * (i % 3 === 1 ? 0.86 : 1);
        var sway2 = (i % 2 ? 1 : -1) * (0.055 + 0.04 * hash(i + 4, a.seed));
        /* side licks first, main plume last; low still gets one lick per plume */
        flameTongue(c, ang - half2 * 0.92, rr + band * 0.06, rTip2 - band * 0.16, half2 * 0.45, sway2 - 0.075, hash(i + 5, a.seed) * 3, a.now, deep, body, edge, null, 0.56, 0.5);
        if (!low) flameTongue(c, ang + half2 * 0.96, rr + band * 0.09, rTip2 - band * 0.23, half2 * 0.43, sway2 + 0.075, hash(i + 6, a.seed) * 3, a.now, deep, body, edge, null, 0.52, 0.5);
        flameTongue(c, ang, rr, rTip2, half2, sway2, hash(i + 2, a.seed) * 4, a.now, deep, body, edge, core, 0.9, 0.54);
        var bp = polar(ang, rr - 3);
        diaPx(c, bp[0], bp[1], 4, 6, deep, 4, 0.7, true);
        diaPx(c, bp[0], bp[1], 2.5, 4.5, edge, 2, 0.86, false);
        bx(c, bp[0] - 1, bp[1] - 1, 2, 3, C.rulerCore, 0.9);
      }
      var furyEm = low ? 3 : 10;
      for (i = 0; i < furyEm; i++) {
        ang = sa + span * hash(i + 42, a.seed);
        rr = a.inner + band * (0.32 + 0.50 * hash(i + 47, a.seed)) + Math.sin(i * 1.8 + a.now * 2.2) * band * 0.05;
        bx(c, Math.cos(ang) * rr, Math.sin(ang) * rr, 2, 4, emp2 ? (i % 2 ? C.empGold : C.rulerCore) : (i % 2 ? C.rulerViolet : C.rulerCore), 0.44 + 0.22 * pulse);
      }
      if (!low) {
        /* longer thin crescents with unequal spans: still just two, never a concentric stack */
        taperedArc(c, a.inner + band * 0.42, sa + span * 0.02, 0.52, 9, deep, edge, emp2 ? C.rulerCore : null, 0.76, 0.5);
        taperedArc(c, a.inner + band * 0.32, sa + span * 0.58, -0.42, 8, deep, emp2 ? C.empViolet : C.rulerViolet, null, 0.64, 0.5);
        taperedArc(c, a.inner + band * 0.56, sa + span * 0.30, -0.24, 7, deep, edge, null, 0.56, 0.5);
      }
    } else if (theme === 'bell') {
      /* Bell elite: three real bell silhouettes, clappers, short sound waves and notes. */
      var nBell = low ? 1 : 3;
      var bs = low ? Math.min(54, band * 0.30) : Math.min(40, band * 0.20);
      for (i = 0; i < nBell; i++) {
        ang = low ? sa + span * 0.5 : sa + span * (0.22 + i * 0.29);
        rr = mid + (low ? 0 : (i === 1 ? -band * 0.10 : band * 0.06));
        var bxx = Math.cos(ang) * rr, byy = Math.sin(ang) * rr;
        bellIcon(c, bxx, byy, bs, '#48231e', C.fafnir, C.fafnirHi, C.core, 0.95);
        var swN = low ? 2 : 2;
        for (j = 0; j < swN; j++) {
          arcAt(c, bxx, byy, bs * (1.28 + j * 0.34), ang - 2.4 + j * 0.12, ang - 1.35 + j * 0.1, j ? C.fafnirHi : C.core, 2, 0.58 - j * 0.14);
          arcAt(c, bxx, byy, bs * (1.28 + j * 0.34), ang + 1.35 - j * 0.1, ang + 2.4 - j * 0.12, j ? C.fafnirHi : C.core, 2, 0.54 - j * 0.14);
        }
        if (!low) {
          var noteP = polar(ang + 0.30, rr + bs * 1.20);
          bx(c, noteP[0] - 3, noteP[1] + 5, 7, 4, C.core, 0.72);
          line(c, noteP[0] + 3, noteP[1] + 5, noteP[0] + 3, noteP[1] - 8, C.fafnirHi, 2, 0.7);
          line(c, noteP[0] + 3, noteP[1] - 8, noteP[0] + 10, noteP[1] - 5, C.fafnirHi, 2, 0.7);
          var noteP2 = polar(ang - 0.32, rr - bs * 0.65);
          bx(c, noteP2[0] - 2, noteP2[1] + 4, 5, 3, C.fafnir, 0.6);
          line(c, noteP2[0] + 2, noteP2[1] + 4, noteP2[0] + 2, noteP2[1] - 6, C.fafnirHi, 2, 0.6);
        }
      }
    } else {
      for (i = 0; i < (low ? 2 : 8); i++) {
        ang = sa + (i + 0.5) * span / (low ? 2 : 8);
        var p1 = polar(ang, a.inner + band * 0.26), p2 = polar(ang, a.inner + band * 0.70);
        line(c, p1[0], p1[1], p2[0], p2[1], C.deep, 4, 0.5);
        line(c, p1[0], p1[1], p2[0], p2[1], C.edge, 2, 0.65);
        diaPx(c, p2[0], p2[1], 4, 6, C.core, 2, 0.72, true);
      }
    }
    c.restore();
  }

  /* ---------- fan accents (clipped to the current warning wedge radius r*q) ---------- */
  function accentFan(c, theme, o, a) {
    var R = a.r * clamp(a.q, 0, 1) - 2;
    if (R < 18) return;
    var low = a.low, i, half = a.a, h;
    c.save();
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -half, half); c.closePath(); c.clip();
    c.lineJoin = 'miter'; c.lineCap = 'butt';
    if (theme === 'breath') {
      /* Fafnir breath: layered flame tongues + fangs + dragon scales + embers. */
      var setB = low ? [
        { ang: -half * 0.60, len: R * 0.80, h: 0.125, sw: -0.055, ph: a.seed * 1.1, cs: 0.36 },
        { ang: half * 0.62, len: R * 0.83, h: 0.125, sw: 0.055, ph: a.seed * 1.6, cs: 0.36 },
        { ang: 0, len: R * 0.95, h: 0.170, sw: 0.018, ph: a.seed * 0.7, cs: 0.36 }
      ] : [
        { ang: -half * 0.86, len: R * 0.64, h: 0.083, sw: -0.085, ph: a.seed * 2.5, cs: 0.36 },
        { ang: half * 0.87, len: R * 0.68, h: 0.088, sw: 0.090, ph: a.seed * 2.1, cs: 0.36 },
        { ang: -half * 0.58, len: R * 0.80, h: 0.128, sw: -0.055, ph: a.seed * 1.1, cs: 0.36 },
        { ang: half * 0.60, len: R * 0.83, h: 0.130, sw: 0.058, ph: a.seed * 1.6, cs: 0.36 },
        { ang: -half * 0.30, len: R * 0.69, h: 0.078, sw: -0.022, ph: a.seed * 1.8, cs: 0.38 },
        { ang: half * 0.31, len: R * 0.72, h: 0.082, sw: 0.024, ph: a.seed * 2.0, cs: 0.38 },
        { ang: 0, len: R * 0.95, h: 0.172, sw: 0.016, ph: a.seed * 0.7, cs: 0.36 }
      ];
      for (i = 0; i < setB.length; i++) {
        var d = setB[i];
        flameTongue(c, d.ang, R * 0.15, d.len, d.h, d.sw, d.ph, a.now, C.fafnirDeep, a.p2 ? C.fafnir : C.fafnirRed, a.p2 ? C.fafnirCore : C.fafnirHi, a.p2 ? '#fef9ea' : C.fafnirCore, 0.9, d.cs);
        /* central orange body overlay inside the white core gives the Fafnir heat ladder */
        if (i === setB.length - 1) flameTongue(c, d.ang, R * 0.22, d.len * 0.94, d.h * 0.86, d.sw, d.ph, a.now, C.fafnirRed, C.fafnir, C.fafnirHi, C.fafnirCore, 0.94, 0.50);
      }
      /* fangs near the maw */
      var fangN = low ? 2 : 5;
      for (i = 0; i < fangN; i++) {
        var fa = (i < fangN / 2 ? -1 : 1) * half * ((i % 3) * 0.24 + 0.28);
        var fb1 = polar(fa - 0.040, R * 0.16), fb2 = polar(fa + 0.040, R * 0.16), ft = polar(fa, R * 0.28);
        poly(c, [fb1[0], fb1[1], ft[0], ft[1], fb2[0], fb2[1]], C.fafnirDeep, 4, 0.72, true);
        poly(c, [fb1[0], fb1[1], ft[0], ft[1], fb2[0], fb2[1]], C.fafnirCore, 2, 0.92, true);
        if (!low) line(c, fb1[0], fb1[1], fb2[0], fb2[1], C.fafnir, 2, 0.8);
      }
      /* dragon scale shards riding the outer third */
      var scN2 = low ? 3 : 7;
      for (i = 0; i < scN2; i++) {
        var sa2 = (hash(i + 8, a.seed) - 0.5) * half * 1.5, sr2 = R * (0.58 + 0.28 * hash(i + 17, a.seed));
        var sp = polar(sa2, sr2);
        diaPx(c, sp[0], sp[1], 5, 7, C.fafnirDeep, 4, 0.58, true);
        diaPx(c, sp[0], sp[1], 4, 6, a.p2 ? C.fafnirHi : C.fafnir, 2, 0.76, false);
        bx(c, sp[0] + 1, sp[1] - 2, 2, 2, C.fafnirCore, 0.84);
      }
      var emN2 = low ? 3 : 10;
      for (i = 0; i < emN2; i++) {
        var ea = (hash(i + 31, a.seed) - 0.5) * half * 1.7, er = R * (0.34 + 0.60 * hash(i + 37, a.seed));
        var ep = polar(ea, er);
        bx(c, ep[0], ep[1], 3, 4, i % 2 ? C.fafnirHi : C.fafnirCore, 0.5 + 0.2 * Math.sin(a.now * 4 + i));
      }
    } else if (theme === 'scorch') {
      /* rulerAlter scorch: torn, whipping black/violet banner-flames. */
      var emp3 = !!a.empowered;
      var setS = low ? [
        { ang: -half * 0.50, len: R * 0.80, h: 0.15, sw: -0.13, ph: a.seed * 0.8, cs: 0.36 },
        { ang: half * 0.28, len: R * 0.88, h: 0.16, sw: 0.11, ph: a.seed * 1.4, cs: 0.38 }
      ] : [
        { ang: -half * 0.72, len: R * 0.66, h: 0.11, sw: -0.15, ph: a.seed * 2.2, cs: 0.34 },
        { ang: half * 0.70, len: R * 0.72, h: 0.12, sw: 0.15, ph: a.seed * 1.9, cs: 0.34 },
        { ang: -half * 0.34, len: R * 0.84, h: 0.16, sw: -0.11, ph: a.seed * 0.8, cs: 0.36 },
        { ang: half * 0.36, len: R * 0.90, h: 0.17, sw: 0.12, ph: a.seed * 1.4, cs: 0.38 }
      ];
      for (i = 0; i < setS.length; i++) {
        var sdef = setS[i];
        flameTongue(c, sdef.ang, R * 0.14, sdef.len, sdef.h, sdef.sw, sdef.ph, a.now, C.rulerDeep, emp3 ? C.rulerDark : '#4a1a4b', emp3 ? C.empViolet : C.ruler, C.rulerCore, 0.92, sdef.cs);
      }
      /* swallow-tail pennant tiles scattered inside the cone */
      var penN = low ? 2 : 5;
      for (i = 0; i < penN; i++) {
        var pa = (hash(i + 21, a.seed) - 0.5) * half * 1.45, pr = R * (0.44 + 0.42 * hash(i + 27, a.seed));
        var pp = polar(pa, pr);
        poly(c, [pp[0] - 8, pp[1], pp[0], pp[1] - 5, pp[0] + 8, pp[1], pp[0] + 2, pp[1] + 1, pp[0], pp[1] + 6, pp[0] - 2, pp[1] + 1], C.rulerDeep, 4, 0.68, true);
        poly(c, [pp[0] - 6, pp[1], pp[0], pp[1] - 3, pp[0] + 6, pp[1], pp[0], pp[1] + 4], emp3 ? C.empViolet : C.ruler, 2, 0.84, false);
        bx(c, pp[0] - 1, pp[1] - 3, 2, 6, C.rulerCore, 0.8);
      }
      var emN3 = low ? 2 : 6;
      for (i = 0; i < emN3; i++) {
        var eaa = (hash(i + 51, a.seed) - 0.5) * half * 1.65, err = R * (0.30 + 0.62 * hash(i + 57, a.seed));
        var epp = polar(eaa, err);
        bx(c, epp[0], epp[1], 2, 4, emp3 ? (i % 2 ? C.empGold : C.rulerCore) : (i % 2 ? C.rulerViolet : C.rulerCore), 0.48 + 0.2 * Math.sin(a.now * 3 + i));
      }
      if (!low && emp3) {
        for (i = 0; i < 3; i++) {
          var gp = polar(-half * 0.28 + i * half * 0.28, R * 0.52);
          starPx(c, gp[0], gp[1], 4, C.empGold, C.rulerCore, 0.74);
        }
      }
    } else {
      var rays = low ? 2 : 5;
      for (i = 0; i < rays; i++) {
        var ra = (-0.80 + 1.60 * i / Math.max(1, rays - 1)) * half;
        flameTongue(c, ra, R * 0.20, R * 0.86, 0.07, 0, i * 1.3, a.now, C.deep, C.fafnir, C.edge, C.core, 0.76, 0.45);
      }
    }
    c.restore();
  }

  /* ---------- circle accents (clipped inside the stock disc) ---------- */
  function accentCircle(c, theme, o, a) {
    var r = a.r;
    if (r < 10) return;
    var low = a.low, i, j, ang, rr, n, p, p2;
    c.save();
    c.beginPath(); c.arc(0, 0, r - 3, 0, TAU); c.clip();
    c.lineJoin = 'miter'; c.lineCap = 'butt';
    if (theme === 'poison') {
      /* Fafnir poison: toxic spiral ribbons + bubble clusters + droplets, no filled pool. */
      n = low ? 1 : 3;
      for (i = 0; i < n; i++) {
        var a0 = a.seed * 0.7 + i * 2.15;
        spiralRibbon(c, r * (0.20 + i * 0.09), r * (0.78 + i * 0.04), a0, 2.0 + i * 0.35, '#3c1c4c', C.poison, '#fee6fe', 0.86, 0.42, a.now * 0.2 + i);
        /* scale nicks on the outer ribbon */
        for (j = 0; j < (low ? 1 : 3); j++) {
          var aa = a0 + (2.0 + i * 0.35) * (0.50 + j * 0.17);
          p = polar(aa, r * (0.62 + i * 0.06));
          diaPx(c, p[0], p[1], 3, 4, '#3c1c4c', 3, 0.62, true);
          bx(c, p[0], p[1] - 2, 2, 2, '#feebfe', 0.76);
        }
      }
      var bub = low ? 2 : 5;
      for (i = 0; i < bub; i++) {
        ang = hash(i + 13, a.seed) * TAU + a.now * (i % 2 ? 0.18 : -0.14);
        rr = r * (0.36 + 0.30 * hash(i + 17, a.seed));
        var br = 4 + 4 * hash(i + 19, a.seed), px0 = Math.cos(ang) * rr, py0 = Math.sin(ang) * rr + Math.sin(a.now * 1.7 + i) * 2;
        c.globalAlpha = 0.42; c.strokeStyle = '#efcafc'; c.lineWidth = 2; c.beginPath(); c.arc(px0, py0, br, 0.2, TAU - 0.7); c.stroke();
        arcAt(c, px0, py0, br, 3.5, 5.3, '#8f5bb9', 2, 0.66);
        bx(c, px0 - br * 0.35, py0 - br * 0.42, 2, 2, '#fef4fe', 0.86);
        if (!low) bx(c, px0 + br * 0.25, py0 + br * 0.30, 2, 2, '#e6b9fb', 0.6);
      }
      for (i = 0; i < (low ? 1 : 3); i++) {
        ang = -PI / 2 + i * TAU / 3 + 0.6;
        p = polar(ang, r * 0.68);
        bx(c, p[0] - 1, p[1], 2, 6, '#efccfc', 0.52);
        bx(c, p[0] - 1, p[1] + 6, 2, 2, '#fef4fe', 0.74);
      }
    } else if (theme === 'ink') {
      /* Gilles ink: quill, page leaves and ink ribbons around the center label. */
      var pages = low ? 2 : 3;
      for (i = 0; i < pages; i++) {
        var pa2 = -PI / 2 + i * TAU / pages + 0.35;
        p = polar(pa2, r * 0.52);
        pageIcon(c, p[0], p[1], Math.max(11, r * 0.28), Math.max(15, r * 0.38), pa2 + PI / 2 + 0.20, i === 0, false, 0.92);
      }
      spiralRibbon(c, r * 0.30, r * 0.82, 2.2, 1.8, C.gillesDeep, C.ink, '#fee3fa', 0.86, 0.42, a.now * 0.15);
      if (low) spiralRibbon(c, r * 0.42, r * 0.80, 5.2, -1.1, C.gillesDeep, C.ink, null, 0.6, 0.5, 0);
      quillIcon(c, r * 0.46, -r * 0.50, r * 0.92, -0.72, C.gillesPale, '#fff6ff', C.gillesDeep, low ? 0.72 : 0.92);
      n = low ? 2 : 6;
      for (i = 0; i < n; i++) {
        ang = hash(i + 41, a.seed) * TAU;
        rr = r * (0.56 + 0.34 * hash(i + 43, a.seed));
        p = polar(ang, rr);
        bx(c, p[0], p[1], i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 2, i % 2 ? C.ink : '#fddaf6', 0.6);
        if (!low && i < 2) line(c, p[0], p[1], p[0] + 5, p[1] + 3, C.ink, 2, 0.48);
      }
    } else if (theme === 'brand') {
      /* rulerAlter brand: radial black-violet flame tongues + embers + tiny crest. */
      var emp4 = !!a.empowered;
      var deep4 = C.rulerDeep, mid4 = emp4 ? C.rulerDark : '#461a46', edge4 = emp4 ? C.empViolet : C.ruler, core4 = C.rulerCore;
      var pl = low ? 2 : 5;
      for (i = 0; i < pl; i++) {
        ang = -PI / 2 + i * TAU / pl + a.seed * 0.13;
        flameTongue(c, ang, r * 0.24, r * (0.88 - (i % 2) * 0.08), 0.19, (i % 2 ? 1 : -1) * 0.10, a.seed + i * 1.4, a.now, deep4, mid4, edge4, core4, 0.92, 0.40);
      }
      if (!low) {
        /* tiny crossed standard at the centre foot, behind the progress ring */
        line(c, -r * 0.20, r * 0.42, r * 0.10, r * 0.06, C.rulerDeep, 5, 0.6);
        line(c, r * 0.20, r * 0.42, -r * 0.10, r * 0.06, C.rulerDeep, 5, 0.6);
        line(c, -r * 0.18, r * 0.40, r * 0.08, r * 0.08, emp4 ? C.empGold : C.ruler, 2, 0.8);
        line(c, r * 0.18, r * 0.40, -r * 0.08, r * 0.08, C.rulerViolet, 2, 0.75);
      }
      var emN4 = low ? 2 : 6;
      for (i = 0; i < emN4; i++) {
        ang = hash(i + 61, a.seed) * TAU;
        rr = r * (0.42 + 0.36 * hash(i + 67, a.seed)) - 5 * frac(a.now * 0.5 + i * 0.23);
        p = polar(ang, rr);
        bx(c, p[0], p[1], 2, 4, emp4 ? (i % 2 ? C.empGold : C.rulerCore) : (i % 2 ? C.rulerViolet : C.fafnirHi), 0.5 + 0.2 * Math.sin(a.now * 3 + i));
      }
    } else if (theme === 'arrow') {
      /* skBow landing: crosshair, four brackets and fletched arrowheads pointing inward. */
      for (i = 0; i < 4; i++) {
        ang = i * PI / 2;
        var c1 = polar(ang, r * 0.36), c2 = polar(ang, r * 0.78);
        line(c, c1[0], c1[1], c2[0], c2[1], C.deep, 4, 0.62);
        line(c, c1[0], c1[1], c2[0], c2[1], C.edge, 2, 0.82);
        if (!low) {
          var f1 = polar(ang + PI / 4, r * 0.62), f2 = polar(ang - PI / 4, r * 0.62);
          bx(c, f1[0] - 1, f1[1] - 2, 2, 5, C.core, 0.78);
          bx(c, f2[0] - 1, f2[1] - 2, 2, 5, C.core, 0.78);
        }
        if (i % 2 === 0 ? true : !low) {
          var b1 = polar(ang - 0.22, r * 0.80), b2 = polar(ang + 0.22, r * 0.80);
          c.beginPath(); c.arc(0, 0, r * 0.80, ang - 0.22, ang + 0.22); c.globalAlpha = 0.72; c.strokeStyle = i % 2 ? C.fafnirHi : C.core; c.lineWidth = 2; c.stroke();
          bx(c, b1[0] - 1, b1[1] - 1, 3, 3, C.fafnirHi, 0.7); bx(c, b2[0] - 1, b2[1] - 1, 3, 3, C.fafnirHi, 0.7);
        }
      }
      for (i = 0; i < (low ? 2 : 4); i++) {
        ang = i * PI / 2 + PI / 4;
        p = polar(ang, r * 0.54);
        var dir = ang + PI;
        line(c, p[0], p[1], p[0] + Math.cos(dir) * 10, p[1] + Math.sin(dir) * 10, C.deep, 4, 0.55);
        line(c, p[0], p[1], p[0] + Math.cos(dir) * 9, p[1] + Math.sin(dir) * 9, C.core, 2, 0.82);
        var pp1 = polar(ang + 0.42, r * 0.52);
        bx(c, pp1[0] - 1, pp1[1] - 1, 2, 2, C.edge, 0.75);
      }
      starPx(c, 0, 0, Math.min(7, r * 0.16), C.core, C.core, 0.76);
    } else if (theme === 'fall') {
      /* falling rocks: jagged pixel chunks, trailing dust and ground chips. */
      n = low ? 2 : 4;
      for (i = 0; i < n; i++) {
        ang = hash(i + 71, a.seed) * TAU;
        rr = r * (0.18 + 0.38 * hash(i + 73, a.seed));
        p = polar(ang, rr);
        var rs = r * (0.14 + 0.11 * hash(i + 79, a.seed));
        var rot = ang + 0.4;
        var base = rot;
        var rpts = [p[0] + Math.cos(base) * rs, p[1] + Math.sin(base) * rs * 0.7, p[0] + Math.cos(base + 1.2) * rs * 0.8, p[1] + Math.sin(base + 1.2) * rs, p[0] + Math.cos(base + 2.2) * rs, p[1] + Math.sin(base + 2.2) * rs * 0.8, p[0] + Math.cos(base + 3.1) * rs * 0.85, p[1] + Math.sin(base + 3.1) * rs * 0.7, p[0] + Math.cos(base + 4.2) * rs * 0.7, p[1] + Math.sin(base + 4.2) * rs];
        poly(c, rpts, C.fafnirDeep, 5, 0.72, true);
        poly(c, rpts, C.fafnirHi, 2, 0.82, false);
        line(c, p[0] - rs * 0.2, p[1] - rs * 0.3, p[0] + rs * 0.2, p[1] + rs * 0.1, C.core, 2, 0.8);
        line(c, p[0], p[1] - rs * 0.9, p[0] + 2, p[1] - rs * 1.8, C.fafnirHi, 2, 0.46);
        if (!low) bx(c, p[0] + rs * 0.7, p[1] - rs * 1.5, 2, 4, C.edge, 0.4);
      }
      starPx(c, 0, 0, Math.min(9, r * 0.2), C.fafnirHi, C.core, 0.8);
      for (i = 0; i < (low ? 2 : 5); i++) {
        ang = i * TAU / 5 + 0.4;
        p = polar(ang, r * 0.55);
        line(c, p[0] * 0.5, p[1] * 0.5, p[0], p[1], C.fafnirDeep, 4, 0.4);
        line(c, p[0] * 0.5, p[1] * 0.5, p[0], p[1], C.edge, 2, 0.55);
      }
    } else {
      for (i = 0; i < (low ? 2 : 4); i++) {
        ang = -PI / 4 + i * PI / 2;
        p = polar(ang, r * 0.58);
        line(c, p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6, C.deep, 4, 0.5);
        line(c, p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5, C.edge, 2, 0.66);
      }
      for (i = 0; i < (low ? 2 : 4); i++) {
        ang = i * PI / 2;
        p = polar(ang, r * 0.55);
        diaPx(c, p[0], p[1], 4, 7, C.core, 2, 0.72, true);
      }
    }
    c.restore();
  }

  /* ================= boss phase layer (drawn below danger) ================= */
  function fafnirWing(c, side, low) {
    c.save(); c.scale(side, 1);
    var bx0 = 30, by0 = -24, wristX = low ? 92 : 112, wristY = -52;
    poly(c, [bx0, by0, wristX - 12, wristY + 6, wristX, wristY, wristX - 10, wristY + 12], C.fafnirDeep, 8, 0.68, true);
    poly(c, [bx0, by0, wristX - 12, wristY + 6, wristX, wristY, wristX - 10, wristY + 12], C.fafnir, 2.5, 0.86, false);
    line(c, bx0 + 3, by0 - 1, wristX - 14, wristY + 4, C.fafnirHi, 2, 0.72);
    var nF = low ? 2 : 4;
    for (var i = 0; i < nF; i++) {
      var f = 0.60 + 0.12 * i;
      var fx = bx0 + (wristX - bx0) * f, fy = by0 + (wristY - by0) * f;
      var len = (low ? 44 : 56) - i * 7;
      var tipX = fx + len * 0.56, tipY = fy + len * 0.94 - i * 3;
      var wb = (low ? 10 : 14) - i * 1.2;
      var fpts = [fx - wb, fy - 1, fx + 5, fy - 9, tipX, tipY, fx + wb + 5, fy + 8, fx + 1, fy + 2];
      poly(c, fpts, C.fafnirDeep, 6, 0.62, true);
      poly(c, fpts, C.fafnir, 2.4, 0.86, false);
      poly(c, [fx + 1, fy + 1, tipX - 7, tipY - 7, tipX - 2, tipY - 3, fx + 4, fy + 4], C.fafnirHi, 2, 0.82, true);
      starPx(c, tipX, tipY, 4, C.fafnirCore, C.fafnirCore, 0.72);
      /* feather barbs */
      line(c, fx + (tipX - fx) * 0.35, fy + (tipY - fy) * 0.35, fx + (tipX - fx) * 0.40 - 7, fy + (tipY - fy) * 0.46, C.fafnirDeep, 4, 0.55);
      line(c, fx + (tipX - fx) * 0.35, fy + (tipY - fy) * 0.35, fx + (tipX - fx) * 0.40 - 6, fy + (tipY - fy) * 0.46, C.fafnirHi, 2, 0.74);
    }
    c.restore();
  }
  function fafnirCrossing(c, grow, low) {
    var alpha = 1 - grow, R = 58 + 72 * grow, i, ang;
    var nBlades = low ? 2 : 4;
    for (i = 0; i < nBlades; i++) {
      ang = (i < nBlades / 2 ? -1 : 1) * (0.48 + (i % 2) * 0.40);
      var a0 = -PI / 2 + ang, a1 = -PI / 2 + ang + (ang < 0 ? -0.30 : 0.30);
      var rb = R - 8, rt = R + 34;
      var p0 = polar(a0, rb), p1 = polar(a1, rb), pt = polar((a0 + a1) * 0.5 + (ang < 0 ? -0.06 : 0.06), rt);
      poly(c, [p0[0], p0[1], p1[0], p1[1], pt[0], pt[1]], C.fafnirDeep, 6, 0.56 * alpha, true);
      poly(c, [p0[0], p0[1], p1[0], p1[1], pt[0], pt[1]], C.fafnir, 2.4, 0.84 * alpha, false);
      line(c, (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, pt[0], pt[1], C.fafnirHi, 2, 0.85 * alpha);
      starPx(c, pt[0], pt[1], 4, C.fafnirCore, C.fafnirCore, 0.8 * alpha);
    }
    var nSh = low ? 4 : 12;
    for (i = 0; i < nSh; i++) {
      ang = i * TAU / nSh + 0.24;
      var rs = R + 18 + 28 * hash(i + 4, 7);
      var sp = polar(ang, rs);
      bx(c, sp[0], sp[1], i % 3 ? 2 : 4, i % 3 ? 4 : 2, i % 2 ? C.fafnirHi : C.fafnirCore, 0.7 * alpha);
    }
    /* asymmetric long claw trails, not a ring */
    for (i = 0; i < (low ? 1 : 2); i++) {
      var aA = -2.15 + i * 2.25;
      taperedArc(c, 38 + i * 8, aA, 1.22, 11, C.fafnirDeep, C.fafnir, C.fafnirCore, 0.82 * alpha, 0.5);
    }
  }
  function drawFafnirLayer(c, e, now, low, view) {
    var ratio = e.maxHp > 0 ? clamp(e.hp / e.maxHp, 0, 1) : 1;
    if (ratio > 0.5) return false;
    var uid = (e.uid | 0) || 1, i, ang, rr, ph;
    var cross = ratio > 0.42 ? smooth(0.42, 0.50, ratio) : 0;
    var grow = cross > 0 ? 1 - cross : 1;
    c.save();
    c.translate(snap(e.x), snap(e.y));
    /* molten fissures under the boss */
    var cracks = low ? 2 : 5;
    for (i = 0; i < cracks; i++) {
      ang = hash(i + 11, uid) * TAU;
      var bend = (hash(i + 12, uid) - 0.5) * 0.28;
      var p0 = polar(ang, 18), p1 = polar(ang + bend * 0.5, 30 + 6 * hash(i + 13, uid)), p2 = polar(ang + bend, 48 + 16 * hash(i + 14, uid));
      poly(c, [p0[0], p0[1], p1[0], p1[1], p2[0], p2[1]], C.fafnirDeep, 5, 0.56, true);
      poly(c, [p0[0], p0[1], p1[0], p1[1], p2[0], p2[1]], C.fafnir, 2, 0.62 + 0.12 * Math.sin(now * 4 + i), false);
      poly(c, [p0[0], p0[1], p1[0] + 1, p1[1], p2[0] - 1, p2[1]], C.fafnirCore, 2, 0.52, false);
    }
    /* coiled scaled tail, asymmetric right-bottom */
    var tailPts = low ? [[4, 26], [38, 40], [76, 34]] : [[0, 26], [22, 38], [48, 44], [72, 40], [94, 28], [106, 8], [108, -10]];
    for (i = 0; i < tailPts.length; i++) {
      var ts = Math.max(4, 11 - i * 1.1);
      diaPx(c, tailPts[i][0], tailPts[i][1], ts, ts * 1.18, C.fafnirDeep, 5, 0.64, true);
      diaPx(c, tailPts[i][0], tailPts[i][1], ts - 2, ts * 1.18 - 2, i > tailPts.length - 3 ? C.fafnirHi : C.fafnir, 2, 0.76, false);
      if (i % 2 === 0) bx(c, tailPts[i][0] - 1, tailPts[i][1] - 2, 2, 2, C.fafnirCore, 0.8);
    }
    var tip = tailPts[tailPts.length - 1];
    poly(c, [tip[0] - 3, tip[1] + 2, tip[0] + 8, tip[1] - 18, tip[0] + 14, tip[1] - 4, tip[0] + 4, tip[1] + 4], C.fafnirDeep, 5, 0.64, true);
    line(c, tip[0] + 4, tip[1] - 2, tip[0] + 10, tip[1] - 15, C.fafnirHi, 2, 0.82);
    starPx(c, tip[0] + 9, tip[1] - 16, 5, C.fafnirCore, C.fafnirCore, 0.76);
    /* wings spread behind the boss */
    fafnirWing(c, -1, low);
    fafnirWing(c, 1, low);
    /* secondary inner wing glints + a small gold eye-diamond above the stand line */
    for (i = -1; i <= 1; i += 2) {
      if (!low) {
        line(c, i * 34, -24, i * 58, -36, C.fafnirDeep, 4, 0.58);
        line(c, i * 35, -25, i * 57, -36, C.fafnirHi, 2, 0.72);
        bx(c, i * 62, -39, 2, 2, C.fafnirCore, 0.8);
      }
    }
    /* P2 crown sigil: three tilted shards, no full ring */
    if (!low) {
      crownIcon(c, -44, -46, 10, C.fafnirDeep, C.fafnirHi, C.fafnirCore, C.fafnir, 0.82);
    }
    /* rising gold/ember scale chips */
    var embers = low ? 2 : 7;
    for (i = 0; i < embers; i++) {
      ph = frac(now * 0.82 + hash(i + 21, uid));
      ang = hash(i + 22, uid) * TAU;
      rr = 38 + 40 * hash(i + 23, uid);
      bx(c, Math.cos(ang) * rr, Math.sin(ang) * rr - 8 - 24 * ph, i % 3 ? 2 : 4, i % 3 ? 4 : 2, i % 2 ? C.fafnirHi : C.fafnir, 0.62 * (1 - ph * 0.7));
    }
    if (ratio > 0.42) {
      c.save();
      c.globalAlpha = 1;
      fafnirCrossing(c, grow, low);
      c.restore();
    }
    c.restore();
    return true;
  }

  function drawGillesLayer(c, e, now, low, view) {
    var page = (e.cycle | 0), active = ((page % 4) + 4) % 4, uid = (e.uid | 0) || 1, i;
    var casting = !!(e.actions && e.actions.length);
    var pulse = 0.5 + 0.5 * Math.sin(now * 8);
    var sc = clamp((e.r || 28) / 28, 0.92, 1.28);
    var angs = [-2.32, -0.72, 0.68, 2.34];
    c.save();
    c.translate(snap(e.x), snap(e.y));
    c.scale(sc, sc);
    c.lineJoin = 'miter'; c.lineCap = 'butt';
    /* four parchment leaves on a wide lectern ring; every page is bright enough to read as a page */
    var pageR = casting ? 84 : 70;
    for (i = 0; i < 4; i++) {
      var pp = polar(angs[i], pageR);
      pageIcon(c, pp[0], pp[1], casting ? 24 : 20, casting ? 32 : 27, angs[i] + PI / 2 + (i % 2 ? 0.18 : -0.16), i === active, casting, 0.95);
    }
    if (casting) {
      /* big fan pages outside the caster silhouette; active leaf is whiter + larger */
      var fanIdx = low ? [active, (active + 1) % 4] : [0, 1, 2, 3];
      for (i = 0; i < fanIdx.length; i++) {
        var fi = fanIdx[i], fa = angs[fi], fp = polar(fa, low ? 96 : 108);
        if (fi === active) starPx(c, fp[0] + Math.cos(fa) * 8, fp[1] + Math.sin(fa) * 8, 7, C.gillesPale, '#ffffff', 0.9);
        pageIcon(c, fp[0], fp[1], fi === active ? 34 : 28, fi === active ? 44 : 37, fa + PI / 2 + (fi % 2 ? 0.20 : -0.18), fi === active, true, fi === active ? 1 : 0.92);
        if (!low) {
          /* hanging chapter ribbon from each casting leaf */
          var rp = polar(fa, 140);
          line(c, fp[0], fp[1] - 12, rp[0], rp[1] - 8, C.gillesDeep, 4, 0.64);
          line(c, fp[0], fp[1] - 12, rp[0], rp[1] - 8, fi === active ? C.gillesHi : C.gilles, 2, 0.84);
          diaPx(c, rp[0], rp[1] - 8, 4, 6, C.gillesDeep, 4, 0.74, true);
          diaPx(c, rp[0], rp[1] - 8, 2, 4, fi === active ? C.page : C.gillesPale, 2, 0.9, false);
        }
      }
      /* large white-pink quill on the open side, ink streams as unequal crescents outside sprite */
      quillIcon(c, -92, -72, low ? 66 : 88, 2.38, C.gillesPale, '#fff6ff', C.gillesDeep, low ? 0.8 : 0.95);
      taperedArc(c, low ? 94 : 110, 0.55, 1.12, 13, C.gillesDeep, C.gilles, C.gillesPale, 0.86, 0.44);
      taperedArc(c, low ? 86 : 102, -2.70, 0.92, 11, C.gillesDeep, C.gillesHi, '#fff6ff', 0.78, 0.44);
      if (!low) {
        taperedArc(c, 122, 2.62, -0.62, 9, C.gillesDeep, C.gilles, null, 0.68, 0.44);
        taperedArc(c, 66, 1.32, 0.72, 9, C.gillesDeep, C.gillesHi, C.gillesPale, 0.7, 0.44);
      }
      /* orbiting ink droplets, never a full ring */
      var drops = low ? 2 : 8;
      for (i = 0; i < drops; i++) {
        var da = i * TAU / drops + now * 0.32 + 0.3, dr = 118 + 7 * Math.sin(now * 2.1 + i * 1.3);
        var dp = polar(da, dr);
        bx(c, dp[0] - 1, dp[1] - 2, 3, 6, i % 2 ? C.gillesHi : C.gillesPale, 0.62 + 0.2 * pulse);
        bx(c, dp[0] - 1, dp[1] + 5, 2, 2, C.gillesPale, 0.5);
        if (!low && i % 2 === 0) bx(c, dp[0] - 4, dp[1] - 5, 2, 3, C.gillesHi, 0.46);
      }
      /* two chant punctuation columns floating beyond the quill */
      if (!low) {
        for (i = 0; i < 3; i++) {
          var gp = polar(-PI * 0.58 + i * 0.16, 124 - i * 4);
          bx(c, gp[0] - 3, gp[1] - 5, 2, 10, C.gillesDeep, 0.6); bx(c, gp[0], gp[1] - 4, 5, 2, C.gillesHi, 0.82);
          bx(c, gp[0] - 1, gp[1] + 1, 4, 2, C.gillesPale, 0.72);
        }
      }
    } else {
      /* idle: one ink comma, drifting punctuation and a faint reading mark (reduced in low) */
      taperedArc(c, 88, 0.92, 0.78, 10, C.gillesDeep, C.gilles, C.gillesPale, 0.68, 0.46);
      if (!low) {
        taperedArc(c, 78, -2.5, -0.55, 7, C.gillesDeep, C.gillesHi, null, 0.52, 0.46);
        for (i = 0; i < 5; i++) {
          var ph = frac(now * 0.34 + hash(i + 3, uid));
          var ia = i * TAU / 5 + 0.4 + now * 0.18;
          var ip = polar(ia, 80 - 10 * ph);
          bx(c, ip[0] - 1, ip[1] - 2 - 6 * ph, 2, 5, i % 2 ? C.gillesHi : C.gillesPale, 0.5 * (1 - ph * 0.5));
        }
      }
    }
    /* reading arc tied to the active page, outside the caster silhouette */
    var activeAng = angs[active];
    arcAt(c, 0, 0, casting ? 64 : 55, activeAng - 0.42, activeAng + 0.42, C.gillesDeep, 4, 0.58);
    arcAt(c, 0, 0, casting ? 64 : 55, activeAng - 0.36, activeAng + 0.36, casting ? C.gillesHi : C.gilles, 2, 0.76 + (casting ? 0.12 * pulse : 0));
    var tipArc = polar(activeAng + 0.42, casting ? 64 : 55);
    bx(c, tipArc[0] - 2, tipArc[1] - 2, 4, 4, C.page, 0.92);
    if (casting) starPx(c, tipArc[0], tipArc[1], 5, C.gillesPale, C.page, 0.86);
    c.restore();
    return true;
  }

  function drawRulerLayer(c, e, now, low, view) {
    var absorbing = e.absorbAt != null && !e.empowered && now >= e.absorbAt && now < (e.absorbUntil || 0);
    var emp = !!e.empowered;
    if (!absorbing && !emp) return false;
    var uid = (e.uid | 0) || 1, i, ang, rr, R, ph;
    var LA = TAU / 7, PH = 0.3; // matches enemies.js leylines angle i*2PI/7+.3
    c.save();
    c.translate(snap(e.x), snap(e.y));
    c.lineJoin = 'miter'; c.lineCap = 'butt';

    if (absorbing) {
      var dur = Math.max(0.001, (e.absorbUntil || 0) - e.absorbAt);
      var p = clamp((now - e.absorbAt) / dur, 0, 1), grow = easeOut(p);
      /* 7 local leyline chains aligned to the real 7 leyline angles, jagged inward flow */
      for (i = 0; i < 7; i++) {
        ang = PH + i * LA;
        var rIn = 34, rOut = 88 + 7 * hash(i + 5, uid);
        var pIn = polar(ang, rIn), pOut = polar(ang, rOut);
        line(c, pIn[0], pIn[1], pOut[0], pOut[1], C.rulerDeep, 5, 0.62);
        line(c, pIn[0], pIn[1], pOut[0], pOut[1], C.rulerViolet, 2, 0.82);
        for (var seg = 1; seg <= (low ? 1 : 3); seg++) {
          var sr = rIn + (rOut - rIn) * seg / 4;
          var sp = polar(ang, sr);
          diaPx(c, sp[0], sp[1], 5 - seg, 6 - seg, C.rulerDeep, 3, 0.66, true);
          diaPx(c, sp[0], sp[1], 3, 4, seg % 2 ? C.ruler : C.rulerViolet, 2, 0.84, false);
          if (!low) bx(c, sp[0] - 1, sp[1] - 1, 2, 2, C.rulerCore, 0.88);
        }
        /* inward-pointing white-hot arrowhead near the boss */
        var hd = polar(ang, rIn - 4);
        poly(c, [hd[0] + Math.cos(ang + 2.5) * 7, hd[1] + Math.sin(ang + 2.5) * 7, pIn[0], pIn[1], hd[0] + Math.cos(ang - 2.5) * 7, hd[1] + Math.sin(ang - 2.5) * 7], C.rulerDeep, 4, 0.7, true);
        poly(c, [hd[0] + Math.cos(ang + 2.5) * 5, hd[1] + Math.sin(ang + 2.5) * 5, pIn[0] + Math.cos(ang) * 3, pIn[1] + Math.sin(ang) * 3, hd[0] + Math.cos(ang - 2.5) * 5, hd[1] + Math.sin(ang - 2.5) * 5], C.rulerCore, 2, 0.9, true);
        /* inward-moving energy packets along each chain */
        var pk = low ? (i % 4 === 0 ? 2 : 0) : 2;
        for (var q = 0; q < pk; q++) {
          ph = frac(p * 1.25 + i * 0.13 + q * 0.5);
          rr = rOut - (rOut - rIn - 8) * ph;
          var pp = polar(ang, rr);
          var tail = polar(ang, rr + 11);
          line(c, pp[0], pp[1], tail[0], tail[1], C.rulerViolet, 3, 0.62 * (1 - ph * 0.35));
          diaPx(c, pp[0], pp[1], 5, 7, C.rulerDeep, 4, 0.8, true);
          diaPx(c, pp[0], pp[1], 3, 5, q === 0 ? C.rulerCore : C.rulerViolet, 2, 0.94, false);
          bx(c, pp[0] - 1, pp[1] - 1, 2, 3, C.core, 0.9);
        }
      }
      /* cradling violet wing arcs, one on each side, with a white-hot leading end */
      taperedArc(c, 70, -2.54, 1.18, 15, C.rulerDeep, C.rulerViolet, C.rulerCore, 0.86, 0.44);
      taperedArc(c, 70, 0.60, 1.18, 15, C.rulerDeep, C.ruler, C.rulerCore, 0.84, 0.44);
      if (!low) {
        taperedArc(c, 58, -0.42, 0.82, 11, C.rulerDeep, C.rulerViolet, C.rulerCore, 0.72, 0.42);
        taperedArc(c, 58, 2.72, 0.82, 11, C.rulerDeep, C.rulerViolet, C.rulerCore, 0.72, 0.42);
      }
      /* black-violet ground flames beside the feet, flame tips white */
      var fl = low ? 1 : 2;
      for (i = 0; i < fl; i++) {
        var fa = i ? 0.85 : -0.85;
        flameTongue(c, -PI / 2 + fa, 12, 46 + 8 * grow, 0.22, fa * 0.5, i * 2.1, now, C.rulerDeep, '#491a4b', C.rulerViolet, C.rulerCore, 0.84, 0.4);
      }
      /* closing time notches at 7 angles: brighter and closer to the core as p rises */
      for (i = 0; i < 7; i++) {
        ang = PH + i * LA + 0.15;
        rr = 94 - 28 * grow;
        var np = polar(ang, rr);
        bx(c, np[0] - 1, np[1] - 2, 2, 4, i % 2 ? C.rulerViolet : C.rulerCore, 0.72 + 0.16 * Math.sin(now * 7 + i));
      }
    }

    if (emp) {
      /* awakened steady form: 7 asymmetric feather-spines, two horn flames, orbiting crescents, shards */
      for (i = 0; i < 7; i++) {
        ang = PH + i * LA;
        var lenF = 92 + (i % 2 ? 12 : 0) + 6 * Math.sin(i * 1.3 + uid);
        var pBase = polar(ang, 34), pTip = polar(ang, lenF);
        /* wing bone */
        line(c, pBase[0], pBase[1], pTip[0], pTip[1], C.rulerDeep, 5, 0.66);
        line(c, pBase[0], pBase[1], pTip[0], pTip[1], i % 2 ? C.empViolet : C.rulerViolet, 2.4, 0.86);
        /* feather blade at the tip with a white edge */
        var pA = polar(ang - 0.11, lenF - 18), pB = polar(ang + 0.11, lenF - 18);
        var pTA = polar(ang - 0.03, lenF + 9), pTB = polar(ang + 0.08, lenF + 4);
        poly(c, [pA[0], pA[1], pTA[0], pTA[1], pTB[0], pTB[1], pB[0], pB[1]], C.rulerDeep, 4, 0.76, true);
        poly(c, [pA[0], pA[1], pTA[0], pTA[1], pTB[0], pTB[1], pB[0], pB[1]], i % 2 ? C.rulerCore : C.empViolet, 2, 0.92, false);
        line(c, pBase[0], pBase[1], pA[0], pA[1], C.rulerCore, 2, 0.66);
        if (!low) {
          var pm = polar(ang, 38 + (lenF - 38) * 0.46), ps = polar(ang + 0.12, 38 + (lenF - 38) * 0.34);
          poly(c, [pm[0], pm[1], ps[0], ps[1], pTip[0], pTip[1]], C.rulerDeep, 4, 0.58, true);
          line(c, pm[0], pm[1], pTip[0], pTip[1], C.ruler, 2, 0.68);
          if (i % 2 === 0) bx(c, pTip[0] - 2, pTip[1] - 2, 4, 4, C.empGold, 0.76);
        }
        /* base scale gem */
        var pg = polar(ang, 40);
        diaPx(c, pg[0], pg[1], 4, 6, C.rulerDeep, 4, 0.74, true);
        diaPx(c, pg[0], pg[1], 2, 4, C.rulerCore, 2, 0.9, false);
      }
      /* two tall black-violet horn flames on either side, asymmetric heights */
      flameTongue(c, -2.18 + 0.05 * Math.sin(now * 1.4), 34, 126, 0.20, 0.10, 0.7, now, C.rulerDeep, '#491a4b', C.empViolet, C.rulerCore, 0.94, 0.38);
      flameTongue(c, -0.96 + 0.05 * Math.sin(now * 1.1 + 1.4), 34, 112, 0.18, -0.09, 2.3, now, C.rulerDeep, '#491a4b', C.rulerViolet, C.rulerCore, 0.92, 0.38);
      if (!low) {
        flameTongue(c, -1.62, 42, 86, 0.15, 0.02, 4.1, now, C.rulerDeep, C.rulerDark, C.ruler, C.empGold, 0.74, 0.48);
      }
      /* two counter-rotating orbit crescents; low drops them */
      if (!low) {
        var oa = now * 0.55;
        taperedArc(c, 94, oa, 0.72, 10, C.rulerDeep, C.empViolet, C.rulerCore, 0.8, 0.46);
        taperedArc(c, 104, PI - oa * 0.8, -0.58, 9, C.rulerDeep, C.ruler, C.empGold, 0.72, 0.46);
      }
      /* floating shards, extra in awakened */
      var sh = low ? 2 : 8;
      for (i = 0; i < sh; i++) {
        ang = hash(i + 31, uid) * TAU + now * 0.12 * (i % 2 ? 1 : -1);
        rr = 56 + 42 * hash(i + 37, uid) + 4 * Math.sin(now * 2.2 + i);
        var ps2 = polar(ang, rr);
        bx(c, ps2[0] - 1, ps2[1] - 2, i % 3 ? 2 : 4, i % 3 ? 4 : 2, i % 2 ? (i % 4 ? C.rulerViolet : C.empGold) : C.rulerCore, 0.58 + 0.2 * Math.sin(now * 4 + i));
      }
      /* read-only awakening flare keyed to absorbUntil, outward feather blades not a full ring */
      if (e.absorbUntil != null && now >= e.absorbUntil && now < e.absorbUntil + 0.8) {
        var fp = clamp((now - e.absorbUntil) / 0.8, 0, 1), fr = 62 + 76 * easeOut(fp), fade = 1 - fp;
        for (i = 0; i < 7; i++) {
          ang = PH + i * LA;
          var q0 = polar(ang, fr - 20), q1 = polar(ang, fr + (low ? 10 : 24));
          var wv = polar(ang + 0.16, fr - 8), wv2 = polar(ang - 0.16, fr - 8);
          poly(c, [q0[0], q0[1], q1[0], q1[1], wv[0], wv[1], wv2[0], wv2[1]], C.rulerDeep, 6, 0.72 * fade, true);
          poly(c, [q0[0], q0[1], q1[0], q1[1], wv[0], wv[1], wv2[0], wv2[1]], i % 2 ? C.empViolet : C.rulerCore, 2.4, 0.92 * fade, false);
          line(c, q0[0], q0[1], q1[0], q1[1], C.rulerCore, 2, 0.9 * fade);
          starPx(c, q1[0], q1[1], 5, C.rulerCore, C.rulerCore, 0.88 * fade);
        }
        var rays = low ? 4 : 10;
        for (i = 0; i < rays; i++) {
          ang = PH + i * TAU / rays + 0.18;
          var r0 = fr + 26 + 18 * hash(i + 51, uid), r1 = r0 + 16 + 14 * hash(i + 57, uid);
          var pa = polar(ang, r0), pb = polar(ang, r1);
          line(c, pa[0], pa[1], pb[0], pb[1], i % 3 === 0 ? C.empGold : C.empViolet, 2.4, 0.8 * fade);
          bx(c, pb[0] - 1, pb[1] - 1, 3, 3, C.rulerCore, 0.86 * fade);
        }
        if (!low) {
          taperedArc(c, fr, -2.6, 1.15, 13, C.rulerDeep, C.empViolet, C.rulerCore, 0.82 * fade, 0.44);
          taperedArc(c, fr, 0.55, 1.15, 13, C.rulerDeep, C.ruler, C.rulerCore, 0.8 * fade, 0.44);
        }
      }
    }
    c.restore();
    return true;
  }

  function drawBossPhase(ctx, state, now, low, view) {
    if (!ctx || !state || !state.enemies || !num(now) || !CFG.bossLayer || !laneReady()) return 0;
    var n = 0, list = state.enemies;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || e.boss !== true || !e.type || e.hp <= 0 || e.retired) continue;
      if (!num(e.x + e.y)) continue;
      if (view && !(e.x > view.x - 220 && e.x < view.x + view.w + 220 && e.y > view.y - 220 && e.y < view.y + view.h + 220)) continue;
      if (e.type === 'fafnir') { if (drawFafnirLayer(ctx, e, now, !!low, view)) n++; }
      else if (e.type === 'gillesCaster') { if (drawGillesLayer(ctx, e, now, !!low, view)) n++; }
      else if (e.type === 'rulerAlter') { if (drawRulerLayer(ctx, e, now, !!low, view)) n++; }
    }
    return n;
  }

  /* ================= non-danger enemy chrome (order / banner) ================= */
  function drawOrder(ctx, fx, u, low, state, env) {
    if (!fx) return false;
    var x = +fx.x, y = +fx.y, x2 = fx.x2 == null ? x : +fx.x2, y2 = fx.y2 == null ? y : +fx.y2;
    if (!num(x + y + x2 + y2)) return false;
    var dx = x2 - x, dy = y2 - y, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 6)) return false;
    u = clamp(num(u) ? u : 0, 0, 1);
    var fade = 1 - smooth(0.88, 1, u);
    if (fade <= 0.002) return false;
    var col = typeof fx.color === 'string' ? fx.color : '#f79d70', len = L;
    var width = Math.max(2, fx.width || 6), half = Math.max(5, width);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx));
    /* dark under-stroke, swaying serpentine command ribbon, no uniform neon pipe */
    line(ctx, 0, 0, len, 0, C.orderDeep, 5, 0.62 * fade);
    for (var seg = 0; seg < 5; seg++) {
      var s0 = len * seg / 5 + 4, s1 = len * (seg + 0.82) / 5;
      line(ctx, s0, 0, s1, 0, col, 2, (0.5 + 0.3 * (seg % 2)) * fade);
    }
    var arr = Math.min(11, len * 0.2);
    poly(ctx, [len - arr, -arr * 0.58, len, 0, len - arr, arr * 0.58, len - arr * 0.52, 0], C.orderDeep, 5, 0.8 * fade, true);
    poly(ctx, [len - arr, -arr * 0.46, len, 0, len - arr, arr * 0.46, len - arr * 0.55, 0], '#fce3c6', 2, 0.9 * fade, true);
    /* small swallow-tail banner markers riding the command line */
    var mk = low ? 1 : 3;
    for (var i = 0; i < mk; i++) {
      var f = frac(u * 1.2 + (i + 0.5) / mk);
      var px = 14 + (len - 34) * f, sy = -half * 0.9;
      var pts = [px - 7, sy + 2, px + 1, sy - 4, px + 9, sy + 1, px + 3, sy + 2, px + 1, sy + 6, px - 2, sy + 2];
      poly(ctx, pts, C.orderDeep, 4, 0.62 * fade, true);
      poly(ctx, pts, col, 2, 0.82 * fade, false);
      bx(ctx, px, sy, 2, 4, '#fdf0d8', 0.8 * fade);
    }
    /* short wing ticks, clipped to a narrow local band */
    if (!low) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, -half, len, half * 2); ctx.clip();
      for (i = 12; i < len - 8; i += 26) {
        line(ctx, i, -half * 0.52, i + 5, 0, C.orderDeep, 3, 0.5 * fade);
        line(ctx, i, half * 0.52, i + 5, 0, C.orderDeep, 3, 0.5 * fade);
        line(ctx, i + 1, -half * 0.50, i + 6, 0, '#fce3c6', 2, 0.42 * fade);
        line(ctx, i + 1, half * 0.50, i + 6, 0, '#fce3c6', 2, 0.38 * fade);
      }
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  function drawBanner(ctx, fx, u, low, state, env) {
    if (!fx) return false;
    var x = +fx.x, y = +fx.y, r = Math.max(8, +fx.radius || 112);
    if (!num(x + y)) return false;
    u = clamp(num(u) ? u : 0, 0, 1);
    var fade = 1 - smooth(0.82, 1, u);
    if (fade <= 0.002) return false;
    var tone = typeof fx.color === 'string' ? fx.color : '#f9b386';
    var e = easeOut(Math.min(1, u / 0.45)), rr = r * (0.56 + 0.31 * e);
    var lowA = !!low;
    ctx.save();
    ctx.translate(snap(x), snap(y));
    ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    /* four tapered banner-ribbon crescents; low keeps two.  radius never above 0.95*r */
    var segs = lowA ? 2 : 4;
    for (var i = 0; i < segs; i++) {
      var a0 = PI / 4 + i * TAU / segs + 0.16, sp = (TAU / segs) * 0.58;
      taperedArc(ctx, rr, a0, sp, 12, C.bannerDeep, tone, C.bannerCore, 0.84 * fade, 0.46);
      var tip = polar(a0 + sp, rr);
      poly(ctx, [tip[0] - 2, tip[1] - 1, tip[0] + 8, tip[1] + 3, tip[0] + 2, tip[1] + 6, tip[0] - 3, tip[1] + 2], C.bannerDeep, 4, 0.72 * fade, true);
      poly(ctx, [tip[0], tip[1] + 1, tip[0] + 7, tip[1] + 4, tip[0] + 2, tip[1] + 5], tone, 2, 0.84 * fade, false);
    }
    /* center rally banner: pole + swallow-tail pennant + folds + finial star */
    var s = clamp(rr / 112, 0.55, 1.15);
    var ph = 34 * s, fw = 30 * s, px = -12 * s;
    line(ctx, px, -ph, px, ph * 0.95, C.bannerDeep, 5, 0.78 * fade);
    line(ctx, px + 1, -ph + 2, px + 1, ph * 0.9, C.bannerCore, 2, 0.92 * fade);
    starPx(ctx, px + 1, -ph - 4, 6 * s, C.bannerCore, C.bannerCore, 0.95 * fade);
    var p0 = [px + 1, -ph], p1 = [px + 1 + fw, -ph + 11 * s], p2 = [px + 1 + fw * 0.65, -ph + 21 * s],
      p3 = [px + 1 + fw * 0.95, -ph + 32 * s], p4 = [px + 1 + fw * 0.34, -ph + 38 * s], p5 = [px + 1, -ph + 31 * s];
    poly(ctx, [p0[0], p0[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1], p4[0], p4[1], p5[0], p5[1]], C.bannerDeep, 6, 0.86 * fade, true);
    poly(ctx, [p0[0] + 2, p0[1] + 3, p1[0] - 4, p1[1] + 1, p2[0] - 3, p2[1] - 1, p3[0] - 4, p3[1] - 2, p4[0] - 2, p4[1] - 3, p5[0] + 2, p5[1] - 3], tone, 2, 0.88 * fade, false);
    poly(ctx, [p0[0] + 6, p0[1] + 8, p1[0] - 11, p1[1] + 1, p2[0] - 8, p2[1] + 1, p4[0] - 7, p4[1] - 6, p5[0] + 5, p5[1] - 8], C.bannerCore, 2, 0.72 * fade, false);
    line(ctx, px + 5, -ph + 15 * s, px + fw * 0.58, -ph + 20 * s, C.bannerDeep, 3, 0.6 * fade);
    line(ctx, px + 4, -ph + 22 * s, px + fw * 0.44, -ph + 28 * s, C.bannerCore, 2, 0.55 * fade);
    bx(ctx, px + 8 * s, -ph + 9 * s, 4, 4, C.bannerCore, 0.92 * fade);
    if (!lowA) {
      for (i = 0; i < 4; i++) {
        var ang = PI / 4 + i * PI / 2, cxm = Math.cos(ang) * rr * 0.96, cym = Math.sin(ang) * rr * 0.96;
        diaPx(ctx, cxm, cym, 4, 6, C.bannerDeep, 4, 0.72 * fade, true);
        diaPx(ctx, cxm, cym, 2, 4, i % 2 ? C.bannerCore : tone, 2, 0.86 * fade, false);
      }
      for (i = 0; i < 6; i++) {
        var pa = i * 1.12 + 0.3, pr = rr * (0.50 + 0.13 * (i % 3));
        bx(ctx, Math.cos(pa) * pr, Math.sin(pa) * pr + Math.sin(u * 5 + i), 2, 4, i % 2 ? C.bannerCore : tone, 0.48 * fade);
      }
    }
    ctx.restore();
    return true;
  }

  function registerRoutes(FX) {
    FX = FX || root.AllFX;
    if (!FX || typeof FX.register !== 'function' || !CFG.nonDangerRoutes) return false;
    if (installedFX === FX) return true;
    installedFX = FX;
    FX.register({
      id: 'enemy.order', kinds: ['order'], shapes: ['line'], lanes: ['strike'], tier: 'skill', priority: 60,
      replaceStock: true,
      when: function () { return CFG.enabled; },
      draw: function (ctx, fx, u, low, state, env) { return drawOrder(ctx, fx, u, low, state, env); }
    });
    FX.register({
      id: 'enemy.banner', kinds: ['banner'], shapes: ['circle'], lanes: ['effect'], tier: 'skill', priority: 60,
      replaceStock: true,
      when: function () { return CFG.enabled; },
      draw: function (ctx, fx, u, low, state, env) { return drawBanner(ctx, fx, u, low, state, env); }
    });
    return true;
  }

  function claimDanger(ctx, fx, state, now, low) {
    if (!ctx || !fx || fx.danger !== true || !laneReady()) return false;
    if (!num(now) || !num(+fx.x + +fx.y) || !num(+fx.start) || !num(+fx.end)) return false;
    if (now < fx.start || fx.end <= now) return false;
    var drew = false;
    ctx.save();
    try { drew = drawDanger(ctx, fx, state, now, !!low); }
    finally { ctx.restore(); }
    return drew;
  }

  function install(FX) {
    FX = FX || root.AllFX;
    if (!FX) return false;
    if (!FX.claimDanger || !FX.claimDanger.__allfxEnemy) {
      claimDanger.__allfxEnemy = true;
      FX.claimDanger = claimDanger;
    }
    FX.drawEnemyBoss = drawBossPhase;
    FX.enemy = api;
    registerRoutes(FX);
    return true;
  }

  function configure(opts) {
    if (opts) for (var k in opts) if (Object.prototype.hasOwnProperty.call(CFG, k)) CFG[k] = !!opts[k];
    return api;
  }
  function config() { return { enabled: CFG.enabled, requireLane: CFG.requireLane, dangerAccents: CFG.dangerAccents, bossLayer: CFG.bossLayer, nonDangerRoutes: CFG.nonDangerRoutes }; }

  var api = {
    version: 'allfx-enemy-2',
    claimDanger: claimDanger, drawBossPhase: drawBossPhase, drawDanger: drawDanger,
    drawOrder: drawOrder, drawBanner: drawBanner, registerRoutes: registerRoutes, install: install,
    configure: configure, config: config,
    colors: C, themes: { LINE_THEME: LINE_THEME, RING_THEME: RING_THEME, FAN_THEME: FAN_THEME, CIRCLE_THEME: CIRCLE_THEME },
    hash: hash
  };
  root.AllFXEnemy = api;
  install(root.AllFX);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
