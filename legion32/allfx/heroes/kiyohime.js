/* AllFX hero module — 清姬 / kiyohime (fire-redraw 2026-12-18)
 * 母题：蛇行追火 + 道成寺钟。所有形状落在真实 fx 线/扇/环半径与 angle/arc 内。
 * 2px 像素网格：蛇身由分层 2px 阶梯曲线构成，头部重、尾部细并断开成鳞片/碎火；
 * 不再使用实心扇形/宽平条带/同尺寸圆环阵列。
 * 纯渲染：只读 fx，确定性 hash(actionId, i)；无 Math.random / Date / performance.now；save/restore 成对。
 * 路由：flame.ray / flame.ring / flame.fan / fire.lineNp / fire.fanBreath / fire.ring / bell.area
 */
(function (root) {
  'use strict';
  var A = root.AllFX;
  if (!A || typeof A.register !== 'function') throw new Error('AllFX core must load before kiyohime.js');

  var PI = Math.PI, TAU = PI * 2, G = 2;
  var COL = {
    ink: '#3c111b', deep: '#661c29', body: '#c73817', tone: '#f48335', mid: '#f5a042',
    rim: '#f7d26a', core: '#fcf5c8', gold: '#f8d075', pale: '#fefae8', smoke: '#571e29',
    claret: '#872129'
  };
  var NS = root.AllFXHeroes = root.AllFXHeroes || {};

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function frac(x) { return x - Math.floor(x); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.5); }
  function snap(v) { return Math.round(v / 2) * 2; }
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function hs(seed, i) { return hash(seed | 0, Math.imul((i | 0) + 11, 7919) + 37); }
  function lifeOf(fx) {
    var d = (+fx.end) - (+fx.start);
    if (!isFinite(d) || d <= 0.02) d = 0.28;
    return clamp(d, 0.05, 30);
  }
  function sweepSign(fx) {
    var s = fx.sweep;
    if (s === true) return 1;
    if (s === false) return -1;
    if (typeof s === 'string') {
      s = s.toLowerCase();
      if (s === 'cw' || s === '1' || s === '+1') return 1;
      if (s === 'ccw' || s === '-1') return -1;
    }
    s = +s; if (s > 0) return 1; if (s < 0) return -1;
    var f = fx.facing;
    if (f === true) return 1;
    if (f === false) return -1;
    f = +f; if (f > 0) return 1; if (f < 0) return -1;
    return ((fx.actionId | 0) & 1) ? 1 : -1;
  }
  function actionOf(fx) { return (fx.actionId == null ? 0 : fx.actionId) | 0; }
  function endFadeOf(u) { return 1 - smooth(0.945, 1, u); }

  /* ---------------------------------------------------------------- 2px pixel primitives */
  function setA(ctx, a) { ctx.globalAlpha = clamp(a, 0, 1); }
  function pxCell(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    w = Math.max(2, Math.round(w / 2) * 2);
    h = Math.max(2, Math.round(h / 2) * 2);
    setA(ctx, alpha);
    ctx.fillStyle = color;
    ctx.fillRect(snap(x - w * 0.5), snap(y - h * 0.5), w, h);
  }
  function pxLine(ctx, x0, y0, x1, y1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.7) return;
    var n = Math.max(1, Math.min(520, Math.ceil(len / 2)));
    var t = Math.max(2, Math.round((th || 2) / 2) * 2);
    setA(ctx, alpha); ctx.fillStyle = color;
    for (var i = 0; i <= n; i++) {
      var k = i / n;
      ctx.fillRect(snap(x0 + dx * k) - t * 0.5, snap(y0 + dy * k) - t * 0.5, t, t);
    }
  }
  function star4(ctx, x, y, r, alpha) {
    if (alpha <= 0.004) return;
    x = snap(x); y = snap(y); r = Math.max(4, Math.round(r / 2) * 2);
    pxLine(ctx, x - r, y, x + r, y, COL.rim, alpha * 0.90, 2);
    pxLine(ctx, x, y - r, x, y + r, COL.rim, alpha * 0.90, 2);
    pxLine(ctx, x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5, COL.gold, alpha * 0.75, 2);
    pxLine(ctx, x - r * 0.5, y + r * 0.5, x + r * 0.5, y - r * 0.5, COL.gold, alpha * 0.75, 2);
    pxCell(ctx, x, y, 6, 6, COL.core, alpha);
    pxCell(ctx, x, y, 2, 2, COL.pale, alpha);
  }
  function sampleLen(fx, fy, t0, t1) {
    var len = 0, px = fx(t0), py = fy(t0), i, t, x, y, dx, dy;
    for (i = 1; i <= 8; i++) {
      t = lerp(t0, t1, i / 8); x = fx(t); y = fy(t);
      dx = x - px; dy = y - py; len += Math.sqrt(dx * dx + dy * dy); px = x; py = y;
    }
    return len;
  }
  /* Stroke a parametric pixel curve. w(t) is width in px, snapped to 2px. */
  function strokeFn(ctx, fx, fy, t0, t1, wFn, color, alpha, skip) {
    if (alpha <= 0.004 || !(t1 > t0)) return;
    var n = Math.max(2, Math.min(820, Math.ceil(sampleLen(fx, fy, t0, t1) / 2)));
    setA(ctx, alpha); ctx.fillStyle = color;
    for (var i = 0; i <= n; i++) {
      var q = i / n, t = t0 + (t1 - t0) * q;
      if (skip && skip(t, q)) continue;
      var w = wFn(t);
      if (typeof w !== 'number' || w <= 0) continue;
      w = Math.max(2, Math.round(w / 2) * 2);
      ctx.fillRect(snap(fx(t) - w * 0.5), snap(fy(t) - w * 0.5), w, w);
    }
  }
  /* Nested layer pass: {w, c, a, s0, s1, skip}; s0/s1 are fractions of [t0,t1]. */
  function strokeLayers(ctx, fx, fy, t0, t1, wFn, layers, alpha, skip) {
    for (var l = 0; l < layers.length; l++) {
      var ly = layers[l];
      var a0 = lerp(t0, t1, ly.s0 == null ? 0 : ly.s0);
      var a1 = lerp(t0, t1, ly.s1 == null ? 1 : ly.s1);
      strokeFn(ctx, fx, fy, a0, a1, function (t) { return wFn(t) * ly.w; }, ly.c, alpha * (ly.a == null ? 1 : ly.a), ly.skip || skip);
    }
  }
  function brokenFn(seed, parts, gap) {
    /* skip around deterministic gaps; parts = count of gaps */
    return function (t, q) {
      for (var k = 0; k < parts; k++) {
        var g = (k + 0.5) / parts + (hs(seed, k) - 0.5) * 0.12;
        var hw = gap * (0.45 + 0.75 * hs(seed, k + 20));
        if (Math.abs(q - g) < hw) return true;
      }
      return false;
    };
  }

  /* Positive-fire palette layers. Core only over the last span of each body. */
  var FIRE_LAYERS = [
    { w: 1.00, c: COL.deep, a: 0.94, s0: 0.00, s1: 1.00 },
    { w: 0.72, c: COL.body, a: 0.98, s0: 0.02, s1: 0.98 },
    { w: 0.44, c: COL.tone, a: 0.95, s0: 0.10, s1: 0.92 },
    { w: 0.24, c: COL.rim, a: 0.94, s0: 0.32, s1: 0.86 },
    { w: 0.11, c: COL.core, a: 0.98, s0: 0.62, s1: 0.90 }
  ];
  var FIRE_LOW = [
    { w: 1.00, c: COL.deep, a: 0.96, s0: 0.00, s1: 1.00 },
    { w: 0.70, c: COL.body, a: 0.98, s0: 0.04, s1: 0.98 },
    { w: 0.38, c: COL.tone, a: 0.95, s0: 0.22, s1: 0.92 },
    { w: 0.14, c: COL.core, a: 0.99, s0: 0.62, s1: 0.90 }
  ];

  /* One pointed flame lobe. Layers are painted outer→inner; white core sits in the hot belly. */
  function lobeDraw(ctx, bx, by, ang, len, wid, bend, alpha, low, seed, white, colorSet) {
    if (alpha <= 0.004 || len < 4 || wid < 2) return;
    var ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
    var b = bend + (hs(seed, 2) - 0.5) * 0.12;
    function fx(t) { return bx + ca * len * t + nx * len * b * Math.sin(t * PI * 0.95); }
    function fy(t) { return by + sa * len * t + ny * len * b * Math.sin(t * PI * 0.95); }
    function wf(t) {
      var q = clamp(t, 0, 1);
      return Math.max(2, wid * Math.pow(Math.sin(Math.pow(q, 0.82) * PI), 0.86));
    }
    var cols = colorSet || [COL.deep, COL.body, COL.tone, COL.rim, COL.core];
    var layers = low
      ? [{ w: 1, c: cols[0], a: 0.96, s0: 0, s1: 1 }, { w: 0.66, c: cols[1], a: 0.98, s0: 0.04, s1: 0.94 }, { w: 0.32, c: cols[3], a: 0.95, s0: 0.24, s1: 0.82 }, { w: 0.13, c: cols[4], a: 0.99, s0: 0.38, s1: 0.68 }]
      : [{ w: 1, c: cols[0], a: 0.94, s0: 0, s1: 1 }, { w: 0.74, c: cols[1], a: 0.98, s0: 0.02, s1: 0.96 }, { w: 0.49, c: cols[2], a: 0.95, s0: 0.10, s1: 0.90 }, { w: 0.28, c: cols[3], a: 0.95, s0: 0.24, s1: 0.84 }, { w: 0.13, c: cols[4], a: 0.99, s0: 0.34, s1: 0.64 }];
    strokeLayers(ctx, fx, fy, 0, 1, wf, layers, alpha, null);
    if (white) {
      /* detached hot tip fleck keeps the head reading as flame instead of a solid bullet */
      strokeFn(ctx, fx, fy, 0.79, 0.95, function () { return Math.max(2, wid * 0.09); }, COL.core, alpha * 0.96, null);
    }
  }

  /* Multi-lobed fire crest with asym side lobes. Base at (x,y), main direction ang. */
  function flameCrest(ctx, x, y, ang, size, alpha, low, seed, whiteTip) {
    if (alpha <= 0.004 || size < 6) return;
    var h0 = hs(seed, 3), h1 = hs(seed, 4), h2 = hs(seed, 5);
    var specs = [
      { a: 0.00, l: 1.00, w: 0.34, b: (h0 - 0.5) * 0.20, ph: 0.0 },
      { a: -0.48 - 0.12 * h1, l: 0.78 + 0.10 * h2, w: 0.25, b: -0.18, ph: 1.7 },
      { a: 0.50 + 0.12 * h2, l: 0.70 + 0.12 * h0, w: 0.23, b: 0.18, ph: 3.2 },
      { a: -0.98 - 0.10 * h0, l: 0.47 + 0.10 * h1, w: 0.17, b: -0.24, ph: 4.4 },
      { a: 0.96 + 0.10 * h1, l: 0.44 + 0.10 * h2, w: 0.16, b: 0.24, ph: 5.8 }
    ];
    var n = low ? 3 : 5;
    for (var k = n - 1; k >= 1; k--) {
      var sp = specs[k];
      var sz = size * sp.l;
      lobeDraw(ctx, x, y, ang + sp.a, sz, size * sp.w, sp.b, alpha * (0.88 + 0.12 * hs(seed, 20 + k)), low, seed + k * 31, false, null);
    }
    var m = specs[0];
    lobeDraw(ctx, x, y, ang + m.a, size * m.l, size * m.w, m.b, alpha, low, seed + 5, !!whiteTip, null);
    /* central hot seed + tiny spark sash */
    pxCell(ctx, x + Math.cos(ang) * size * 0.30, y + Math.sin(ang) * size * 0.30, size * 0.11, size * 0.11, COL.core, alpha * 0.96);
    star4(ctx, x + Math.cos(ang) * size * 0.63 - Math.sin(ang) * size * 0.08,
      y + Math.sin(ang) * size * 0.63 + Math.cos(ang) * size * 0.08, Math.max(5, size * 0.16), alpha * 0.92);
    if (!low) {
      var f1 = size * 0.22, ca = Math.cos(ang), sa = Math.sin(ang);
      pxCell(ctx, x + ca * size * 0.92 + sa * size * 0.24, y + sa * size * 0.92 - ca * size * 0.24, 4, 2, COL.rim, alpha * 0.88);
      pxCell(ctx, x - sa * size * 0.50 + ca * size * 0.42, y + ca * size * 0.50 + sa * size * 0.42, 2, 4, COL.tone, alpha * 0.86);
      pxCell(ctx, x - ca * f1 - sa * size * 0.36, y - sa * f1 + ca * size * 0.36, 4, 2, COL.gold, alpha * 0.78);
    }
  }

  /* Pixel temple bell (道成寺钟), integer-snapped spans. s≈1 -> 60x54px. */
  function bellGlyph(ctx, x, y, s, alpha, low, hasFlame) {
    if (alpha <= 0.004 || s <= 0.12) return;
    s = Math.max(0.22, s);
    var rows = [
      [-15, 1], [-13, 2], [-11, 3], [-9, 5], [-7, 6], [-5, 7], [-3, 8], [-1, 9],
      [1, 9], [3, 10], [5, 11], [7, 13], [9, 14], [11, 15]
    ];
    var u = 2 * s, ox = snap(x), oy = snap(y), i, r, half, yy, x0, ww;
    for (i = 0; i < rows.length; i++) {
      r = rows[i]; yy = r[0]; half = r[1];
      x0 = ox - half * u; ww = half * 2 * u;
      if (r[0] === 11) { x0 = ox - (half - 1) * u; ww = (half - 1) * 2 * u; }
      pxCell(ctx, ox, oy + yy * u, ww, u * 1.08, COL.deep, alpha * 0.97);
    }
    /* body lit plane on one side, not a symmetric flat blob */
    for (i = 2; i < rows.length; i++) {
      r = rows[i]; yy = r[0]; half = r[1];
      if (yy === 11) continue;
      pxCell(ctx, ox - half * u * 0.34, oy + yy * u, half * u * 1.12, u, COL.body, alpha * 0.94);
      pxCell(ctx, ox - half * u * 0.64, oy + yy * u, Math.max(2, half * u * 0.22), u, COL.tone, alpha * 0.76);
    }
    /* rim, crown, gold bands, clapper */
    pxCell(ctx, ox, oy + 11 * u, 30 * u, u * 1.25, COL.rim, alpha * 0.96);
    pxCell(ctx, ox - 5 * u, oy + 11 * u, 16 * u, u * 0.62, COL.gold, alpha * 0.94);
    pxCell(ctx, ox, oy - 17 * u, 3 * u, 2.8 * u, COL.gold, alpha * 0.94);
    pxCell(ctx, ox, oy - 8 * u, 20 * u, u * 0.52, COL.gold, alpha * 0.86);
    pxCell(ctx, ox, oy + 5 * u, 25 * u, u * 0.52, COL.claret, alpha * 0.92);
    pxCell(ctx, ox, oy + 13.5 * u, 3 * u, 4 * u, COL.deep, alpha * 0.96);
    pxCell(ctx, ox, oy + 16.2 * u, 2.2 * u, 2 * u, COL.rim, alpha * 0.92);
    if (!low) {
      /* serpent-cloud 2px line winding across the face */
      for (i = 0; i < 7; i++) {
        var t = i / 6, wx = ox - 8 * u + t * 16 * u, wy = oy + (Math.sin(t * TAU + 0.7) * 3.6 + 1.2) * u;
        pxCell(ctx, wx, wy, 2, 2, COL.core, alpha * 0.92);
      }
      pxCell(ctx, ox - 6 * u, oy - 6 * u, 2.6 * u, 2.6 * u, COL.pale, alpha * 0.95);
      pxCell(ctx, ox + 3 * u, oy - 2 * u, 2 * u, 4 * u, COL.gold, alpha * 0.80);
    }
    if (hasFlame) {
      /* small flame tongue climbing the bell's right shoulder */
      lobeDraw(ctx, ox + 9 * u, oy - 4 * u, -PI * 0.62, 26 * u, 8 * u, 0.22, alpha * 0.92, low, 77, !low, null);
    }
  }

  /* Asymmetric ember scatter. coords are local (already translated, unrotated). */
  function emberField(ctx, u, dur, life, seed, low, count, cx, cy, spreadX, spreadY, rise, colorMode) {
    var n = low ? Math.min(2, count) : count;
    for (var i = 0; i < n; i++) {
      var ph = frac(u * dur * 0.9 + hs(seed, 70 + i));
      var a = life * (1 - ph * 0.55) * (0.78 + 0.22 * hs(seed, 90 + i));
      var bx = cx + (hs(seed, 100 + i) - 0.5) * spreadX;
      var by = cy + (hs(seed, 110 + i) - 0.5) * spreadY;
      var px = bx + Math.sin(ph * TAU + i * 1.3) * 3.2;
      var py = by - (rise + 8 * hs(seed, 120 + i)) * ph;
      var col = colorMode === 1 ? (i % 3 === 0 ? COL.gold : (i % 3 === 1 ? COL.rim : COL.tone))
        : (i % 3 === 0 ? COL.core : (i % 3 === 1 ? COL.rim : COL.tone));
      var sz = low ? 2 : (i % 4 === 0 ? 4 : 2);
      pxCell(ctx, px, py, sz, sz, col, a);
      if (!low && i % 5 === 0) pxCell(ctx, px - 2, py + 3, 2, 2, COL.body, a * 0.7);
    }
  }

  /* Scale/diamond fleck used along snake bodies. */
  function scaleFleck(ctx, x, y, col, alpha, vertical) {
    if (alpha <= 0.004) return;
    if (vertical) pxCell(ctx, x, y, 2, 4, col, alpha);
    else { pxCell(ctx, x - 2, y, 4, 2, col, alpha); }
  }

  /* ---------------------------------------------------------------- 1. flame ray / fire lineNP */
  function rayCore(ctx, fx, u, low, env, big) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x + y)) return;
    if (!isFinite(x2 + y2)) {
      var an0 = isFinite(+fx.angle) ? +fx.angle : 0, ln0 = isFinite(+fx.distance) ? +fx.distance : (big ? 360 : 260);
      x2 = x + Math.cos(an0) * ln0; y2 = y + Math.sin(an0) * ln0;
    }
    var dx = x2 - x, dy = y2 - y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 8) return;
    var ang = Math.atan2(dy, dx);
    var w = +fx.width; if (!(w > 0)) w = 7;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    big = !!big || w >= 60;

    var head0 = big ? 0.44 : 0.50;
    var headF = head0 + (1 - head0) * easeOut(clamp(u / (big ? 0.30 : 0.55), 0, 1));
    var tailF = (big ? 0.44 : 0.40) * smooth(0.18, 0.93, u);
    if (tailF > headF - 0.06) tailF = Math.max(0, headF - 0.06);
    var life = (1 - 0.72 * smooth(0.66, 1, u)) * endFade;
    if (life <= 0.004) return;
    var phase = TAU * 2.2 * dur * u * (0.92 + 0.16 * hs(id, 1)) + hs(id, 2) * TAU;

    var thick = big ? clamp(w * 0.105, 10, 21) : clamp(6 + w * 0.58, 8, 15);
    var spread = big ? w * 0.33 : clamp(6 + w * 0.9, 8, 22);
    var amp = big ? clamp(w * 0.070, 6, 16) : clamp(4 + w * 0.30, 4, 8);
    var crestSize = big ? clamp(w * 0.255, 30, 54) : clamp(18 + w * 0.9, 22, 34);
    var headX0 = len * headF, tailX0 = len * tailF;
    var maxHeadBase = len - crestSize - 2;
    var headX = Math.min(headX0, maxHeadBase);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      ctx.save();
      ctx.rotate(ang);

      /* tail fragments pulled back from the visible span (staggered, never a continuous bar) */
      var frN = low ? 1 : (big ? 5 : 2);
      for (var fi = 0; fi < frN; fi++) {
        var fq = (fi + 0.5) / frN;
        var fx0 = Math.max(0, tailX0 - (6 + 20 * fq) * (0.7 + 0.3 * easeOut(u)));
        var fy0 = (hs(id, 180 + fi) - 0.5) * spread * 0.75 + Math.sin(fq * PI) * (fi % 2 ? 4 : -4);
        var fl = 8 + 12 * hs(id, 190 + fi);
        pxLine(ctx, fx0, fy0, Math.min(tailX0, fx0 + fl), fy0 + (hs(id, 195 + fi) - 0.5) * 5, fi % 2 ? COL.rim : COL.tone, life * 0.82, 2);
        if (fi % 2 === 0) pxCell(ctx, fx0 - 2, fy0 - 2, 2, 2, COL.core, life * 0.90);
      }

      /* Main flame lanes. Unequal thickness/length, braided by phase; low keeps one main lane. */
      var lanes;
      if (big) {
        lanes = [
          { off: -spread, end: 0.78, thick: 0.46, crest: 0.58, amp: 0.95, ph: 0.4, base: -0.10 },
          { off: -spread * 0.30, end: 1.00, thick: 1.00, crest: 1.00, amp: 1.10, ph: 1.5, base: 0.0 },
          { off: spread * 0.32, end: 0.90, thick: 0.58, crest: 0.68, amp: 0.80, ph: 2.8, base: 0.04 },
          { off: spread * 0.80, end: 0.70, thick: 0.34, crest: 0.44, amp: 1.20, ph: 4.1, base: -0.06 }
        ];
        if (low) lanes = [lanes[1], lanes[2]];
      } else {
        lanes = [{ off: 0, end: 1, thick: 1, crest: 1, amp: 1, ph: 0.5, base: 0 }];
        if (!low) lanes.push({ off: spread * 0.52, end: 0.80, thick: 0.40, crest: 0.46, amp: 1.30, ph: 2.4, base: 0.0 });
      }

      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li];
        var primary = big ? li === 1 || (low && li === 0) : li === 0;
        var xEnd = primary ? len * headF : len * Math.min(headF, ln.end + 0.10 * smooth(0.2, 0.9, u));
        xEnd = Math.max(tailX0 + 12, xEnd);
        var xStart = tailX0 + (primary ? 0 : (1 - ln.end) * len * 0.25);
        if (xEnd <= xStart + 6) continue;
        var thickL = thick * ln.thick;
        var ampL = amp * ln.amp;
        var offL = ln.off;
        var phL = ln.ph + hs(id, 30 + li) * 0.7;
        var converge = big ? 0.42 : 0.20;
        var yAt = (function (offC, ampC, phC, conv, lane) {
          return function (t) {
            return offC * (1 - conv * smooth(0.72, 1, t)) +
              ampC * Math.sin(t * PI * (big ? 2.05 : 2.35) + phC - phase * 0.38) *
              (0.40 + 0.60 * Math.sin(t * PI * 0.86 + 0.10));
          };
        })(offL, ampL, phL, converge, ln);
        var xStartC = xStart, xEndC = xEnd;
        var xAt = function (t) { return xStartC + (xEndC - xStartC) * t; };
        var thickC = thickL, phC = phL;
        var wFn = function (t) {
          return 2 + (thickC - 2) * Math.pow(smooth(0.02, 0.90, t), 1.15) * (0.88 + 0.12 * Math.sin(t * 8 + phC));
        };
        var layers = low ? FIRE_LOW : FIRE_LAYERS;
        var bfn = brokenFn(id + li * 19, primary ? (low ? 1 : 2) : 2, primary ? 0.035 : 0.065);
        var tailBreak = function (t, q) {
          return bfn(t, q) && q < 0.62;
        };
        strokeLayers(ctx, xAt, yAt, 0, 1, wFn, layers, life * (primary ? 1 : 0.90), tailBreak);
        /* tail-most outer strip fully separate; inner layers start later */
        strokeFn(ctx, xAt, yAt, 0, 0.24, function () { return 2; }, li % 2 ? COL.rim : COL.tone, life * 0.78, function (t, q) { return (q > 0.28 && q < 0.46) || (q > 0.70 && q < 0.84); });

        /* scales along the back */
        if (!low) {
          var sn = big ? 10 : 4;
          for (var si = 0; si < sn; si++) {
            var st = 0.15 + 0.72 * ((si + 0.5) / sn);
            if (st > 0.82 && primary) continue;
            var sx = xAt(0.25 + st * 0.75), sy = yAt(0.25 + st * 0.75);
            var sc = (si % 3 === 0) ? COL.gold : (si % 2 ? COL.rim : COL.tone);
            scaleFleck(ctx, sx + 3, sy + (si % 2 ? thickL * 0.36 : -thickL * 0.36), sc, life * 0.80, si % 2 === 0);
          }
        }

        /* crest at this lane's end (not every small lane gets a full head) */
        if (primary || (!low && li < 2)) {
          var bx = Math.min(xEnd, maxHeadBase - (primary ? 0 : crestSize * 0.20));
          var by = yAt(1);
          var cs = crestSize * ln.crest;
          if (big && !primary) cs *= 0.78;
          bx = Math.min(bx, len - cs - 2);
          flameCrest(ctx, bx, by, 0, cs, life, low, (id ^ (0x51ed + li * 73)) & 0x7fffffff, true);
          if (primary || (!low && li === 1)) {
            star4(ctx, Math.min(len - 3, bx + cs * 0.88), by - cs * 0.06, clamp(cs * 0.16, 5, 9), life * 0.94);
          }
        }
      }

      /* wind slashes near the head: 3-5 long dashes, non-uniform, fading toward tail */
      var sl = low ? 1 : (big ? 5 : 3);
      for (var qi = 0; qi < sl; qi++) {
        var side = qi % 2 ? 1 : -1;
        var yy = side * (spread * (0.50 + 0.35 * hs(id, 210 + qi)));
        var x1 = Math.min(headX0, len - 8), L = (big ? 28 : 18) * (0.75 + 0.5 * hs(id, 220 + qi)) * (1 - 0.35 * u);
        var x0 = Math.max(tailX0, x1 - L);
        if (x1 > x0 + 4) {
          pxLine(ctx, x0, yy, x1, yy + side * 2, COL.deep, life * 0.80, 4);
          pxLine(ctx, x0 + 2, yy, x1, yy + side * 2, qi % 2 ? COL.rim : COL.tone, life * 0.86, 2);
        }
      }

      /* NP bell: hangs from the main head by a 2px chain, in the gap above the body */
      if (big) {
        var bs = clamp(w / 194, 0.48, 0.68);
        var bxp = clamp(headX - thick * 1.5, tailX0 + 26, len - 34);
        var byp = -spread * 0.88;
        pxLine(ctx, bxp, byp + 8 * bs, bxp, byp - 22 * bs, COL.gold, life * 0.80, 2);
        bellGlyph(ctx, bxp, byp - 28 * bs, bs, life * 0.94, low, !low);
      }

      ctx.restore(); /* rotate */

      /* world-up embers around the head half of the span */
      var em = low ? 2 : (big ? 14 : 8);
      for (var ei = 0; ei < em; ei++) {
        var t = tailF + (headF - tailF) * (0.25 + 0.75 * hs(id, 240 + ei));
        var lx = len * t, ly = (hs(id, 250 + ei) - 0.5) * spread * 1.9;
        var wx = lx * Math.cos(ang) - ly * Math.sin(ang);
        var wy = lx * Math.sin(ang) + ly * Math.cos(ang);
        var ph = frac(u * dur * 0.95 + hs(id, 260 + ei));
        var ecol = ei % 4 === 0 ? COL.core : (ei % 4 === 1 ? COL.rim : (ei % 4 === 2 ? COL.tone : COL.gold));
        pxCell(ctx, wx + Math.sin(ph * TAU + ei) * 3, wy - (10 + 12 * hs(id, 270 + ei)) * ph * (big ? 1.25 : 1),
          low ? 2 : (ei % 5 === 0 ? 4 : 2), low ? 2 : (ei % 5 === 0 ? 4 : 2), ecol, life * (1 - ph * 0.55) * 0.86);
      }
    } finally {
      ctx.restore();
    }
  }
  function fireRay(ctx, fx, u, low, state, env) { rayCore(ctx, fx, u, low, env, false); }
  function firePath(ctx, fx, u, low, state, env) { rayCore(ctx, fx, u, low, env, true); }

  /* ---------------------------------------------------------------- 2. flame / fire fan */
  function fireFan(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 10)) R = 150;
    var arc = +fx.arc; if (!(arc > 0.4)) arc = 2.5; arc = clamp(arc, 0.4, TAU);
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.68, 1, u)) * endFade;
    if (life <= 0.004) return;
    var big = R >= 190;
    var half = arc * 0.5;

    var headR = R * (0.54 + 0.35 * easeOut(clamp(u / 0.34, 0, 1)));
    if (headR > R * 0.87) headR = R * 0.87;
    var tailR = R * 0.27 * smooth(0.32, 0.94, u);
    var phase = TAU * 2.1 * dur * u * (0.9 + 0.2 * hs(id, 1)) + hs(id, 2) * TAU;
    var lanes;
    if (low) lanes = [{ th: 0.10, len: 0.98, sx: 0.56, rho: 1.0, dir: 0.42 }];
    else if (big) lanes = [
      { th: -0.60, len: 0.82, sx: 0.82, rho: 0.90, dir: 0.30 },
      { th: -0.16, len: 1.00, sx: 1.00, rho: 1.00, dir: 0.56 },
      { th: 0.30, len: 0.88, sx: 0.74, rho: 0.94, dir: 0.48 },
      { th: 0.62, len: 0.66, sx: 0.52, rho: 0.82, dir: 0.34 }
    ];
    else lanes = [
      { th: -0.55, len: 0.82, sx: 0.80, rho: 0.92, dir: 0.28 },
      { th: -0.02, len: 1.00, sx: 1.00, rho: 1.00, dir: 0.54 },
      { th: 0.50, len: 0.72, sx: 0.62, rho: 0.86, dir: 0.38 }
    ];

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li];
        var base = ang + ln.th * half + (hs(id, 10 + li) - 0.5) * 0.10;
        var endR = Math.max(tailR + 10, headR * ln.len + (low ? 0.04 : 0) * R);
        if (endR > R * 0.90) endR = R * 0.90;
        var startR = Math.max(4, tailR + R * 0.03 * (li % 2));
        var maxW = R * (big ? 0.070 : 0.078) * ln.sx;
        maxW = clamp(maxW, 6, 22);
        var wob = (0.045 + 0.035 * hs(id, 30 + li)) * (s > 0 ? 1 : -1);
        var phL = phase + li * 1.3 + hs(id, 33 + li) * 1.2;
        var thetaFn = (function (baseC, wobC, phC) {
          return function (t) { return baseC + wobC * Math.sin(t * PI * 1.55 + phC) * (1 - 0.34 * t); };
        })(base, wob, phL);
        var startC = startR, endC = endR;
        var rFn = (function (r0, r1, phC) {
          return function (t) { return lerp(r0, r1, t) * (1 + 0.018 * Math.sin(t * 9 + phC)); };
        })(startC, endC, phL);
        var xFn = function (t) { return Math.cos(thetaFn(t)) * rFn(t); };
        var yFn = function (t) { return Math.sin(thetaFn(t)) * rFn(t); };
        var maxWC = maxW;
        var wFn = function (t) {
          return 2 + (maxWC - 2) * Math.pow(smooth(0.04, 0.92, t), 1.25);
        };
        var b = brokenFn(id + li * 17, 2, li === 1 ? 0.045 : 0.07);
        var skip = function (t, q) { return q < 0.64 && b(t, q); };
        strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? FIRE_LOW : FIRE_LAYERS, life * (li === 1 ? 1 : 0.90), skip);
        /* isolated tail scales */
        if (!low) {
          for (var si = 0; si < 4; si++) {
            var q = 0.12 + si * 0.12;
            var sx = xFn(q), sy = yFn(q);
            pxCell(ctx, sx + Math.cos(thetaFn(q) + PI * 0.5) * (maxW * 0.6), sy + Math.sin(thetaFn(q) + PI * 0.5) * (maxW * 0.6),
              2, 4, si % 2 ? COL.gold : COL.rim, life * 0.76);
          }
        }
        /* head crest at endR, staying inside 0.96R */
        var he = thetaFn(1);
        var hbR = Math.min(endR - R * 0.035, R * 0.885);
        var hx = Math.cos(he) * hbR, hy = Math.sin(he) * hbR;
        var cs = R * (big ? 0.158 : 0.165) * ln.sx;
        cs = clamp(cs, 16, 58);
        cs = Math.min(cs, Math.max(10, R * 0.955 - Math.sqrt(hx * hx + hy * hy) - R * 0.02));
        flameCrest(ctx, hx, hy, he, cs, life * (li === 1 || low ? 1 : 0.92), low, (id ^ (0x2f11 + li * 113)) & 0x7fffffff, true);
        if (li === 1 || low) star4(ctx, Math.cos(he) * Math.min(R * 0.94, hbR + cs * 0.72), Math.sin(he) * Math.min(R * 0.94, hbR + cs * 0.72), clamp(cs * 0.16, 5, 9), life * 0.94);
        /* lead speck inside radius */
        if (!low) {
          for (var fl = 0; fl < 2; fl++) {
            var fa = he + (hs(id, 50 + li * 3 + fl) - 0.5) * 0.25;
            var fr = Math.min(R * 0.955, hbR + cs * (0.72 + 0.18 * fl));
            pxCell(ctx, Math.cos(fa) * fr, Math.sin(fa) * fr, 4, 2, fl ? COL.rim : COL.tone, life * 0.86);
          }
        }
      }

      /* 2–3 short claw-like wind strokes along the cone, not filling it */
      if (!low) {
        var wn = big ? 3 : 2;
        for (var wi = 0; wi < wn; wi++) {
          var wa = ang + (wi % 2 ? 1 : -1) * half * (0.50 + 0.28 * hs(id, 60 + wi)) + (hs(id, 63 + wi) - 0.5) * 0.20;
          var wr0 = R * (0.50 + 0.18 * hs(id, 65 + wi)), wr1 = Math.min(R * 0.94, wr0 + R * (0.16 + 0.12 * hs(id, 67 + wi)));
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, COL.deep, life * 0.78, 4);
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, wi % 2 ? COL.tone : COL.rim, life * 0.86, 2);
        }
      }

      /* NP breath: bell hangs from the leanest lane, at 0.6R on the opposite flank */
      if (big) {
        var ba = ang - half * 0.30;
        var br = R * 0.62;
        var bs = clamp(R / 420, 0.36, 0.62);
        pxLine(ctx, Math.cos(ba) * br, Math.sin(ba) * br, Math.cos(ba) * br, Math.sin(ba) * br - 24 * bs, COL.gold, life * 0.78, 2);
        bellGlyph(ctx, Math.cos(ba) * br, Math.sin(ba) * br - 30 * bs, bs, life * 0.92, low, !low);
      }

      /* embers rising (world-up, local unrotated) */
      var em = low ? 2 : (big ? 16 : 9);
      for (var ei = 0; ei < em; ei++) {
        var ea = ang + (hs(id, 80 + ei) - 0.5) * arc * 0.86;
        var er = R * (0.22 + 0.68 * hs(id, 90 + ei));
        var ph = frac(u * dur * 0.9 + hs(id, 100 + ei));
        var px = Math.cos(ea) * er + Math.sin(ph * TAU + ei) * 4;
        var py = Math.sin(ea) * er - (8 + 13 * hs(id, 110 + ei)) * ph;
        var col = ei % 4 === 0 ? COL.core : (ei % 4 === 1 ? COL.rim : (ei % 4 === 2 ? COL.gold : COL.tone));
        pxCell(ctx, px, py, low ? 2 : (ei % 5 === 0 ? 4 : 2), low ? 2 : (ei % 5 === 0 ? 4 : 2), col, life * (1 - ph * 0.5) * 0.86);
      }
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 3. flame / fire ring (asymmetric serpent crescent) */
  function fireBloom(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 8)) R = 66;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.70 * smooth(0.64, 1, u)) * endFade;
    if (life <= 0.004) return;

    var rr = R * (0.48 + 0.35 * easeOut(clamp(u / 0.38, 0, 1)));
    if (rr > R * 0.82) rr = R * 0.82;
    var phase = TAU * 2.2 * dur * u * (0.9 + 0.2 * hs(id, 1)) + hs(id, 2) * TAU;
    var big = R >= 100;
    var headA = -PI * (0.55 + 0.28 * hs(id, 3));
    var span = (low ? 2.3 : (big ? 3.7 : 3.1)) * (0.88 + 0.12 * easeOut(clamp(u / 0.5, 0, 1)));
    var tailCut = 0.45 * smooth(0.20, 0.96, u);
    var q0 = tailCut, q1 = 1.0;
    var thick = clamp(R * 0.115, 6, big ? 22 : 14);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* main asymmetric crescent: one sweep, heavy head, broken thin tail; radius climbs with q */
      var aTail = headA - s * span;
      var angFn = function (q) { return aTail + s * span * q; };
      var radFn = function (q) {
        var rq = rr * (0.86 + 0.14 * q) + Math.sin(q * PI * 2.2 + phase * 0.25) * (R * 0.012);
        return Math.min(R * 0.92, rq);
      };
      var xFn = function (q) { return Math.cos(angFn(q)) * radFn(q); };
      var yFn = function (q) { return Math.sin(angFn(q)) * radFn(q); };
      var thickC = thick;
      var wFn = function (q) {
        var uq = clamp((q - q0) / (q1 - q0), 0, 1);
        return 2 + (thickC - 2) * Math.pow(smooth(0.2, 0.96, uq), 1.6) * (0.90 + 0.10 * Math.sin(q * 13 + phase));
      };
      var bMain = brokenFn(id + 3, low ? 1 : 2, 0.045);
      var skipMain = function (t, k) { return k < 0.58 && bMain(t, k); };
      strokeLayers(ctx, xFn, yFn, q0, q1, wFn, low ? FIRE_LOW : FIRE_LAYERS, life, skipMain);
      strokeFn(ctx, xFn, yFn, q0, q0 + (q1 - q0) * 0.16, function () { return 2; }, COL.rim, life * 0.80, null);

      /* one detached auxiliary arc, different radius/length, no core, not a second ring */
      if (!low) {
        var a0 = headA - s * span * 0.82 + Math.PI * 0.22;
        var auxSpan = 0.72 + 0.22 * hs(id, 5);
        var auxR = rr * (0.67 + 0.05 * Math.sin(phase * 0.4));
        var axFn = function (q) { var a = a0 + s * auxSpan * q; return Math.cos(a) * auxR * (0.96 + 0.04 * q); };
        var ayFn = function (q) { var a = a0 + s * auxSpan * q; return Math.sin(a) * auxR * (0.96 + 0.04 * q); };
        strokeLayers(ctx, axFn, ayFn, 0, 1, function (q) { return 2 + 4 * q; }, [
          { w: 1, c: COL.deep, a: 0.82, s0: 0, s1: 1 },
          { w: 0.52, c: COL.body, a: 0.90, s0: 0.08, s1: 0.95 },
          { w: 0.24, c: COL.rim, a: 0.86, s0: 0.42, s1: 0.88 }
        ], life, brokenFn(id + 5, 2, 0.07));
      }

      /* head crest at headA where the crescent is thickest */
      var hAng = headA;
      var hRad = Math.min(R * 0.84, rr * 1.00);
      var hx = Math.cos(hAng) * hRad, hy = Math.sin(hAng) * hRad;
      var cs = clamp(R * (big ? 0.20 : 0.24), 16, 48);
      cs = Math.min(cs, Math.max(10, R * 0.945 - hRad - 2));
      flameCrest(ctx, hx, hy, hAng + s * 0.35, cs, life, low, (id ^ 0x2b71) & 0x7fffffff, true);
      star4(ctx, Math.cos(hAng) * Math.min(R * 0.94, hRad + cs * 0.55), Math.sin(hAng) * Math.min(R * 0.94, hRad + cs * 0.55), clamp(cs * 0.15, 5, 8), life * 0.95);

      /* 2–4 flame petals peeling off the outer arc, concentrated on the head side, unequal sizes */
      var pn = low ? 1 : (big ? 4 : 3);
      for (var pi = 0; pi < pn; pi++) {
        var pa = headA - s * (0.35 + 0.48 * pi + 0.12 * hs(id, 20 + pi));
        var pr = Math.min(R * 0.86, rr * (0.98 - 0.08 * pi));
        var psz = clamp(R * (0.11 + 0.06 * hs(id, 30 + pi)) * (low ? 0.8 : 1), 8, 26);
        psz = Math.min(psz, R * 0.95 - pr);
        if (psz > 4) lobeDraw(ctx, pr * Math.cos(pa), pr * Math.sin(pa), pa, psz, psz * 0.40, s * 0.16, life * 0.94, low, id + pi * 51, pi === 0, null);
      }

      /* centre: spiral flame knot + small bell; never solid floor or full rings */
      var knotR = rr * 0.24;
      var k0 = hs(id, 40) * TAU, turns = 1.15;
      var kx = function (q) { var a = k0 + q * TAU * turns; var r = lerp(2, knotR, q); return Math.cos(a) * r; };
      var ky = function (q) { var a = k0 + q * TAU * turns; var r = lerp(2, knotR, q); return Math.sin(a) * r; };
      strokeFn(ctx, kx, ky, 0, 1, function (q) { return 2 + 2 * q; }, COL.deep, life * 0.86, null);
      strokeFn(ctx, kx, ky, 0.25, 0.95, function (q) { return 2 + 2 * q; }, COL.tone, life * 0.90, brokenFn(id + 9, 2, 0.06));
      strokeFn(ctx, kx, ky, 0.58, 0.95, function () { return 2; }, COL.core, life * 0.92, null);
      var bs = clamp(R / 210, 0.30, big ? 0.68 : 0.42);
      if (!low) {
        pxLine(ctx, -rr * 0.06, -knotR * 0.15, -rr * 0.06, -knotR * 0.95, COL.gold, life * 0.80, 2);
        bellGlyph(ctx, -rr * 0.06, -knotR * 1.25, bs, life * 0.92, low, !low);
      } else {
        bellGlyph(ctx, 0, -knotR * 0.45, bs * 0.85, life * 0.92, true, false);
      }

      /* tail fragments & lantern scales drifting late, not a synchronous fade */
      if (!low) {
        var fn = big ? 5 : 3;
        for (var fi = 0; fi < fn; fi++) {
          var a = aTail + s * (span * 0.16 + fi * 0.22);
          var r = rr * (0.66 + 0.08 * fi) + (6 + 6 * u) * (fi % 2 ? 1 : -1);
          r = Math.max(R * 0.22, Math.min(R * 0.91, r));
          var tx = Math.cos(a) * r, ty = Math.sin(a) * r;
          var lateA = life * (0.62 + 0.38 * (1 - u));
          pxCell(ctx, tx, ty, fi % 2 ? 4 : 2, fi % 2 ? 2 : 4, fi % 3 === 0 ? COL.gold : (fi % 2 ? COL.rim : COL.tone), lateA);
          if (fi % 3 === 0) pxCell(ctx, tx + Math.cos(a) * 4, ty + Math.sin(a) * 4 - 2, 2, 2, COL.core, lateA * 0.9);
        }
      }
      emberField(ctx, u, dur, life, id, low, big ? 10 : 7, 0, 0, R * 1.2, R * 0.85, R * 0.6, 0);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 4. bell field (道成寺钟) */
  function ellipseArc(ctx, cx, cy, rx, ry, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || a1 <= a0) return;
    var n = Math.max(3, Math.min(220, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 2)));
    setA(ctx, alpha); ctx.fillStyle = color;
    var t = Math.max(2, Math.round((th || 2) / 2) * 2);
    for (var i = 0; i <= n; i++) {
      var a = lerp(a0, a1, i / n);
      ctx.fillRect(snap(cx + Math.cos(a) * rx) - t * 0.5, snap(cy + Math.sin(a) * ry) - t * 0.5, t, t);
    }
  }
  function ofuda(ctx, x, y, s, alpha, tilt) {
    if (alpha <= 0.004) return;
    var w = Math.max(4, 6 * s), h = Math.max(8, 14 * s);
    var ox = snap(x), oy = snap(y);
    pxCell(ctx, ox, oy, w, h, COL.pale, alpha * 0.92);
    pxCell(ctx, ox - w * 0.28, oy, 2, h * 0.82, COL.rim, alpha * 0.80);
    pxCell(ctx, ox + w * 0.12, oy - h * 0.10, Math.max(2, w * 0.22), h * 0.58, COL.body, alpha * 0.86);
    pxCell(ctx, ox + (tilt || 0) * 3, oy + h * 0.30, Math.max(2, w * 0.42), 2, COL.gold, alpha * 0.9);
  }
  function bellArea(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 14)) R = 99;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var intro = 0.70 + 0.30 * smooth(0, 0.08, u);
    var life = intro * endFade;
    if (life <= 0.004) return;
    var phase = TAU * u * dur / 0.55 + hs(id, 3) * TAU;
    var swing = Math.sin(TAU * u * dur / 1.25 + hs(id, 12) * TAU);
    var bob = 2 + 2 * Math.abs(Math.sin(phase * 0.5));

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* asymmetric broken ground ellipse (no full ring, no warning dashes) */
      var rx = R * 0.88, ry = R * 0.52;
      ellipseArc(ctx, 0, R * 0.08, rx + 2, ry + 2, 0.10, 1.10, COL.deep, 0.90 * life, 6);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 0.14, 0.62, COL.body, 0.92 * life, 4);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 0.44, 0.72, COL.gold, 0.86 * life, 2);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 0.80, 1.03, COL.tone, 0.84 * life, 2);
      ellipseArc(ctx, -R * 0.05, R * 0.03, rx * 0.72, ry * 0.72, -2.62, -2.12, COL.claret, 0.76 * life, 4);
      ellipseArc(ctx, -R * 0.05, R * 0.03, rx * 0.72, ry * 0.72, -2.50, -2.26, COL.rim, 0.82 * life, 2);
      /* separated front ticks (scale-like, not dashed warning) */
      for (var ti = 0; ti < 5; ti++) {
        var ta = 0.20 + ti * 0.20;
        pxCell(ctx, Math.cos(ta) * rx, R * 0.08 + Math.sin(ta) * ry, 2, 4, ti % 2 ? COL.rim : COL.gold, life * 0.78);
      }

      /* three unequal sound crescents radiating from the bell; radii/centers differ */
      var wn = low ? 1 : 3;
      for (var wi = 0; wi < wn; wi++) {
        var wr = R * (0.40 + 0.20 * wi + 0.035 * (1 - frac(u * 1.4 + wi * 0.3)));
        if (wr > R * 0.96) wr = R * 0.96;
        var cwx = Math.sin(hs(id, 20 + wi) * 2.1 - 1) * R * 0.035;
        var cwy = -R * 0.05 + Math.cos(hs(id, 23 + wi) * 2.0) * R * 0.025;
        var wa0 = wi % 2 ? -PI * 0.96 : -PI * 0.40;
        var wspan = 1.10 - wi * 0.22;
        var wa = (1 - 0.40 * wi) * life * (low ? 0.78 : 0.72);
        ellipseArc(ctx, cwx, cwy, wr, wr * 0.82, wa0 + 0.10 * Math.sin(phase + wi), wa0 + wspan, COL.deep, wa * 0.82, 4);
        ellipseArc(ctx, cwx, cwy, wr, wr * 0.82, wa0 + 0.10 * Math.sin(phase + wi), wa0 + wspan, wi === 0 ? COL.rim : COL.gold, wa, 2);
        if (!low && wi === 0) ellipseArc(ctx, cwx, cwy, wr, wr * 0.82, wa0 + 0.72, wa0 + 0.98, COL.core, wa * 1.12, 2);
      }

      /* main temple bell, hanging/swaying; no flat disc floor */
      var scl = clamp(R / 99, 0.50, 1.42);
      var bellY = -R * 0.12 - bob * 0.4;
      var bellX = swing * R * 0.025;
      pxLine(ctx, bellX, bellY - 42 * scl, bellX + swing * 3, bellY - 18 * scl, COL.gold, life * 0.80, 2);
      bellGlyph(ctx, bellX, bellY, scl, life, low, false);

      /* serpent-fire ribbon curling from the lower-left foot up across the bell's shoulder */
      var sxFn = function (q) {
        var a = lerp(PI * 0.82, -PI * 0.22, q) + 0.22 * Math.sin(q * PI * 1.5 + phase * 0.25);
        var r = lerp(R * 0.58, R * 0.42, q);
        return Math.cos(a) * r + bellX * 0.35;
      };
      var syFn = function (q) {
        var a = lerp(PI * 0.82, -PI * 0.22, q) + 0.22 * Math.sin(q * PI * 1.5 + phase * 0.25);
        var r = lerp(R * 0.58, R * 0.42, q);
        return Math.sin(a) * r * 0.72 + R * 0.12;
      };
      strokeLayers(ctx, sxFn, syFn, 0, 1, function (q) { return 2 + 7 * Math.pow(q, 1.5); },
        low ? FIRE_LOW : FIRE_LAYERS, life * 0.94, brokenFn(id + 13, 2, 0.055));
      /* its head next to the upper-right shoulder */
      var hx = sxFn(1) + Math.cos(-0.7) * 4, hy = syFn(1) - R * 0.035;
      flameCrest(ctx, hx, hy, -PI * 0.56 + 0.25 * swing, clamp(R * 0.15, 12, 26), life * 0.94, low, (id ^ 0x2b71) & 0x7fffffff, true);

      /* smaller asymmetric bells riding the ellipse (2 normal / 1 low) */
      var bells = low ? [0.88] : [0.96, 2.34];
      for (var bi = 0; bi < bells.length; bi++) {
        var ba = bells[bi];
        var bx = Math.cos(ba) * rx * 0.88, by = R * 0.08 + Math.sin(ba) * ry * 0.86;
        var bs = clamp(R / 330 + bi * 0.05, 0.30, 0.46);
        bellGlyph(ctx, bx, by - 12 * bs, bs, life * (0.80 - bi * 0.08), low, false);
        pxLine(ctx, bx, by, bx, by - 12 * bs, COL.rim, life * 0.72, 2);
      }

      /* paper talismans floating up (2-3 normal, 1 low), clipped visually inside R */
      var on = low ? 1 : 3;
      for (var oi = 0; oi < on; oi++) {
        var oa = -PI * 0.5 + (oi - 1) * 0.55 + (hs(id, 40 + oi) - 0.5) * 0.34;
        var orad = R * (0.48 + 0.14 * hs(id, 44 + oi));
        var op = frac(u * dur * 0.65 + hs(id, 48 + oi));
        var ox = Math.cos(oa) * orad + Math.sin(op * TAU + oi) * 3;
        var oy = Math.sin(oa) * orad * 0.72 - R * 0.10 - (10 + 10 * hs(id, 52 + oi)) * op;
        ofuda(ctx, ox, Math.max(-R * 0.94, oy), clamp(R / 260, 0.65, 1.0), life * (0.82 - 0.22 * op), swing);
      }

      /* centre impact star */
      star4(ctx, 0, -R * 0.18, clamp(R * 0.055, 5, 9), life * 0.94);
      emberField(ctx, u, dur, life, id, low, 12, 0, 0, R * 1.6, R * 1.1, R * 0.7, 0);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- routes */
  function reg(def) {
    if (def.draw) {
      var inner = def.draw;
      def.draw = function (ctx, fx, u, low, state, env) {
        inner(ctx, fx, u, low, state, env);
        if (A.fire && typeof A.fire.draw === 'function') A.fire.draw(ctx, fx, u, low, state, env);
        return true;
      };
    }
    A.register(def);
  }

  reg({
    id: 'kiyohime.flame.ray', ownerDef: 'kiyohime', kinds: ['flame'], shapes: ['line'],
    match: { widthMax: 12 }, tier: 'basic', priority: 140,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: fireRay
  });
  reg({
    id: 'kiyohime.flame.ring', ownerDef: 'kiyohime', kinds: ['flame'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: fireBloom
  });
  reg({
    id: 'kiyohime.flame.fan', ownerDef: 'kiyohime', kinds: ['flame'], shapes: ['fan'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: true, suppressSwing: false, draw: fireFan
  });
  reg({
    id: 'kiyohime.fire.lineNp', ownerDef: 'kiyohime', kinds: ['fire'], shapes: ['line'],
    match: { widthMin: 190 }, tier: 'np', priority: 160,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: firePath
  });
  reg({
    id: 'kiyohime.fire.fanBreath', ownerDef: 'kiyohime', kinds: ['fire'], shapes: ['fan'],
    match: {}, tier: 'np', priority: 150,
    replaceStock: true, suppressGlow: true, suppressSwing: false, draw: fireFan
  });
  reg({
    id: 'kiyohime.fire.ring', ownerDef: 'kiyohime', kinds: ['fire'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: fireBloom
  });
  reg({
    id: 'kiyohime.bell.area', ownerDef: 'kiyohime', kinds: ['bell'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 100,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: bellArea
  });

  NS.kiyohime = {
    COL: COL, fireRay: fireRay, firePath: firePath, fireBloom: fireBloom,
    fireFan: fireFan, bellArea: bellArea, bellGlyph: bellGlyph, flameCrest: flameCrest
  };
})(typeof window !== 'undefined' ? window : globalThis);
