/* V32 AllFX hero module - castoria (术呆 / Castoria) - V5 NP polish pass, pure render.
 * Motif family: astral orrery atlas (star-rails, crystal shards, rune cartouches, dew drops).
 * N/R/SR share 2px grid, teal under-strokes, aqua/gold star nodes, crystal kites and rune glyphs.
 * NP ward (radius 112, 2.1s) adds the five-beat Around Caliburn sequence: star-map seal ->
 * white-gold release flash -> upright blue/gold holy sword with astral halo -> star sea / ground
 * sparks / shockwaves -> residual broken halo and rising stars. Compact wards keep the shield form.
 * V5 polish: seal ring lifts into the halo, the pillar and halo rings retract/open continuously into
 * the afterglow, shock/petal/starfall entries ramp from zero, and clean 2px pale/gold edge lights,
 * leading star particles with tails and extra ring layers join the existing motif.
 * No RNG, clock or state writes; deterministic hash only. Every alpha reaches 0 at u=1; low keeps
 * the seal, sword, halo, release flash and nameplate while cutting particles and flash strength.
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX || typeof AFX.register !== 'function') throw new Error('castoria.js: load AllFX core first');
  var TAU = Math.PI * 2, PI = Math.PI, G = 2;
  var C = {
    ink: '#093440', deep: '#0e4d5a', body: '#1797a3', tone: '#6ef0e8', rim: '#b1ddf2',
    core: '#fdf9d5', white: '#ffffff', gold: '#f9de94', goldHi: '#fcf1c3', aqua: '#89f2ea',
    aquaDim: '#34a5ad', blueDim: '#4895ad',
    npInk: '#0a2233', npDeep: '#123c5a', starBlue: '#8ed8ff', starPale: '#e7f6ff',
    holy: '#ffe6a2', holyDeep: '#b5842f', bladeWhite: '#fffdf3'
  };
  var CFG = {
    grid: 2, fanReach: 0.94, fanHead0: 0.52, fanHeadEnd: 0.30, fanTailDelay: 0.26, fanTailPow: 2.0,
    fanTailMax: 0.22, fanFadeStart: 0.78, fanFadeK: 0.85,
    lineHead0Narrow: 0.50, lineHead0Wide: 0.40, lineHeadEnd: 0.26,
    narrowFadeStart: 0.66, wideFadeStart: 0.70, fadeK: 0.86,
    ringFadeStart: 0.70, runeFadeStart: 0.66, fieldFadeStart: 0.82, wardFadeStart: 0.80
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.2); }
  function hash(i, k) {
    var h = (Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function snap(v) { return Math.round(v / G) * G; }
  function seedOf(fx) { return ((fx.actionId | 0) * 0.41 + (fx.seed | 0) * 0.67); }
  function sweepSign(fx) {
    var s = fx.sweep;
    if (s === true) return 1;
    if (s === false) return -1;
    if (typeof s === 'string') {
      s = s.toLowerCase();
      if (s === 'cw' || s === '1' || s === '+1') return 1;
      if (s === 'ccw' || s === '-1') return -1;
    }
    s = +s;
    if (s > 0) return 1;
    if (s < 0) return -1;
    var f = fx.facing;
    if (f === true) return 1;
    if (f === false) return -1;
    f = +f;
    if (f > 0) return 1;
    if (f < 0) return -1;
    return ((fx.actionId | 0) & 1) ? 1 : -1;
  }
  function endFade(u) { return 1 - smooth(0.972, 1.0, u); }
  function resetState(ctx) {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
  }

  /* ---------- pixel primitives ---------- */
  function linePx(ctx, x0, y0, x1, y1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.5) return;
    th = th || 2;
    var n = Math.max(1, Math.ceil(len / G));
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1);
    for (var i = 0; i <= n; i++) {
      var x = snap(x0 + dx * i / n), y = snap(y0 + dy * i / n);
      ctx.fillRect(x - th / 2, y - th / 2, th, th);
    }
  }
  function strokePx(ctx, pts, color, alpha, th) {
    if (alpha <= 0.004 || !pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color; ctx.lineWidth = th || 1.5; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.stroke();
  }
  function fillRectSnap(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - w / 2, snap(y) - h / 2, w, h);
  }
  function poly(ctx, pts, fill, alpha) {
    if (alpha <= 0.004 || !pts.length) return;
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = snap(pts[i][0]), y = snap(pts[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fillStyle = fill; ctx.fill();
  }

  /* 4-point star node: diamond underlay, deep outline, aqua + gold arms, white core, 2px chips. */
  function starNode(ctx, x, y, r, ang, alpha, low, gold, eight) {
    if (alpha <= 0.004 || r <= 0.8) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    /* rotated diamond underlay */
    var dpts = [[0, -r * 0.82], [r * 0.82, 0], [0, r * 0.82], [-r * 0.82, 0]];
    var i, q;
    var under = [];
    for (i = 0; i < 4; i++) {
      q = dpts[i];
      under.push([x + ca * q[0] - sa * q[1], y + sa * q[0] + ca * q[1]]);
    }
    poly(ctx, under, gold ? C.deep : C.ink, alpha * 0.80);
    if (r < 3.0) {
      ctx.fillStyle = gold ? C.goldHi : C.white; ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillRect(snap(x) - 1, snap(y) - 1, 2, 2);
      if (!low) {
        ctx.fillRect(snap(x) - 1, snap(y) - 3, 2, 2); ctx.fillRect(snap(x) - 1, snap(y) + 1, 2, 2);
        ctx.fillRect(snap(x) - 3, snap(y) - 1, 2, 2); ctx.fillRect(snap(x) + 1, snap(y) - 1, 2, 2);
      }
      return;
    }
    if (!low) {
      linePx(ctx, x - ca * (r + 2), y - sa * (r + 2), x + ca * (r + 2), y + sa * (r + 2), C.deep, alpha * 0.72, 4);
      linePx(ctx, x + sa * (r + 1.6), y - ca * (r + 1.6), x - sa * (r + 1.6), y + ca * (r + 1.6), C.deep, alpha * 0.68, 4);
    }
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, gold ? C.gold : C.tone, alpha * 0.96, 2);
    linePx(ctx, x + sa * r * 0.92, y - ca * r * 0.92, x - sa * r * 0.92, y + ca * r * 0.92, gold ? C.goldHi : C.aqua, alpha * 0.92, 2);
    linePx(ctx, x - ca * r * 0.72, y - sa * r * 0.72, x + ca * r * 0.72, y + sa * r * 0.72, C.core, alpha, 2);
    if (!low) {
      linePx(ctx, x + sa * r * 0.58, y - ca * r * 0.58, x - sa * r * 0.58, y + ca * r * 0.58, C.white, alpha * 0.92, 2);
      if (eight) {
        var a2 = (ang || 0) + PI / 4;
        linePx(ctx, x - Math.cos(a2) * r * 0.58, y - Math.sin(a2) * r * 0.58, x + Math.cos(a2) * r * 0.58, y + Math.sin(a2) * r * 0.58, C.gold, alpha * 0.82, 2);
        linePx(ctx, x + Math.cos(a2 + PI / 2) * r * 0.58, y - Math.sin(a2 + PI / 2) * r * 0.58, x - Math.cos(a2 + PI / 2) * r * 0.58, y + Math.sin(a2 + PI / 2) * r * 0.58, C.tone, alpha * 0.82, 2);
      }
    }
    ctx.fillStyle = C.core; ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - 2, snap(y) - 2, 4, 4);
    if (!low && r >= 5) {
      ctx.fillStyle = C.white;
      ctx.fillRect(snap(x) - 1, snap(y) - 1, 2, 2);
      ctx.fillStyle = gold ? C.gold : C.aqua;
      ctx.fillRect(snap(x + ca * r * 0.62) - 1, snap(y + sa * r * 0.62) - 1, 2, 2);
      ctx.fillRect(snap(x - ca * r * 0.62) - 1, snap(y - sa * r * 0.62) - 1, 2, 2);
    }
  }

  /* crystal shard: two-tone kite, dark underlay, white glint, optional gold edge. */
  function crystal(ctx, x, y, len, wid, ang, alpha, low, gold) {
    if (alpha <= 0.004 || len <= 1) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    function P(lx, ly) { return [x + ca * lx - sa * ly, y + sa * lx + ca * ly]; }
    var tip = P(0, -len), rt = P(wid, 0), tail = P(0, len * 0.84), lf = P(-wid, 0);
    var under = [P(0, -len - 1.5), P(wid + 1.5, 0), P(0, len * 0.84 + 1.5), P(-wid - 1.5, 0)];
    poly(ctx, under, C.ink, alpha * 0.95);
    poly(ctx, [tip, rt, P(0, 0.2), lf], gold ? C.gold : C.tone, alpha * 0.94);
    poly(ctx, [P(0, 0.2), rt, tail, lf], gold ? C.body : C.body, alpha * 0.92);
    poly(ctx, [P(0, -len * 0.62), P(wid * 0.46, 0), P(0, 0.18), P(-wid * 0.46, 0)], gold ? C.goldHi : C.aqua, alpha * 0.86);
    linePx(ctx, tip[0], tip[1], tail[0], tail[1], C.core, alpha * 0.92, 2);
    if (!low) {
      linePx(ctx, lf[0], lf[1], rt[0], rt[1], C.deep, alpha * 0.55, 2);
      ctx.fillStyle = C.white; ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillRect(snap(x) - 1, snap(y) - 1, 2, 2);
    }
  }

  /* angular rune glyph (no fonts); size = half-height in px. */
  function runeGlyph(ctx, kind, size, alpha, color, low) {
    if (alpha <= 0.004 || size < 2) return;
    var col = color || C.core;
    var segs = [];
    var k = ((kind % 6) + 6) % 6;
    var h = size, w = size * 0.62;
    if (k === 0) { segs = [[0, -h, 0, h], [0, -h * 0.45, w, -h * 0.85], [0, -h * 0.05, w, -h * 0.45]]; }
    else if (k === 1) { segs = [[0, -h, 0, h], [0, -h * 0.25, w, h * 0.20], [0, h * 0.30, w, h * 0.75]]; }
    else if (k === 2) { segs = [[0, -h, 0, h], [-w, -h * 0.55, w, h * 0.55], [w, -h * 0.55, -w, h * 0.55]]; }
    else if (k === 3) { segs = [[0, -h, 0, h], [0, -h, w, -h * 0.55], [w, -h * 0.55, 0, 0], [0, 0, -w, -h * 0.55], [-w, -h * 0.55, 0, -h]]; }
    else if (k === 4) { segs = [[0, -h, 0, h], [-w, -h * 0.25, 0, -h * 0.85], [w, -h * 0.25, 0, -h * 0.85]]; }
    else { segs = [[0, -h, 0, h], [-w, h * 0.35, 0, -h * 0.1], [w, h * 0.35, 0, -h * 0.1], [-w, h, w, h]]; }
    function seg(a) { return [snap(a[0]), snap(a[1]), snap(a[2]), snap(a[3])]; }
    var i, s;
    for (i = 0; i < segs.length; i++) {
      s = seg(segs[i]);
      linePx(ctx, s[0], s[1], s[2], s[3], C.deep, alpha * 0.78, low ? 2 : 4);
    }
    for (i = 0; i < segs.length; i++) {
      s = seg(segs[i]);
      linePx(ctx, s[0], s[1], s[2], s[3], col, alpha * 0.96, 2);
    }
    fillRectSnap(ctx, 0, -h * 1.20, 2, 2, C.gold, alpha * 0.86);
    if (!low) fillRectSnap(ctx, 0, h * 1.18, 2, 2, C.aqua, alpha * 0.78);
  }

  /* ---------- orbit / arc helpers ---------- */
  function arcRun(ctx, r, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || Math.abs(a1 - a0) < 0.003) return;
    var n = Math.max(3, Math.min(100, Math.ceil(Math.abs(a1 - a0) * Math.max(4, r) / 4)));
    var i, a, x, y;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      a = a0 + (a1 - a0) * i / n;
      x = snap(Math.cos(a) * r); y = snap(Math.sin(a) * r);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.globalAlpha = clamp(alpha, 0, 1); ctx.strokeStyle = color; ctx.lineWidth = th || 2; ctx.lineCap = 'butt'; ctx.stroke();
  }
  function ellipseRun(ctx, rx, ry, rot, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || Math.abs(a1 - a0) < 0.003) return;
    var cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    var n = Math.max(4, Math.min(110, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 4)));
    var i, a, x, y, px, py;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      a = a0 + (a1 - a0) * i / n;
      x = Math.cos(a) * rx; y = Math.sin(a) * ry;
      px = x * cr - y * sr; py = x * sr + y * cr;
      if (i === 0) ctx.moveTo(snap(px), snap(py)); else ctx.lineTo(snap(px), snap(py));
    }
    ctx.globalAlpha = clamp(alpha, 0, 1); ctx.strokeStyle = color; ctx.lineWidth = th || 2; ctx.lineCap = 'butt'; ctx.stroke();
  }
  function ellipsePoint(rx, ry, rot, a) {
    var cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [snap(x * cr - y * sr), snap(x * sr + y * cr)];
  }
  /* 3-layer curved track: deep underlay, aqua body, tone highlight, optional core centering. */
  function layeredArc(ctx, r, a0, a1, alpha, mult, coreA, coreB, gold) {
    mult = mult || 1;
    arcRun(ctx, r, a0, a1, C.ink, 0.92 * alpha, 4.6 * mult);
    arcRun(ctx, r, a0, a1, C.body, 0.94 * alpha, 2.5 * mult);
    arcRun(ctx, r, a0, a1, gold ? C.gold : C.aqua, 0.90 * alpha, 1.35 * mult);
    if (coreA != null && coreB != null && coreB > coreA + 0.01) arcRun(ctx, r, coreA, coreB, C.core, 0.92 * alpha, 1.0);
  }
  function layeredEllipse(ctx, rx, ry, rot, a0, a1, alpha, mult, theme) {
    mult = mult || 1;
    ellipseRun(ctx, rx, ry, rot, a0, a1, C.ink, 0.90 * alpha, 4.2 * mult);
    ellipseRun(ctx, rx, ry, rot, a0, a1, C.body, 0.92 * alpha, 2.2 * mult);
    ellipseRun(ctx, rx, ry, rot, a0, a1, theme === 'gold' ? C.gold : (theme === 'blue' ? C.rim : C.tone), 0.90 * alpha, 1.25 * mult);
  }
  /* partial orbit + nodes + crystals + trailing dashes; returns the two endpoints. */
  function drawOrbit(ctx, orbit, alpha, low, ph, style) {
    var rx = orbit.rx, ry = orbit.ry, rot = orbit.rot, a0 = orbit.a0, a1 = orbit.a1;
    var theme = style || 'tone';
    layeredEllipse(ctx, rx, ry, rot, a0, a1, alpha, 1, theme);
    /* dashed inner second pass: only the opposite half */
    if (!low) {
      var dashN = Math.max(2, Math.min(9, Math.round(Math.abs(a1 - a0) * 3)));
      for (var d = 0; d < dashN; d++) {
        var da = a0 + (a1 - a0) * (d + 0.25) / dashN;
        ellipseRun(ctx, rx * 0.94, ry * 0.94, rot, da, da + (a1 - a0) / dashN * 0.42, C.deep, 0.58 * alpha, 2);
      }
    }
    return { p0: ellipsePoint(rx, ry, rot, a0), p1: ellipsePoint(rx, ry, rot, a1) };
  }

  /* ================================================================== */
  /* 1) star.fan - astral orrery wing                                    */
  /* ================================================================== */
  function starFan(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R0 = +fx.radius; if (!(R0 > 20)) R0 = 270;
    var arc = +fx.arc; if (!(arc > 0)) arc = 1.9;
    if (arc > TAU * 0.98) arc = TAU * 0.98;
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var Rdraw = Math.floor(R0 * CFG.fanReach / G) * G;
    if (Rdraw < 22) return false;
    var s = sweepSign(fx), ph = seedOf(fx);
    var headT = CFG.fanHead0 + (1 - CFG.fanHead0) * easeOut(clamp(u / CFG.fanHeadEnd, 0, 1));
    var tailT = CFG.fanTailMax * Math.pow(clamp((u - CFG.fanTailDelay) / (1 - CFG.fanTailDelay), 0, 1), CFG.fanTailPow);
    if (tailT > headT - 0.035) tailT = headT - 0.035;
    var span = headT - tailT;
    var life = (1 - CFG.fanFadeK * smooth(CFG.fanFadeStart, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var aBase = ang - s * arc * 0.5;
    var seed = (fx.actionId | 0) * 1.3 + (fx.seed | 0);

    function fOf(p) { return tailT + span * clamp(p, 0, 1); }
    function angOf(p) { return aBase + s * arc * fOf(p); }
    function P(p, rr) { var a = angOf(p); return [snap(Math.cos(a) * rr), snap(Math.sin(a) * rr)]; }
    function sub(a0, a1) { return [aBase + s * arc * a0, aBase + s * arc * a1]; }
    function fanTrack(rr, p0, p1, alpha, mult, coreA, coreB, gold) {
      var aa = sub(fOf(p0), fOf(p1));
      var ca = coreA == null ? null : aBase + s * arc * fOf(coreA);
      var cb = coreB == null ? null : aBase + s * arc * fOf(coreB);
      layeredArc(ctx, rr, aa[0], aa[1], alpha, mult, ca, cb, gold);
    }

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    var rOut = Rdraw, r1 = Rdraw * 0.815, r2 = Rdraw * 0.695, r3 = Rdraw * 0.585, r4 = Rdraw * 0.48;
    var nOuter = low ? 5 : (Rdraw > 200 ? 11 : 9);
    var sizeK = Rdraw > 200 ? 1.22 : 1.0;
    var nodeP = [];
    for (var i = 0; i < nOuter; i++) nodeP.push(0.07 + (i / (nOuter - 1)) * 0.90);

    /* outer rail: deep / body / tone / white-hot final quarter */
    fanTrack(rOut, 0, 1, life, low ? 1.0 : 1.1, 0.72, 1.0, false);
    if (!low) fanTrack(rOut - 3.0, 0.10, 0.99, 0.58 * life, 0.7, 0.78, 1.0, true);

    /* secondary rails, broken and independently written */
    if (!low) {
      fanTrack(r1, 0.10, 0.36, 0.84 * life, 0.85, null, null, false);
      fanTrack(r1, 0.43, 0.72, 0.86 * life, 0.85, 0.56, 0.72, false);
      fanTrack(r1, 0.80, 0.97, 0.84 * life, 0.85, 0.88, 0.97, true);
      fanTrack(r2, 0.20, 0.47, 0.78 * life, 0.72, null, null, true);
      fanTrack(r2, 0.54, 0.81, 0.82 * life, 0.72, 0.66, 0.81, false);
      fanTrack(r2, 0.88, 0.95, 0.72 * life, 0.72, null, null, false);
      fanTrack(r3, 0.34, 0.58, 0.68 * life, 0.62, null, null, false);
      fanTrack(r3, 0.64, 0.86, 0.72 * life, 0.62, 0.74, 0.86, true);
      fanTrack(r4, 0.47, 0.70, 0.62 * life, 0.55, null, null, false);
      fanTrack(r4, 0.76, 0.91, 0.66 * life, 0.55, 0.82, 0.91, false);
    } else {
      fanTrack(r1, 0.12, 0.66, 0.76 * life, 0.8, 0.46, 0.66, false);
      fanTrack(r1, 0.74, 0.95, 0.78 * life, 0.8, 0.82, 0.95, false);
    }

    /* radial compass spokes, each with a node / crystal pair */
    var spokeP = low ? [0.20, 0.52, 0.86] : [0.14, 0.31, 0.49, 0.67, 0.84, 0.96];
    for (i = 0; i < spokeP.length; i++) {
      var sp = spokeP[i];
      var aS = angOf(sp);
      var rEnd = (i % 3 === 1) ? r1 : rOut;
      var rrA = Rdraw * 0.33;
      var x0 = Math.cos(aS) * rrA, y0 = Math.sin(aS) * rrA;
      var x1 = Math.cos(aS) * (rEnd - 2), y1 = Math.sin(aS) * (rEnd - 2);
      linePx(ctx, x0, y0, x1, y1, C.ink, 0.82 * life, 4);
      linePx(ctx, x0, y0, x1, y1, (i % 2 ? C.aqua : C.gold), 0.76 * life, 2);
      if (!low) {
        var pm = P(sp, Rdraw * 0.54);
        starNode(ctx, pm[0], pm[1], 3.2 + (i % 2) * 0.8, aS + PI / 2, 0.88 * life, false, i % 2 === 0);
        var pc = P(sp, Rdraw * (i % 3 === 1 ? 0.76 : 0.70));
        crystal(ctx, pc[0], pc[1], 7 + (i % 3) * 2, 3.2 + (i % 2), aS + PI / 2, 0.86 * life, false, i % 2 === 0);
      } else if (i === 1) {
        var pml = P(sp, Rdraw * 0.56);
        starNode(ctx, pml[0], pml[1], 3.2, aS, 0.84 * life, true, true);
      }
    }

    /* constellation zig-zags between rails */
    if (!low) {
      for (i = 0; i < 6; i++) {
        var pz = 0.24 + i * 0.115;
        if (pz > 0.90) break;
        var aZa = P(pz, rOut - 2), aZb = P(pz + 0.035, r1 - 2);
        linePx(ctx, aZa[0], aZa[1], aZb[0], aZb[1], C.ink, 0.7 * life, 3);
        linePx(ctx, aZa[0], aZa[1], aZb[0], aZb[1], i % 2 ? C.gold : C.tone, 0.72 * life, 2);
        if (pz < 0.76) {
          var aZc = P(pz + 0.075, r1 - 2), aZd = P(pz + 0.105, r2 - 2);
          linePx(ctx, aZb[0], aZb[1], aZc[0], aZc[1], C.tone, 0.58 * life, 2);
          linePx(ctx, aZc[0], aZc[1], aZd[0], aZd[1], C.aqua, 0.56 * life, 2);
          if (i % 2 === 0) linePx(ctx, aZb[0], aZb[1], P(pz + 0.02, r2 - 2)[0], P(pz + 0.02, r2 - 2)[1], C.gold, 0.52 * life, 1.5);
        }
      }
    }

    /* orbit star nodes on the outer rim, varying size and color */
    for (i = 0; i < nodeP.length; i++) {
      var pp = nodeP[i];
      var pn = P(pp, rOut - 1);
      var nr = (i === nodeP.length - 1 ? 7.4 : (i % 3 === 0 ? 5.4 : 4.0)) * sizeK;
      var na = (i === nodeP.length - 1 ? 0.98 : 0.86) * (1 - smooth(0.82, 0.995, u)) * life;
      starNode(ctx, pn[0], pn[1], nr, angOf(pp) + PI / 2, na, low, i % 2 === 0, i % 3 === 0);
      if (!low && i % 2 === 0) {
        var pn2 = P(pp + 0.04, r1 - 1);
        starNode(ctx, pn2[0], pn2[1], 2.8, angOf(pp + 0.04), 0.78 * life, false, true);
      }
    }

    /* rune cartouches on the middle rails */
    if (!low) {
      var runeSpots = [[0.40, r2, 0], [0.63, r1, 0], [0.84, r2, 0]];
      for (i = 0; i < runeSpots.length; i++) {
        var rs = runeSpots[i], rp = P(rs[0], rs[1] - 7);
        ctx.save();
        ctx.translate(rp[0], rp[1]);
        ctx.rotate(angOf(rs[0]) + PI / 2);
        var rsz = Math.max(4, Math.min(8.4, Rdraw * 0.029));
        runeGlyph(ctx, i + 1, rsz, 0.86 * life, i === 1 ? C.gold : C.aqua, false);
        ctx.restore();
      }
    }

    /* literal crystal shards riding the rails, bigger near the head */
    if (!low) {
      var shardSpots = [[0.26, r2, 7.5, 3.2, 1], [0.40, rOut, 6.4, 2.8, 0], [0.48, r1, 8.6, 3.5, 0], [0.57, rOut, 7.2, 3.0, 1], [0.66, r3, 6.4, 2.8, 0], [0.72, r1, 8.8, 3.6, 1], [0.80, rOut, 8.2, 3.4, 0], [0.87, r2, 9.0, 3.6, 0], [0.93, r1, 10.2, 4.0, 1], [0.965, rOut, 8.6, 3.4, 0]];
      for (i = 0; i < shardSpots.length; i++) {
        var ss = shardSpots[i], scp = P(ss[0], ss[1]);
        crystal(ctx, scp[0], scp[1], (ss[2] + (Rdraw > 200 ? 3.0 : 1.2)) * sizeK, ss[3] * sizeK * 1.18, angOf(ss[0]) + (i % 2 ? 0.28 : -0.28), 0.88 * life, false, ss[4] === 1);
      }
    }

    /* torn tail shards peeling off the wing root */
    var peel = smooth(0.36, 0.95, u);
    for (i = 0; i < (low ? 2 : 5); i++) {
      var pt0 = 0.05 + i * 0.055;
      if (pt0 > tailT + 0.15) continue;
      var tp = P(pt0, rOut * (0.78 + 0.12 * (i % 2)) + (4 + 5 * i) * peel);
      var ta = angOf(pt0) + s * (0.05 * peel);
      var tx = Math.cos(ta) * (Rdraw * 0.04 + 3 * peel), ty = Math.sin(ta) * (Rdraw * 0.04 + 3 * peel);
      crystal(ctx, tp[0] + tx, tp[1] + ty, 5 + (i % 2) * 2, 2.4, ta + (i % 2 ? 0.7 : -0.6), 0.82 * life * (0.6 + 0.4 * peel), low, i % 2 === 0);
    }

    /* short speed lines fanning from the leading edge */
    var headA = angOf(1);
    var headP = P(1, rOut - 1);
    var hx = headP[0], hy = headP[1];
    var nSpd = low ? 2 : 5;
    for (i = 0; i < nSpd; i++) {
      var off = (i - (nSpd - 1) / 2) * 0.19;
      var aS2 = headA + off;
      var sx = hx + Math.cos(aS2) * 5, sy = hy + Math.sin(aS2) * 5;
      var ln = clamp((22 - Math.abs(i - (nSpd - 1) / 2) * 3) * (Rdraw / 260), 10, 24) * (1 - 0.32 * u);
      var ex = Math.min(R0 - 3, sx + Math.cos(aS2) * ln), ey = Math.min(R0 - 3, sy + Math.sin(aS2) * ln);
      var rr2 = Math.sqrt(ex * ex + ey * ey);
      if (rr2 > R0 - 3) { ex *= (R0 - 3) / rr2; ey *= (R0 - 3) / rr2; }
      linePx(ctx, sx, sy, ex, ey, i % 2 ? C.gold : C.aqua, 0.78 * (1 - 0.25 * u) * life, 2);
      fillRectSnap(ctx, ex, ey, 2, 2, C.core, 0.78 * life);
    }

    /* head star cluster: 4-point gold-white star, open diamond nib, flanking stars */
    var hk = 1 - smooth(0, 0.20, u);
    var hA = (0.70 + 0.30 * hk) * (1 - smooth(0.84, 0.996, u)) * life;
    var hs = Math.min((10.2 + 3.8 * hk) * (Rdraw > 200 ? 1.10 : 1.0), Math.max(2.5, R0 - 5 - Math.sqrt(hx * hx + hy * hy)));
    starNode(ctx, hx, hy, hs, headA + PI / 2, hA, low, true, true);
    if (!low) {
      /* open diamond nib tangent to the rim */
      var nx = -Math.sin(headA) * s, ny = Math.cos(headA) * s;
      var ux = Math.cos(headA), uy = Math.sin(headA);
      var nib = [[hx + ux * 7, hy + uy * 7], [hx + nx * 7 + ux * 1, hy + ny * 7 + uy * 1], [hx - ux * 8, hy - uy * 8], [hx - nx * 7 + ux * 1, hy - ny * 7 + uy * 1]];
      poly(ctx, nib, C.ink, 0.92 * hA);
      var nibIn = nib.map(function (q) { return [hx + (q[0] - hx) * 0.72, hy + (q[1] - hy) * 0.72]; });
      poly(ctx, nibIn, C.gold, 0.84 * hA);
      linePx(ctx, nibIn[0][0], nibIn[0][1], nibIn[2][0], nibIn[2][1], C.white, 0.92 * hA, 2);
      var n1 = P(0.925, rOut - 7), n2 = P(0.885, r1 - 2);
      starNode(ctx, n1[0], n1[1], 4.6, angOf(0.925), 0.80 * hA, false, true);
      starNode(ctx, n2[0], n2[1], 3.4, angOf(0.885), 0.76 * hA, false, false);
      /* gold/cyan head chips */
      for (i = 0; i < 5; i++) {
        var hc = P(0.955 + 0.01 * i, rOut - 12 - (i % 3) * 8);
        fillRectSnap(ctx, hc[0] + ux * (i % 2 ? 3 : -2), hc[1] + uy * (i % 2 ? 3 : -2), 2, i === 0 ? 4 : 2, i % 2 ? C.goldHi : C.aqua, 0.86 * hA);
      }
    }
    /* head spark rays */
    var rays = low ? 2 : 4;
    for (i = 0; i < rays; i++) {
      var ra = headA + (i - (rays - 1) / 2) * 0.30;
      var r1r = Math.min(R0 - 3, Math.sqrt(hx * hx + hy * hy) + 10 + 4 * hk + (i % 2) * 2);
      var r0r = Math.min(R0 - 4, Math.sqrt(hx * hx + hy * hy) + 5);
      linePx(ctx, Math.cos(ra) * r0r, Math.sin(ra) * r0r, Math.cos(ra) * r1r, Math.sin(ra) * r1r, i % 2 ? C.goldHi : C.core, hA * 0.82, 2);
    }

    /* sequential star dust / dew shed from the wing */
    var nF = low ? 3 : 12;
    for (i = 0; i < nF; i++) {
      var t0 = 0.12 + (0.74 / nF) * i + 0.04 * hash(i, ph * 9 + 3);
      var k = (u - t0) / (0.97 - t0);
      if (k <= 0 || k >= 1) continue;
      var pF = clamp(1 - 0.25 * k - 0.05 * hash(i, ph * 3), 0.02, 1);
      var rF = Rdraw * (0.50 + 0.42 * hash(i, ph * 7 + 2)) + 5 * k;
      if (rF > R0 - 4) rF = R0 - 4;
      var fc = P(pF, rF);
      var fa = (1 - Math.pow(k, 1.8)) * (1 - smooth(0.93, 0.995, u)) * 0.90;
      ctx.fillStyle = i % 4 === 0 ? C.gold : (i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.aqua));
      ctx.globalAlpha = clamp(fa * life, 0, 1);
      if (i % 5 === 1) ctx.fillRect(fc[0] - 1, fc[1] - 2, 2, 4); else ctx.fillRect(fc[0] - 1, fc[1] - 1, 2, 2);
      if (!low && i % 3 === 0) {
        var fc2 = P(pF - 0.015, Math.max(2, rF - 3));
        ctx.fillRect(fc2[0] - 1, fc2[1] - 1, 2, 2);
      }
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 2/3) star.lineNarrow / star.lineWide - constellation rays           */
  /* ================================================================== */

  // Soft origin in attack coordinates. Reuse each palette ramp for this trail only.
  function trailRamp(ctx,start,length,dx=1,dy=0) {
    const cache=Object.create(null);
    const end=start+Math.max(2,length);
    return function(color){
      if(cache[color])return cache[color];
      const r=ctx.createLinearGradient(dx*start,dy*start,dx*end,dy*end);
      r.addColorStop(0,color+'00');
      r.addColorStop(.27,color+'16');
      r.addColorStop(.68,color+'a6');
      r.addColorStop(1,color);
      return cache[color]=r;
    };
  }
  function drawConstellationRay(ctx, fx, u, low, wide) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x2) || !isFinite(y2)) { x2 = x + 240; y2 = y; }
    var L = Math.sqrt((x2 - x) * (x2 - x) + (y2 - y) * (y2 - y));
    if (!(L > 2)) return false;
    var W = +fx.width; if (!(W > 4)) W = wide ? 355 : 26;
    if (!wide && W >= 120) wide = true;
    var ang = Math.atan2(y2 - y, x2 - x), ph = seedOf(fx);
    var hw = W * 0.5;
    var headF = (wide ? CFG.lineHead0Wide : CFG.lineHead0Narrow) + (1 - (wide ? CFG.lineHead0Wide : CFG.lineHead0Narrow)) * easeOut(clamp(u / CFG.lineHeadEnd, 0, 1));
    var maxHead = Math.max(7, L - 8);
    var head = Math.max(6, Math.min(maxHead, L * headF));
    var life = (1 - CFG.fadeK * smooth(wide ? CFG.wideFadeStart : CFG.narrowFadeStart, 0.985, u)) * endFade(u);
    if (life <= 0.003) return true;
    var seed = (fx.actionId | 0) * 1.7 + (fx.seed | 0);
    var i, k;

    ctx.save(); resetState(ctx); ctx.translate(snap(x), snap(y)); ctx.rotate(ang);

    const mask=trailRamp(ctx,3,Math.min(72,head*.26));
    if (!wide) {
      /* ---------- narrow constellation spear ---------- */
      var hwN = Math.min(hw, Math.max(8, W * 0.5));
      var sideY = hwN * 0.58;
      /* outer double rails, wavy, broken into 2 runs */
      var runs = [[0.05, 0.50], [0.56, 1.0]];
      for (var sd = -1; sd <= 1; sd += 2) {
        for (k = 0; k < (low ? 1 : 2); k++) {
          var rn = runs[k], xa = head * rn[0], xb = Math.min(head, head * rn[1]);
          var nRail = Math.max(4, Math.ceil((xb - xa) / 12)), railPts = [];
          for (i = 0; i <= nRail; i++) {
            var xr = xa + (xb - xa) * i / nRail;
            railPts.push([snap(xr), snap(sd * sideY * (0.72 + 0.28 * smooth(0, 0.3, xr / Math.max(1, head))) + sd * 2 * Math.sin(xr * 0.05 + ph + sd))]);
          }
          strokePx(ctx, railPts, mask(C.ink), 0.86 * life, 4.2);
          strokePx(ctx, railPts, mask(sd < 0 ? C.aqua : C.tone), 0.82 * life, 1.8);
          if (!low && k === 0) strokePx(ctx, railPts.slice(-4), C.core, 0.62 * life, 1.1);
        }
      }
      /* optional faint deep envelope for mid-width rays (never solid) */
      if (W >= 58) {
        poly(ctx, [[3, -hwN * 0.62], [Math.min(24, head * 0.25), -hwN * 0.92], [Math.max(2, head - 6), -hwN * 0.86], [head, 0], [Math.max(2, head - 6), hwN * 0.86], [Math.min(24, head * 0.25), hwN * 0.92], [3, hwN * 0.62]], C.deep, 0.18 * life);
      }
      /* braided zig-zag truss with stars at vertices */
      var stepN = Math.max(22, Math.min(46, W * 1.12 + 8));
      var vPrev = null, vi = 0, vx;
      for (vx = stepN * 0.55; vx < head - 6; vx += stepN, vi++) {
        var sgn = vi % 2 ? 1 : -1;
        var vy = sgn * sideY * 0.98;
        if (vPrev) {
          linePx(ctx, vPrev[0], vPrev[1], vx, vy, C.ink, 0.78 * life, 3);
          linePx(ctx, vPrev[0], vPrev[1], vx, vy, vi % 3 === 0 ? C.gold : C.tone, 0.78 * life, 1.6);
        }
        if (!low || vi % 2 === 0) starNode(ctx, vx, vy, low ? 2.9 : 3.5 + (vi % 3 === 0 ? 0.7 : 0), 0.5 + vi * 0.3, 0.88 * life, low, vi % 3 === 0, vi % 2 === 0);
        if (!low && vi % 2 === 0) crystal(ctx, vx + stepN * 0.18, sgn * sideY * 0.48, 5.4, 2.4, sgn * 0.4, 0.78 * life, false, vi % 4 === 0);
        vPrev = [vx, vy];
      }
      /* main spine: deep / body / gold hairline / white core */
      linePx(ctx, 3, 0, head, 0, mask(C.ink), 0.94 * life, Math.max(4, Math.min(8, W * 0.09)));
      linePx(ctx, 3, 0, head, 0, mask(C.body), 0.96 * life, Math.max(3, Math.min(5, W * 0.06)));
      linePx(ctx, 3, 2, head, 2, mask(C.gold), 0.76 * life, 1.4);
      linePx(ctx, 3, 0, head, 0, mask(C.tone), 0.92 * life, 2.4);
      linePx(ctx, 3, 0, head, 0, mask(C.core), 0.96 * life, 1.4);
      /* gold dotted rune-stitches on the spine */
      if (!low) {
        for (i = 12; i < head - 8; i += Math.max(26, stepN * 0.9)) {
          fillRectSnap(ctx, i, -hwN * 0.34, 2, 2, C.gold, 0.78 * life);
          fillRectSnap(ctx, i + 4, hwN * 0.34, 2, 2, C.core, 0.64 * life);
        }
      }
      /* rune cartouche near the root */
      if (!low && W >= 32) {
        var rg = Math.min(head * 0.34, 26 + W * 0.25);
        if (rg > 8) { ctx.save(); ctx.translate(rg, -hwN * 0.22); ctx.rotate(-0.1); runeGlyph(ctx, 2, Math.min(6.5, hwN * 0.30), 0.80 * life, C.gold, false); ctx.restore(); }
      }
      /* tail fragments peeling off */
      var peelN = smooth(0.36, 0.94, u);
      for (i = 0; i < (low ? 2 : 4); i++) {
        var tf = 5 + i * 9 + 4 * peelN;
        if (tf > head - 8) continue;
        var tyf = (i % 2 ? 1 : -1) * sideY * (0.55 + 0.30 * peelN);
        crystal(ctx, tf, tyf, 4.6 + (i % 2) * 1.6, 2.3, (i % 2 ? 1 : -1) * 0.8, 0.82 * life * (1 - 0.25 * peelN), low, i % 2 === 0);
      }
      /* front kite / open nib */
      var nibL = Math.max(10, Math.min(head * 0.36, hwN * 2.1 + 8));
      var bx = Math.max(0, head - nibL);
      var ktop = Math.min(head, hwN * 0.92 + 4);
      poly(ctx, [[bx, -ktop * 0.55], [head + 1, 0], [bx, ktop * 0.55], [bx + 2, 0]], C.ink, 0.92 * life);
      poly(ctx, [[bx + 3, -ktop * 0.40], [head - 1, 0], [bx + 3, ktop * 0.40], [bx + 5, 0]], C.gold, 0.88 * life);
      linePx(ctx, bx + 3, -ktop * 0.40, head - 1, 0, C.core, 0.92 * life, 2);
      linePx(ctx, bx + 3, ktop * 0.40, head - 1, 0, C.core, 0.92 * life, 2);
      linePx(ctx, bx + 4, 0, head - 1, 0, C.white, 0.96 * life, 2);
      /* head star + rays */
      var hkN = 1 - smooth(0, 0.22, u);
      var hAN = (0.70 + 0.30 * hkN) * (1 - smooth(0.85, 0.996, u)) * life;
      starNode(ctx, Math.min(head, L - 6), 0, Math.min((low ? 5.8 : 7.0) + 3.0 * hkN, Math.max(2.5, hwN * 0.95)), 0, hAN, low, true, true);
      var raysN = low ? 2 : 4;
      for (i = 0; i < raysN; i++) {
        var raN = (i - (raysN - 1) / 2) * 0.24;
        var rlN = Math.min(Math.max(6, L - head - 2), 15 + 6 * hkN);
        linePx(ctx, Math.min(head, L - 7), 0, Math.min(L - 2, head + Math.cos(raN) * rlN), Math.sin(raN) * rlN, i % 2 ? C.gold : C.aqua, hAN * 0.84, 2);
      }
      /* fore/aft dust */
      for (i = 0; i < (low ? 2 : 8); i++) {
        var t0n = 0.16 + 0.085 * i, kn = (u - t0n) / (0.96 - t0n);
        if (kn <= 0 || kn >= 1) continue;
        var yyn = (hash(i, seed + 81) - 0.5) * hwN * 1.6;
        var xxn = Math.min(L - 3, head + 5 + kn * (18 + 24 * hash(i, seed + 83)));
        ctx.fillStyle = i % 4 === 0 ? C.gold : (i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.aqua));
        ctx.globalAlpha = clamp((1 - kn) * 0.90 * life * (1 - smooth(0.93, 0.995, u)), 0, 1);
        if (i % 5 === 2) ctx.fillRect(snap(xxn) - 1, snap(yyn) - 2, 2, 4); else ctx.fillRect(snap(xxn) - 1, snap(yyn) - 1, 2, 2);
      }
      /* short speed lines */
      for (i = 0; i < (low ? 2 : 4); i++) {
        var sside = i % 2 ? 1 : -1, sa = head * (0.18 + 0.16 * i);
        var sy = sside * (sideY + 4 + i * 2);
        var sl = clamp((30 - 4 * i) * Math.max(0.7, W / 60), 12, 30) * (1 - 0.3 * u);
        linePx(ctx, sa, sy, Math.max(2, sa - sl), sy + sside * 2 * Math.sin(i + ph), i % 2 ? C.gold : C.aqua, 0.70 * (1 - 0.25 * u) * life, 2);
        fillRectSnap(ctx, Math.max(2, sa - sl), sy, 2, 2, C.core, 0.76 * life);
      }
    } else {
      /* ---------- wide star river: up to 9 curved star-tracks + lattice ---------- */
      function yLead(yy) {
        return head - hw * 0.20 * Math.pow(Math.min(1, Math.abs(yy) / Math.max(1, hw)), 1.7);
      }
      function trackY(kk, xq) {
        var yf = trackYf(kk);
        var p = clamp(xq / Math.max(1, head), 0, 1);
        var weave = Math.sin(xq * 0.022 + ph * 0.7 + kk * 0.9) * Math.min(hw * 0.035, 6) * (0.25 + 0.75 * p);
        /* comet-like ribbon: narrow at the root, fully spread at the head (still inside the true width) */
        var pulse = 0.23 + 0.77 * smooth(0.0, 0.48, p);
        return yf * hw * (0.91 - 0.05 * p) * pulse + weave * pulse;
      }
      function trackYf(kk) {
        var nTr = low ? 5 : 9;
        return -0.86 + (kk / (nTr - 1)) * 1.72;
      }
      var nTr = low ? 5 : 9;
      var trackInfo = [];
      /* choose which tracks are drawn first (outer to inner) and build headers */
      for (k = 0; k < nTr; k++) {
        var yf = trackYf(k);
        var yb = trackYf(k) * hw * 0.86;
        var xEnd = Math.max(8, yLead(yb) - (k === 0 || k === nTr - 1 ? 12 : (k % 2 ? 6 : 2)));
        trackInfo.push({ xEnd: xEnd, yb: yb, yf: yf });
      }
      /* faint under-shadow lines along the outer envelope, no slab fill */
      for (i = 0; i < 2; i++) {
        var sdw = i ? -1 : 1;
        var pth = [], nS = Math.max(6, Math.ceil(head / 18));
        for (k = 0; k <= nS; k++) {
          var xs = (head - 4) * k / nS;
          pth.push([snap(xs), snap(trackY(i ? nTr - 1 : 0, xs) + sdw * 2)]);
        }
        strokePx(ctx, pth, mask(C.ink), 0.38 * life, 7);
      }
      /* tracks: torn outer tracks, continuous central ones */
      for (k = 0; k < nTr; k++) {
        var ti = trackInfo[k];
        var colA = (k === 0 || k === nTr - 1) ? C.gold : (k === Math.floor(nTr / 2) ? C.tone : C.aqua);
        var colB = (k === 0 || k === nTr - 1) ? C.goldHi : (k % 2 ? C.tone : C.aqua);
        var ds = [];
        var tear = !low && (k === 1 || k === nTr - 3 || k === nTr - 2);
        var startFrag = tear ? Math.min(34, ti.xEnd * 0.22) : 0;
        ds.push([3, trackY(k, 3)]);
        var nT = Math.max(4, Math.ceil((ti.xEnd - 3) / 14));
        for (i = 1; i <= nT; i++) {
          var xt = 3 + (ti.xEnd - 3) * i / nT;
          ds.push([snap(xt), snap(trackY(k, xt))]);
        }
        /* main body of track: central tracks start at 4, torn outer tracks start after a gap */
        var bodyPts = [];
        var bodyStart = (tear && ti.xEnd > 100) ? 18 + (k % 3) * 7 : 3;
        for (i = 0; i < ds.length; i++) if (ds[i][0] >= bodyStart) bodyPts.push(ds[i]);
        if (bodyPts.length < 2) bodyPts = ds;
        strokePx(ctx, bodyPts, mask(C.ink), 0.88 * life, k === Math.floor(nTr / 2) ? 6.2 : 4.2);
        strokePx(ctx, bodyPts, mask(C.body), 0.92 * life, k === Math.floor(nTr / 2) ? 3.6 : 2.4);
        strokePx(ctx, bodyPts, mask(colA), 0.88 * life, 1.6);
        if (!low && (k === Math.floor(nTr / 2) || k === 0 || k === nTr - 1)) strokePx(ctx, bodyPts, mask(colB), 0.66 * life, 1.0);
        if (tear && bodyStart > 20) {
          /* tail fragment: 3 tiny crystal/star bits, not a connected stick */
          strokePx(ctx, ds.slice(0, Math.max(2, Math.floor(ds.length * 0.16))), mask(C.ink), 0.80 * life, 4);
          strokePx(ctx, ds.slice(0, Math.max(2, Math.floor(ds.length * 0.16))), mask(colA), 0.78 * life, 1.8);
          var fEnd = ds[Math.min(ds.length - 1, Math.max(1, Math.floor(ds.length * 0.16)))];
          starNode(ctx, fEnd[0], fEnd[1], 3.2, 0.5, 0.82 * life, false, k % 2 === 0);
        }
      }
      /* bright central spine (white-gold comet) */
      var spine = [], spineN = Math.max(8, Math.ceil(head / 16));
      for (i = 0; i <= spineN; i++) {
        var xs2 = 3 + (Math.min(head, yLead(0)) - 3) * i / spineN;
        spine.push([snap(xs2), snap(Math.sin(xs2 * 0.030 + ph) * Math.min(8, hw * 0.055) * (0.2 + 0.8 * xs2 / Math.max(1, head)))]);
      }
      strokePx(ctx, spine, mask(C.ink), 0.94 * life, low ? 7.5 : 9.5);
      strokePx(ctx, spine, mask(C.body), 0.96 * life, low ? 4.4 : 5.0);
      strokePx(ctx, spine, mask(C.gold), 0.90 * life, 2.4);
      strokePx(ctx, spine, mask(C.core), 0.97 * life, low ? 1.6 : 2.2);
      strokePx(ctx, spine, mask(C.white), 0.94 * life, 1.0);

      /* slender white-hot comet core: filled spear ribbon, 32-44px at the head at full width, never a slab */
      function spineCenter(q) {
        var xq = 3 + (Math.min(head, yLead(0)) - 3) * q;
        return Math.sin(xq * 0.030 + ph) * Math.min(8, hw * 0.055) * (0.2 + 0.8 * xq / Math.max(1, head));
      }
      function spineHalf(q) {
        var pf = Math.pow(Math.sin(PI * clamp(q * 0.84 + 0.08, 0, 1)), 0.55);
        var grow = 0.12 + 0.88 * smooth(0, 0.32, q);
        var tip = 1 - 0.94 * Math.pow(smooth(0.90, 1, q), 1.25);
        return Math.max(1.4, Math.min(Math.max(17, hw * 0.105), 24) * pf * grow * tip);
      }
      function spineRange(ctx, ws, fill, alpha, shift, qa, qb) {
        var nS = 26;
        ctx.beginPath();
        for (i = 0; i <= nS; i++) {
          var q = qa + (qb - qa) * i / nS;
          var xe = 3 + (Math.min(head, yLead(0)) - 3) * q;
          var ye = spineCenter(q) - spineHalf(q) * ws + (shift || 0);
          if (i === 0) ctx.moveTo(snap(xe), snap(ye)); else ctx.lineTo(snap(xe), snap(ye));
        }
        for (i = nS; i >= 0; i--) {
          var q2 = qa + (qb - qa) * i / nS;
          var xe2 = 3 + (Math.min(head, yLead(0)) - 3) * q2;
          var ye2 = spineCenter(q2) + spineHalf(q2) * ws + (shift || 0);
          ctx.lineTo(snap(xe2), snap(ye2));
        }
        ctx.closePath(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fillStyle = mask(fill); ctx.fill();
      }
      spineRange(ctx, 1.10, C.ink, 0.96 * life, 0, 0, 1);
      spineRange(ctx, 0.86, C.gold, 0.94 * life, 0, 0.015, 1);
      spineRange(ctx, 0.62, low ? C.goldHi : C.tone, 0.90 * life, -1, 0.04, 0.98);
      spineRange(ctx, 0.42, C.core, 0.97 * life, 0, 0.10, 1);
      spineRange(ctx, 0.20, C.white, 0.97 * life, 0, 0.18, 0.985);
      /* gold edge stitches along the comet spine */
      if (!low) {
        for (i = 0; i < 7; i++) {
          var qe = 0.22 + i * 0.105;
          var xq2 = 3 + (Math.min(head, yLead(0)) - 3) * qe;
          var yq2 = spineCenter(qe);
          var hq2 = spineHalf(qe);
          fillRectSnap(ctx, xq2, yq2 - hq2 - 2, 2, 2, C.goldHi, 0.82 * life);
          fillRectSnap(ctx, xq2 + 6, yq2 + hq2 + 2, 2, 2, C.aqua, 0.78 * life);
        }
      }

      /* cross-lattice: zig-zag trusses between adjacent tracks at staggered columns */
      if (!low) {
        var stepX = Math.max(46, Math.min(72, W * 0.19));
        var guard = 0, cx0;
        for (cx0 = 16; cx0 < head - 30 && guard < 14; cx0 += stepX, guard++) {
          for (k = 0; k < nTr - 1; k++) {
            if ((guard + k) % 4 === 3) continue; /* open constellations */
            var ya = trackY(k, cx0), yb2 = trackY(k + 1, cx0 + stepX * 0.52);
            if (cx0 + stepX * 0.52 > Math.min(trackInfo[k].xEnd, trackInfo[k + 1].xEnd) - 6) continue;
            linePx(ctx, cx0, ya, cx0 + stepX * 0.52, yb2, C.ink, 0.58 * life, 2.8);
            linePx(ctx, cx0, ya, cx0 + stepX * 0.52, yb2, (guard + k) % 3 === 0 ? C.gold : C.tone, 0.64 * life, 1.3);
            if ((guard + k) % 3 === 0) {
              var yn = trackY(k + 1, cx0 + stepX * 0.52);
              starNode(ctx, cx0 + stepX * 0.52, yn, 3.4, 0.3, 0.82 * life, false, k % 2 === 0);
            }
            if ((guard + k) % 5 === 1) {
              var ycn = trackY(k, cx0 + stepX * 0.3);
              crystal(ctx, cx0 + stepX * 0.30, ycn, 5.5, 2.5, 0.2, 0.76 * life, false, k % 2 === 0);
            }
          }
          /* short vertical rungs */
          if (guard % 2 === 0) {
            var yTop = trackY(0, cx0), yBot = trackY(nTr - 1, cx0);
            linePx(ctx, cx0 - stepX * 0.22, yTop * 0.98, cx0 - stepX * 0.22, yBot * 0.98, C.ink, 0.70 * life, 3.6);
            linePx(ctx, cx0 - stepX * 0.22, yTop * 0.98, cx0 - stepX * 0.22, yBot * 0.98, guard % 4 === 0 ? C.gold : C.aqua, 0.68 * life, 1.6);
            starNode(ctx, cx0 - stepX * 0.22, trackY(Math.floor(nTr / 2), cx0 - stepX * 0.22), 4.4, 0, 0.84 * life, false, true);
          }
        }
      }
      /* central rune cartouches (3 small open ellipse seals) */
      if (!low) {
        var cartX = [head * 0.30, head * 0.54, head * 0.77];
        for (i = 0; i < cartX.length; i++) {
          var ccx = cartX[i], ccy = trackY(Math.floor(nTr / 2) + (i % 2 ? 1 : -1), ccx) * 0.55;
          var crx = Math.min(30, Math.max(18, W * 0.08)), cry = crx * 0.56;
          ellipseRun(ctx, crx, cry, 0.08 * (i - 1), 0.2, 2.2, C.ink, 0.82 * life, 4);
          ellipseRun(ctx, crx, cry, 0.08 * (i - 1), 0.2, 2.2, i === 1 ? C.gold : C.tone, 0.82 * life, 1.8);
          ellipseRun(ctx, crx, cry, 0.08 * (i - 1), 2.7, 5.6, C.aqua, 0.72 * life, 1.4);
          ctx.save(); ctx.translate(ccx, ccy); ctx.rotate(0.08 * (i - 1)); runeGlyph(ctx, i + 3, Math.min(7, crx * 0.24), 0.86 * life, i === 1 ? C.gold : C.aqua, false); ctx.restore();
          var n0 = ellipsePoint(crx, cry, 0.08 * (i - 1), 0.2), n1 = ellipsePoint(crx, cry, 0.08 * (i - 1), 5.6);
          starNode(ctx, ccx + n0[0], ccy + n0[1], 3.4, 0.4, 0.82 * life, false, i === 1);
          starNode(ctx, ccx + n1[0], ccy + n1[1], 2.8, -0.2, 0.78 * life, false, false);
        }
      }
      /* faceted front bow along the lead curve */
      var bow = [];
      for (i = 0; i <= 16; i++) {
        var yq = (-0.86 + 1.72 * i / 16) * hw;
        bow.push([snap(yLead(yq)), snap(yq)]);
      }
      strokePx(ctx, bow, C.ink, 0.92 * life, 7.5);
      strokePx(ctx, bow, C.tone, 0.92 * life, 3.6);
      strokePx(ctx, bow, C.gold, 0.86 * life, 1.8);
      strokePx(ctx, bow.slice(4, 13), C.core, 0.94 * life, 1.4);
      /* front star crown on each track */
      for (k = 0; k < nTr; k++) {
        var tx = trackInfo[k].xEnd, ty = trackY(k, tx - 2);
        var isMid = k === Math.floor(nTr / 2);
        var cs = isMid ? 7.8 : (k % 2 === 0 ? 4.4 : 3.4);
        starNode(ctx, tx - 5, ty, cs + 1.4 * (1 - smooth(0, 0.22, u)), (k - nTr / 2) * 0.12, 0.94 * life, low, isMid || k === 0 || k === nTr - 1, isMid);
      }
      /* big head star + rays at the prow */
      var hkN2 = 1 - smooth(0, 0.22, u);
      var hAN2 = (0.70 + 0.30 * hkN2) * (1 - smooth(0.86, 0.996, u)) * life;
      var headStarX = Math.min(head, L - 6);
      starNode(ctx, headStarX, 0, (low ? 7.8 : 9.2) + 3.2 * hkN2, 0, hAN2, low, true, true);
      crystal(ctx, headStarX - 14, -Math.min(16, hw * 0.12), 6.6, 2.8, -0.3, 0.84 * hAN2, low, false);
      crystal(ctx, headStarX - 18, Math.min(18, hw * 0.14), 6.0, 2.6, 0.3, 0.82 * hAN2, low, true);
      var raysW = low ? 2 : 5;
      for (i = 0; i < raysW; i++) {
        var raw = (i - (raysW - 1) / 2) * 0.22;
        var rlw = Math.min(Math.max(8, L - head - 3), 24 + 8 * hkN2);
        linePx(ctx, headStarX, 0, Math.min(L - 3, headStarX + Math.cos(raw) * rlw), Math.sin(raw) * rlw, i === Math.floor(raysW / 2) ? C.white : (i % 2 ? C.gold : C.aqua), hAN2 * 0.84, 2);
      }
      /* big shot-speed lines fanning across the band */
      for (i = 0; i < (low ? 2 : 6); i++) {
        var ys = (i / 5 - 0.5) * hw * 1.56;
        var xa2 = head * (0.22 + 0.10 * (i % 3));
        var lx = clamp((42 - 4 * i) * Math.max(0.8, W / 355), 20, 46) * (1 - 0.32 * u);
        linePx(ctx, xa2, ys, Math.max(4, xa2 - lx), ys + 3 * Math.sin(i + ph), i % 2 ? C.gold : C.aqua, 0.72 * (1 - 0.28 * u) * life, 2);
        fillRectSnap(ctx, Math.max(4, xa2 - lx), ys, 2, 2, C.core, 0.80 * life);
      }
      /* gold/blue-shard spray and dew flecks in front and below the band */
      var nFw = low ? 3 : 14;
      for (i = 0; i < nFw; i++) {
        var t0w = 0.12 + (0.74 / nFw) * i + 0.035 * hash(i, seed + 71);
        var kk = (u - t0w) / (0.96 - t0w);
        if (kk <= 0 || kk >= 1) continue;
        var yd = (hash(i, seed + 73) - 0.5) * hw * 1.76;
        var xdw = Math.min(L - 4, head + 4 + kk * (24 + 34 * hash(i, seed + 77)));
        if (hash(i, seed + 79) > 0.62) xdw = Math.max(8, head - 30 - kk * 60);
        var ydd = clamp(yd, -hw * 1.02, hw * 1.02) + (hash(i, seed + 75) > 0.78 ? 10 * kk : 0);
        var faw = (1 - Math.pow(kk, 1.9)) * (1 - smooth(0.93, 0.995, u)) * 0.90;
        ctx.fillStyle = i % 4 === 0 ? C.gold : (i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.aqua));
        ctx.globalAlpha = clamp(faw * life, 0, 1);
        if (i % 5 === 2) ctx.fillRect(snap(xdw) - 1, snap(ydd) - 2, 2, 4); else ctx.fillRect(snap(xdw) - 1, snap(ydd) - 1, 2, 2);
      }
      /* dew crystals falling below the river */
      for (i = 0; i < (low ? 1 : 5); i++) {
        var dkx = head * (0.25 + i * 0.15), dky = hw * (0.82 + 0.035 * i) + 8 * smooth(0.2, 0.9, u);
        if (dky < hw * 1.04) crystal(ctx, dkx, dky, 5.2, 2.2, 0.1, 0.78 * life * (1 - 0.3 * smooth(0.7, 0.95, u)), low, false);
      }
    }

    ctx.restore();
    return true;
  }
  function starLine(ctx, fx, u, low, state, env) { return drawConstellationRay(ctx, fx, u, low, false); }
  function starBeam(ctx, fx, u, low, state, env) { return drawConstellationRay(ctx, fx, u, low, true); }

  /* ================================================================== */
  /* 4) star.ring - tilted orrery seal                                   */
  /* ================================================================== */
  function starRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 12)) R = 68;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.70 + 0.20 * easeOut(clamp(u / 0.42, 0, 1)));
    var life = (1 - 0.88 * smooth(CFG.ringFadeStart, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;
    var big = R > 150, mid = R > 95;
    var rot = ph + dir * (0.15 + u * 1.0);
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* outer rail: 6-8 unequal arcs with star/crystal bridgeheads */
    var nSeg = low ? 4 : (big ? 10 : 6);
    for (i = 0; i < nSeg; i++) {
      var a0 = rot + i * TAU / nSeg + 0.09, a1 = rot + (i + 1) * TAU / nSeg - (0.16 + 0.06 * (i % 2));
      layeredArc(ctx, Math.min(R * 0.90, rr), a0, a1, life, i % 2 ? 0.95 : 1.05, null, null, i % 2 === 0);
      var ept = [snap(Math.cos(a1) * Math.min(R * 0.90, rr)), snap(Math.sin(a1) * Math.min(R * 0.90, rr))];
      if (i % 2 === 0) starNode(ctx, ept[0], ept[1], low ? 3.6 : (big ? 5.0 : 4.2), a1, 0.90 * life, low, true, big);
      else crystal(ctx, ept[0], ept[1], big ? 8.0 : 6.0, big ? 3.0 : 2.4, a1 + 0.5, 0.86 * life, low, false);
    }

    /* two tilted orbits (major axes crossed; no concentric stack) */
    var orb1 = { rx: rr * 0.72, ry: rr * 0.30, rot: rot * 0.7 + 0.50, a0: -0.25, a1: 2.15 };
    var orb2 = { rx: rr * 0.34, ry: rr * 0.64, rot: -rot * 0.55 - 0.35, a0: 2.75, a1: 5.25 };
    if (!low) {
      layeredEllipse(ctx, orb1.rx, orb1.ry, orb1.rot, orb1.a0, orb1.a1, 0.86 * life, 0.88, 'tone');
      ellipseRun(ctx, orb1.rx, orb1.ry, orb1.rot, 2.35, 3.35, C.aqua, 0.60 * life, 1.4);
      ellipseRun(ctx, orb1.rx, orb1.ry, orb1.rot, 3.65, 4.65, C.gold, 0.72 * life, 1.4);
      layeredEllipse(ctx, orb2.rx, orb2.ry, orb2.rot, orb2.a0, orb2.a1, 0.82 * life, 0.82, 'gold');
      ellipseRun(ctx, orb2.rx, orb2.ry, orb2.rot, 0.35, 1.45, C.tone, 0.72 * life, 1.4);
    } else {
      layeredEllipse(ctx, orb1.rx, orb1.ry, orb1.rot, orb1.a0, orb1.a1, 0.80 * life, 0.80, 'tone');
      ellipseRun(ctx, orb2.rx, orb2.ry, orb2.rot, 0.35, 2.25, C.aqua, 0.68 * life, 1.4);
    }
    /* nodes and crystals on the orbits */
    var nOrb = low ? 2 : (big ? 5 : 4);
    for (i = 0; i < nOrb; i++) {
      var ae = -0.05 + i * 0.62;
      var p1 = ellipsePoint(orb1.rx, orb1.ry, orb1.rot, ae);
      if (i % 2 === 0) starNode(ctx, p1[0], p1[1], low ? 2.8 : 3.8, ae + orb1.rot, 0.84 * life, low, i % 4 === 0, false);
      else crystal(ctx, p1[0], p1[1], big ? 7.5 : 5.6, 2.6, ae + 0.4, 0.82 * life, low, i % 4 === 1);
    }
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ae2 = 3.0 + i * 0.62;
      var p2 = ellipsePoint(orb2.rx, orb2.ry, orb2.rot, ae2);
      if (i % 2 === 0) starNode(ctx, p2[0], p2[1], low ? 2.6 : 3.4, ae2, 0.82 * life, low, true, false);
      else crystal(ctx, p2[0], p2[1], 5.6, 2.2, ae2 + 0.2, 0.78 * life, low, false);
    }

    /* radial threads from inner orbit to outer rail, with crystal beads on larger rings */
    if (!low) {
      var nRad = big ? 8 : 5;
      for (i = 0; i < nRad; i++) {
        var ar = rot + i * TAU / nRad + 0.22;
        var inP = [Math.cos(ar) * rr * 0.32, Math.sin(ar) * rr * 0.32];
        var outP = [Math.cos(ar) * rr * 0.86, Math.sin(ar) * rr * 0.86];
        linePx(ctx, inP[0], inP[1], outP[0], outP[1], C.ink, 0.70 * life, 3);
        linePx(ctx, inP[0], inP[1], outP[0], outP[1], i % 2 ? C.gold : C.aqua, 0.68 * life, 1.4);
        var mp = Pline(inP, outP, 0.56);
        if (big && i % 2 === 0) crystal(ctx, mp[0], mp[1], 7.6, 2.8, ar + PI / 2, 0.82 * life, false, i % 4 === 0);
        else starNode(ctx, mp[0], mp[1], big ? 3.4 : 2.8, ar, 0.78 * life, false, i % 2 === 0);
        if (big) {
          var mp2 = Pline(inP, outP, 0.82);
          crystal(ctx, mp2[0], mp2[1], 5.8, 2.2, ar + 0.4, 0.78 * life, false, i % 2 === 0);
        }
      }
      if (big) {
        /* extra broken inner halo ring with its own star chain */
        for (i = 0; i < 6; i++) {
          var ah = -rot * 0.6 + i * TAU / 6 + 0.2;
          arcRun(ctx, rr * 0.78, ah, ah + TAU / 6 - 0.42, C.ink, 0.60 * life, 3.2);
          arcRun(ctx, rr * 0.78, ah, ah + TAU / 6 - 0.42, i % 2 ? C.aqua : C.gold, 0.68 * life, 1.4);
          var hnode = [Math.cos(ah + 0.10) * rr * 0.78, Math.sin(ah + 0.10) * rr * 0.78];
          starNode(ctx, hnode[0], hnode[1], 3.0, ah, 0.78 * life, false, i % 2 === 0);
        }
      }
    }

    /* central 8-point star core with four crystal facets */
    var cs = Math.max(8, rr * (big ? 0.195 : 0.22));
    var cA = (1 - smooth(0.30, 0.88, u)) * life;
    if (cA > 0.004) {
      for (i = 0; i < 4; i++) {
        var ac = rot * 0.6 + PI / 4 + i * TAU / 4;
        crystal(ctx, Math.cos(ac) * cs * 0.78, Math.sin(ac) * cs * 0.78, cs * 0.48, cs * 0.19, ac + PI / 2, 0.82 * cA, low, i % 2 === 0);
      }
      if (!low) {
        linePx(ctx, -cs, 0, cs, 0, C.gold, 0.74 * cA, 2);
        linePx(ctx, 0, -cs, 0, cs, C.gold, 0.74 * cA, 2);
        linePx(ctx, -cs * 0.7, -cs * 0.7, cs * 0.7, cs * 0.7, C.aqua, 0.66 * cA, 2);
        linePx(ctx, -cs * 0.7, cs * 0.7, cs * 0.7, -cs * 0.7, C.aqua, 0.66 * cA, 2);
      }
      starNode(ctx, 0, 0, cs * 0.82, rot * 0.5, 0.97 * cA, low, true, true);
    }

    /* speed feathers and star-dew trail */
    var nSpd = low ? 2 : 6;
    for (i = 0; i < nSpd; i++) {
      var as = rot + i * TAU / nSpd + 0.3, rA = rr * 0.92;
      var tx = -Math.sin(as) * dir, ty = Math.cos(as) * dir;
      linePx(ctx, Math.cos(as) * rA, Math.sin(as) * rA, Math.cos(as) * rA - tx * (10 + 6 * (i % 2)), Math.sin(as) * rA - ty * (10 + 6 * (i % 2)), i % 2 ? C.gold : C.aqua, 0.72 * life, 2);
      fillRectSnap(ctx, Math.cos(as) * rA - tx * (16 + 6 * (i % 2)), Math.sin(as) * rA - ty * (16 + 6 * (i % 2)), 2, 2, C.core, 0.82 * life);
    }
    var nF = low ? 3 : 11;
    for (i = 0; i < nF; i++) {
      var t0 = 0.03 + (0.74 / nF) * i, k = (u - t0) / (0.96 - t0);
      if (k <= 0 || k >= 1) continue;
      var aa = ph + i * 2.39996 + dir * 0.35 * k;
      var dd = Math.min(R - 3, rr * (0.55 + 0.22 * hash(i, ph * 5 + 2)) + (big ? 14 : 8) * k);
      var fa = (1 - Math.pow(k, 1.7)) * (1 - smooth(0.94, 0.995, u)) * 0.88;
      ctx.fillStyle = i % 4 === 0 ? C.gold : (i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.aqua));
      ctx.globalAlpha = clamp(fa * life, 0, 1);
      if (i % 5 === 1) ctx.fillRect(snap(Math.cos(aa) * dd) - 1, snap(Math.sin(aa) * dd) - 2, 2, 4);
      else ctx.fillRect(snap(Math.cos(aa) * dd) - 1, snap(Math.sin(aa) * dd) - 1, 2, 2);
    }

    ctx.restore();
    return true;
  }
  function Pline(a, b, t) { return [snap(a[0] + (b[0] - a[0]) * t), snap(a[1] + (b[1] - a[1]) * t)]; }

  /* ================================================================== */
  /* 5/6) rune.ring / rune.circle - written rune seal                    */
  /* ================================================================== */
  function drawRuneSeal(ctx, R, u, low, ph, dir, fieldMode) {
    var small = R < 82;
    var appear = fieldMode ? (0.66 + 0.34 * smooth(0, 0.12, u)) : 1;
    var rr = fieldMode ? R * (0.84 + 0.08 * easeOut(clamp(u / 0.20, 0, 1))) : R * (0.68 + 0.22 * easeOut(clamp(u / 0.34, 0, 1)));
    var life = fieldMode
      ? (1 - 0.86 * smooth(CFG.fieldFadeStart, 1, u)) * endFade(u)
      : (1 - 0.88 * smooth(CFG.runeFadeStart, 0.98, u)) * endFade(u);
    if (life <= 0.003) return;
    var rot = ph + dir * (0.12 + u * (fieldMode ? 0.55 : 0.95));
    var reveal = fieldMode ? 0.74 + 0.26 * easeOut(clamp(u / 0.18, 0, 1)) : 0.62 + 0.38 * easeOut(clamp(u / 0.25, 0, 1));
    var i, a;

    /* outer rune rail: n gapped arcs with a rune cartouche bridging each gap */
    var nSeg = low ? (small ? 3 : 4) : (small ? 4 : 8);
    var rOut = rr * 0.93;
    for (i = 0; i < nSeg; i++) {
      a = rot + i * TAU / nSeg;
      layeredArc(ctx, rOut, a + 0.09, a + TAU / nSeg - 0.09, life * appear, i % 2 ? 0.95 : 1.08, a + 0.30, a + TAU / nSeg - 0.38, i % 2 === 0);
      var e0 = [Math.cos(a + 0.09) * rOut, Math.sin(a + 0.09) * rOut];
      starNode(ctx, e0[0], e0[1], low ? 3.2 : (small ? 3.6 : 4.8), a + 0.09, 0.90 * life * appear, low, i % 2 === 0, !small);
      if (!low) {
        var e1 = [Math.cos(a + TAU / nSeg - 0.09) * rOut, Math.sin(a + TAU / nSeg - 0.09) * rOut];
        crystal(ctx, e1[0], e1[1], small ? 5.4 : 7.0, small ? 2.2 : 2.8, a + TAU / nSeg - 0.09 + PI / 2, 0.82 * life * appear, false, i % 2 === 1);
      }
      /* rune glyph in each gap */
      if (!low || i % 2 === 0) {
        var ga = a + TAU / nSeg * 0.5;
        var gp = [Math.cos(ga) * rOut, Math.sin(ga) * rOut];
        ctx.save(); ctx.translate(gp[0], gp[1]); ctx.rotate(ga + PI / 2);
        runeGlyph(ctx, i + 3, Math.max(3.5, Math.min(7.2, R * (small ? 0.105 : 0.075))), 0.86 * life * appear, i % 2 ? C.gold : C.aqua, low);
        ctx.restore();
      }
    }

    /* inner rune halo: 6-point star (two open triangles) + two tilted orbits */
    var rIn = rr * 0.62 * reveal;
    var triA = [];
    for (i = 0; i < 3; i++) triA.push([Math.cos(rot + i * TAU / 3 + 0.2) * rIn, Math.sin(rot + i * TAU / 3 + 0.2) * rIn]);
    for (i = 0; i < 3; i++) {
      var pa = triA[i], pb = triA[(i + 1) % 3];
      linePx(ctx, pa[0], pa[1], pb[0], pb[1], C.ink, 0.82 * life * appear, 3.8);
      linePx(ctx, pa[0], pa[1], pb[0], pb[1], i === 0 ? C.gold : C.tone, 0.80 * life * appear, 1.6);
      starNode(ctx, pa[0], pa[1], low ? 3.0 : (small ? 3.2 : 4.0), rot + i * TAU / 3, 0.84 * life * appear, low, i === 1, false);
    }
    if (!low) {
      for (i = 0; i < 3; i++) {
        var qa = [Math.cos(-rot + i * TAU / 3 + 0.8) * rIn, Math.sin(-rot + i * TAU / 3 + 0.8) * rIn];
        var qb = [Math.cos(-rot + (i + 1) * TAU / 3 + 0.8) * rIn, Math.sin(-rot + (i + 1) * TAU / 3 + 0.8) * rIn];
        if (i === 1) continue; /* deliberately open hexagram */
        linePx(ctx, qa[0], qa[1], qb[0], qb[1], C.aqua, 0.58 * life * appear, 1.4);
      }
    }
    /* orbit ellipses, counter-rotating inside the seal */
    var orbA = { rx: rr * 0.60, ry: rr * 0.26, rot: rot * 0.8 + 0.25, a0: -0.35, a1: 2.35 };
    var orbB = { rx: rr * 0.30, ry: rr * 0.58, rot: -rot * 0.55 - 0.20, a0: 2.70, a1: 5.45 };
    layeredEllipse(ctx, orbA.rx, orbA.ry, orbA.rot, orbA.a0, orbA.a1, 0.84 * life * appear, 0.85, 'tone');
    if (!low) {
      ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, 2.65, 3.65, C.gold, 0.68 * life * appear, 1.3);
      ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, 3.95, 4.95, C.aqua, 0.68 * life * appear, 1.3);
      layeredEllipse(ctx, orbB.rx, orbB.ry, orbB.rot, orbB.a0, orbB.a1, 0.82 * life * appear, 0.82, 'gold');
      ellipseRun(ctx, orbB.rx, orbB.ry, orbB.rot, 0.20, 1.35, C.tone, 0.70 * life * appear, 1.3);
    }
    /* nodes on orbits */
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ae = 0.05 + i * 0.62;
      var p1 = ellipsePoint(orbA.rx, orbA.ry, orbA.rot, ae);
      if (i % 2 === 0) starNode(ctx, p1[0], p1[1], low ? 2.8 : 3.6, ae + orbA.rot, 0.82 * life * appear, low, i % 4 === 0, false);
      else crystal(ctx, p1[0], p1[1], small ? 5.0 : 6.4, 2.4, ae + 0.4, 0.80 * life * appear, low, false);
    }
    if (!low) {
      for (i = 0; i < 3; i++) {
        var ae2 = 3.05 + i * 0.68;
        var p2 = ellipsePoint(orbB.rx, orbB.ry, orbB.rot, ae2);
        if (i % 2 === 0) starNode(ctx, p2[0], p2[1], 3.2, ae2, 0.80 * life * appear, false, i === 0);
        else crystal(ctx, p2[0], p2[1], 5.2, 2.2, ae2 + 0.3, 0.78 * life * appear, false, true);
      }
    }

    /* radial rune rods: 4 (small) / 6 (big), with star heads */
    var rods = low ? 2 : (small ? 4 : 6);
    for (i = 0; i < rods; i++) {
      a = rot + i * TAU / rods + 0.18;
      var r0 = rr * 0.18, r1 = rr * 0.52 * reveal;
      var x0 = Math.cos(a) * r0, y0 = Math.sin(a) * r0, x1 = Math.cos(a) * r1, y1 = Math.sin(a) * r1;
      linePx(ctx, x0, y0, x1, y1, C.ink, 0.76 * life * appear, 3.4);
      linePx(ctx, x0, y0, x1, y1, i % 2 ? C.aqua : C.gold, 0.82 * life * appear, 1.6);
      starNode(ctx, x1, y1, low ? 3.0 : (small ? 3.2 : 4.2), a, 0.88 * life * appear, low, i % 2 === 0, i === 0);
      if (!low && i % 2 === 0) crystal(ctx, Math.cos(a) * rr * 0.36, Math.sin(a) * rr * 0.36, 5.6, 2.2, a + PI / 2, 0.78 * life * appear, false, i === 0);
    }

    /* center: 8-point star, blue diamond heart, flanking rune dots */
    var cs = Math.max(7, rr * (small ? 0.24 : 0.18));
    starNode(ctx, 0, 0, cs, rot * 0.6 + PI / 4, 0.96 * life * appear, low, true, true);
    crystal(ctx, 0, 0, cs * 0.68, cs * 0.42, 0, 0.92 * life * appear, low, false);
    starNode(ctx, 0, 0, cs * 0.60, rot * 0.6 + PI / 4, 0.96 * life * appear, low, true, false);
    if (!low) {
      for (i = 0; i < 4; i++) {
        a = rot * 0.5 + PI / 4 + i * TAU / 4;
        linePx(ctx, Math.cos(a) * cs * 0.95, Math.sin(a) * cs * 0.95, Math.cos(a) * cs * 1.34, Math.sin(a) * cs * 1.34, i % 2 ? C.gold : C.aqua, 0.78 * life * appear, 2);
        fillRectSnap(ctx, Math.cos(a) * cs * 1.40, Math.sin(a) * cs * 1.40, 2, 2, C.core, 0.86 * life * appear);
      }
    }

    /* trailing star-duck / dew */
    var nF = low ? 2 : (small ? 7 : 11);
    for (i = 0; i < nF; i++) {
      var t0 = 0.03 + (0.77 / nF) * i, k = (u - t0) / (0.96 - t0);
      if (k <= 0 || k >= 1) continue;
      var aa = ph + i * 2.39996 + dir * 0.35 * k;
      var dd = Math.min(R - 3, rr * (0.60 + 0.25 * hash(i, ph * 5 + 2)) + (small ? 6 : 11) * k);
      var fa = (1 - Math.pow(k, 1.7)) * (1 - smooth(0.94, 0.995, u)) * 0.86 * appear;
      ctx.fillStyle = i % 4 === 0 ? C.gold : (i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.aqua));
      ctx.globalAlpha = clamp(fa * life, 0, 1);
      if (i % 5 === 1) ctx.fillRect(snap(Math.cos(aa) * dd) - 1, snap(Math.sin(aa) * dd) - 2, 2, 4);
      else ctx.fillRect(snap(Math.cos(aa) * dd) - 1, snap(Math.sin(aa) * dd) - 1, 2, 2);
    }
  }

  function runeBurst(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 140;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));
    drawRuneSeal(ctx, R, u, low, seedOf(fx), sweepSign(fx), false);
    ctx.restore();
    return true;
  }
  function runeField(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 49;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));
    drawRuneSeal(ctx, R, u, low, seedOf(fx), sweepSign(fx), true);
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 7) mirror.circle - faceted star-mirror pool                         */
  /* ================================================================== */
  function mirror(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 66;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var life = (1 - 0.86 * smooth(0.82, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.64 + 0.36 * smooth(0, 0.12, u);
    var rx = R * 0.90, ry = R * 0.55;
    var rot = ph * 0.2 + dir * 0.06;
    var i, a;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* faceted translucent ground mirror: 8 alternating crystal triangles, no flat fill */
    var nFac = 8, fpts = [];
    for (i = 0; i < nFac; i++) {
      a = i * TAU / nFac + 0.16;
      fpts.push([snap(Math.cos(a) * rx), snap(Math.sin(a) * ry)]);
    }
    for (i = 0; i < nFac; i++) {
      var pA = fpts[i], pB = fpts[(i + 1) % nFac];
      var col = i % 3 === 0 ? C.deep : (i % 3 === 1 ? C.body : C.ink);
      poly(ctx, [[0, 0], pA, pB], col, (i % 3 === 1 ? 0.34 : 0.27) * life * appear);
    }
    /* inner shallow plate and highlights */
    poly(ctx, [[rx * 0.54, 0], [0, -ry * 0.50], [-rx * 0.54, 0], [0, ry * 0.50]], C.aquaDim, 0.22 * life * appear);
    linePx(ctx, -rx * 0.42, -ry * 0.20, rx * 0.30, ry * 0.34, C.tone, 0.34 * life * appear, 2);

    /* rim: 10 broken arcs + 8 bridge nodes + 2 crystal corner shards */
    var nRim = low ? 5 : 10;
    for (i = 0; i < nRim; i++) {
      a = rot + i * TAU / nRim + 0.06;
      var b = rot + (i + 1) * TAU / nRim - 0.07;
      ellipseRun(ctx, rx, ry, 0, a, b, C.ink, 0.86 * life * appear, 4.2);
      ellipseRun(ctx, rx, ry, 0, a, b, i % 2 ? C.aqua : C.tone, 0.86 * life * appear, 2);
      if (!low) ellipseRun(ctx, rx - 2, ry - 1.5, 0, a + 0.05, b - 0.05, C.core, 0.60 * life * appear, 1);
    }
    for (i = 0; i < 8; i++) {
      a = rot + i * TAU / 8;
      var ep = [Math.cos(a) * rx, Math.sin(a) * ry];
      if (i % 2 === 0) starNode(ctx, ep[0], ep[1], low ? 2.8 : 3.8, a, 0.88 * life * appear, low, i % 4 === 0, i === 0);
      else crystal(ctx, ep[0], ep[1], low ? 4 : 6.2, 2.2, a + PI / 2, 0.84 * life * appear, low, false);
    }
    crystal(ctx, -rx * 0.66, -ry * 0.48, 8.5, 3.0, -0.7, 0.84 * life * appear, low, false);
    crystal(ctx, rx * 0.68, ry * 0.40, 7.0, 2.6, 0.7, 0.80 * life * appear, low, true);

    /* ripples: 3 partial ellipses expanding with u, each with a gap */
    var nRip = low ? 1 : 3;
    for (i = 0; i < nRip; i++) {
      var q = clamp(u * 1.10 + i * 0.18, 0, 1);
      if (q <= 0.01) continue;
      var srx = rx * (0.24 + 0.62 * q), sry = ry * (0.24 + 0.62 * q);
      var a0 = ph + i * 1.7 + u * 0.6, a1 = a0 + 2.05;
      ellipseRun(ctx, srx, sry, 0, a0, a1, C.tone, (0.66 - 0.28 * i) * (1 - 0.45 * q) * life, 1.7);
      ellipseRun(ctx, srx, sry, 0, a1 + 0.40, a1 + 1.10, C.aqua, (0.50 - 0.18 * i) * (1 - 0.45 * q) * life, 1.2);
    }

    /* reflected star nodes and reflection columns */
    var refl = [[-0.30, -0.10, 4.2, 0], [0.12, 0.16, 3.4, 1], [0.44, -0.14, 3.0, 0], [-0.06, -0.28, 2.8, 1], [-0.52, 0.22, 2.6, 0]];
    for (i = 0; i < refl.length; i++) {
      if (low && i > 2) break;
      var rp = refl[i];
      var rr0 = Math.sin(u * 2.2 + i * 1.3) * 2;
      starNode(ctx, rx * rp[0], ry * rp[1] + rr0, rp[2] + (i === 0 ? 1.4 : 0), 0.25 * i, (0.72 + 0.16 * (1 - smooth(0, 0.2, u))) * life * appear, low, rp[3] === 1, i === 0);
    }
    if (!low) {
      for (i = 0; i < 3; i++) {
        var cxp = rx * (-0.42 + i * 0.42);
        for (var k = -2; k <= 2; k++) {
          var yy = k * ry * 0.13 + Math.sin(u * 3 + i + k) * 1.5;
          if (Math.abs(yy) < ry * 0.42) fillRectSnap(ctx, cxp + Math.sin(k * 1.7) * 3, yy, 2, 2, i === 1 ? C.core : C.tone, 0.56 * life * appear);
        }
      }
    }
    /* sliding specular line inside the ellipse */
    var slide = -0.86 + 1.72 * ((u * 1.25 + 0.17) % 1);
    var sx = rx * slide, sy = ry * Math.sqrt(Math.max(0, 1 - slide * slide));
    linePx(ctx, sx, -sy * 0.82, sx, sy * 0.82, C.ink, 0.55 * life * appear, 4);
    linePx(ctx, sx, -sy * 0.78, sx, sy * 0.78, C.core, 0.90 * life * appear, 2);
    if (!low) linePx(ctx, sx + 3, -sy * 0.42, sx + 3, sy * 0.52, C.white, 0.80 * life * appear, 2);

    /* inner tilted orbit with dew drops above the surface */
    if (!low) {
      ellipseRun(ctx, rx * 0.46, ry * 0.32, 0.25, 2.2, 4.5, C.gold, 0.60 * life * appear, 1.4);
      for (i = 0; i < 3; i++) {
        var da = 2.7 + i * 0.6;
        var dp = ellipsePoint(rx * 0.46, ry * 0.32, 0.25, da);
        ctx.save(); ctx.translate(dp[0], dp[1] - 5 - 2 * Math.sin(u * 6 + i)); ctx.rotate(da);
        crystal(ctx, 0, 0, 4.4 + (i % 2), 1.9, 0, 0.80 * life * appear, false, false);
        ctx.restore();
      }
    }
    /* floating micro-star dust */
    for (i = 0; i < (low ? 2 : 8); i++) {
      var t0 = 0.05 + i * 0.09, kk = (u - t0) / (0.95 - t0);
      if (kk <= 0 || kk >= 1) continue;
      var aa = ph + i * 2.39996, dd = 0.45 + 0.40 * hash(i, ph * 3 + 1);
      fillRectSnap(ctx, Math.cos(aa) * rx * dd, Math.sin(aa) * ry * dd - 5 * kk, 2, 2, i % 3 === 0 ? C.gold : (i % 2 ? C.tone : C.core), (1 - kk) * 0.78 * life * appear);
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 8) dew.area - dew-drop ring pool                                    */
  /* ================================================================== */
  function dew(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 33;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var life = (1 - 0.86 * smooth(0.80, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.66 + 0.34 * smooth(0, 0.12, u);
    var rx = R * 0.80, ry = R * 0.44;
    var rr = 0.72 + 0.22 * easeOut(clamp(u / 0.3, 0, 1));
    var rot = ph + dir * (0.12 + u * 0.75);
    var i, a;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* shallow faceted dew pond + two broken ripple arcs */
    poly(ctx, [[rx * 0.55, 0], [0, -ry * 0.52], [-rx * 0.55, 0], [0, ry * 0.52]], C.deep, 0.34 * life * appear);
    for (i = 0; i < 4; i++) {
      a = i * TAU / 4 + 0.3;
      var p1 = [Math.cos(a) * rx * rr, Math.sin(a) * ry * rr];
      var p2 = [Math.cos(a + 0.5) * rx * rr, Math.sin(a + 0.5) * ry * rr];
      linePx(ctx, 0, 0, p1[0], p1[1], C.ink, 0.60 * life * appear, 2.6);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], i % 2 ? C.tone : C.aqua, 0.70 * life * appear, 1.4);
    }
    var nRip = low ? 2 : 4;
    for (i = 0; i < nRip; i++) {
      a = rot + i * TAU / nRip;
      var b = a + TAU / nRip - 0.40;
      ellipseRun(ctx, rx * rr * (i % 2 ? 0.96 : 0.82), ry * rr * (i % 2 ? 0.96 : 0.82), 0, a, b, C.ink, 0.74 * life * appear, 3.2);
      ellipseRun(ctx, rx * rr * (i % 2 ? 0.96 : 0.82), ry * rr * (i % 2 ? 0.96 : 0.82), 0, a, b, i % 2 ? C.aqua : C.tone, 0.82 * life * appear, 1.6);
    }

    /* floating dew drops: 6 around the rim + 2 above the center */
    var nD = low ? 2 : 7;
    for (i = 0; i < nD; i++) {
      a = rot * 0.8 + i * TAU / nD + 0.2;
      var drx = Math.cos(a) * rx * 0.86, dry = Math.sin(a) * ry * 0.86 - (low ? 0 : 2.5 * Math.sin(u * 5 + i));
      var ds = (i === 0 ? 6.6 : 4.2 + (i % 3) * 0.8) * Math.max(0.72, R / 33);
      crystal(ctx, drx, dry, ds, ds * 0.46, a + PI / 2, (i === 0 ? 0.94 : 0.84) * life * appear, low, i % 3 === 0);
      if (!low && i % 2 === 0) fillRectSnap(ctx, drx, dry - ds - 2, 2, 2, C.core, 0.82 * life * appear);
    }
    if (!low) {
      crystal(ctx, -rx * 0.22, -ry * 0.58 - 4 * Math.sin(u * 5), 5.6, 2.2, -0.15, 0.80 * life * appear, false, false);
      crystal(ctx, rx * 0.30, -ry * 0.48 - 3 * Math.cos(u * 4), 4.6, 2.0, 0.20, 0.78 * life * appear, false, true);
    }
    /* small leaf-pair curls at the center */
    for (i = 0; i < 2; i++) {
      a = rot + PI * i + 0.45;
      linePx(ctx, 0, 0, Math.cos(a) * rx * 0.44, Math.sin(a) * ry * 0.44, C.ink, 0.74 * life * appear, 3);
      linePx(ctx, 0, 0, Math.cos(a) * rx * 0.44, Math.sin(a) * ry * 0.44, i ? C.aqua : C.gold, 0.86 * life * appear, 1.6);
    }
    /* center star & drop heart */
    starNode(ctx, 0, -1, Math.max(4.0, R * 0.16), rot * 0.7, 0.96 * life * appear, low, true, !low);
    crystal(ctx, 0, 1, Math.max(5.2, R * 0.22), Math.max(2.6, R * 0.10), 0, 0.94 * life * appear, low, false);

    /* falling dew + star dust */
    for (i = 0; i < (low ? 1 : 6); i++) {
      var t0 = 0.05 + 0.13 * i, k = (u - t0) / (0.96 - t0);
      if (k <= 0 || k >= 1) continue;
      var aa = ph + i * 2.39996;
      var xd = Math.cos(aa) * R * (0.34 + 0.30 * hash(i, ph + 2));
      var yd = Math.sin(aa) * R * 0.26 - (10 + 4 * (i % 3)) * k;
      if (i % 2 === 0) crystal(ctx, xd, yd, 4.2, 1.9, aa, (1 - k) * 0.84 * life * appear, low, false);
      else fillRectSnap(ctx, xd, yd, 2, 2, i % 3 === 0 ? C.gold : C.tone, (1 - k) * 0.82 * life * appear);
    }
    /* short trailing spark arc */
    if (!low) {
      for (i = 0; i < 3; i++) {
        a = rot + 2.2 + i * 0.55;
        var sp = [Math.cos(a) * rx * 0.96, Math.sin(a) * ry * 0.96];
        fillRectSnap(ctx, sp[0], sp[1], 2, 2, C.core, 0.74 * life * appear);
      }
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 8b) AROUND CALIBURN NP KIT - five-beat star / holy sword release    */
  /* ================================================================== */
  var NP_PAL = {
    ink: '#051a2d', deep: '#0b3557', blue: '#166697', sky: '#2e9bd2',
    pale: '#8edbff', whiteBlue: '#ddf6ff', core: '#ffffff',
    goldDeep: '#9b6423', gold: '#f2c35d', goldHi: '#ffe59e', goldWhite: '#fff9e2'
  };
  var NP_SPEC = {
    en: 'AROUND CALIBURN', sub: '环抱着你的希望之星  ·  ARTORIA CASTER',
    gold: '#ffe2a0', pale: '#e7f6ff', name: 'castoria', np: 'Around Caliburn'
  };

  function npDiamond(ctx, x, y, rx, ry, fill, alpha) {
    if (alpha <= 0.004 || rx <= 0.2) return;
    poly(ctx, [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]], fill, alpha);
  }

  function npPlateText(ctx, text, cx, y, spacing) {
    var chars = String(text).split(''), i, ws = [], total = 0, w;
    for (i = 0; i < chars.length; i++) {
      w = (ctx.measureText ? ctx.measureText(chars[i]).width : 10);
      ws.push(w); total += w + (i ? spacing : 0);
    }
    var x = cx - total / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (i = 0; i < chars.length; i++) { ctx.fillText(chars[i], x, y); x += ws[i] + spacing; }
  }

  /* Same 456x64 top-centre plate, type stack and spacing as artoria/alter. */
  function drawNpPlate(ctx, spec, alpha, low) {
    if (!ctx || alpha <= 0.004 || typeof ctx.fillText !== 'function') return;
    var cw = (ctx.canvas && +ctx.canvas.width) || 1024, ch = (ctx.canvas && +ctx.canvas.height) || 576;
    var w = Math.min(456, cw - 72), h = 64, x = Math.round((cw - w) / 2), y = Math.round(ch * 0.085);
    var cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]); ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = 'rgba(6, 15, 26, 0.87)';
    ctx.beginPath();
    ctx.moveTo(x + 16, y); ctx.lineTo(x + w - 16, y); ctx.lineTo(x + w, y + 16);
    ctx.lineTo(x + w, y + h - 16); ctx.lineTo(x + w - 16, y + h); ctx.lineTo(x + 16, y + h);
    ctx.lineTo(x, y + h - 16); ctx.lineTo(x, y + 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = spec.gold; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x + 18, y + 2); ctx.lineTo(x + w - 18, y + 2);
    ctx.moveTo(x + 18, y + h - 2); ctx.lineTo(x + w - 18, y + h - 2);
    ctx.moveTo(x + 4, y + 18); ctx.lineTo(x + 4, y + h - 18);
    ctx.moveTo(x + w - 4, y + 18); ctx.lineTo(x + w - 4, y + h - 18);
    ctx.stroke();
    ctx.globalAlpha = 0.72 * alpha; ctx.strokeStyle = spec.pale; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 8); ctx.lineTo(x + w - 26, y + 8);
    ctx.moveTo(x + 26, y + h - 8); ctx.lineTo(x + w - 26, y + h - 8);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    npDiamond(ctx, x + 32, cy, 11, 11, spec.gold, 0.95);
    npDiamond(ctx, x + 32, cy, 5.5, 12, spec.pale, 0.95);
    npDiamond(ctx, x + 32, cy, 2.5, 5, '#ffffff', 1);
    npDiamond(ctx, x + w - 32, cy, 7, 7, spec.gold, 0.82);
    npDiamond(ctx, x + w - 32, cy, 2.5, 2.5, '#ffffff', 0.95);
    ctx.fillStyle = spec.pale; ctx.globalAlpha = alpha;
    ctx.font = '700 ' + (String(spec.en).length > 13 ? 20 : 24) + 'px Georgia, "Times New Roman", serif';
    npPlateText(ctx, spec.en, cx, y + 25, 3.0);
    ctx.fillStyle = spec.gold;
    ctx.font = '600 12px "Microsoft YaHei", "Yu Gothic", "Noto Sans SC", sans-serif';
    npPlateText(ctx, spec.sub, cx, y + 46, 1.1);
    npDiamond(ctx, cx, y + 2, 4, 4, spec.gold, 0.96);
    npDiamond(ctx, cx, y + h - 2, 3, 3, spec.gold, 0.90);
    ctx.restore();
  }

  /* openK (0..1) widens the gaps so a ring dissolves into sparse arcs instead of cross-fading. */
  function npBrokenRing(ctx, r, rot, nSeg, gap, alpha, low, openK) {
    if (alpha <= 0.004 || !(r > 4)) return;
    openK = clamp(openK || 0, 0, 1);
    var span = TAU / nSeg;
    for (var i = 0; i < nSeg; i++) {
      var a0 = rot + i * span + gap + openK * span * 0.42;
      var a1 = rot + (i + 1) * span - gap * 1.35 - openK * span * 0.52;
      if (a1 - a0 < 0.05) continue;
      var inset = Math.min(0.03, (a1 - a0) * 0.20);
      arcRun(ctx, r, a0, a1, NP_PAL.ink, 0.84 * alpha, low ? 3.6 : 4.8);
      arcRun(ctx, r, a0 + inset, a1 - inset, i % 2 ? NP_PAL.pale : NP_PAL.gold, 0.94 * alpha, low ? 1.6 : 2.0);
      if (!low && a1 - a0 > inset * 2.6) arcRun(ctx, r, a0 + inset * 1.8, a1 - inset * 1.8, NP_PAL.core, 0.64 * alpha, 1.0);
    }
  }

  /* Lightweight 4-point star head: dark diamond underlay, 2px gold/pale arms, white core.
   * Used for leading particles (a full starNode costs six line loops per head). */
  function npSpark(ctx, x, y, r, ang, alpha, low, gold) {
    if (alpha <= 0.004 || r <= 1.2) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    poly(ctx, [[x, y - r * 0.86], [x + r * 0.46, y], [x, y + r * 0.86], [x - r * 0.46, y]], NP_PAL.ink, 0.88 * alpha);
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, gold ? NP_PAL.gold : NP_PAL.pale, 0.94 * alpha, 2);
    linePx(ctx, x + sa * r * 0.72, y - ca * r * 0.72, x - sa * r * 0.72, y + ca * r * 0.72, gold ? NP_PAL.goldHi : NP_PAL.whiteBlue, 0.90 * alpha, 2);
    fillRectSnap(ctx, x, y, 2, 2, NP_PAL.core, 0.96 * alpha);
    if (!low && r >= 4.4) fillRectSnap(ctx, x, y, 4, 2, NP_PAL.whiteBlue, 0.86 * alpha);
  }

  /* Elliptical layered broken ring: the seal->halo lift and other continuous bridges. */
  function npMorphRing(ctx, cx, cy, rx, ry, rot, nSeg, gap, alpha, low, openK, gold) {
    if (alpha <= 0.004 || !(rx > 3) || !(ry > 2)) return;
    openK = clamp(openK || 0, 0, 1);
    var span = TAU / nSeg, i;
    for (i = 0; i < nSeg; i++) {
      var a0 = rot + i * span + gap + openK * span * 0.42;
      var a1 = rot + (i + 1) * span - gap * 1.35 - openK * span * 0.52;
      if (a1 - a0 < 0.04) continue;
      var inset = Math.min(0.03, (a1 - a0) * 0.20);
      ellipseRun(ctx, rx, ry, 0, a0, a1, NP_PAL.ink, 0.80 * alpha, low ? 3.2 : 4.2);
      ellipseRun(ctx, rx, ry, 0, a0 + inset, a1 - inset,
        gold ? NP_PAL.gold : (i % 2 ? NP_PAL.pale : NP_PAL.gold), 0.94 * alpha, low ? 1.6 : 2.0);
      if (!low && a1 - a0 > inset * 2.6) ellipseRun(ctx, rx, ry, 0, a0 + inset * 1.8, a1 - inset * 1.8, NP_PAL.core, 0.68 * alpha, 1.0);
    }
  }

  /* Flattened star-map seal under the caster: broken rings, compass spokes, runes, star nodes. */
  function drawNpGroundSeal(ctx, R, rot, alpha, low, aid) {
    if (alpha <= 0.004 || !(R > 10)) return;
    var i, k;
    ctx.save();
    ctx.scale(1, 0.43);
    npBrokenRing(ctx, R, rot, low ? 4 : 8, low ? 0.11 : 0.055, alpha, low);
    npBrokenRing(ctx, R * 0.74, -rot * 0.7, low ? 4 : 6, 0.12, 0.78 * alpha, low);
    npBrokenRing(ctx, R * 0.46, rot * 0.45, 4, 0.17, 0.56 * alpha, low);
    var nSp = low ? 4 : 8;
    for (i = 0; i < nSp; i++) {
      var a = rot + i * TAU / nSp + 0.16;
      linePx(ctx, Math.cos(a) * R * 0.47, Math.sin(a) * R * 0.47, Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95,
        i % 2 ? NP_PAL.pale : NP_PAL.deep, 0.58 * alpha, 2);
      linePx(ctx, Math.cos(a + 0.06) * R * 0.86, Math.sin(a + 0.06) * R * 0.86,
        Math.cos(a + 0.06) * R * 1.02, Math.sin(a + 0.06) * R * 1.02, NP_PAL.gold, 0.68 * alpha, 2);
      npDiamond(ctx, Math.cos(a + PI / nSp) * R * 0.61, Math.sin(a + PI / nSp) * R * 0.61, 3, 4.5,
        i % 2 ? NP_PAL.whiteBlue : NP_PAL.goldHi, 0.82 * alpha);
    }
    var pts = [];
    for (k = 0; k < 8; k++) {
      var a2 = rot * 0.5 + k * TAU / 8, rr = k % 2 ? R * 0.10 : R * 0.30;
      pts.push([Math.cos(a2) * rr, Math.sin(a2) * rr]);
    }
    poly(ctx, pts, NP_PAL.pale, 0.16 * alpha);
    /* clean outer compass rim: thin gold/pale arcs with a white core line */
    var nRim = low ? 2 : 4;
    for (i = 0; i < nRim; i++) {
      var rimA = rot * 0.62 + i * TAU / nRim + 0.10;
      arcRun(ctx, R * 1.04, rimA, rimA + TAU / nRim - 0.30, NP_PAL.ink, 0.62 * alpha, 3.4);
      arcRun(ctx, R * 1.04, rimA + 0.02, rimA + TAU / nRim - 0.34, NP_PAL.gold, 0.86 * alpha, 2);
      if (!low) arcRun(ctx, R * 1.04, rimA + 0.10, rimA + TAU / nRim - 0.52, NP_PAL.core, 0.62 * alpha, 1);
    }
    /* constellation links: rim nodes tied to the inner 8-point star */
    var nLink = low ? 3 : 8;
    for (i = 0; i < nLink; i++) {
      var lkA = rot + i * TAU / nLink + 0.16;
      strokePx(ctx, [[Math.cos(lkA) * R * 0.61, Math.sin(lkA) * R * 0.61],
        [Math.cos(lkA + PI / 8) * R * 0.30, Math.sin(lkA + PI / 8) * R * 0.30]],
        i % 2 ? NP_PAL.gold : NP_PAL.pale, 0.44 * alpha, 2);
    }
    /* small centre square frame under the caster */
    var sq = [], si;
    for (si = 0; si < 4; si++) {
      var sqA = rot * 0.55 + si * TAU / 4 + PI / 4;
      sq.push([Math.cos(sqA) * R * 0.24, Math.sin(sqA) * R * 0.24]);
    }
    for (si = 0; si < 4; si++) {
      var q0 = sq[si], q1 = sq[(si + 1) % 4];
      strokePx(ctx, [q0, q1], NP_PAL.ink, 0.64 * alpha, 3);
      strokePx(ctx, [q0, q1], si % 2 ? NP_PAL.pale : NP_PAL.goldHi, 0.72 * alpha, 2);
    }
    ctx.restore();

    /* centre star: white core + pale/gold arms, a clean anchor for the rising ring */
    npSpark(ctx, 0, 0, clamp(R * 0.068, 4.2, 7.4), rot * 0.8, 0.90 * alpha, low, true);

    var groundRunes = low ? 3 : 8;
    for (i = 0; i < groundRunes; i++) {
      var ga = rot + i * TAU / groundRunes + 0.2;
      var gx = Math.cos(ga) * R * 0.82, gy = Math.sin(ga) * R * 0.82 * 0.43 - 2;
      if (i % 2 === 0) {
        starNode(ctx, gx, gy, (low ? 3.0 : 4.6), ga * 0.7, 0.88 * alpha, low, i % 4 === 0, !low);
      } else {
        ctx.save();
        ctx.translate(gx, gy); ctx.rotate(ga + PI / 2);
        runeGlyph(ctx, i, clamp(R * 0.052, 4, 7), 0.88 * alpha, i % 4 === 1 ? NP_PAL.gold : NP_PAL.goldHi, low);
        ctx.restore();
      }
    }
  }

  /* Astral halo behind the sword: crossed orbits, nodes and crystal kites (alpha), plus broken
   * ring layers (ringA) that widen their gaps with morph so the afterglow keeps the same rings. */
  function drawNpHalo(ctx, cx, cy, r, rot, alpha, low, aid, ringA, morph) {
    if (!(r > 8) || (alpha <= 0.004 && !(ringA > 0.004))) return;
    ringA = ringA || 0; morph = clamp(morph || 0, 0, 1);
    ctx.save();
    ctx.translate(snap(cx), snap(cy));
    if (alpha > 0.004) {
      var oa0 = rot * 0.5 + 0.15, oa1 = oa0 + TAU * 0.86;
      var oTilt = 0.42 + 0.12 * Math.sin(rot * 0.6);
      ellipseRun(ctx, r * 1.34, r * 0.43, oTilt, oa0, oa1, NP_PAL.ink, 0.84 * alpha, low ? 3.2 : 4.2);
      ellipseRun(ctx, r * 1.34, r * 0.43, oTilt, oa0, oa1, NP_PAL.pale, 0.88 * alpha, 2);
      if (!low) {
        ellipseRun(ctx, r * 1.34, r * 0.43, oTilt, oa0 + 0.2, oa0 + 1.28, NP_PAL.gold, 0.76 * alpha, 1.4);
        ellipseRun(ctx, r * 1.34, r * 0.43, oTilt, oa0 + 0.24, oa0 + 0.46, NP_PAL.core, 0.78 * alpha, 2);
        var oTilt2 = -0.55 - 0.10 * Math.sin(rot * 0.4);
        ellipseRun(ctx, r * 0.50, r * 1.14, oTilt2, rot * 0.3 + 0.2, rot * 0.3 + 0.2 + TAU * 0.78, NP_PAL.deep, 0.78 * alpha, 3.4);
        ellipseRun(ctx, r * 0.50, r * 1.14, oTilt2, rot * 0.3 + 0.2, rot * 0.3 + 0.2 + TAU * 0.78, NP_PAL.sky, 0.78 * alpha, 1.6);
        ellipseRun(ctx, r * 0.50, r * 1.14, oTilt2, rot * 0.3 + 0.22, rot * 0.3 + 0.42, NP_PAL.whiteBlue, 0.70 * alpha, 2);
      }
      /* comet leaders riding the main orbit: 4-point head + tapered arc trail */
      var nLead = low ? 1 : 2, li;
      for (li = 0; li < nLead; li++) {
        var la = oa0 + 0.30 + li * 1.55 + 0.08 * Math.sin(aid + li);
        var lp = ellipsePoint(r * 1.34, r * 0.43, oTilt, la);
        ellipseRun(ctx, r * 1.34, r * 0.43, oTilt, la - (low ? 0.22 : 0.34), la, NP_PAL.pale, 0.64 * alpha, 2);
        ellipseRun(ctx, r * 1.34, r * 0.43, oTilt, la - 0.14, la, NP_PAL.core, 0.78 * alpha, 2);
        npSpark(ctx, lp[0], lp[1], low ? 3.4 : 5.0, la, 0.96 * alpha, low, li === 0);
      }
      var nn = low ? 4 : 8, i;
      for (i = 0; i < nn; i++) {
        var a = rot + i * TAU / nn + 0.24;
        var nx = Math.cos(a) * r, ny = Math.sin(a) * r;
        if (i % 2 === 0) starNode(ctx, nx, ny, low ? 3.2 : 4.2, a + PI / 2, 0.92 * alpha, low, i % 4 === 0, !low);
        else crystal(ctx, nx, ny, r * 0.20, r * 0.075, a + 0.4, 0.84 * alpha, low, i % 4 === 1);
      }
      var nCr = low ? 2 : 4;
      for (i = 0; i < nCr; i++) {
        var ca = rot * 0.6 + i * TAU / nCr + 0.55 + (aid & 1) * 0.15;
        crystal(ctx, Math.cos(ca) * r * 0.84, Math.sin(ca) * r * 0.84, r * 0.22, r * 0.07, ca + PI / 2, 0.72 * alpha, low, i % 2 === 0);
      }
    }
    if (ringA > 0.004) {
      /* fine outer ring layer: gold/pale arcs, closing its gaps as morph advances */
      var nG = low ? 2 : 4, gi, rrG = r * 1.17 * (1 + 0.05 * morph);
      for (gi = 0; gi < nG; gi++) {
        var g0 = -rot * 0.65 + gi * TAU / nG + 0.14;
        var g1 = g0 + TAU / nG - 0.32 - morph * (TAU / nG) * 0.88;
        if (g1 - g0 < 0.06) continue;
        arcRun(ctx, rrG, g0, g1, NP_PAL.ink, 0.58 * ringA, 3.4);
        arcRun(ctx, rrG, g0 + 0.02, g1 - 0.02, gi % 2 ? NP_PAL.pale : NP_PAL.gold, 0.86 * ringA, 2);
        if (!low) arcRun(ctx, rrG, g0 + 0.12, g1 - 0.16, NP_PAL.core, 0.58 * ringA, 1);
      }
      var rm = 1 + 0.075 * morph;
      npBrokenRing(ctx, r * rm, rot, low ? 4 : 8, low ? 0.10 : 0.055, ringA, low, morph);
      npBrokenRing(ctx, r * 0.66 * (1 + 0.06 * morph), -rot * 0.8, 4, 0.14, 0.72 * ringA, low, morph);
      /* leader star particles on the outer ring, each with an arc tail */
      var nRL = low ? 1 : 2, rl;
      for (rl = 0; rl < nRL; rl++) {
        var rla = rot * 1.15 + rl * PI + 0.42;
        var rlA = ringA * (1 - 0.55 * morph);
        if (rlA <= 0.004) continue;
        arcRun(ctx, r * rm, rla - (low ? 0.26 : 0.40), rla, NP_PAL.pale, 0.66 * rlA, 2);
        if (!low) arcRun(ctx, r * rm, rla - 0.18, rla, NP_PAL.core, 0.78 * rlA, 2);
        npSpark(ctx, Math.cos(rla) * r * rm, Math.sin(rla) * r * rm, low ? 3.8 : 5.4, rla + PI / 2, 0.96 * rlA, low, rl === 0);
      }
      /* short radial ticks between the middle and outer layers */
      var nT = low ? 4 : 8, ti;
      for (ti = 0; ti < nT; ti++) {
        var ta = rot + ti * TAU / nT + 0.40;
        var tr0 = r * (0.94 + 0.05 * morph), tr1 = r * (1.006 + 0.05 * morph);
        linePx(ctx, Math.cos(ta) * tr0, Math.sin(ta) * tr0, Math.cos(ta) * tr1, Math.sin(ta) * tr1,
          ti % 2 ? NP_PAL.goldHi : NP_PAL.pale, 0.56 * ringA, 2);
      }
    }
    ctx.restore();
  }

  /* Narrow vertical star column behind the sword; reads as the NP's main body scale.
   * dissolve (0..1) retracts both ends toward the halo and narrows the column while the
   * caller fades alpha, so the pillar never cuts out as a block. */
  function drawNpStarPillar(ctx, cx, yBase, topY, halfW, alpha, low, u, aid, dissolve) {
    if (alpha <= 0.004 || !(halfW > 2)) return;
    dissolve = clamp(dissolve || 0, 0, 1);
    var lo = 0.14 * dissolve, hi = 1 - 0.16 * dissolve;
    var yBot = yBase + (topY - yBase) * lo, yTop = yBase + (topY - yBase) * hi;
    if (yBot - yTop < 18) return;
    var n = low ? 5 : 9, lp = [], rp = [], lrim = [], rrim = [], i, t, y, ww;
    for (i = 0; i <= n; i++) {
      t = i / n;
      var tt = lo + (hi - lo) * t;
      y = yBase + (topY - yBase) * tt;
      var taper = Math.pow(Math.sin(PI * clamp(tt * 0.94 + 0.03, 0, 1)), 0.55);
      ww = halfW * (0.30 + 0.70 * taper) * (1 - 0.35 * dissolve);
      ww *= 0.90 + 0.10 * Math.sin(tt * 9.5 + u * 4.0 + (aid & 7) * 0.7);
      var jl = low ? 0 : (hash(aid + i, 31) - 0.5) * 3.0;
      var jr = low ? 0 : (hash(aid + i, 37) - 0.5) * 3.0;
      lp.push([cx - ww + jl, y]); rp.push([cx + ww + jr, y]);
      lrim.push([cx - ww + jl + 2.2, y]); rrim.push([cx + ww + jr - 2.2, y]);
    }
    poly(ctx, lp.concat(rp.slice().reverse()), NP_PAL.deep, 0.22 * alpha);
    var ns = low ? 3 : 5;
    for (i = 0; i < ns; i++) {
      var h1 = hash(aid + i, 41), h2 = hash(aid + i, 43), h3 = hash(aid + i, 47);
      var xoff = (i - (ns - 1) / 2) * halfW * 0.42 + (h1 - 0.5) * halfW * 0.20;
      var yt = yTop + (yBot - yTop) * (0.02 + 0.20 * h2);
      var yb = yBot - (yBot - yTop) * (0.00 + 0.12 * h3);
      var w = halfW * (0.12 + 0.14 * h1);
      var ym = yb + (yt - yb) * 0.38, yu = yb + (yt - yb) * 0.74;
      poly(ctx, [[cx + xoff - w * 0.45, yb], [cx + xoff - w, ym], [cx + xoff - w * 0.36, yu], [cx + xoff, yt],
        [cx + xoff + w * 0.36, yu], [cx + xoff + w, ym], [cx + xoff + w * 0.45, yb]],
        i === Math.floor(ns / 2) ? NP_PAL.goldHi : (i % 2 ? NP_PAL.pale : NP_PAL.sky), (0.44 + 0.18 * h2) * alpha);
    }
    /* white core ridge + clean 2px pale/gold side rims */
    if (yBot - yTop > 26) {
      linePx(ctx, cx, yBot - 4, cx, yTop + 14, NP_PAL.goldWhite, 0.66 * alpha, 2);
      linePx(ctx, cx, yBot - 6, cx, yTop + 26, NP_PAL.core, 0.72 * alpha, 2);
      strokePx(ctx, lrim, NP_PAL.pale, 0.62 * alpha, 2);
      strokePx(ctx, rrim, NP_PAL.goldWhite, 0.62 * alpha, 2);
    }
    /* star crown where the column meets the release flash */
    npSpark(ctx, cx, yTop + 5, low ? 4.8 : 7.4, 0, 0.94 * alpha * (1 - 0.5 * dissolve), low, true);
    /* rising comet leaders: white/gold head + tapered tail, env-faded at the wrap */
    var nLead = low ? 1 : 3, li;
    for (li = 0; li < nLead; li++) {
      var lh1 = hash(aid + li, 61), lh2 = hash(aid + li, 67), lh3 = hash(aid + li, 71);
      var ph = (u * (1.15 + 0.55 * lh2) + lh1) % 1;
      var env = smooth(0, 0.10, ph) * (1 - smooth(0.82, 1, ph));
      if (env <= 0.004) continue;
      var py = yBot + (yTop - yBot) * ph;
      var px = cx + (lh3 - 0.5) * halfW * 1.25;
      var tl = (low ? 12 : 18) * (0.6 + 0.6 * lh2);
      if (py + tl < yBot) linePx(ctx, px, py + tl, px, py, li % 2 ? NP_PAL.gold : NP_PAL.pale, 0.52 * alpha * env, 2);
      fillRectSnap(ctx, px, py, li === 0 ? 4 : 2, li === 0 ? 4 : 2, li === 0 ? NP_PAL.core : NP_PAL.goldHi, 0.90 * alpha * env);
    }
    /* short speed ticks on both flanks */
    var nt = low ? 3 : 7, ti;
    for (ti = 0; ti < nt; ti++) {
      var sh = hash(aid + ti, 53), sv = hash(aid + ti, 59);
      var ph2 = (u * (0.9 + 0.4 * sh) + sv) % 1;
      var env2 = smooth(0, 0.12, ph2) * (1 - smooth(0.86, 1, ph2));
      if (env2 <= 0.004) continue;
      var sy = yBot + (yTop - yBot) * (0.06 + 0.88 * ph2);
      var sx = cx + (ti % 2 ? 1 : -1) * halfW * (0.72 + 0.30 * sh);
      linePx(ctx, sx, sy, sx, sy - (6 + 8 * sh), ti % 3 === 0 ? NP_PAL.goldHi : NP_PAL.whiteBlue, 0.62 * alpha * env2, 2);
    }
  }

  /* Upright golden holy sword: star-blue aura, blue fuller inlay, winged guard, jewel, pommel. */
  function drawNpHolySword(ctx, cx, yBase, len, alpha, low, charge, release, aid) {
    if (alpha <= 0.004 || !(len > 12)) return;
    var tipY = yBase - len;
    var bl = len * 0.70, guardY = tipY + bl;
    var bw = clamp(len * 0.083, 6, 16);
    var gw = clamp(len * 0.20, 13, 40);
    var gh = clamp(len * 0.032, 3, 7);
    var gripW = clamp(len * 0.034, 3, 7);
    function bladeShape(w, yt, yg) {
      var b2 = yg - yt, y1 = yt + b2 * 0.12, y2 = yt + b2 * 0.34;
      return [[cx, yt], [cx + w * 0.60, y1], [cx + w, y2], [cx + w * 0.94, yg],
        [cx - w * 0.94, yg], [cx - w, y2], [cx - w * 0.60, y1]];
    }
    function guardShape(ww, hh) {
      return [[cx - ww, guardY + 1], [cx - ww * 0.62, guardY - hh * 1.9], [cx - ww * 0.22, guardY - hh * 0.9],
        [cx, guardY - hh * 1.25], [cx + ww * 0.22, guardY - hh * 0.9], [cx + ww * 0.62, guardY - hh * 1.9],
        [cx + ww, guardY + 1], [cx + ww * 0.56, guardY + hh * 1.68], [cx, guardY + hh * 1.05], [cx - ww * 0.56, guardY + hh * 1.68]];
    }
    var echo = low ? 1 : 2, e, ew;
    for (e = 0; e < echo; e++) {
      ew = bw + 6 + e * 7;
      poly(ctx, bladeShape(ew, tipY - e * 4, guardY), e === 0 ? NP_PAL.pale : NP_PAL.sky, (e === 0 ? 0.24 : 0.16) * alpha);
    }
    /* clean 2px edge lights: pale left, gold-white right, sky-blue outer companion (normal) */
    strokePx(ctx, [[cx - (bw + 5) * 0.60, tipY + bl * 0.135 - 1], [cx - (bw + 5), tipY + bl * 0.34], [cx - (bw + 5) * 0.94, guardY - 2]], NP_PAL.pale, 0.58 * alpha, 2);
    strokePx(ctx, [[cx + (bw + 5) * 0.60, tipY + bl * 0.135 - 1], [cx + (bw + 5), tipY + bl * 0.34], [cx + (bw + 5) * 0.94, guardY - 2]], NP_PAL.goldWhite, 0.58 * alpha, 2);
    if (!low) {
      strokePx(ctx, [[cx - (bw + 9) * 0.58, tipY + bl * 0.17], [cx - (bw + 9), tipY + bl * 0.36], [cx - (bw + 9) * 0.90, guardY - 8]], NP_PAL.blue, 0.34 * alpha, 2);
      strokePx(ctx, [[cx + (bw + 9) * 0.58, tipY + bl * 0.17], [cx + (bw + 9), tipY + bl * 0.36], [cx + (bw + 9) * 0.90, guardY - 8]], NP_PAL.sky, 0.34 * alpha, 2);
    }
    if (charge > 0.02) {
      strokePx(ctx, [[cx - bw - 6, guardY - bl * 0.30], [cx - bw - 2, tipY + bl * 0.24]], NP_PAL.goldWhite, 0.50 * alpha * charge, 2);
      strokePx(ctx, [[cx + bw + 6, guardY - bl * 0.30], [cx + bw + 2, tipY + bl * 0.24]], NP_PAL.whiteBlue, 0.50 * alpha * charge, 2);
    }
    poly(ctx, guardShape(gw + 3, gh + 2), NP_PAL.ink, 0.94 * alpha);
    poly(ctx, bladeShape(bw + 3, tipY - 2, guardY + 2), NP_PAL.ink, 0.95 * alpha);
    poly(ctx, bladeShape(bw, tipY, guardY), NP_PAL.goldDeep, 0.98 * alpha);
    poly(ctx, bladeShape(bw * 0.82, tipY + bl * 0.045, guardY - 1), NP_PAL.gold, 0.96 * alpha);
    poly(ctx, bladeShape(bw * 0.55, tipY + bl * 0.11, guardY - 1), NP_PAL.goldHi, 0.94 * alpha);
    poly(ctx, bladeShape(bw * 0.26, tipY + bl * 0.22, guardY - 3), NP_PAL.goldWhite, 0.95 * alpha);
    poly(ctx, bladeShape(bw * 0.34, tipY + bl * 0.49, guardY - 2), NP_PAL.deep, 0.92 * alpha);
    poly(ctx, bladeShape(bw * 0.20, tipY + bl * 0.55, guardY - 4), NP_PAL.sky, 0.90 * alpha);
    linePx(ctx, cx, tipY + bl * 0.22, cx, guardY - 4, NP_PAL.core, 0.94 * alpha, 2);
    linePx(ctx, cx - bw * 0.92, guardY - 2, cx - bw * 0.56, tipY + bl * 0.15, NP_PAL.whiteBlue, 0.88 * alpha, 2);
    linePx(ctx, cx + bw * 0.92, guardY - 2, cx + bw * 0.56, tipY + bl * 0.15, NP_PAL.whiteBlue, 0.88 * alpha, 2);
    linePx(ctx, cx - bw * 0.68, guardY - 6, cx - bw * 0.68, tipY + bl * 0.36, NP_PAL.goldWhite, 0.62 * alpha, 2);
    linePx(ctx, cx + bw * 0.68, guardY - 6, cx + bw * 0.68, tipY + bl * 0.36, NP_PAL.goldWhite, 0.62 * alpha, 2);
    /* blade heart star: wakes with the release, disappears with the clean fade */
    if (release > 0.02) npSpark(ctx, cx, tipY + bl * 0.40, Math.max(4.0, bw * 0.46) * (0.8 + 0.4 * release), 0, 0.90 * release * alpha, low, true);
    var nR = low ? 1 : 3, ri;
    for (ri = 0; ri < nR; ri++) {
      var ry = guardY - bl * (0.12 + 0.16 * ri);
      npDiamond(ctx, cx, ry, 3.2, 5.0, ri % 2 ? NP_PAL.goldWhite : NP_PAL.gold, 0.92 * alpha);
      if (!low) npDiamond(ctx, cx, ry, 1.4, 2.4, NP_PAL.core, 0.96 * alpha);
    }
    poly(ctx, guardShape(gw, gh), NP_PAL.goldDeep, 0.98 * alpha);
    poly(ctx, guardShape(gw * 0.86, gh * 0.72), NP_PAL.gold, 0.96 * alpha);
    poly(ctx, guardShape(gw * 0.56, gh * 0.40), NP_PAL.goldHi, 0.94 * alpha);
    linePx(ctx, cx - gw * 0.58, guardY - gh * 0.35, cx + gw * 0.58, guardY - gh * 0.35, NP_PAL.goldWhite, 0.80 * alpha, 2);
    if (!low) {
      fillRectSnap(ctx, cx - gw * 0.90, guardY - gh * 1.45, 2, 2, NP_PAL.core, 0.88 * alpha);
      fillRectSnap(ctx, cx + gw * 0.90, guardY - gh * 1.45, 2, 2, NP_PAL.core, 0.88 * alpha);
    }
    var wingK = len / 176;
    for (e = -1; e <= 1; e += 2) {
      linePx(ctx, cx + e * gw, guardY + 1, cx + e * gw * 0.62, guardY - gh * 1.9, NP_PAL.whiteBlue, 0.82 * alpha, 2);
      linePx(ctx, cx + e * gw * 0.70, guardY + gh * 1.32, cx + e * gw * 0.22, guardY + gh * 0.92, NP_PAL.goldWhite, 0.74 * alpha, 2);
      crystal(ctx, cx + e * (gw + 7 * wingK), guardY - gh * 1.2, len * 0.043, len * 0.017, e * 0.55, 0.86 * alpha, low, e > 0);
      if (!low) crystal(ctx, cx + e * (gw + 17 * wingK), guardY + gh * 0.6, len * 0.036, len * 0.014, e * 0.95, 0.76 * alpha, false, false);
      if (release > 0.02) strokePx(ctx, [[cx + e * (gw + 4), guardY - gh * 1.5], [cx + e * (gw + 10 + 8 * release), guardY - gh * 1.7 - 7 * release]], e > 0 ? NP_PAL.goldWhite : NP_PAL.pale, 0.72 * release * alpha, 2);
    }
    crystal(ctx, cx, guardY, gh * 2.5, gh * 1.15, 0, 0.96 * alpha, low, true);
    starNode(ctx, cx, guardY, Math.max(3.8, gh * 1.45), 0, 0.98 * alpha, low, true, false);
    var gy0 = guardY + gh * 0.72, gy1 = yBase - 4 * wingK;
    fillRectSnap(ctx, cx, (gy0 + gy1) * 0.5, gripW * 2 + 4, Math.max(2, gy1 - gy0), NP_PAL.ink, 0.92 * alpha);
    fillRectSnap(ctx, cx, (gy0 + gy1) * 0.5, gripW * 2, Math.max(2, gy1 - gy0), NP_PAL.deep, 0.96 * alpha);
    fillRectSnap(ctx, cx - gripW * 0.35, (gy0 + gy1) * 0.5, Math.max(2, gripW * 0.5), Math.max(2, gy1 - gy0), NP_PAL.sky, 0.86 * alpha);
    for (e = 0; e < 3; e++) {
      var by = gy0 + (gy1 - gy0) * (0.18 + 0.30 * e);
      linePx(ctx, cx - gripW, by, cx + gripW, by, e % 2 ? NP_PAL.goldHi : NP_PAL.gold, 0.90 * alpha, 2);
    }
    npDiamond(ctx, cx, yBase - 2 * wingK, gripW + 3, Math.max(5, len * 0.034), NP_PAL.gold, 0.96 * alpha);
    npDiamond(ctx, cx, yBase - 2 * wingK, Math.max(2, gripW), Math.max(2.5, len * 0.017), NP_PAL.core, 0.96 * alpha);
    starNode(ctx, cx, tipY + 1, Math.max(4, len * 0.034), 0, 0.94 * alpha, low, true, !low);
    if (release > 0.02) {
      for (e = -1; e <= 1; e += 2) {
        linePx(ctx, cx + e * (bw + 4), guardY - bl * 0.42, cx + e * (bw + 15 + 10 * release), guardY - bl * 0.42 - 10, NP_PAL.goldWhite, 0.74 * release * alpha, 2);
        fillRectSnap(ctx, cx + e * (bw + 18 + 10 * release), guardY - bl * 0.42 - 12, 2, 2, NP_PAL.core, 0.86 * release * alpha);
      }
    }
    /* short trailing ribbons from the pommel, waking with charge */
    if (charge > 0.02) {
      var pT = (low ? 0.26 : 0.40) * alpha * charge;
      strokePx(ctx, [[cx - 3, yBase - 2], [cx - (6 + 3 * charge), yBase + 6 * charge], [cx - 2, yBase + 12 * charge + 2]], NP_PAL.goldHi, pT, 2);
      if (!low) strokePx(ctx, [[cx + 3, yBase - 2], [cx + (7 + 4 * charge), yBase + 8 * charge], [cx + 3, yBase + 15 * charge + 3]], NP_PAL.pale, pT * 0.9, 2);
    }
  }

  /* Around Caliburn NP: seal -> release flash -> star column + halo + holy sword -> star sea -> afterglow. */
  function drawCastoriaNp(ctx, fx, u, low) {
    var R = +fx.radius; if (!(R > 80)) R = 112;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var aid = fx.actionId | 0, dir = sweepSign(fx);
    var K = clamp(R / 112, 0.72, 1.55);
    var appear = 0.50 + 0.50 * smooth(0.00, 0.14, u);
    var charge = smooth(0.02, 0.24, u);
    var release = smooth(0.19, 0.25, u) * (1 - smooth(0.28, 0.44, u));
    var swordA = ((low ? 0.44 : 0.32) + (1 - (low ? 0.44 : 0.32)) * charge) * (1 - smooth(0.82, 0.97, u));
    var haloA = smooth(0.10, 0.26, u) * (1 - smooth(0.76, 0.92, u));
    var ringA = smooth(0.10, 0.26, u) * (1 - smooth(0.952, 0.998, u));
    var ringMorph = smooth(0.78, 1.0, u);
    var lift = smooth(0.10, 0.27, u);
    var liftA = smooth(0.07, 0.13, u) * (1 - smooth(0.25, 0.33, u));
    var pillarA = smooth(0.10, 0.26, u) * (1 - smooth(0.70, 0.88, u));
    var pillarDissolve = smooth(0.70, 0.88, u);
    var groundA = (0.44 + 0.56 * appear) * (1 - 0.84 * smooth(0.82, 0.995, u)) * (1 - smooth(0.985, 1.0, u));
    var afterA = smooth(0.74, 0.84, u) * (1 - smooth(0.90, 1.0, u));
    var motesA = (1 - smooth(0.28, 0.46, u)) * appear;
    var envA = smooth(0.22, 0.36, u) * (1 - smooth(0.82, 0.99, u));
    var lenFull = 188 * K, yBase = 2 * K, len = lenFull * (0.48 + 0.52 * charge);
    var swordX = 44 * K, haloCY = yBase - lenFull * 0.58;
    var rot = 0.18 + u * 1.25 * dir;
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* 1 - star-map seal and converging charge motes */
    if (groundA > 0.004) {
      var sealR = R * (0.70 + 0.28 * easeOut(clamp(u / 0.30, 0, 1))) * (1 + 0.05 * release + 0.035 * smooth(0.74, 0.99, u));
      drawNpGroundSeal(ctx, sealR, rot, groundA, low, aid);
    }
    if (motesA > 0.004) {
      var nUp = low ? 3 : 7;
      for (i = 0; i < nUp; i++) {
        var ua = -PI * 0.5 + (i - (nUp - 1) / 2) * 0.22 + 0.04 * Math.sin(i * 2.1 + aid);
        var ur0 = (30 + 8 * charge) * K;
        var ur1 = ur0 + (48 + 46 * charge) * K * (0.58 + 0.42 * hash(aid + i, 23));
        linePx(ctx, Math.cos(ua) * ur0, Math.sin(ua) * ur0 - 8 * K,
          Math.cos(ua) * ur1, Math.sin(ua) * ur1 - 8 * K,
          i % 3 === 0 ? NP_PAL.goldWhite : (i % 2 ? NP_PAL.pale : NP_PAL.gold),
          (0.34 + 0.34 * charge) * motesA, 2);
      }
      var nm = low ? 6 : 20;
      for (i = 0; i < nm; i++) {
        var mh1 = hash(aid + i, 131), mh2 = hash(aid + i, 139);
        var mph = (u * (1.0 + 0.6 * mh2) + mh1) % 1;
        var md = R * (0.98 - 0.78 * mph) * (0.72 + 0.30 * mh2);
        var ma = mh1 * TAU + 0.28 * Math.sin(u * 7.0 + i);
        var mmx = Math.cos(ma) * md, mmy = Math.sin(ma) * md * 0.43 - 10 * K - 22 * K * mph * mh2;
        var mtail = (8 + 16 * mh2) * K;
        var mal = (0.24 + 0.76 * Math.sin(PI * mph)) * motesA;
        linePx(ctx, mmx + Math.cos(ma) * mtail, mmy + Math.sin(ma) * mtail * 0.43, mmx, mmy,
          i % 3 === 0 ? NP_PAL.goldWhite : (i % 2 ? NP_PAL.pale : NP_PAL.gold), 0.76 * mal, 2);
        fillRectSnap(ctx, mmx, mmy, i < 2 ? 4 : 2, i < 2 ? 4 : 2,
          i % 4 === 0 ? NP_PAL.core : (i % 2 ? NP_PAL.goldHi : NP_PAL.whiteBlue), 0.86 * mal);
      }
    }

    /* 1b - seal->halo lift: the outer seal ring compresses and rises into the halo ring, then
     * hands off radius/rotation to the halo ring layer exactly at the release peak */
    if (liftA > 0.004) {
      var liftX = swordX * lift, liftY = haloCY * lift;
      var liftR = R * 0.86 + ((50 + 8 * release) * K - R * 0.86) * lift;
      var liftRY = liftR * (0.43 + 0.57 * lift);
      npMorphRing(ctx, liftX, liftY, liftR, liftRY, rot, low ? 4 : 8, low ? 0.11 : 0.055, liftA, low, 0, false);
      npMorphRing(ctx, liftX, liftY, liftR * 0.66, liftRY * 0.66, -rot * 0.8, 4, 0.14, 0.66 * liftA, low, 0, true);
    }

    /* 2 - main body: star column, astral halo, upright holy sword */
    if (pillarA > 0.004) drawNpStarPillar(ctx, swordX, yBase - 2 * K, yBase - lenFull * 1.16, (low ? 15 : 24) * K, pillarA, low, u, aid, pillarDissolve);
    if (haloA > 0.004 || ringA > 0.004) drawNpHalo(ctx, swordX, haloCY, (50 + 8 * release) * K, rot, haloA * (low ? 0.94 : 1), low, aid, ringA, ringMorph);
    if (swordA > 0.004) drawNpHolySword(ctx, swordX, yBase, len, swordA, low, charge, release, aid);

    /* 3 - release instant: white-gold star flash, crossed lance flares, radial rays */
    if (release > 0.004) {
      var fa = (low ? 0.72 : 1) * release;
      var fcx = swordX, fcy = haloCY - 8 * K;
      var fr = (74 + 26 * release) * K * (low ? 0.82 : 1);
      var nStar = 16, starPts = [], si;
      for (si = 0; si < nStar; si++) {
        var sa = si * TAU / nStar + 0.20;
        var sr = si % 2 ? fr * 0.32 : (si % 4 === 0 ? fr : fr * 0.62);
        starPts.push([fcx + Math.cos(sa) * sr, fcy + Math.sin(sa) * sr]);
      }
      poly(ctx, starPts, NP_PAL.goldHi, 0.46 * fa);
      poly(ctx, [[fcx - fr * 1.88, fcy], [fcx, fcy - fr * 0.14], [fcx + fr * 1.88, fcy], [fcx, fcy + fr * 0.14]], NP_PAL.goldWhite, 0.90 * fa);
      poly(ctx, [[fcx, fcy - fr * 1.26], [fcx + fr * 0.14, fcy], [fcx, fcy + fr * 1.26], [fcx - fr * 0.14, fcy]], NP_PAL.whiteBlue, 0.90 * fa);
      var nPts = 8, cPts = [], ci;
      for (ci = 0; ci < nPts; ci++) {
        var ca2 = ci * TAU / nPts + 0.12;
        var cr2 = ci % 2 ? fr * 0.19 : fr * 0.55;
        cPts.push([fcx + Math.cos(ca2) * cr2, fcy + Math.sin(ca2) * cr2]);
      }
      poly(ctx, cPts, NP_PAL.core, 0.96 * fa);
      var nr = low ? 6 : 12;
      for (si = 0; si < nr; si++) {
        var ra = si * TAU / nr + 0.10 + 0.16 * Math.sin(si * 1.7 + aid);
        var rr0 = fr * (0.62 + 0.14 * hash(aid + si, 211));
        var rr1 = rr0 + fr * (0.55 + 0.55 * hash(aid + si, 217));
        linePx(ctx, fcx + Math.cos(ra) * rr0, fcy + Math.sin(ra) * rr0 * 0.62,
          fcx + Math.cos(ra) * rr1, fcy + Math.sin(ra) * rr1 * 0.62,
          si % 3 === 0 ? NP_PAL.core : (si % 2 ? NP_PAL.goldWhite : NP_PAL.pale), 0.82 * fa, 2);
      }
      /* expanding flash rings, pale star tips and leading sparks, all tied to the flash envelope */
      var fq = clamp((u - 0.19) / 0.25, 0, 1);
      var fqA = smooth(0.0, 0.10, fq) * (1 - smooth(0.34, 1.0, fq));
      if (fqA > 0.004) {
        var ringF = fr * (0.34 + 0.92 * easeOut(fq));
        var nFs = low ? 4 : 8, fsi;
        for (fsi = 0; fsi < nFs; fsi++) {
          var fga = 0.20 + fsi * TAU / nFs;
          var fgb = fga + TAU / nFs - 0.30;
          arcRun(ctx, ringF, fga, fgb, NP_PAL.pale, 0.78 * fqA, 2);
          if (!low) arcRun(ctx, ringF, fga + 0.05, fgb - 0.05, NP_PAL.core, 0.66 * fqA, 1.2);
        }
        if (!low) {
          for (fsi = 0; fsi < 8; fsi++) {
            var fta = fsi * TAU / 8 + 0.12;
            strokePx(ctx, [[fcx + Math.cos(fta) * fr * 0.72, fcy + Math.sin(fta) * fr * 0.48],
              [fcx + Math.cos(fta) * fr * 1.12, fcy + Math.sin(fta) * fr * 0.74]],
              fsi % 2 ? NP_PAL.pale : NP_PAL.goldWhite, 0.68 * fqA, 2);
          }
        }
        var nK = low ? 4 : 8, fki;
        for (fki = 0; fki < nK; fki++) {
          var fka = fki * TAU / nK + 0.16 + 0.10 * Math.sin(aid + fki);
          var fkr = fr * (1.06 + 0.34 * easeOut(fq)) * (0.82 + 0.30 * hash(aid + fki, 227));
          var fkx = fcx + Math.cos(fka) * fkr, fky = fcy + Math.sin(fka) * fkr * 0.62;
          strokePx(ctx, [[fkx - Math.cos(fka) * 8, fky - Math.sin(fka) * 8 * 0.62], [fkx, fky]],
            fki % 2 ? NP_PAL.core : NP_PAL.goldWhite, 0.82 * fqA, 2);
          fillRectSnap(ctx, fkx, fky, fki < 2 ? 4 : 2, fki < 2 ? 4 : 2, fki % 3 === 0 ? NP_PAL.core : NP_PAL.goldHi, 0.92 * fqA);
        }
      }
    }

    /* 4 - environment reaction: broken shock waves, ground sparks, outward petals, starfall */
    if (u > 0.17) {
      var nW = low ? 1 : 2, wi;
      for (wi = 0; wi < nW; wi++) {
        var wq = clamp((u - (0.17 + wi * 0.06)) / (0.43 - wi * 0.04), 0, 1);
        if (wq <= 0.002 || wq >= 0.998) continue;
        var wr = R * (0.20 + 1.08 * easeOut(wq)) * (1 + wi * 0.12);
        /* ramp from zero and open the gaps as it expands: the wave is born at the pillar base
         * and breaks into stardust arcs, never popping in at full alpha */
        var wa = 0.96 * smooth(0.0, 0.16, wq) * Math.pow(1 - wq, 1.35);
        var wrot = rot * 1.3 + wi * 0.6;
        ctx.save(); ctx.translate(0, 5 * K); ctx.scale(1, 0.43);
        npBrokenRing(ctx, wr, wrot, low ? 4 : 6, 0.09 + 0.05 * wq, wa, low, wq * 0.55);
        var wlA = wa * 0.46, wlN = low ? 2 : 4, wli;
        for (wli = 0; wli < wlN; wli++) {
          var wla0 = -wrot * 0.75 + wli * TAU / wlN + 0.18;
          var wla1 = wla0 + TAU / wlN - 0.34 - wq * 0.24;
          if (wla1 - wla0 < 0.05) continue;
          arcRun(ctx, wr * 0.93, wla0, wla1, NP_PAL.ink, 0.62 * wlA, 3.2);
          arcRun(ctx, wr * 0.93, wla0 + 0.02, wla1 - 0.02, wli % 2 ? NP_PAL.pale : NP_PAL.gold, 0.86 * wlA, 2);
        }
        var wrA = wa * 0.74, wrN = low ? 2 : 4, wri;
        for (wri = 0; wri < wrN; wri++) {
          var wra0 = wrot + wri * TAU / wrN + 0.22;
          arcRun(ctx, wr * 1.035, wra0, wra0 + TAU / wrN - 0.34, NP_PAL.gold, 0.84 * wrA, 2);
          if (!low) arcRun(ctx, wr * 1.035, wra0 + 0.10, wra0 + TAU / wrN - 0.50, NP_PAL.core, 0.62 * wrA, 1);
        }
        /* leading star particles at the wavefront with trailing arc tails */
        var whN = low ? 1 : 2, whi;
        for (whi = 0; whi < whN; whi++) {
          var wha = wrot + 0.34 + whi * PI + 0.10 * Math.sin(aid + wi * 3 + whi);
          var whR = wr * (1 + 0.02 * Math.sin(u * 9 + whi));
          var whA = wa * (0.94 - 0.25 * wq);
          arcRun(ctx, whR, wha - 0.30, wha, NP_PAL.pale, 0.72 * whA, 2);
          if (!low) arcRun(ctx, whR, wha - 0.16, wha, NP_PAL.core, 0.78 * whA, 2);
          npSpark(ctx, Math.cos(wha) * whR, Math.sin(wha) * whR, low ? 3.6 : 5.2, wha, 0.94 * whA, low, whi === 0);
        }
        ctx.restore();
      }
    }
    if (envA > 0.004) {
      var nSp = low ? 5 : 14, gp;
      for (gp = 0; gp < nSp; gp++) {
        var gh1 = hash(aid + gp, 611), gh2 = hash(aid + gp, 613), gh3 = hash(aid + gp, 617);
        var ga = gp * TAU / nSp + 0.26 + 0.15 * (gh1 - 0.5);
        var gr = R * (0.50 + 0.43 * gh2);
        var gl = smooth(0.22 + 0.12 * gh1, 0.38 + 0.10 * gh2, u) * (1 - smooth(0.74, 0.93, u));
        if (gl > 0.004) {
          var gx = Math.cos(ga) * gr, gy = Math.sin(ga) * gr * 0.43 + 5 * K;
          linePx(ctx, gx, gy, gx + Math.sin(ga) * 5 * K, gy - (8 + 17 * gh3) * K * gl,
            gp % 2 ? NP_PAL.gold : NP_PAL.pale, 0.72 * gl, 2);
          fillRectSnap(ctx, gx + Math.sin(ga) * 5 * K, gy - (8 + 17 * gh3) * K * gl, gp < 3 ? 4 : 2, gp < 3 ? 4 : 2,
            gp % 3 === 0 ? NP_PAL.core : NP_PAL.goldHi, 0.86 * gl);
        }
      }
      var nPetal = low ? 6 : 22, pt;
      for (pt = 0; pt < nPetal; pt++) {
        var ph1 = hash(aid + pt, 311), ph2 = hash(aid + pt, 313), ph3 = hash(aid + pt, 317);
        var pStart = 0.18 + 0.24 * ph1;
        var pQ = (u - pStart) / (0.44 + 0.22 * ph2);
        if (pQ <= 0.002 || pQ >= 0.998) continue;
        var pa = ph1 * TAU + (ph2 - 0.5) * 0.9;
        var pr = R * (0.22 + 0.96 * easeOut(pQ)) * (0.68 + 0.36 * ph3);
        var ppx = Math.cos(pa) * pr, ppy = Math.sin(pa) * pr * 0.43 + 2 * K - (14 + 30 * ph3) * K * pQ;
        var pal = smooth(0.0, 0.12, pQ) * (1 - pQ) * (1 - 0.3 * pQ) * envA;
        var pgrow = 0.55 + 0.45 * smooth(0.0, 0.18, pQ);
        if (pt % 5 === 0) crystal(ctx, ppx, ppy, (6.5 + 3 * ph2) * K * pgrow, (2.4 + 1.2 * ph3) * K * pgrow, pa * 0.6, 0.90 * pal, low, pt % 10 === 0);
        else if (pt % 3 === 0) starNode(ctx, ppx, ppy, (3.4 + 1.8 * ph3) * K * pgrow, pa, 0.92 * pal, low, pt % 2 === 0, false);
        else {
          linePx(ctx, ppx + Math.cos(pa) * 5 * K * pgrow, ppy + Math.sin(pa) * 5 * K * 0.43 * pgrow, ppx, ppy,
            pt % 2 ? NP_PAL.gold : NP_PAL.pale, 0.58 * pal, 2);
          fillRectSnap(ctx, ppx, ppy, pt < 4 ? 4 : 2, pt < 4 ? 4 : 2,
            pt % 4 === 0 ? NP_PAL.core : (pt % 2 ? NP_PAL.goldHi : NP_PAL.whiteBlue), 0.90 * pal);
        }
      }
      /* leading comet petals: 4-point star head + tapered tail along the motion vector */
      var nLeadP = low ? 3 : 7, lpi;
      for (lpi = 0; lpi < nLeadP; lpi++) {
        var qh1 = hash(aid + lpi, 331), qh2 = hash(aid + lpi, 337), qh3 = hash(aid + lpi, 347);
        var qs = 0.20 + 0.26 * qh1;
        var qq = (u - qs) / (0.46 + 0.18 * qh2);
        if (qq <= 0.01 || qq >= 0.985) continue;
        var qa = qh1 * TAU + (qh2 - 0.5) * 0.7 + 0.25;
        var qr = R * (0.30 + 0.86 * easeOut(qq)) * (0.74 + 0.30 * qh3);
        var qpx = Math.cos(qa) * qr, qpy = Math.sin(qa) * qr * 0.43 + 2 * K - (12 + 26 * qh3) * K * qq;
        var qin = smooth(0.0, 0.12, qq);
        var qal = qin * (1 - qq) * (1 - 0.25 * qq) * envA * (0.82 + 0.16 * qh2);
        if (qal <= 0.004) continue;
        var qvx = Math.cos(qa) * (0.6 + 0.6 * qh3), qvy = Math.sin(qa) * 0.43 * (0.6 + 0.6 * qh3) - (0.9 + 0.8 * qh3);
        var qvl = Math.sqrt(qvx * qvx + qvy * qvy) || 1;
        var qtx = -qvx / qvl * (11 + 8 * qh3) * K * qin, qty = -qvy / qvl * (11 + 8 * qh3) * K * qin;
        strokePx(ctx, [[qpx + qtx, qpy + qty], [qpx, qpy]], lpi % 2 ? NP_PAL.pale : NP_PAL.gold, 0.60 * qal, 2);
        if (lpi < 2) strokePx(ctx, [[qpx + qtx * 0.55, qpy + qty * 0.55], [qpx, qpy]], NP_PAL.core, 0.58 * qal, 2);
        npSpark(ctx, qpx, qpy, (lpi < 2 ? 5.4 : 4.0) * K * qin, qa, 0.94 * qal, low, lpi % 3 === 0);
      }
    }
    if (u > 0.44) {
      var nF = low ? 4 : 12, fi;
      for (fi = 0; fi < nF; fi++) {
        var fh1 = hash(aid + fi, 521), fh2 = hash(aid + fi, 523), fh3 = hash(aid + fi, 541);
        var fS = 0.43 + 0.22 * fh1, fK = (u - fS) / (0.985 - fS);
        if (fK <= 0.002 || fK >= 0.998) continue;
        var fx0 = (fh2 - 0.5) * R * 2.0 + Math.sin(u * 4 + fi) * 4 * K;
        var fy0 = -R * 1.55 + fK * R * (1.42 + 0.30 * fh3);
        var fAl = smooth(0.0, 0.12, fK) * (1 - fK) * (1 - smooth(0.91, 1, u)) * 0.86;
        linePx(ctx, fx0, fy0 - (fi % 2 ? 8 : 4) * K, fx0, fy0, fi % 2 ? NP_PAL.pale : NP_PAL.gold, 0.58 * fAl, 2);
        if (fi === 0) starNode(ctx, fx0, fy0, 4.2 * (0.8 + 0.2 * fK), 0, 0.94 * fAl, low, false, !low);
        else fillRectSnap(ctx, fx0, fy0, fi < 2 ? 4 : 2, fi < 2 ? 4 : 2,
          fi % 3 === 0 ? NP_PAL.core : (fi % 2 ? NP_PAL.goldHi : NP_PAL.pale), 0.88 * fAl);
      }
    }

    /* 5 - afterglow: ghost sword, residual halo ring layer, rising motes */
    if (afterA > 0.004) {
      drawNpHolySword(ctx, swordX, yBase, lenFull, afterA * (low ? 0.16 : 0.20), low, 1, 0, aid);
      linePx(ctx, swordX, yBase - lenFull * 0.14, swordX, yBase - lenFull * 0.98, NP_PAL.goldWhite, 0.58 * afterA, 2);
      linePx(ctx, swordX, yBase - lenFull * 0.20, swordX, yBase - lenFull * 0.84, NP_PAL.core, 0.82 * afterA, 2);
      /* residual rings continue from the halo ring layer (ringA + ringMorph) above; the
       * afterglow contributes the ghost edge, a tip beacon and rising comet motes */
      npSpark(ctx, swordX, yBase - lenFull + 2, low ? 4.6 : 7.0, 0, 0.90 * afterA, low, true);
      var nA = low ? 4 : 12, ai;
      for (ai = 0; ai < nA; ai++) {
        var ah1 = hash(aid + ai, 821), ah2 = hash(aid + ai, 823), ah3 = hash(aid + ai, 827);
        var ak = smooth(0.72 + 0.08 * ah1, 0.985, u);
        var ay = yBase - (14 + 148 * ah2) - (16 + 26 * ah3) * ak;
        var ax = swordX + (ah1 - 0.5) * lenFull * 0.64 + Math.sin(u * 5.0 + ai * 1.7) * 4 * K;
        var al = afterA * (0.58 + 0.38 * ah2);
        if (ai % 4 === 0) crystal(ctx, ax, ay, (5.2 + 2.2 * ah3) * K, 2.2 * K, 0.25, al, low, true);
        else if (ai < 3) {
          strokePx(ctx, [[ax, ay + (7 + 5 * ah3) * K], [ax, ay]], ai % 2 ? NP_PAL.gold : NP_PAL.pale, 0.46 * al, 2);
          npSpark(ctx, ax, ay, (4.0 + 1.6 * ah3) * K, 0, 0.94 * al, low, ai === 0);
        } else fillRectSnap(ctx, ax, ay, 2, 2,
          ai % 3 === 0 ? NP_PAL.core : (ai % 2 ? NP_PAL.goldHi : NP_PAL.pale), al);
      }
    }

    ctx.restore();
    drawNpPlate(ctx, NP_SPEC, smooth(0.06, 0.18, u) * (1 - smooth(0.84, 0.96, u)), low);
  }

  /* ================================================================== */
  /* 9) ward.ringNp - Around Caliburn NP or compact star-shield          */
  /* ================================================================== */
  function ward(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 112;
    if (R >= 100 && isFinite(fx.start) && isFinite(fx.end) && fx.end - fx.start >= 1.2) {
      return drawCastoriaNp(ctx, fx, u, low);
    }
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var big = R >= 90;
    var life = (1 - 0.86 * smooth(CFG.wardFadeStart, 0.995, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.64 + 0.36 * smooth(0, 0.12, u);
    var reveal = 0.60 + 0.40 * easeOut(clamp(u / 0.22, 0, 1));
    var rot = ph + dir * (0.12 + u * 0.85);
    var rot2 = -ph * 0.5 - dir * (0.08 + u * 0.62);
    var i, a;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* outer rail: 8 arc segments with 8 tall crystal pylons in the gaps */
    var nArc = low ? 4 : 8;
    var rOut = R * 0.93;
    for (i = 0; i < nArc; i++) {
      a = rot + i * TAU / nArc;
      layeredArc(ctx, rOut, a + 0.12, a + TAU / nArc - 0.12, life * appear, i % 2 ? 0.95 : 1.06, a + 0.35, a + TAU / nArc - 0.42, i % 2 === 0);
      var endA = a + TAU / nArc - 0.12;
      var ep = [Math.cos(endA) * rOut, Math.sin(endA) * rOut];
      starNode(ctx, ep[0], ep[1], low ? 3.6 : 4.8, endA, 0.92 * life * appear, low, i % 2 === 0, !low);
      /* tall crystal pylon at the gap center */
      if (!low || i % 2 === 0) {
        var ga = a + TAU / nArc * 0.5;
        var gp = [Math.cos(ga) * (rOut + 2), Math.sin(ga) * (rOut + 2)];
        crystal(ctx, gp[0], gp[1], big ? 12.5 : 8.0, big ? 3.8 : 2.8, ga + PI / 2, 0.88 * life * appear, low, i % 2 === 0);
        linePx(ctx, Math.cos(ga) * rOut * 0.82, Math.sin(ga) * rOut * 0.82, gp[0], gp[1], C.ink, 0.70 * life * appear, 3);
        linePx(ctx, Math.cos(ga) * rOut * 0.82, Math.sin(ga) * rOut * 0.82, gp[0], gp[1], C.aqua, 0.74 * life * appear, 1.4);
      }
    }

    /* three star-orbit layers: two tilted ellipses and an inner broken rail */
    var orbA = { rx: R * 0.78, ry: R * 0.33, rot: rot * 0.75 + 0.35, a0: -0.35, a1: 2.55 };
    var orbB = { rx: R * 0.34, ry: R * 0.74, rot: rot2 + 0.22, a0: 2.75, a1: 5.65 };
    var orbC = { rx: R * 0.58, ry: R * 0.20, rot: -rot * 0.55 - 0.48, a0: 0.20, a1: 2.75 };
    layeredEllipse(ctx, orbA.rx, orbA.ry, orbA.rot, orbA.a0, orbA.a1, 0.86 * life * appear, 0.95, 'tone');
    layeredEllipse(ctx, orbB.rx, orbB.ry, orbB.rot, orbB.a0, orbB.a1, 0.84 * life * appear, 0.90, 'gold');
    ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, 2.80, 4.00, C.ink, 0.70 * life * appear, 3.4);
    ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, 2.80, 4.00, C.gold, 0.72 * life * appear, 1.3);
    ellipseRun(ctx, orbB.rx, orbB.ry, orbB.rot, 0.25, 1.45, C.ink, 0.66 * life * appear, 3.2);
    ellipseRun(ctx, orbB.rx, orbB.ry, orbB.rot, 0.25, 1.45, C.tone, 0.72 * life * appear, 1.3);
    if (!low) {
      layeredEllipse(ctx, orbC.rx, orbC.ry, orbC.rot, orbC.a0, orbC.a1, 0.76 * life * appear, 0.72, 'blue');
      ellipseRun(ctx, orbC.rx, orbC.ry, orbC.rot, 3.15, 4.35, C.gold, 0.66 * life * appear, 1.2);
    }
    /* orbiting star nodes and crystals on the three layers */
    var nA = low ? 2 : 5;
    for (i = 0; i < nA; i++) {
      var ae = 0.05 + i * 0.58;
      var pA = ellipsePoint(orbA.rx, orbA.ry, orbA.rot, ae);
      if (i % 2 === 0) starNode(ctx, pA[0], pA[1], low ? 3.2 : 4.4, ae + orbA.rot, 0.88 * life * appear, low, i % 4 === 0, big);
      else crystal(ctx, pA[0], pA[1], big ? 8.5 : 5.6, big ? 3.2 : 2.4, ae + 0.4, 0.84 * life * appear, low, false);
    }
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ae2 = 3.05 + i * 0.66;
      var pB = ellipsePoint(orbB.rx, orbB.ry, orbB.rot, ae2);
      if (i % 2 === 0) starNode(ctx, pB[0], pB[1], low ? 3.0 : 3.8, ae2, 0.84 * life * appear, low, true, false);
      else crystal(ctx, pB[0], pB[1], 7.0, 2.6, ae2 + 0.2, 0.80 * life * appear, low, i % 4 === 1);
    }
    if (!low) {
      for (i = 0; i < 4; i++) {
        var ae3 = 0.40 + i * 0.66;
        var pC = ellipsePoint(orbC.rx, orbC.ry, orbC.rot, ae3);
        starNode(ctx, pC[0], pC[1], 3.0, ae3 + orbC.rot, 0.80 * life * appear, false, i % 2 === 0);
      }
      /* rune cartouches at the orbit crossings */
      var runePos = [[0.36, 0.30], [0.72, -0.26], [0.52, 0.42], [0.86, 0.10]];
      for (i = 0; i < runePos.length; i++) {
        var rpx = runePos[i][0] * R, rpy = runePos[i][1] * R;
        ellipseRun(ctx, Math.max(8, R * 0.085), Math.max(5, R * 0.050), 0.2 * (i - 1), 0.2, 2.4, C.ink, 0.74 * life * appear, 3.2);
        ellipseRun(ctx, Math.max(8, R * 0.085), Math.max(5, R * 0.050), 0.2 * (i - 1), 0.2, 2.4, i % 2 ? C.gold : C.aqua, 0.78 * life * appear, 1.4);
        ctx.save(); ctx.translate(rpx, rpy); ctx.rotate(0.2 * (i - 1)); runeGlyph(ctx, i + 2, Math.max(4, Math.min(7, R * 0.060)), 0.88 * life * appear, i % 2 ? C.gold : C.aqua, false); ctx.restore();
      }
    }

    /* eight-point star: two offset squares (one open), vertex nodes, deep under-strokes */
    var sqR = R * 0.62 * reveal;
    function squarePath(phase, openAt) {
      var pts = [];
      for (var k = 0; k < 4; k++) {
        var aa = rot + phase + k * TAU / 4;
        pts.push([Math.cos(aa) * sqR, Math.sin(aa) * sqR]);
      }
      for (k = 0; k < 4; k++) {
        if (k === openAt) continue;
        var p0 = pts[k], p1 = pts[(k + 1) % 4];
        linePx(ctx, p0[0], p0[1], p1[0], p1[1], C.ink, 0.88 * life * appear, 4.4);
        linePx(ctx, p0[0], p0[1], p1[0], p1[1], phase > 0.1 ? C.gold : C.tone, 0.88 * life * appear, 2.0);
        if (!low) {
          var midp = [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5];
          fillRectSnap(ctx, midp[0], midp[1], 2, 2, C.core, 0.74 * life * appear);
        }
      }
      return pts;
    }
    var sq1 = squarePath(PI / 4, low ? 2 : 3);
    var sq2 = low ? null : squarePath(0, 1);
    for (i = 0; i < 4; i++) {
      var sp = sq1[i];
      starNode(ctx, sp[0], sp[1], low ? 4.4 : 5.6, rot + PI / 4 + i * TAU / 4, 0.94 * life * appear, low, i % 2 === 0, big);
      if (!low && sq2) {
        var sp2 = sq2[i];
        crystal(ctx, sp2[0], sp2[1], big ? 8.0 : 5.0, big ? 3.0 : 2.3, rot + i * TAU / 4 + PI / 2, 0.82 * life * appear, false, i % 2 === 0);
      }
    }

    /* center: 8-point white-gold star, blue crystal heart with inner star */
    var cs = Math.max(8, R * (big ? 0.145 : 0.20));
    starNode(ctx, 0, 0, cs, rot * 0.6 + PI / 4, 0.97 * life * appear, low, true, true);
    crystal(ctx, 0, 0, cs * 0.62, cs * 0.40, 0, 0.92 * life * appear, low, false);
    starNode(ctx, 0, 0, cs * 0.56, rot * 0.6 + PI / 4, 0.96 * life * appear, low, true, false);
    if (!low) {
      for (i = 0; i < 4; i++) {
        var ac = rot * 0.5 + i * TAU / 4 + PI / 8;
        linePx(ctx, Math.cos(ac) * cs * 0.90, Math.sin(ac) * cs * 0.90, Math.cos(ac) * cs * 1.34, Math.sin(ac) * cs * 1.34, i % 2 ? C.gold : C.aqua, 0.78 * life * appear, 2);
        fillRectSnap(ctx, Math.cos(ac) * cs * 1.42, Math.sin(ac) * cs * 1.42, 2, 2, C.core, 0.86 * life * appear);
      }
    }

    /* orbiting comet motes with short trails */
    var nTrail = low ? 3 : 8;
    for (i = 0; i < nTrail; i++) {
      var t0 = 0.03 + i * 0.075, k = (u - t0) / (0.96 - t0);
      if (k <= 0 || k >= 1) continue;
      var which = i % 2;
      var orb = which ? orbB : orbA;
      var ao = (which ? 3.02 : -0.22) + k * 2.75 * (which ? 1 : 1);
      var cp = ellipsePoint(orb.rx, orb.ry, orb.rot, ao);
      var cp2 = ellipsePoint(orb.rx * 0.98, orb.ry * 0.98, orb.rot, ao - 0.12 * dir);
      linePx(ctx, cp2[0], cp2[1], cp[0], cp[1], i % 3 === 0 ? C.gold : C.aqua, (1 - k) * 0.76 * life * appear, 2);
      fillRectSnap(ctx, cp[0], cp[1], 2, 2, i % 4 === 0 ? C.core : C.tone, (1 - k * 0.7) * 0.90 * life * appear);
    }
    /* falling dew drops and star-dust */
    for (i = 0; i < (low ? 2 : 12); i++) {
      var t1 = 0.03 + (0.78 / (low ? 2 : 12)) * i, k1 = (u - t1) / (0.97 - t1);
      if (k1 <= 0 || k1 >= 1) continue;
      var aa1 = ph + i * 2.39996 + dir * 0.3 * k1;
      var dd1 = R * (0.30 + 0.52 * hash(i, ph * 5 + 4));
      var px1 = Math.cos(aa1) * dd1, py1 = Math.sin(aa1) * dd1 - (big ? 7 : 4) * k1;
      var fa1 = (1 - k1) * 0.86 * life * appear;
      if (i % 5 === 0) crystal(ctx, px1, py1, 4.4, 2.0, aa1, fa1, low, i % 10 === 0);
      else fillRectSnap(ctx, px1, py1, 2, i % 6 === 1 ? 4 : 2, i % 3 === 0 ? C.gold : (i % 2 ? C.tone : C.core), fa1);
    }
    /* four vertical spark needles around the rim (small-range peak) */
    if (!low) {
      for (i = 0; i < 4; i++) {
        var an = rot + PI / 4 + i * TAU / 4;
        var rn = rOut * 0.80;
        linePx(ctx, Math.cos(an) * rn, Math.sin(an) * rn, Math.cos(an) * (rn + 12), Math.sin(an) * (rn + 12), i % 2 ? C.gold : C.aqua, 0.76 * life * appear, 2);
        starNode(ctx, Math.cos(an) * (rn + 13), Math.sin(an) * (rn + 13), 4.2, an, 0.90 * life * appear, false, i % 2 === 0);
      }
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* exports + registration                                              */
  /* ================================================================== */
  var draw = {
    starFan: starFan, starLine: starLine, starBeam: starBeam, starRing: starRing,
    runeBurst: runeBurst, runeField: runeField, mirror: mirror, dew: dew, ward: ward
  };
  var routeIds = [
    'castoria.star.fan', 'castoria.star.lineNarrow', 'castoria.star.lineWide',
    'castoria.star.ring', 'castoria.rune.ring', 'castoria.rune.circle',
    'castoria.mirror.circle', 'castoria.dew.area', 'castoria.ward.ringNp'
  ];

  AFX.register({
    id: 'castoria.star.fan', ownerDef: 'castoria', kinds: ['star'], shapes: ['fan'], match: {},
    tier: 'basic', priority: 260, replaceStock: true, suppressGlow: true, suppressSwing: false, draw: starFan
  });
  AFX.register({
    id: 'castoria.star.lineNarrow', ownerDef: 'castoria', kinds: ['star'], shapes: ['line'], match: { widthMax: 120 },
    tier: 'basic', priority: 258, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: starLine
  });
  AFX.register({
    id: 'castoria.star.lineWide', ownerDef: 'castoria', kinds: ['star'], shapes: ['line'], match: { widthMin: 120 },
    tier: 'skill', priority: 252, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: starBeam
  });
  AFX.register({
    id: 'castoria.star.ring', ownerDef: 'castoria', kinds: ['star'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 248, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: starRing
  });
  AFX.register({
    id: 'castoria.rune.ring', ownerDef: 'castoria', kinds: ['rune'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 246, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: runeBurst
  });
  AFX.register({
    id: 'castoria.rune.circle', ownerDef: 'castoria', kinds: ['rune'], shapes: ['circle'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: runeField
  });
  AFX.register({
    id: 'castoria.mirror.circle', ownerDef: 'castoria', kinds: ['mirror'], shapes: ['circle'], match: {},
    tier: 'status', priority: 244, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: mirror
  });
  AFX.register({
    id: 'castoria.dew.area', ownerDef: 'castoria', kinds: ['dew'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: dew
  });
  AFX.register({
    id: 'castoria.ward.ringNp', ownerDef: 'castoria', kinds: ['ward'], shapes: ['ring', 'circle'], match: {},
    tier: 'np', priority: 266, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: ward
  });

  root.AllFXHeroes = root.AllFXHeroes || {};
  root.AllFXHeroes.castoria = {
    draw: draw, routeIds: routeIds, COL: C, CFG: CFG,
    np: { spec: NP_SPEC, palette: NP_PAL, stages: ['starSeal', 'starFlash', 'holySword', 'starSea', 'afterglow'], low: 'keeps seal, sword, halo, flash, plate' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AllFXHeroes.castoria;
})(typeof window !== 'undefined' ? window : globalThis);
