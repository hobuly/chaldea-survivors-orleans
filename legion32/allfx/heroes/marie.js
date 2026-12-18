/* AllFX hero module — marie (玛丽) · 白马与百合（r2 像素分层返工）
 * Motif family: 白/金边像素层瓣百合、白热花蕊、飞散碎瓣、S 形鬃带白马、音符骑枪。
 * Palette: deep #572040 / body #c15f8e / tone #faa8c9 / rose #fdd7e6 / rim #ffffff / core #fcf3ce
 *          gold #e3ba6b / goldHi #fbe8b0 / accent #e9dbec
 * Contract: pure renderer. Reads fx only. No Math.random/Date/performance.now, no state writes, no DOM.
 * Geometry, duration and match rules are copied unchanged from the route table; only drawing changed.
 * All routes registered in the allfx-routes.json marie block (9 routes).
 */
(function (root) {
  'use strict';
  var AllFX = root.AllFX;
  if (!AllFX || typeof AllFX.register !== 'function') return;

  var TAU = Math.PI * 2, PI = Math.PI, G = 2;
  var COL = {
    deep: '#572040', deep2: '#3c142f', body: '#c15f8e', body2: '#ad4677',
    tone: '#faa8c9', rose: '#fdd7e6', rim: '#ffffff', cream: '#fef6ee',
    core: '#fcf0c5', gold: '#e3ba6b', goldHi: '#fbe8b0', accent: '#e9dbec'
  };

  /* ---------- deterministic helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t, p) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, p == null ? 2.2 : p); }
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function frac(v) { return v - Math.floor(v); }
  function snap(v) { return Math.round(v / G) * G; }
  function snapR(v) { v = Math.round(v / G) * G; return v < 1 ? 1 : v; }
  function num(v, d) { v = +v; return isFinite(v) ? v : d; }
  function geometry(fx) {
    var ox = num(fx.x, 0), oy = num(fx.y, 0);
    var x2 = num(fx.x2, ox), y2 = num(fx.y2, oy);
    var dx = x2 - ox, dy = y2 - oy, L = Math.sqrt(dx * dx + dy * dy);
    var ang = L > 1e-6 ? Math.atan2(dy, dx) : num(fx.angle, 0);
    if (!(L > 4)) L = 36;
    return { ox: ox, oy: oy, L: L, ang: ang, aid: fx.actionId | 0, dur: Math.max(0.05, num(fx.end, 0) - num(fx.start, 0)) };
  }
  function endFade(u) { return 1 - smooth(0.985, 1, u); }

  /* ---------- drawing primitives (2px grid, always alpha/color explicit) ---------- */
  function setFill(ctx, col, a) {
    if (a <= 0.004) return false;
    ctx.fillStyle = col; ctx.globalAlpha = clamp(a, 0, 1); return true;
  }
  function px(ctx, x, y, w, h, col, a) {
    if (!setFill(ctx, col, a)) return;
    ctx.fillRect(snap(x), snap(y), w, h);
  }
  function linePx(ctx, x0, y0, x1, y1, col, a, th) {
    if (a <= 0.004) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.4) return;
    var n = Math.max(1, Math.ceil(len / 2)), i, t;
    th = th || 2;
    ctx.fillStyle = col; ctx.globalAlpha = clamp(a, 0, 1);
    for (i = 0; i <= n; i++) {
      t = i / n;
      ctx.fillRect(snap(x0 + dx * t) - th / 2, snap(y0 + dy * t) - th / 2, th, th);
    }
  }
  function fillPts(ctx, pts, col, a) {
    if (a <= 0.004 || !pts || pts.length < 6) return;
    ctx.beginPath();
    ctx.moveTo(snap(pts[0]), snap(pts[1]));
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(snap(pts[i]), snap(pts[i + 1]));
    ctx.closePath();
    ctx.fillStyle = col; ctx.globalAlpha = clamp(a, 0, 1); ctx.fill();
  }
  function strokePath(ctx, pts, width, col, a, cap) {
    if (a <= 0.004 || !pts || pts.length < 4) return;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.strokeStyle = col; ctx.lineWidth = width;
    ctx.lineJoin = 'round'; ctx.lineCap = cap || 'round';
    ctx.beginPath();
    ctx.moveTo(snap(pts[0]), snap(pts[1]));
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(snap(pts[i]), snap(pts[i + 1]));
    ctx.stroke();
  }
  function poly(ctx, pts, fill, a, strokeCol, sw) {
    if (a <= 0.004) return;
    ctx.beginPath();
    ctx.moveTo(snap(pts[0]), snap(pts[1]));
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(snap(pts[i]), snap(pts[i + 1]));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.globalAlpha = clamp(a, 0, 1); ctx.fill(); }
    if (strokeCol) {
      ctx.strokeStyle = strokeCol; ctx.globalAlpha = clamp(a, 0, 1); ctx.lineWidth = sw || 2;
      ctx.lineJoin = 'round'; ctx.stroke();
    }
  }
  function arcStroke(ctx, x, y, r, a0, a1, w, col, a) {
    if (a <= 0.004 || !(r > 0.5)) return;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke();
  }
  function star4(ctx, x, y, r, col, a, ang, lowq) {
    if (a <= 0.004 || r < 1.6) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, COL.deep, a * 0.95, 4);
    linePx(ctx, x + sa * r * 0.78, y - ca * r * 0.78, x - sa * r * 0.78, y + ca * r * 0.78, COL.deep, a * 0.95, 4);
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, col, a, 2);
    linePx(ctx, x + sa * r * 0.78, y - ca * r * 0.78, x - sa * r * 0.78, y + ca * r * 0.78, col, a, 2);
    if (!lowq) {
      var d = r * 0.60, dg = 0.7071;
      ctx.fillStyle = COL.goldHi; ctx.globalAlpha = clamp(a * 0.9, 0, 1);
      for (var k = 0; k < 4; k++) {
        var ux = (k < 2 ? 1 : -1) * dg, uy = (k % 2 ? 1 : -1) * dg;
        ctx.fillRect(snap(x + (ca * ux - sa * uy) * d) - 1, snap(y + (sa * ux + ca * uy) * d) - 1, 2, 2);
      }
    }
    px(ctx, x - 2, y - 2, 4, 4, COL.core, a);
    px(ctx, x - 2, y - 2, 2, 2, COL.rim, a);
  }
  function diamond(ctx, x, y, w, h, col, a, edge) {
    if (a <= 0.004) return;
    var pts = [x, y - h / 2, x + w / 2, y, x, y + h / 2, x - w / 2, y];
    if (edge) poly(ctx, [x, y - h / 2 - 2, x + w / 2 + 2, y, x, y + h / 2 + 2, x - w / 2 - 2, y], edge, a, null, 0);
    poly(ctx, pts, col, a, null, 0);
  }

  /* ---------- pixel petal: stepped hull, deep outline, body, shade, white rim, gold vein ---------- */
  function petal(ctx, cx, cy, len, wid, ang, curl, body, shade, hi, a, lowq, seed) {
    if (a <= 0.004 || len < 2) return;
    ctx.save();
    ctx.translate(snap(cx), snap(cy));
    ctx.rotate(ang);
    var steps = Math.max(4, Math.min(14, Math.ceil(len / 4)));
    function prof(t) { return Math.pow(Math.max(0, Math.sin(PI * clamp(t, 0, 1))), 0.82); }
    function half(t, factor) {
      var hw = wid * 0.5 * factor * prof(t);
      return hw > 0 ? Math.max(2, Math.round(hw / G) * G) : 0;
    }
    function hull(l, w, factor, yshift) {
      var top = [], bot = [], i, t, hw, x, y, pts = [];
      for (i = 0; i <= steps; i++) {
        t = i / steps;
        hw = half(t, factor * (0.94 + 0.07 * Math.sin(t * 10.5 + seed)));
        x = l * t;
        y = curl * l * t * t + yshift;
        top.push([snap(x), snap(y - hw)]);
        bot.push([snap(x), snap(y + hw)]);
      }
      for (i = 0; i < top.length; i++) pts.push(top[i][0], top[i][1]);
      for (i = bot.length - 1; i >= 0; i--) pts.push(bot[i][0], bot[i][1]);
      return pts;
    }
    /* deep outline -> body -> shaded half -> warm inner strip: four pixel layers */
    fillPts(ctx, hull(len + 2, wid + 4, 1, 0), COL.deep2, a);
    fillPts(ctx, hull(len, wid, 0.92, 0), body, a);
    fillPts(ctx, hull(len, wid, 0.48, wid * 0.25), shade, a * 0.92);
    fillPts(ctx, hull(len, wid, 0.30, -wid * 0.14), hi, a * 0.96);
    var t, hw, x, y;
    /* white crown ticks, gold lower ticks, two vein dashes, notches, white tip (draw-call lean) */
    if (!lowq) {
      t = 0.36; hw = half(t, 0.94); px(ctx, len * t - 1, curl * len * t * t - hw - 1, 4, 2, COL.rim, a * 0.92);
      px(ctx, len * t + 2, curl * len * t * t + hw - 1, 2, 2, COL.goldHi, a * 0.9);
      t = 0.63; hw = half(t, 0.94); px(ctx, len * t - 1, curl * len * t * t - hw - 1, 3, 2, COL.rim, a * 0.9);
      t = 0.22; px(ctx, len * t, curl * len * t * t - 1, 6 + (len > 24 ? 2 : 0), 2, COL.gold, a * 0.92);
      t = 0.49; px(ctx, len * t, curl * len * t * t - 1, 5 + (len > 24 ? 2 : 0), 2, COL.gold, a * 0.9);
      px(ctx, len * 0.74, curl * len * 0.74 * 0.74 - 2, 2, 2, COL.goldHi, a * 0.9);
      var nt1 = 0.34 + 0.10 * hash(seed | 0, 77), nt2 = 0.59 + 0.08 * hash(seed | 0, 79);
      hw = half(nt1, 0.94); px(ctx, len * nt1, curl * len * nt1 * nt1 + hw - 2, 4, 3, COL.deep, a * 0.92);
      hw = half(nt2, 0.94); px(ctx, len * nt2, curl * len * nt2 * nt2 - hw - 1, 3, 3, COL.deep, a * 0.88);
      px(ctx, len * 0.90, curl * len * 0.90 * 0.90 - 1, 3, 3, COL.rim, a * 0.95);
    }
    ctx.restore();
  }

  /* ---------- white-hot stamen core with gold anthers ---------- */
  function stamen(ctx, cx, cy, R, a, lowq, seed, coreScale) {
    var nf = lowq ? 4 : 8, i, ang, r0, r1, ex, ey;
    var core = Math.max(3, Math.min(10, R * 0.075)) * (coreScale || 1);
    var fl = Math.max(6, Math.min(58, R * 0.58));
    r0 = Math.max(2, R * 0.06);
    for (i = 0; i < nf; i++) {
      ang = seed * 0.29 + i * TAU / nf + 0.22;
      var vary = 0.82 + 0.28 * hash(i + 41, seed + 3);
      r1 = r0 + fl * vary;
      ex = cx + Math.cos(ang) * r1; ey = cy + Math.sin(ang) * r1;
      linePx(ctx, cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0, ex, ey, COL.deep2, a * 0.92, 4);
      linePx(ctx, cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0, ex, ey, COL.gold, a * 0.92, 2);
      linePx(ctx, cx + Math.cos(ang) * (r1 - fl * 0.22), cy + Math.sin(ang) * (r1 - fl * 0.22), ex, ey, COL.rim, a, 2);
      px(ctx, ex - 2, ey - 2, 4, 4, COL.deep, a);
      px(ctx, ex - 2, ey - 2, 2, 2, COL.goldHi, a);
      px(ctx, ex, ey - 2, 2, 2, COL.rim, a);
    }
    star4(ctx, cx, cy, Math.max(5, core * 2.2), COL.rim, a, seed * 0.7, lowq);
    px(ctx, cx - core, cy - core, core * 2, core * 2, COL.core, a);
    px(ctx, cx - core, cy - core, core, core, COL.rim, a);
    px(ctx, cx - 2, cy - 2, 4, 4, COL.rim, a);
  }

  /* ---------- layered pixel lily: back six, mid six, inner five, gold stamen ---------- */
  function lily(ctx, cx, cy, R, open, a, lowq, seed, cfg) {
    if (a <= 0.004 || !(R > 3)) return;
    cfg = cfg || {};
    var k = 0.60 + 0.40 * clamp(open, 0, 1);
    var rot = seed * 0.63 + (cfg.start || 0);
    var n0 = lowq ? 5 : 6, n1 = lowq ? 4 : 5, n2 = lowq ? 3 : 4;
    var i, ang;
    /* back petals: rose body, darker body shade, white inner strip */
    for (i = 0; i < n0; i++) {
      ang = rot + i * TAU / n0;
      petal(ctx, cx + Math.cos(ang) * R * 0.03, cy + Math.sin(ang) * R * 0.03,
        R * 0.94 * k * (0.88 + 0.20 * hash(i, seed + 5)), Math.max(3, R * 0.43 * (0.88 + 0.18 * hash(i, seed + 7))),
        ang, i % 2 ? 0.07 : -0.06, COL.tone, COL.body, COL.rose, a, lowq, i + seed);
    }
    /* front petals: offset half-step, lighter body */
    for (i = 0; i < n1; i++) {
      ang = rot + PI / n1 + i * TAU / n1;
      petal(ctx, cx + Math.cos(ang) * R * 0.03, cy + Math.sin(ang) * R * 0.03,
        R * 0.68 * k * (0.86 + 0.18 * hash(i + 31, seed + 9)), Math.max(2, R * 0.33 * (0.88 + 0.18 * hash(i + 17, seed + 11))),
        ang, i % 2 ? -0.06 : 0.05, COL.rose, COL.tone, COL.rim, a * 0.98, lowq, i + seed + 17);
    }
    /* inner petals: cream / white */
    for (i = 0; i < n2; i++) {
      ang = rot + 0.4 + i * TAU / n2;
      petal(ctx, cx + Math.cos(ang) * R * 0.025, cy + Math.sin(ang) * R * 0.025,
        R * 0.40 * k, Math.max(2, R * 0.23), ang, i % 2 ? 0.05 : -0.05,
        COL.cream, COL.rose, COL.rim, a * 0.96, lowq, i + seed + 41);
    }
    /* gold filaments with white-hot pixel anthers */
    var nf = lowq ? 4 : 6, fl = Math.max(4, R * 0.22);
    for (i = 0; i < nf; i++) {
      ang = rot + i * TAU / nf + 0.26;
      var ex = cx + Math.cos(ang) * fl, ey = cy + Math.sin(ang) * fl;
      linePx(ctx, cx, cy, ex, ey, COL.deep2, a * 0.9, 4);
      linePx(ctx, cx, cy, ex, ey, COL.gold, a * 0.95, 2);
      px(ctx, ex - 2, ey - 2, 4, 4, COL.deep2, a);
      px(ctx, ex - 2, ey - 2, 2, 2, COL.goldHi, a);
      px(ctx, ex, ey - 2, 2, 2, COL.rim, a);
    }
    px(ctx, cx - 2, cy - 2, 4, 4, COL.deep2, a * 0.9);
    px(ctx, cx - 2, cy - 2, 4, 4, COL.core, a);
    px(ctx, cx - 2, cy - 2, 2, 2, COL.rim, a);
  }

  /* ---------- annular crown of lilies: outer fringe petals + big/mid lily rings + centre stamen ---------- */
  function flowerRing(ctx, R, open, a, lowq, seed, variant) {
    if (a <= 0.004 || !(R > 3)) return;
    var np = variant === 'np';
    var start = seed * 0.37 + 0.23;
    var small = R < 62;
    var bigN = lowq ? (np ? 4 : 3) : (np ? 7 : 5);
    if (small) bigN = lowq ? 3 : 4;
    var fringeN = lowq ? Math.max(5, bigN) : bigN * 2;
    var i, ang, x, y, sz, rad;
    /* outer fringe petals: slim, radiate outside the lilies so no silhouette reads as a disc */
    for (i = 0; i < fringeN; i++) {
      ang = start + (i + 0.5) * TAU / fringeN + (hash(i, seed + 3) - 0.5) * 0.12;
      rad = R * (small ? 0.80 : 0.82);
      x = Math.cos(ang) * rad; y = Math.sin(ang) * rad;
      petal(ctx, x, y, R * (np ? 0.155 : 0.17) * (0.88 + 0.22 * hash(i, seed + 5)),
        Math.max(4, R * (np ? 0.055 : 0.064)),
        ang, i % 2 ? 0.12 : -0.10, i % 3 === 0 ? COL.cream : COL.rose, COL.tone, COL.rim,
        a * (0.88 + 0.12 * hash(i, seed + 9)), lowq, seed + i * 3);
    }
    /* ring of six-petal lilies, rotated against the fringe */
    for (i = 0; i < bigN; i++) {
      ang = start + i * TAU / bigN + 0.12;
      rad = R * (small ? 0.58 : (np ? 0.64 : 0.66));
      x = Math.cos(ang) * rad; y = Math.sin(ang) * rad;
      sz = R * (small ? 0.26 : (np ? 0.155 : 0.20)) * (0.90 + 0.20 * hash(i, seed + 13));
      lily(ctx, x, y, sz, open, a * (0.92 + 0.08 * hash(i, seed + 15)), lowq, seed + i * 13 + 2, { start: ang + 0.4 });
    }
    /* inner ring of smaller lilies (two to five) */
    var midN = lowq ? 2 : (np ? 4 : 3);
    if (small) midN = lowq ? 2 : 3;
    for (i = 0; i < midN; i++) {
      ang = start + 0.45 + (i + 0.5) * TAU / midN;
      rad = R * 0.36;
      x = Math.cos(ang) * rad; y = Math.sin(ang) * rad;
      sz = R * (small ? 0.14 : (np ? 0.092 : 0.115));
      lily(ctx, x, y, sz, open, a * 0.95, lowq, seed + i * 17 + 7, { start: ang - 0.3 });
    }
    /* white-hot centre (no filled disc; long gold filaments + staggered stars) */
    stamen(ctx, 0, 0, Math.max(10, R * (np ? 0.25 : 0.34)), a, lowq, seed + 29, np ? 1.15 : 1.0);
  }

  /* ---------- small loose pixel petals with deterministic birth waves ---------- */
  function loosePetals(ctx, cx, cy, R, n, u, aid, lowq, cfg) {
    cfg = cfg || {};
    var colors = [
      [COL.rose, COL.tone, COL.rim],
      [COL.cream, COL.rose, COL.rim],
      [COL.tone, COL.body, COL.cream]
    ];
    for (var i = 0; i < n; i++) {
      var t0 = (cfg.waves ? (i % 4) * 0.11 : 0) + hash(i, aid + 121) * 0.34;
      var k = (u - t0) / (1 - t0);
      if (k <= 0.001 || k >= 0.999) continue;
      var fa = i * TAU / n + hash(i, aid + 123) * 0.8 + (cfg.spin || 0) * u;
      var dist = R * (cfg.r0 || 0.32) + R * (cfg.travel || 0.63) * (1 - Math.pow(1 - k, 2.1)) * (0.72 + 0.28 * hash(i, aid + 127));
      var x = cx + Math.cos(fa) * dist;
      var y = cy + Math.sin(fa) * dist * 0.86 + (cfg.gravity || 0) * k * k;
      var sz = (cfg.small ? 3 : 5) + 4 * hash(i, aid + 131);
      var al = (cfg.alpha || 0.95) * (1 - Math.pow(k, 1.7)) * (0.72 + 0.28 * hash(i, aid + 137));
      var ang = fa + 0.6 + k * 1.8 * (i % 2 ? 1 : -1);
      if (lowq) {
        var w = hash(i, aid + 139) > 0.5 ? 4 : 2;
        px(ctx, x - w / 2, y - 1, w, 2, i % 2 ? COL.rim : COL.tone, al);
      } else {
        petal(ctx, x, y, sz, Math.max(2, sz * 0.52), ang, 0.25, colors[i % 3][0], colors[i % 3][1], colors[i % 3][2], al, true, i + aid);
      }
    }
  }

  /* ---------- broken garland arc: tapered head, dashed tail, gold beads ---------- */
  function garlandArc(ctx, R, a0, a1, a, lowq, col) {
    if (a <= 0.004 || a1 <= a0) return;
    var sign = a1 >= a0 ? 1 : -1, span = Math.abs(a1 - a0);
    var headSpan = Math.min(span, lowq ? 0.9 : 0.55);
    var tailStart = a0 + sign * (span - headSpan);
    /* tail dashes */
    for (var d = 0; d < (lowq ? 1 : 3); d++) {
      var t0 = a0 + sign * span * (0.04 + d * 0.16), t1 = t0 + sign * span * 0.09;
      arcStroke(ctx, 0, 0, R, t0, t1, 4, COL.deep, a * 0.9);
      arcStroke(ctx, 0, 0, R, t0, t1, 2, col || COL.tone, a * 0.85);
    }
    arcStroke(ctx, 0, 0, R, tailStart, a1, 7, COL.deep, a * 0.94);
    arcStroke(ctx, 0, 0, R, tailStart, a1, 3.5, COL.body, a * 0.95);
    arcStroke(ctx, 0, 0, R, tailStart + sign * headSpan * 0.35, a1, 2, COL.rim, a);
    if (!lowq) {
      var beads = Math.max(2, Math.round(span * R / 28));
      for (var i = 0; i < beads; i++) {
        var ba = a0 + sign * span * ((i + 0.5) / beads);
        px(ctx, Math.cos(ba) * R - 1, Math.sin(ba) * R - 1, 2, 2, i % 2 ? COL.goldHi : COL.rim, a * 0.9);
      }
    }
    var hx = Math.cos(a1) * R, hy = Math.sin(a1) * R;
    star4(ctx, hx, hy, lowq ? 5 : 7, COL.rim, a, a1 + 0.5, lowq);
  }

  /* ---------- pixel note glyph: deep silhouette, tone body, white core, gold flag ---------- */
  function noteGlyph(ctx, x, y, s, parity, a, lowq, col) {
    if (a <= 0.004) return;
    var k = Math.max(0.6, s || 1);
    var X = snap(x), Y = snap(y);
    var body = col || (parity ? COL.cream : COL.tone);
    /* shadow pass (4px grid) */
    px(ctx, X - 7 * k, Y - 4 * k, 12 * k, 8 * k, COL.deep2, a);
    px(ctx, X + 1 * k, Y - 18 * k, 5 * k, 15 * k, COL.deep2, a);
    px(ctx, X + 4 * k, Y - 18 * k, 8 * k, 5 * k, COL.deep2, a);
    /* note head: stepped rows */
    px(ctx, X - 6 * k, Y - 3 * k, 10 * k, 5 * k, body, a);
    px(ctx, X - 5 * k, Y + 1 * k, 7 * k, 2 * k, COL.body, a);
    px(ctx, X - 4 * k, Y - 2 * k, 4 * k, 2 * k, COL.rim, a);
    px(ctx, X + 2 * k, Y - 17 * k, 2 * k, 13 * k, COL.rim, a);
    /* flag with gold glint */
    px(ctx, X + 4 * k, Y - 17 * k, 3 * k, 4 * k, COL.gold, a);
    px(ctx, X + 6 * k, Y - 14 * k, 2 * k, 3 * k, COL.goldHi, a);
    px(ctx, X + 6 * k, Y - 17 * k, 3 * k, 2 * k, COL.goldHi, a);
    if (!lowq) {
      px(ctx, X - 3 * k, Y - 3 * k, 2 * k, 2 * k, COL.goldHi, a * 0.9);
      px(ctx, X - 6 * k, Y - 4 * k, 2 * k, 2 * k, COL.rose, a * 0.8);
    }
  }

  /* ---------- small horse-head chevron for the telegraph ray ---------- */
  function horseHeadGlyph(ctx, x, y, s, a, lowq, aid) {
    ctx.save();
    ctx.translate(snap(x), snap(y));
    ctx.scale(s, s);
    /* ears */
    poly(ctx, [2, -9, 5, -16, 8, -9], COL.cream, a, COL.deep, 3);
    poly(ctx, [8, -8, 12, -14, 13, -7], COL.cream, a, COL.deep, 3);
    /* head/neck silhouette */
    var head = [-8, 10, -3, 2, 2, -5, 8, -8, 15, -8, 22, -4, 25, 1, 23, 6, 17, 4, 11, 4, 6, 8, 2, 13, -3, 13];
    poly(ctx, head, COL.cream, a, COL.deep2, 5);
    /* shaded underside */
    poly(ctx, [1, 6, 7, 2, 13, -1, 19, -1, 23, 2, 23, 6, 17, 4, 11, 4, 6, 8, 2, 12, -2, 12], COL.rose, a * 0.85, null, 0);
    /* white rim */
    strokePath(ctx, [2, -5, 8, -8, 15, -8, 22, -4], 2.4, COL.rim, a);
    /* eye, nostril, gold bridle */
    px(ctx, 15, -4, 4, 4, COL.deep, a);
    px(ctx, 15, -4, 2, 2, COL.rim, a);
    px(ctx, 23, 1, 2, 2, COL.deep, a);
    linePx(ctx, 10, -8, 15, 3, COL.gold, a, 2);
    linePx(ctx, 18, 3, 25, 2, COL.gold, a, 2);
    px(ctx, 12, -3, 2, 2, COL.goldHi, a);
    /* short mane tail */
    for (var i = 0; i < (lowq ? 1 : 3); i++) {
      strokePath(ctx, [2 + i * 2, -6, -4 - i * 4, -9 - i * 2 + Math.sin(aid + i) * 2, -13 - i * 5, -5 + i * 2], 4, COL.deep, a * 0.85);
      strokePath(ctx, [2 + i * 2, -6, -4 - i * 4, -9 - i * 2 + Math.sin(aid + i) * 2, -13 - i * 5, -5 + i * 2], 2, i === 0 ? COL.rim : COL.tone, a);
    }
    ctx.restore();
  }

  /* ---------- full white horse with caparison, bridle and S mane ribbons ---------- */
  function drawHorse(ctx, hx, hy, S, u, low, a, aid) {
    ctx.save();
    ctx.translate(snap(hx), snap(hy));
    ctx.scale(S, S);
    var i, j, t, k, pts;
    /* tail: layered S ribbons */
    for (i = 0; i < (low ? 2 : 4); i++) {
      pts = [-28, -13 + i * 3];
      for (j = 1; j <= 9; j++) {
        t = j / 9;
        pts.push(-28 - t * (56 + i * 13), -13 + i * 3 + 12 * Math.sin(t * 4.6 + i * 1.35 - u * 13) * (0.28 + 0.72 * t) - t * 9);
      }
      strokePath(ctx, pts, 7, COL.deep2, a * 0.9);
      strokePath(ctx, pts, i === 0 ? 4 : 3, i === 0 ? COL.cream : (i === 1 ? COL.tone : COL.rose), a);
      if (!low) px(ctx, pts[pts.length - 2], pts[pts.length - 1], 4, 2, i === 0 ? COL.goldHi : COL.rim, a);
    }
    /* far legs */
    poly(ctx, [12, 3, 18, 5, 20, 12, 18, 25, 13, 25, 12, 13, 8, 6], COL.tone, a * 0.9, COL.deep, 4);
    poly(ctx, [-29, 1, -22, -1, -31, 9, -28, 19, -32, 25, -38, 22, -37, 13, -34, 5, -30, 0], COL.tone, a * 0.9, COL.deep, 4);
    px(ctx, 13, 24, 6, 3, COL.gold, a); px(ctx, -37, 23, 7, 3, COL.gold, a);
    /* tail/hip shadow accent */
    poly(ctx, [-31, -8, -27, -20, -13, -26, 3, -27, 19, -22, 27, -14, 27, -6, 20, 1, 4, 4, -12, 4, -24, 2, -32, -2],
      COL.cream, a, COL.deep2, 5);
    /* belly / underbody shade */
    poly(ctx, [-24, 2, -11, 3, 5, 2, 19, -2, 26, -8, 20, 1, 4, 4, -12, 4, -24, 2], COL.rose, a * 0.9, null, 0);
    /* back rim + dapple pixels */
    strokePath(ctx, [-27, -20, -13, -26, 3, -27, 19, -22], 3, COL.rim, a);
    if (!low) {
      px(ctx, -15, -18, 4, 2, COL.rose, a * 0.95);
      px(ctx, -3, -22, 2, 2, COL.tone, a * 0.9);
      px(ctx, 9, -19, 4, 2, COL.rose, a * 0.95);
      px(ctx, -22, -10, 2, 2, COL.body, a * 0.75);
      px(ctx, 1, -12, 2, 2, COL.body, a * 0.75);
    }
    /* rose caparison with gold border and white lily diamond */
    poly(ctx, [-8, -25, 8, -27, 13, -16, 7, -7, -8, -9, -14, -17], COL.body, a, COL.deep2, 4);
    poly(ctx, [-6, -22, 6, -24, 9, -17, 5, -12, -6, -13, -10, -17], COL.body2, a * 0.95, null, 0);
    strokePath(ctx, [-7, -23, 7, -25, 11, -16], 2, COL.gold, a);
    strokePath(ctx, [-6, -13, 5, -12, 9, -17], 2, COL.goldHi, a * 0.9);
    diamond(ctx, 0, -18, 7, 10, COL.cream, a, COL.deep2);
    px(ctx, -1, -20, 2, 2, COL.rim, a);
    px(ctx, -3, -19, 2, 2, COL.goldHi, a);
    /* near legs */
    poly(ctx, [19, -3, 27, -2, 37, 6, 45, 16, 43, 23, 36, 22, 28, 13, 17, 5], COL.cream, a, COL.deep2, 4);
    poly(ctx, [-15, 2, -8, 0, -1, 9, 0, 19, -4, 26, -11, 25, -8, 16, -13, 7, -19, 2], COL.cream, a, COL.deep2, 4);
    /* leg shade + white edge */
    poly(ctx, [30, 8, 37, 14, 43, 18, 42, 22, 36, 21, 29, 13], COL.rose, a * 0.85, null, 0);
    strokePath(ctx, [20, -2, 28, 0, 37, 7], 2, COL.rim, a);
    px(ctx, 42, 22, 7, 3, COL.gold, a); px(ctx, -11, 25, 7, 3, COL.gold, a);
    px(ctx, 43, 21, 2, 2, COL.goldHi, a); px(ctx, -10, 24, 2, 2, COL.goldHi, a);
    /* neck */
    var neck = [4, -22, 10, -34, 18, -44, 27, -50, 37, -50, 46, -45, 51, -38, 51, -32, 47, -28, 41, -31, 34, -31, 27, -27, 21, -17, 14, -8, 6, -10];
    poly(ctx, neck, COL.cream, a, COL.deep2, 5);
    poly(ctx, [25, -27, 34, -31, 41, -31, 47, -28, 51, -32, 49, -24, 41, -22, 32, -22, 22, -16, 16, -10, 8, -12, 15, -20],
      COL.rose, a * 0.85, null, 0);
    strokePath(ctx, [10, -34, 18, -44, 27, -50, 37, -50, 46, -45], 3, COL.rim, a);
    /* chest rosette */
    diamond(ctx, 17, -19, 8, 12, COL.cream, a, COL.deep2);
    px(ctx, 15, -20, 2, 2, COL.goldHi, a);
    /* ears */
    poly(ctx, [24, -49, 25, -61, 31, -51], COL.cream, a, COL.deep2, 3);
    poly(ctx, [34, -51, 38, -61, 42, -49], COL.cream, a, COL.deep2, 3);
    px(ctx, 26, -57, 2, 4, COL.tone, a); px(ctx, 37, -57, 2, 4, COL.tone, a);
    /* eye: bold pixel + glint; nostril */
    px(ctx, 37, -43, 5, 5, COL.deep2, a);
    px(ctx, 38, -42, 3, 3, COL.rim, a);
    px(ctx, 39, -42, 2, 2, COL.goldHi, a);
    px(ctx, 48, -33, 3, 3, COL.deep2, a);
    /* gold bridle */
    linePx(ctx, 30, -51, 41, -37, COL.gold, a, 2);
    linePx(ctx, 41, -37, 50, -32, COL.gold, a, 2);
    linePx(ctx, 43, -29, 51, -35, COL.goldHi, a, 2);
    px(ctx, 37, -37, 2, 2, COL.goldHi, a);
    /* mane: 5 S ribbons, white core on first two, gold tip */
    for (i = 0; i < (low ? 3 : 5); i++) {
      var mx = 33 - i * 4.2, my = -51 + i * 2.3;
      var len = 47 + i * 15;
      pts = [mx, my];
      for (j = 1; j <= 9; j++) {
        t = j / 9;
        pts.push(mx - t * len, my + (i - 2) * 2.0 + 10 * Math.sin(t * 5.5 + i * 1.17 - u * 15) * (0.25 + 0.75 * t) - t * 4);
      }
      strokePath(ctx, pts, i < 2 ? 7 : 6, COL.deep2, a * 0.92);
      strokePath(ctx, pts, i < 2 ? 4 : 3, i === 0 ? COL.rim : (i % 2 ? COL.tone : COL.rose), a);
      if (!low && i < 3) {
        px(ctx, pts[pts.length - 2] - 1, pts[pts.length - 1] - 2, 4, 2, COL.goldHi, a);
        px(ctx, mx - len * 0.52, my + (i - 2) * 2.0 + 5 * Math.sin(2.9 + i * 1.17 - u * 15), 2, 2, COL.rim, a * 0.85);
      }
    }
    /* forelock */
    strokePath(ctx, [34, -50, 27, -56, 20, -54, 14, -49], 5, COL.deep2, a * 0.9);
    strokePath(ctx, [34, -50, 27, -56, 20, -54, 14, -49], 2.5, COL.cream, a);
    px(ctx, 19, -55, 2, 2, COL.rim, a);
    if (!low) {
      /* forehead star core */
      var hk = 1 - smooth(0, 0.22, u);
      star4(ctx, 44, -43, 5 + 3 * hk, COL.rim, a * (0.55 + 0.45 * hk), 0.2, false);
    }
    /* hoof dust: gold-white 2px sparks trailing under */
    var nh = low ? 2 : 6;
    for (i = 0; i < nh; i++) {
      t = frac(u * 1.35 + hash(i, aid + 41));
      px(ctx, -18 - t * 42 - i * 4, 25 + t * 9 + (i % 2) * 3, 2, 2, i % 2 ? COL.goldHi : COL.rim, a * (0.9 - 0.6 * t));
    }
    ctx.restore();
  }

  /* ======================================================================
   * marie.horse.ray — N telegraph streak (width <= 10, 0.24s)
   * head: horse-head chevron + white/gold star; tail: thin S mane, broken dashes.
   * ==================================================================== */
  function drawHorseRay(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 5), 3, 10), hw = w / 2;
    var ef = endFade(u), life = (1 - 0.42 * smooth(0.62, 1, u)) * ef;
    if (life <= 0.004) return;
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';
    var head = L * (0.55 + 0.45 * easeOut(clamp(u / 0.30, 0, 1), 2.2));
    var trail = Math.min(head, 46 + w * 5);
    var tail = Math.max(0, head - trail);
    var i, t, x, y, px0, py0;
    /* broken wavy mane tails (3 thin S ribbons, not a solid bar) */
    for (var lane = 0; lane < (low ? 2 : 3); lane++) {
      var off = (lane - 1) * (hw * 0.55 + 3);
      var pts = [];
      for (i = 0; i <= 10; i++) {
        t = i / 10; x = tail + (head - tail) * t;
        y = (off + Math.sin(x * 0.07 - u * 11 + lane * 1.3 + aid) * (2 + w * 0.20) * t) + lane * 0.4;
        pts.push(x, y);
      }
      strokePath(ctx, pts, 5, COL.deep2, life * 0.86);
      strokePath(ctx, pts, 2, lane === 1 ? COL.tone : COL.rose, life * (0.62 + lane * 0.1));
      if (lane === 1) strokePath(ctx, pts.slice(Math.max(0, pts.length - 8)), 2, COL.rim, life * 0.85);
    }
    /* main body: deep 4, tone 2, white headward core */
    var spine = [];
    for (i = 0; i <= 12; i++) {
      t = i / 12; x = tail + (head - tail) * t;
      spine.push(x, Math.sin(x * 0.075 - u * 12 + aid * 0.7) * hw * 0.35 * (0.3 + 0.7 * t));
    }
    strokePath(ctx, spine, 5, COL.deep, life * 0.95);
    strokePath(ctx, spine, 2.5, COL.tone, life * 0.95);
    var coreIdx = low ? 8 : 6;
    strokePath(ctx, spine.slice(Math.max(0, spine.length - coreIdx * 2)), 2, COL.rim, life);
    /* 3 diagonal speed lines, headward, shrinking with u */
    for (i = 0; i < (low ? 1 : 3); i++) {
      t = 0.30 + i * 0.18;
      x = tail + (head - tail) * t; y = (i - 1) * (hw + 5) - Math.sin(u * 6 + i) * 2;
      linePx(ctx, x, y, Math.min(head - 8, x + 20 + 10 * (1 - u)), y + (i - 1) * 2, i === 1 ? COL.goldHi : COL.rose, life * (0.72 - 0.1 * i), 2);
    }
    /* hoof sparks gold-white behind */
    for (i = 0; i < (low ? 2 : 5); i++) {
      t = frac(u * 1.5 + hash(i, aid + 31));
      px(ctx, head - trail * (0.25 + 0.65 * t) - 8, (i % 2 ? 1 : -1) * (3 + 5 * hash(i, aid + 37)) + t * 4,
        2 + (i === 0 ? 2 : 0), 2, i === 0 ? COL.goldHi : COL.rim, life * (1 - t * 0.7));
    }
    /* flying mini petals */
    loosePetals(ctx, head - trail * 0.42, 0, trail * 0.46, low ? 2 : 5, u, aid + 13, low, { small: true, r0: 0.25, travel: 0.68, gravity: 4 });
    /* horse-head leading glyph */
    horseHeadGlyph(ctx, head - 8, -1, 0.86 + w * 0.025, life, low, aid);
    var hk = 1 - smooth(0, 0.26, u);
    star4(ctx, head + 6, -9, 6 + 4 * hk, COL.rim, life * (0.65 + 0.35 * hk), 0.3, low);
    px(ctx, head + 12, -11, 4, 4, COL.goldHi, life);
    px(ctx, head + 13, -12, 2, 2, COL.rim, life);
    ctx.restore();
  }

  /* ======================================================================
   * marie.horse.line — R/SR white horse run (width 54-78, 0.65-1.5s)
   * horse silhouette + mane wake + petal road, no solid ribbon.
   * ==================================================================== */
  function drawHorseRun(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 65), 12, 120);
    var hw = w / 2;
    var S = clamp(Math.min(w / 65, L / 170), 0.5, 1.2);
    var ef = endFade(u);
    var life = (1 - 0.55 * smooth(0.74, 1, u)) * ef;
    if (life <= 0.004) return;
    var prog = easeOut(clamp(u / 0.34, 0, 1), 2.6);
    var span = Math.max(12, L - 56 * S);
    var hx = 14 * S + span * (0.42 + 0.58 * prog);
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';

    var tailX = Math.max(0, hx - (160 * S + 95));
    var hb = clamp(hw * 0.50, 7, 20);
    var headClose = hx - 26 * S;
    var n = 14, i, ra, t, x, wave, pts, cpts;
    /* two slim S wake ribbons + one broken hairline; tail section fragments */
    for (ra = 0; ra < 3; ra++) {
      pts = [];
      for (i = 0; i <= n; i++) {
        t = i / n; x = tailX + (headClose - tailX) * t;
        wave = Math.sin(x * 0.044 - u * 16 + aid * 0.7 + ra * 0.85) * hb * 0.25 * t + (ra - 1) * hb * (0.20 + 0.72 * t);
        pts.push(x, wave);
      }
      strokePath(ctx, pts, ra === 1 ? 6 : 5, COL.deep2, 0.85 * life);
      strokePath(ctx, pts, ra === 1 ? 3 : 2, ra === 0 ? COL.tone : (ra === 1 ? COL.rim : COL.rose), life * (ra === 1 ? 0.96 : 0.82));
      if (!low && ra === 1) {
        /* white-hot headward section of the centre S ribbon */
        cpts = [];
        for (i = Math.floor(n * 0.58); i <= n; i++) {
          t = i / n; x = tailX + (headClose - tailX) * t;
          cpts.push(x, Math.sin(x * 0.044 - u * 16 + aid * 0.7 + 0.85) * hb * 0.25 * t);
        }
        strokePath(ctx, cpts, 2, COL.rim, life);
      }
    }
    /* petal road: 4-6 paired pixel flakes trailing behind the hoof line */
    for (i = 0; i < (low ? 3 : 7); i++) {
      t = 0.10 + 0.78 * ((i + 0.5) / 7);
      x = tailX + (headClose - tailX) * t;
      var side = i % 2 ? 1 : -1;
      var y = side * (hb * (0.62 + 0.42 * hash(i, aid + 81))) + Math.sin(x * 0.044 - u * 16 + aid) * hb * 0.2;
      if (!low) {
        petal(ctx, x, y, 8 + 5 * hash(i, aid + 83), 4.5, (side > 0 ? 0.4 : -0.4) + Math.sin(i) * 0.35, 0.25,
          i % 3 === 0 ? COL.rim : COL.rose, COL.tone, COL.rim, life * 0.88, true, i + aid);
      } else {
        px(ctx, x, y, 4, 2, i % 2 ? COL.rim : COL.tone, life * 0.85);
      }
    }
    /* speed dashes */
    for (i = 0; i < (low ? 2 : 4); i++) {
      var k = frac(u * 1.7 + hash(i, aid + 61));
      var dxs = tailX + (headClose - tailX) * k, dl = (26 + 18 * hash(i, aid + 63)) * S;
      var off = hb * (1.22 + (i % 2) * 0.32);
      linePx(ctx, dxs, -off, Math.min(headClose, dxs + dl), -off - 2, COL.cream, life * 0.65 * (1 - k * 0.5), 2);
      linePx(ctx, dxs + 12, off, Math.min(headClose, dxs + 12 + dl), off + 2, COL.tone, life * 0.55 * (1 - k * 0.5), 2);
    }
    /* petal dust behind */
    var np = low ? 3 : 9;
    for (i = 0; i < np; i++) {
      var pk = frac(u * 1.15 + hash(i, aid + 71));
      var ppx = hx - 20 * S - pk * (150 * S + 60) - hash(i, aid + 73) * 30;
      var ppy = (hash(i, aid + 77) - 0.5) * hb * 2.4 + Math.sin(pk * 5 + i) * 6 - pk * 4;
      if (low) px(ctx, ppx - 1, ppy, 2, 2, i % 2 ? COL.rim : COL.tone, life * (1 - pk * 0.75));
      else petal(ctx, ppx, ppy, 5 + 4 * hash(i, aid + 79), 3, pk * 3 + i, 0.3,
        i % 3 === 0 ? COL.rim : (i % 3 === 1 ? COL.tone : COL.rose), COL.tone, COL.rim, life * (1 - pk * 0.75) * 0.95, true, i + aid);
    }
    var hk = 1 - smooth(0, 0.22, u);
    if (hk > 0.01) star4(ctx, hx + 42 * S, -52 * S, (8 + 4 * hk) * S, COL.rim, life * (0.45 + 0.55 * hk), 0, low);
    /* the horse itself */
    drawHorse(ctx, hx, 0, S, u, low, life, aid);
    ctx.restore();
  }

  /* ======================================================================
   * marie.note.ray — N note shot (width 5-10, 0.25-0.28s)
   * ==================================================================== */
  function drawNoteRay(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 7), 4, 14), hw = w / 2;
    var ef = endFade(u), life = (1 - 0.55 * smooth(0.62, 1, u)) * ef;
    if (life <= 0.004) return;
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';
    var head = L * (0.54 + 0.46 * easeOut(clamp(u / 0.28, 0, 1), 2.1));
    var trail = Math.min(head, 40 + w * 5);
    var tail = Math.max(0, head - trail), i, t, x, y;
    /* two wavy staff lines with a broken tail */
    for (var lane = 0; lane < 2; lane++) {
      var off = (lane === 0 ? -1 : 1) * Math.max(2, hw * 0.55);
      var pts = [];
      for (i = 0; i <= 10; i++) {
        t = i / 10; x = tail + (head - tail) * t;
        pts.push(x, off + Math.sin(x * 0.075 - u * 12 + aid * 0.6 + lane) * (hw * 0.25 + 2) * (0.3 + 0.7 * t));
      }
      strokePath(ctx, pts, 4, COL.deep2, life * 0.9);
      strokePath(ctx, pts, 2, lane === 0 ? COL.tone : COL.cream, life * 0.88);
    }
    /* central white-hot lance */
    var core = [];
    for (i = 0; i <= 10; i++) {
      t = i / 10; x = tail + (head - tail) * t;
      core.push(x, Math.sin(x * 0.075 - u * 12 + aid * 0.6) * hw * 0.25 * (0.3 + 0.7 * t));
    }
    strokePath(ctx, core, 4, COL.deep, life);
    strokePath(ctx, core, 2, COL.goldHi, life * 0.95);
    strokePath(ctx, core.slice(Math.max(0, core.length - 8)), 2, COL.rim, life);
    /* trailing mini notes */
    for (i = 0; i < (low ? 1 : 3); i++) {
      t = 0.25 + 0.22 * i; x = tail + (head - tail) * t;
      y = Math.sin(x * 0.075 - u * 12 + aid * 0.6) * hw * 0.25 - 4;
      noteGlyph(ctx, x, y, 0.58 + i * 0.05, (i + aid) & 1, life * (0.58 + 0.14 * i), true, i % 2 ? COL.tone : COL.cream);
    }
    /* leading note + white/gold spear tip */
    noteGlyph(ctx, head - 5, -4, 1.12, aid & 1, life, low);
    diamond(ctx, head + 9, -1, 17, 9, COL.rim, life, COL.deep2);
    px(ctx, head + 11, -2, 6, 2, COL.goldHi, life);
    px(ctx, head + 17, -1, 4, 2, COL.rim, life);
    var hk = 1 - smooth(0, 0.30, u);
    star4(ctx, head + 4, -5, 6 + 4 * hk, COL.core, life * (0.55 + 0.45 * hk), 0, low);
    /* petals trailing and stray */
    loosePetals(ctx, head - trail * 0.4, 3, trail * 0.42, low ? 2 : 6, u, aid + 17, low, { small: true, r0: 0.2, travel: 0.72, gravity: 5 });
    ctx.restore();
  }

  /* ======================================================================
   * marie.note.line — R/SR melody staff (width 16-25 / 115)
   * ==================================================================== */
  function drawNoteLine(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 18), 14, 120), hw = w / 2;
    var ef = endFade(u), life = (1 - 0.52 * smooth(0.66, 1, u)) * ef;
    if (life <= 0.004) return;
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';
    var head = L * (0.52 + 0.48 * easeOut(clamp(u / 0.32, 0, 1), 2.3));
    var trail = Math.min(head, 96 + w * 4.2);
    var tail = Math.max(0, head - trail), i, j, t, x, y;
    var n = 16;
    /* three slim wavy staff ribbons, broken by a tail gap */
    var lanes = low ? [-0.42, 0.42] : [-0.62, 0, 0.62];
    for (j = 0; j < lanes.length; j++) {
      var off = lanes[j] * Math.max(5, hw * 0.72), pts = [];
      for (i = 0; i <= n; i++) {
        t = i / n; x = tail + (head - tail) * t;
        y = off + Math.sin(x * 0.055 - u * 11 + j * 1.4 + aid * 0.5) * (3 + 0.07 * hw) * (0.35 + 0.65 * t);
        pts.push(x, y);
      }
      strokePath(ctx, pts, 4, COL.deep2, life * 0.86);
      strokePath(ctx, pts, 2, j === 0 ? COL.tone : (j === 1 ? COL.cream : COL.rose), life * (j === 1 ? 0.75 : 0.95));
    }
    /* white-hot centre line, headward 40% only */
    var cpts = [];
    for (i = Math.floor(n * 0.62); i <= n; i++) {
      t = i / n; x = tail + (head - tail) * t;
      cpts.push(x, Math.sin(x * 0.055 - u * 11 + 1.4 + aid * 0.5) * (3 + 0.07 * hw) * (0.35 + 0.65 * t));
    }
    strokePath(ctx, cpts, 5, COL.deep, life);
    strokePath(ctx, cpts, 2.5, COL.rim, life);
    /* trailing notes along the staff, growing toward the head */
    for (i = (low ? 2 : 4); i >= 1; i--) {
      t = 0.30 + 0.14 * (i - 1); x = tail + (head - tail) * t;
      y = Math.sin(x * 0.055 - u * 11 + aid * 0.5) * (3 + 0.07 * hw) - 5;
      noteGlyph(ctx, x, y, 0.62 + 0.08 * (i % 2), (i + aid) & 1, life * (0.55 + 0.13 * i), true, i % 2 ? COL.cream : COL.tone);
    }
    /* head: big note, two forward guard petals, spear tip, star */
    noteGlyph(ctx, head - 6, -6, clamp(1.10 + w * 0.004, 1.1, 1.5), aid & 1, life, low);
    for (var side = -1; side <= 1; side += 2) {
      petal(ctx, head + 2, side * 6, 22 + 10 * hash(side + 3, aid + 8), 8, (side > 0 ? -0.26 : 0.26), side * 0.18,
        side > 0 ? COL.cream : COL.tone, COL.rose, COL.rim, life * 0.92, low, aid + side);
    }
    diamond(ctx, head + 15, -4, 22, 8, COL.rim, life, COL.deep2);
    px(ctx, head + 20, -4, 8, 2, COL.goldHi, life);
    px(ctx, head + 27, -4, 4, 2, COL.rim, life);
    var hk = 1 - smooth(0, 0.28, u);
    star4(ctx, head + 2, -6, 8 + 4 * hk, COL.core, life * (0.62 + 0.38 * hk), 0, low);
    /* loose petals */
    loosePetals(ctx, head - trail * 0.45, 0, trail * 0.40, low ? 2 : 8, u, aid + 19, low, { small: true, r0: 0.2, travel: 0.5, gravity: 5 });
    ctx.restore();
  }

  /* ======================================================================
   * marie.note.ring — R/SR note burst + lily (48/68/90)
   * ==================================================================== */
  function drawNoteRing(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 68), 12, 260);
    var ef = endFade(u), life = (1 - 0.92 * Math.pow(u, 2.3)) * ef;
    if (life <= 0.004) return;
    var e = easeOut(clamp(u / 0.42, 0, 1), 2.2);
    var rr = r * (0.40 + 0.60 * e);
    var open = 0.44 + 0.56 * clamp(u / 0.32, 0, 1);
    var i, ang;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    /* ring of pixel lilies + outer fringe; no filled centre disc */
    flowerRing(ctx, rr, open, life, low, aid + 5, 'ring');
    /* note arc: 5 notes orbit an open 200-degree arc, no full circle */
    var a0 = aid * 0.31 + 0.25, arc = 3.35;
    for (i = 0; i < (low ? 2 : 5); i++) {
      ang = a0 + arc * i / 4;
      var nd = rr * (0.83 + 0.035 * Math.sin(u * 6 + i));
      noteGlyph(ctx, Math.cos(ang) * nd, Math.sin(ang) * nd * 0.86 - 4, i === 4 ? 0.72 : 0.56, i & 1,
        life * (0.9 - 0.22 * u), i === 3, i % 2 ? COL.tone : COL.cream);
    }
    /* broken ring arc, head on the note end */
    garlandArc(ctx, rr * 0.93, a0 - 0.55, a0 + arc * 0.92, life, low, COL.tone);
    /* loose petals */
    loosePetals(ctx, 0, 0, rr, low ? 3 : 10, u, aid + 7, low, { r0: 0.38, travel: 0.58, gravity: 8 });
    ctx.restore();
  }

  /* ======================================================================
   * marie.bloom.ring — R/SR lily bloom ring (r <= 449.9)
   * ==================================================================== */
  function drawBloomRing(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 90), 14, 449.9);
    var ef = endFade(u), life = (1 - 0.93 * Math.pow(u, 2.2)) * ef;
    if (life <= 0.004) return;
    var e = easeOut(clamp(u / 0.42, 0, 1), 2.2);
    var rr = r * (0.40 + 0.60 * e);
    var open = 0.42 + 0.58 * clamp(u / 0.32, 0, 1);
    var a0 = aid * 0.37 + 0.35;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    flowerRing(ctx, rr, open, life, low, aid + 2, 'ring');
    /* two broken garland arcs + small gem petals on the ring */
    garlandArc(ctx, rr * 0.94, a0 - 0.95, a0 + 0.50, life, low, COL.tone);
    garlandArc(ctx, rr * 0.94, a0 + 1.75, a0 + 2.60, life * 0.85, low, COL.rose);
    for (var i = 0; i < (low ? 3 : 6); i++) {
      var ang = a0 + 0.5 + i * TAU / 7;
      if (i % 3 === 1) continue;
      star4(ctx, Math.cos(ang) * rr * 0.86, Math.sin(ang) * rr * 0.86, 4 + 2 * hash(i, aid + 9), COL.goldHi, life * 0.85, ang, true);
    }
    loosePetals(ctx, 0, 0, rr, low ? 3 : 12, u, aid + 11, low, { r0: 0.34, travel: 0.64, gravity: 10 });
    ctx.restore();
  }

  /* ======================================================================
   * marie.bloom.ringNp — NP 愿百合王冠荣光永在 (r >= 450, 2.6s)
   * layered crown-petals in three annular bands + crown lilies, never a filled flower disc.
   * ==================================================================== */
  function drawBloomNp(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 475), 450, 900);
    var ef = endFade(u);
    var life = (1 - 0.91 * smooth(0.56, 1, u)) * ef;
    if (life <= 0.004) return;
    var grow = easeOut(clamp(u / 0.34, 0, 1), 2.3);
    var rr = r * (0.30 + 0.70 * grow);
    var open = 0.52 + 0.48 * clamp(u / 0.24, 0, 1);
    var a0 = aid * 0.19 + 0.22;
    var i, ang, x, y, nc;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';

    /* annular crown: outer fringe petals, 8 big lilies, 5 mid lilies, centre stamen */
    flowerRing(ctx, rr, open, life, low, aid + 4, 'np');

    /* crown jewels: 3 extra small lilies sitting in the gaps of the crown, 2 on low */
    nc = low ? 2 : 3;
    for (i = 0; i < nc; i++) {
      ang = a0 + 0.92 + i * TAU / nc + 0.09 * Math.sin(u * 5 + i);
      var cx = Math.cos(ang) * rr * 0.80, cy = Math.sin(ang) * rr * 0.80;
      var lr = clamp(rr * 0.050, 7, 24);
      lily(ctx, cx, cy, lr, open, life * (0.86 + 0.14 * hash(i, aid + 13)), low, aid + i * 3 + 9, { start: ang });
      px(ctx, cx - 1, cy - 1, 2, 2, COL.goldHi, life);
    }

    /* crown line: two long broken arcs (not a full circle), head stars on one side */
    garlandArc(ctx, rr * 0.955, a0 - 1.45, a0 - 0.25, life, low, COL.goldHi);
    garlandArc(ctx, rr * 0.955, a0 + 1.10, a0 + 2.30, life * 0.9, low, COL.rose);
    if (!low) garlandArc(ctx, rr * 0.57, a0 + 2.70, a0 + 3.75, life * 0.65, true, COL.tone);

    /* small inner crown notes/stars between the petal bands (head heavier near top-right) */
    for (i = 0; i < (low ? 4 : 10); i++) {
      ang = a0 + i * TAU / 10 - 0.25;
      var rad = rr * (i % 2 ? 0.61 : 0.76);
      star4(ctx, Math.cos(ang) * rad, Math.sin(ang) * rad, i < 3 ? 6 : 4, COL.goldHi, life * 0.8, ang, true);
    }

    /* shedding petal waves: four birth waves, 20 normal / 6 low */
    loosePetals(ctx, 0, 0, rr, low ? 6 : 20, u, aid + 15, low, { waves: true, r0: 0.26, travel: 0.70, gravity: 26, spin: 0.45 });

    /* white-hot centre beyond the standard rosette: add four gold pinwheels and 2px spark ring */
    var cr = Math.max(9, rr * 0.125);
    for (i = 0; i < (low ? 2 : 4); i++) {
      ang = a0 + i * TAU / 4 + u * 0.9;
      linePx(ctx, Math.cos(ang) * cr * 0.35, Math.sin(ang) * cr * 0.35, Math.cos(ang) * cr, Math.sin(ang) * cr, COL.goldHi, life, 2);
      px(ctx, Math.cos(ang) * cr - 2, Math.sin(ang) * cr - 2, 4, 4, COL.rim, life);
    }
    star4(ctx, 0, 0, 10 + 8 * (1 - smooth(0, 0.25, u)), COL.rim, life, u * 0.4, low);
    px(ctx, -3, -3, 6, 6, COL.core, life);
    px(ctx, -2, -2, 3, 3, COL.rim, life);

    ctx.restore();
  }

  /* ======================================================================
   * marie.bloom.line — SR lily road (width 140, 0.42s)
   * ==================================================================== */
  function drawBloomLine(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 140), 24, 220);
    var ef = endFade(u), life = (1 - 0.55 * smooth(0.64, 1, u)) * ef;
    if (life <= 0.004) return;
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';
    var hb = clamp(Math.min(w * 0.28, L * 0.34), 8, 40);
    var head = L * (0.54 + 0.46 * easeOut(clamp(u / 0.30, 0, 1), 2.3));
    var tail = Math.max(0, head - Math.min(head, 128 + w));
    var i, j, t, x, y;
    /* two slim S stems, broken into sections; only 2px high core, never a wide bar */
    for (var lane = 0; lane < 2; lane++) {
      var off = (lane === 0 ? -1 : 1) * Math.max(3, hb * 0.16);
      var pts = [];
      for (i = 0; i <= 16; i++) {
        t = i / 16; x = tail + (head - tail) * t;
        y = off + Math.sin(x * 0.050 - u * 14 + lane * 1.7 + aid * 0.7) * hb * 0.22 * t;
        pts.push(x, y);
      }
      strokePath(ctx, pts, 4, COL.deep2, life * 0.9);
      strokePath(ctx, pts, 2, lane === 0 ? COL.tone : COL.cream, life * 0.92);
    }
    /* flowing petal streams along both flanks */
    for (var side = -1; side <= 1; side += 2) {
      var count = low ? 5 : 11;
      for (i = 0; i < count; i++) {
        t = 0.06 + 0.86 * (i + 0.5) / count;
        x = tail + (head - tail) * t;
        var wave = Math.sin(x * 0.050 - u * 14 + side * 1.7 + aid * 0.7);
        y = side * hb * (0.34 + 0.30 * hash(i, aid + 41 + side)) + wave * hb * 0.18 * t;
        var s = (0.70 + 0.35 * Math.sin(t * PI)) * (0.80 + 0.35 * hash(i, aid + 43 + side));
        if (low) {
          px(ctx, x - 2, y - 1, 4, 2, i % 2 ? COL.rim : COL.rose, life * 0.85);
        } else {
          petal(ctx, x, y, 14 * s, 6.5 * s, (side > 0 ? -0.25 : 0.25) + wave * 0.32, side * 0.16,
            i % 3 === 0 ? COL.cream : (i % 3 === 1 ? COL.rose : COL.tone), COL.tone, COL.rim, life * (0.94 - t * 0.25), false, i + aid + side * 7);
        }
      }
    }
    /* central white-gold filament headward 45%, with gaps at the tail */
    var cp = [];
    for (i = 6; i <= 16; i++) {
      t = i / 16; x = tail + (head - tail) * t;
      cp.push(x, Math.sin(x * 0.050 - u * 14 + aid * 0.7) * hb * 0.22 * t);
    }
    strokePath(ctx, cp, 5, COL.deep, life * 0.9);
    strokePath(ctx, cp, 2, COL.rim, life);
    strokePath(ctx, cp.slice(Math.max(0, cp.length - 10)), 2, COL.goldHi, life);
    /* leading flower: big layered lily + two guard petals + star + gold spear */
    var hs = clamp(w * 0.145, 11, 23);
    lily(ctx, head + 6, 0, hs * 0.95, 0.42 + 0.58 * clamp(u / 0.3, 0, 1), life, low, aid + 17, { start: 0.2 });
    petal(ctx, head + 4, -4, 34, 11, -0.28, -0.16, COL.cream, COL.rose, COL.rim, life * 0.95, low, aid + 2);
    petal(ctx, head + 4, 5, 30, 10, 0.24, 0.16, COL.tone, COL.rose, COL.rim, life * 0.95, low, aid + 3);
    diamond(ctx, head + 19, -2, 26, 9, COL.rim, life, COL.deep2);
    px(ctx, head + 26, -2, 9, 2, COL.goldHi, life);
    px(ctx, head + 34, -2, 4, 2, COL.rim, life);
    var hk = 1 - smooth(0, 0.28, u);
    star4(ctx, head + 8, -1, 8 + 5 * hk, COL.core, life * (0.6 + 0.4 * hk), 0.4, low);
    /* shed petals (10 normal / 3 low) */
    for (i = 0; i < (low ? 3 : 10); i++) {
      t = frac(u * 1.0 + hash(i, aid + 57));
      x = tail + (head - tail) * t;
      y = (hash(i, aid + 59) - 0.5) * hb * 2.15 + t * 10;
      if (low) px(ctx, x, y, 2 + (i % 2), 2, i % 2 ? COL.tone : COL.rose, life * (1 - t * 0.7));
      else petal(ctx, x, y, 6 + 4 * hash(i, aid + 63), 3.6, t * 4 + i, 0.3, i % 2 ? COL.rose : COL.tone, COL.tone, COL.rim, life * (1 - t * 0.7) * 0.9, true, i + aid);
    }
    ctx.restore();
  }

  /* ======================================================================
   * marie.bouquet.area — SR/N field lily bouquet patch (r 35, up to 6s)
   * ==================================================================== */
  function drawBouquet(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 35), 12, 60);
    var dur = Math.max(0.2, num(fx.end, 0) - num(fx.start, 0));
    var t = u * Math.min(dur, 12);
    var a = (0.80 + 0.20 * smooth(0, 0.08, u)) * (1 - smooth(0.86, 1, u));
    if (a <= 0.004) return;
    var i, ang, k, x, y, sway = Math.sin(t * 1.1 + aid) * 1.4;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    /* broken boundary arcs, not a full circle; small gold leaf marks */
    var ba = aid * 0.23 + t * 0.12;
    garlandArc(ctx, r * 0.95, ba - 0.8, ba + 1.1, a * 0.95, low, COL.tone);
    garlandArc(ctx, r * 0.95, ba + 2.3, ba + 3.35, a * 0.8, low, COL.rose);
    for (i = 0; i < (low ? 2 : 5); i++) {
      ang = ba + 1.2 + i * TAU / 7;
      px(ctx, Math.cos(ang) * r * 0.86 - 1, Math.sin(ang) * r * 0.86 - 1, 3, 2, i % 2 ? COL.goldHi : COL.rim, a * 0.9);
    }
    /* ground stem traces: short golden arcs, not filled disc */
    if (!low) {
      for (i = 0; i < 3; i++) {
        ang = ba + i * TAU / 3 + 0.4;
        arcStroke(ctx, 0, 0, r * 0.42, ang, ang + 0.75, 3, COL.deep2, a * 0.75);
        arcStroke(ctx, 0, 0, r * 0.42, ang, ang + 0.75, 1.5, COL.gold, a * 0.75);
      }
    }
    /* five layered pixel lilies, centre biggest; keep the silhouette open */
    lily(ctx, sway, -2, r * 0.38, 0.48 + 0.52 * clamp(t / 0.28, 0, 1), a, low, aid + 1);
    lily(ctx, -r * 0.48, r * 0.14, r * 0.24, 0.42 + 0.58 * clamp((t - 0.06) / 0.32, 0, 1), a * 0.95, low, aid + 2);
    lily(ctx, r * 0.48, r * 0.12, r * 0.24, 0.42 + 0.58 * clamp((t - 0.10) / 0.32, 0, 1), a * 0.95, low, aid + 3);
    if (!low) {
      lily(ctx, -r * 0.34, -r * 0.48, r * 0.16, 0.35 + 0.4 * clamp((t - 0.2) / 0.5, 0, 1), a * 0.85, true, aid + 4);
      lily(ctx, r * 0.34, -r * 0.46, r * 0.16, 0.35 + 0.4 * clamp((t - 0.25) / 0.5, 0, 1), a * 0.85, true, aid + 5);
    }
    /* drifting petals around the bouquet, 6 normal / 2 low */
    var nf = low ? 2 : 6;
    for (i = 0; i < nf; i++) {
      k = frac(t * 0.32 + hash(i, aid + 61));
      ang = hash(i, aid + 63) * TAU + k * 0.8;
      x = Math.cos(ang) * r * (0.35 + 0.60 * k);
      y = Math.sin(ang) * r * (0.35 + 0.60 * k) * 0.75 - k * 10;
      if (low) px(ctx, x - 1, y - 1, 2, 2, i % 2 ? COL.tone : COL.rim, a * (1 - k * 0.7));
      else petal(ctx, x, y, 4 + 3 * hash(i, aid + 67), 2.5, ang + k * 2, 0.25, i % 2 ? COL.rose : COL.tone, COL.tone, COL.rim, a * (1 - k * 0.7), true, i + aid);
    }
    /* rim sparkles */
    for (i = 0; i < (low ? 2 : 6); i++) {
      ang = i * TAU / 6 + aid * 0.5 - t * 0.35;
      var tw = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.9 + aid);
      px(ctx, Math.cos(ang) * r * 0.82 - 1, Math.sin(ang) * r * 0.82 - 1, 2, 2, i % 2 ? COL.core : COL.goldHi, a * (0.4 + 0.5 * tw));
    }
    ctx.restore();
  }

  /* ---------- route wrappers ---------- */
  function lineRoute(drawFn) {
    return function (ctx, fx, u, low, state, env) { drawFn(ctx, fx, u, low); return true; };
  }
  function ringRoute(drawFn) {
    return function (ctx, fx, u, low, state, env) { drawFn(ctx, fx, u, low, state); return true; };
  }

  /* ---------- registrations (ids, match and timing flags unchanged) ---------- */
  AllFX.register({
    id: 'marie.horse.ray', ownerDef: 'marie', kinds: ['horse'], shapes: ['line'],
    match: { widthMax: 10 }, tier: 'basic', priority: 130,
    replaceStock: true, suppressGlow: true, suppressSwing: true,
    draw: lineRoute(drawHorseRay)
  });
  AllFX.register({
    id: 'marie.horse.line', ownerDef: 'marie', kinds: ['horse'], shapes: ['line'],
    match: { widthMin: 10.1 }, tier: 'skill', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: lineRoute(drawHorseRun)
  });
  AllFX.register({
    id: 'marie.note.ray', ownerDef: 'marie', kinds: ['note'], shapes: ['line'],
    match: { widthMax: 14, durMax: 0.5 }, tier: 'basic', priority: 130,
    replaceStock: true, suppressGlow: true, suppressSwing: true,
    draw: lineRoute(drawNoteRay)
  });
  AllFX.register({
    id: 'marie.note.line', ownerDef: 'marie', kinds: ['note'], shapes: ['line'],
    match: {}, tier: 'skill', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: lineRoute(drawNoteLine)
  });
  AllFX.register({
    id: 'marie.note.ring', ownerDef: 'marie', kinds: ['note'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawNoteRing)
  });
  AllFX.register({
    id: 'marie.bloom.ringNp', ownerDef: 'marie', kinds: ['bloom'], shapes: ['ring'],
    match: { radiusMin: 450 }, tier: 'np', priority: 140,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawBloomNp)
  });
  AllFX.register({
    id: 'marie.bloom.ring', ownerDef: 'marie', kinds: ['bloom'], shapes: ['ring'],
    match: { radiusMax: 449.9 }, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawBloomRing)
  });
  AllFX.register({
    id: 'marie.bloom.line', ownerDef: 'marie', kinds: ['bloom'], shapes: ['line'],
    match: {}, tier: 'skill', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: lineRoute(drawBloomLine)
  });
  AllFX.register({
    id: 'marie.bouquet.area', ownerDef: 'marie', kinds: ['bouquet'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawBouquet)
  });

  root.AllFXHeroes = root.AllFXHeroes || {};
  root.AllFXHeroes.marie = {
    horseRay: drawHorseRay, horseRun: drawHorseRun, noteRay: drawNoteRay, noteLine: drawNoteLine,
    noteRing: drawNoteRing, bloomRing: drawBloomRing, bloomNp: drawBloomNp, bloomLine: drawBloomLine,
    bouquet: drawBouquet
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AllFXHeroes.marie;
})(typeof window !== 'undefined' ? window : globalThis);
