/* AllFX hero module — 清姬 / kiyohime (V4 FGO NP five-beat rebuild 2026-12-18)
 * 母题：蛇行追火 + 道成寺钟 + 火焰龙首（FGO 宝具「转身火生三昧 / Tenshin Kasho Zanmai」）。
 * 宝具五段式（纯渲染；主 fx = fire line width>=190, 0.25s；后续 m.breath 的 251 火扇约 1.25s 延续）：
 *   起手 fire.lineNp u 0-0.16 → 原点火之印/道成寺钟虚影/收束火舌；
 *   释放 u 0.06-0.36 → 屏幕中心受限白/金闪 + 原点白热爆点 + 冲击环；
 *   主体 u 0.14-0.78 → 粗蛇脊 + 4 条编织火 lane + 背鳍/金鳞/腹线 + 火焰龙首（角/颌/獠牙/须/舌火）+ 悬链铜钟；
 *   环境 u 0.55-0.95 → 沿线焦痕/余烬（世界向上）；
 *   余韵 u 0.72-1 → 蛇身碎成烟/余烬；随后 251 火扇 NP 档由龙头/龙尾火带/巨钟/铭牌承接并淡出。
 * NP 时间锚：队员 m.npAt（heroes.js release 写入）；火扇 elapsed = fx.start + u*dur - m.npAt。
 * 铭牌与全队同一套：1024 空间顶部居中固定 y，Georgia 英文名 + 微软雅黑副标（与 artoria/alter 同版 drawNpPlate）。
 * 纯渲染：只读 fx；确定性 hash(actionId,i)；无 Math.random/Date/performance.now；save/restore 成对。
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

  /* ================================================================
   * NP KIT — 转身火生三昧 / Tenshin Kasho Zanmai (five-beat, pure render)
   *   起手    fire.lineNp u 0.00-0.16: 火之印 + 道成寺钟虚影 + 收束火舌（原点）
   *   释放    fire.lineNp u 0.06-0.36: 屏幕中心受限白/金闪 + 原点白热爆点/冲击环
   *   主体    fire.lineNp u 0.14-0.78: 粗蛇脊（最粗主 lane）+ 4 条编织火 lane + 背鳍/金鳞/腹线
   *           + 火焰龙首（角/上下颌/獠牙/须/舌火）+ 悬链道成寺钟；
   *           随后 m.breath 的 6 次 251 火扇（每 0.24s 一次，合计约 1.48s）由 fireFan NP 档承接：
   *           主 lane 换火焰龙首 + 龙尾火带 + 巨钟 + 铭牌，持续铺满余韵窗口
   *   环境    fire.lineNp u 0.55-0.95: 沿线焦痕/余烬（世界向上，不写 state）；火扇沿途余烬
   *   余韵    fire.lineNp u 0.72-1.00: 蛇身碎成烟/余烬；火扇 NP 档在 elapsed 0.94-1.30s 淡出铭牌，
   *           之后交给 AllFXAfterglow
   *   NP 时间锚 = 队员 m.npAt（heroes.js: release 时写入的唯一绝对时刻）；火扇按 fx.start - npAt 取 elapsed。
   *   铭牌与全队同一套：1024 空间顶部居中固定 y，Georgia 英文名 + 微软雅黑副标。
   * ================================================================ */
  var NP_SPEC = {
    en: 'TENSHIN KASHO ZANMAI', sub: '转身火生三昧  ·  KIYOHIME',
    gold: '#ffb347', pale: '#fff2c8', name: 'kiyohime', np: 'Tenshin Kasho Zanmai'
  };
  var DRAGON_FIRE = { deep: COL.deep, body: COL.body, tone: COL.tone, rim: COL.rim, core: COL.core, eye: COL.pale };

  /* Small pixel disc with 2px rows, used only for the NP white-hot cores. */
  function pixelDisc(ctx, cx, cy, r, color, alpha, seed) {
    if (alpha <= 0.004 || r < 2) return;
    for (var yy = -r + 1; yy <= r - 1; yy += 2) {
      var half = Math.sqrt(Math.max(0, r * r - yy * yy));
      var x0 = snap(cx - half), x1 = snap(cx + half);
      for (var xx = x0; xx < x1; xx += 2) {
        if (seed != null && Math.abs(xx - cx) > half * 0.72 && hs(seed, Math.round(xx + yy * 31)) < 0.18) continue;
        ctx.fillStyle = color; setA(ctx, alpha);
        ctx.fillRect(xx, snap(cy + yy), 2, 2);
      }
    }
  }

  function fillDiamond(ctx, x, y, rx, ry, color, alpha) {
    if (alpha <= 0.004 || rx <= 0.2) return;
    ctx.beginPath();
    ctx.moveTo(snap(x), snap(y - ry));
    ctx.lineTo(snap(x + rx), snap(y));
    ctx.lineTo(snap(x), snap(y + ry));
    ctx.lineTo(snap(x - rx), snap(y));
    ctx.closePath();
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fill();
  }
  function plateText(ctx, text, cx, y, spacing) {
    var chars = String(text).split(''), i, ws = [], total = 0, w;
    for (i = 0; i < chars.length; i++) {
      w = (ctx.measureText ? ctx.measureText(chars[i]).width : 10);
      ws.push(w); total += w + (i ? spacing : 0);
    }
    var x = cx - total / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (i = 0; i < chars.length; i++) { ctx.fillText(chars[i], x, y); x += ws[i] + spacing; }
  }
  function drawNpPlate(ctx, spec, alpha, low) {
    if (!ctx || alpha <= 0.004 || typeof ctx.fillText !== 'function') return;
    var cw = (ctx.canvas && +ctx.canvas.width) || 1024, ch = (ctx.canvas && +ctx.canvas.height) || 576;
    var w = Math.min(456, cw - 72), h = 64, x = Math.round((cw - w) / 2), y = Math.round(ch * 0.085);
    var cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    if (ctx.setLineDash) ctx.setLineDash([]);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = 'rgba(10, 9, 10, 0.84)';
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
    fillDiamond(ctx, x + 32, cy, 11, 11, spec.gold, 0.95);
    fillDiamond(ctx, x + 32, cy, 5.5, 12, spec.pale, 0.95);
    fillDiamond(ctx, x + 32, cy, 2.5, 5, '#ffffff', 1);
    fillDiamond(ctx, x + w - 32, cy, 7, 7, spec.gold, 0.82);
    fillDiamond(ctx, x + w - 32, cy, 2.5, 2.5, '#ffffff', 0.95);
    ctx.fillStyle = spec.pale; ctx.globalAlpha = alpha;
    ctx.font = '700 ' + (String(spec.en).length > 13 ? 20 : 24) + 'px Georgia, "Times New Roman", serif';
    plateText(ctx, spec.en, cx, y + 25, 3.0);
    ctx.fillStyle = spec.gold;
    ctx.font = '600 12px "Microsoft YaHei", "Yu Gothic", "Noto Sans SC", sans-serif';
    plateText(ctx, spec.sub, cx, y + 46, 1.1);
    fillDiamond(ctx, cx, y + 2, 4, 4, spec.gold, 0.96);
    fillDiamond(ctx, cx, y + h - 2, 3, 3, spec.gold, 0.90);
    ctx.restore();
  }

  /* Bounded screen-centre release flash (canvas space): tapered 2px lens bars + small hot core.
   * No solid block; low tier keeps the same silhouette at ~60% intensity. */
  function centerFlash(ctx, alpha, k, low, spec) {
    if (alpha <= 0.004) return;
    var cw = (ctx.canvas && +ctx.canvas.width) || 1024, ch = (ctx.canvas && +ctx.canvas.height) || 576;
    var cx = cw * 0.5, cy = ch * 0.5;
    k = clamp(k == null ? 0.6 : k, 0, 1);
    var A = clamp(alpha, 0, 1) * (low ? 0.62 : 1);
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    var g = spec.gold || '#fff', p = spec.pale || '#fff';
    function bar(w, h, col, a) {
      w = Math.round(w / 2) * 2; h = Math.max(2, Math.round(h / 2) * 2);
      if (w <= 0 || a <= 0.004) return;
      ctx.fillStyle = col; ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillRect(snap(cx - w * 0.5), snap(cy - h * 0.5), w, h);
    }
    /* horizontal lens: three centred bars, longest <= 84% width */
    var bw = Math.min(cw * 0.84, cw * (0.30 + 0.50 * k));
    bar(bw, 4, g, A * 0.30);
    bar(bw * 0.56, 6, p, A * 0.38);
    bar(bw * 0.24, 8, '#ffffff', A * 0.48);
    /* vertical counter band: short, <= 30% height */
    var bh = Math.min(ch * 0.30, ch * (0.10 + 0.18 * k));
    bar(4, bh, p, A * 0.26);
    bar(6, bh * 0.46, '#ffffff', A * 0.36);
    /* hot core: nested small cells, not a white slab */
    var W = (low ? 30 : 48) + 20 * k, H = (low ? 18 : 26) + 14 * k;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = clamp(A * 0.46, 0, 1);
    ctx.fillRect(snap(cx - W * 0.5), snap(cy - H * 0.5), Math.round(W / 2) * 2, Math.round(H / 2) * 2);
    ctx.globalAlpha = clamp(A * 0.62, 0, 1);
    ctx.fillRect(snap(cx - W * 0.28), snap(cy - H * 0.28), Math.round(W * 0.56 / 2) * 2, Math.round(H * 0.56 / 2) * 2);
    /* thin diagonal streaks (normal only) */
    if (!low) {
      var dx = cw * (0.045 + 0.030 * k), dy = ch * 0.030;
      var n = Math.max(3, Math.ceil(Math.max(dx, dy) / 2));
      ctx.fillStyle = p; ctx.globalAlpha = clamp(A * 0.24, 0, 1);
      for (var s = 1; s <= n; s++) {
        var q = s / n;
        ctx.fillRect(snap(cx + dx * q), snap(cy + dy * q), 2, 2);
        ctx.fillRect(snap(cx - dx * q), snap(cy - dy * q), 2, 2);
      }
    }
    ctx.restore();
  }

  /* NP time anchor: m.npAt is written only by heroes.js release(); fans follow the cast within 1.6s. */
  function npAnchor(state, fx) {
    if (!state || !state.party || !fx || !isFinite(+fx.start)) return -1;
    for (var i = 0; i < state.party.length; i++) {
      var m = state.party[i];
      if (!m || m.defId !== 'kiyohime') continue;
      var t0 = +m.npAt;
      if (!isFinite(t0)) continue;
      var gap = (+fx.start) - t0;
      if (gap >= -0.06 && gap <= 1.60) return t0;
    }
    return -1;
  }

  /* Fire dragon head, local +x = forward. s is the head scale (~0.85s long). */
  function dragonHead(ctx, x, y, ang, s, alpha, low, seed, pal, open) {
    if (alpha <= 0.004 || s < 8) return;
    var P = pal || DRAGON_FIRE;
    open = clamp(open == null ? 0.5 : open, 0, 1);
    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.rotate(ang);
      function C(px, py, w, h, col, a) { pxCell(ctx, px * s, py * s, Math.max(2, w * s), Math.max(2, h * s), col, alpha * a); }
      /* horns sweeping back */
      pxLine(ctx, 0.06 * s, -0.20 * s, -0.42 * s, -0.58 * s, P.deep, alpha * 0.96, Math.max(2, s * 0.07));
      pxLine(ctx, 0.06 * s, -0.20 * s, -0.42 * s, -0.58 * s, P.rim, alpha * 0.86, 2);
      pxLine(ctx, -0.04 * s, -0.16 * s, -0.40 * s, -0.34 * s, P.deep, alpha * 0.95, Math.max(2, s * 0.055));
      pxLine(ctx, -0.04 * s, -0.16 * s, -0.40 * s, -0.34 * s, P.tone, alpha * 0.86, 2);
      /* flame mane on the back of the skull */
      lobeDraw(ctx, -0.20 * s, -0.10 * s, -0.85, s * 0.55, s * 0.22, -0.30, alpha * 0.90, low, seed + 31, false, null);
      lobeDraw(ctx, -0.28 * s, 0.02 * s, -2.55, s * 0.44, s * 0.20, 0.30, alpha * 0.86, low, seed + 37, false, null);
      /* neck */
      pxLine(ctx, -0.44 * s, 0.06 * s, -0.04 * s, 0.02 * s, P.deep, alpha * 0.95, Math.max(4, s * 0.22));
      pxLine(ctx, -0.42 * s, 0.04 * s, -0.04 * s, 0.0 * s, P.body, alpha * 0.92, Math.max(2, s * 0.13));
      /* skull */
      C(-0.02, -0.06, 0.46, 0.28, P.deep, 0.97);
      C(-0.02, -0.07, 0.40, 0.20, P.body, 0.95);
      C(-0.06, -0.12, 0.36, 0.08, P.tone, 0.95);
      C(-0.02, -0.155, 0.30, 0.035, P.rim, 0.92);
      C(-0.10, 0.005, 0.26, 0.028, P.tone, 0.62);
      /* upper snout */
      C(0.32, -0.03, 0.30, 0.14, P.deep, 0.97);
      C(0.32, -0.04, 0.26, 0.09, P.body, 0.95);
      C(0.48, -0.035, 0.12, 0.05, P.tone, 0.95);
      C(0.56, -0.035, 0.04, 0.03, P.rim, 0.90);
      /* eye socket + hot eye + brow slash */
      C(0.24, -0.10, 0.09, 0.07, P.deep, 0.98);
      C(0.24, -0.10, 0.055, 0.04, P.eye || '#fff4d0', 0.98);
      C(0.255, -0.098, 0.022, 0.022, P.core, 1);
      pxLine(ctx, 0.30 * s, -0.16 * s, 0.14 * s, -0.13 * s, P.rim, alpha * 0.90, 2);
      /* upper fangs */
      C(0.40, 0.05, 0.035, 0.085, P.core, 0.96);
      C(0.48, 0.05, 0.03, 0.07, P.core, 0.94);
      C(0.55, 0.045, 0.026, 0.055, P.core, 0.92);
      /* lower jaw (opens around hinge x=0.05,y=0.07) */
      ctx.save();
      ctx.translate(0.05 * s, 0.07 * s);
      ctx.rotate(0.10 + 0.22 * open);
      ctx.translate(-0.05 * s, -0.07 * s);
      pxLine(ctx, 0.02 * s, 0.16 * s, 0.52 * s, 0.13 * s, P.deep, alpha * 0.96, Math.max(4, s * 0.13));
      pxLine(ctx, 0.04 * s, 0.155 * s, 0.50 * s, 0.13 * s, P.body, alpha * 0.94, Math.max(2, s * 0.075));
      pxLine(ctx, 0.10 * s, 0.20 * s, 0.36 * s, 0.185 * s, P.tone, alpha * 0.90, 2);
      C(0.36, 0.105, 0.035, 0.08, P.core, 0.95);
      C(0.46, 0.10, 0.03, 0.07, P.core, 0.93);
      if (!low) lobeDraw(ctx, 0.28 * s, 0.10 * s, 0.10, 0.30 * s, 0.11 * s, 0.25, alpha * 0.85, low, seed + 51, true, null);
      ctx.restore();
      /* whiskers */
      if (!low) {
        strokeFn(ctx, function (q) { return (0.56 + 0.34 * q) * s + Math.sin(q * PI * 1.2) * 0.06 * s; },
          function (q) { return (-0.02 - 0.36 * Math.sin(q * PI * 0.9)) * s; }, 0, 1, function () { return 2; }, P.rim, alpha * 0.86, null);
        strokeFn(ctx, function (q) { return (0.52 + 0.36 * q) * s; },
          function (q) { return (0.05 + 0.34 * Math.sin(q * PI * 0.9)) * s; }, 0, 1, function () { return 2; }, P.tone, alpha * 0.80, null);
      }
      /* cheek fin spikes */
      if (!low) {
        pxLine(ctx, 0.02 * s, 0.09 * s, -0.20 * s, 0.30 * s, P.deep, alpha * 0.95, Math.max(2, s * 0.06));
        pxLine(ctx, 0.02 * s, 0.09 * s, -0.20 * s, 0.30 * s, P.tone, alpha * 0.86, 2);
        pxLine(ctx, -0.10 * s, 0.02 * s, -0.32 * s, 0.14 * s, P.deep, alpha * 0.92, Math.max(2, s * 0.05));
      }
    } finally {
      ctx.restore();
    }
  }

  /* NP fan spine: one serpent-of-flame ribbon curling inside the cone's throat (no ring wall). */
  function npFanSpine(ctx, ang, half, R, phase, life, low, seed, grow) {
    grow = clamp(grow == null ? 1 : grow, 0, 1);
    var qEnd = 0.24 + 0.76 * grow;
    var a0 = ang - half * 0.82, a1 = ang + half * 0.82;
    var xF = function (q) { var a = lerp(a0, a1, q); var rr = R * (0.26 + 0.15 * Math.sin(q * PI * 1.85 + 0.5) + 0.05 * Math.sin(q * PI * 3.1 + phase * 0.3)); return Math.cos(a) * rr; };
    var yF = function (q) { var a = lerp(a0, a1, q); var rr = R * (0.26 + 0.15 * Math.sin(q * PI * 1.85 + 0.5) + 0.05 * Math.sin(q * PI * 3.1 + phase * 0.3)); return Math.sin(a) * rr; };
    var brk = brokenFn(seed + 41, 2, 0.06);
    strokeLayers(ctx, xF, yF, 0, qEnd, function (q) { return 2 + (low ? 7 : 13) * Math.pow(smooth(0.05, 0.90, q), 1.2); },
      low ? FIRE_LOW : FIRE_LAYERS, life * 0.90, function (t, q) { return q < 0.52 && brk(t, q); });
    /* 2px white-hot edge along the front half of the growing spine (normal only) */
    if (!low) strokeFn(ctx, xF, yF, qEnd * 0.58, qEnd, function () { return 2; }, COL.pale, life * 0.72,
      function (t, q) { return q > 0.30 && q < 0.42; });
    var hx = xF(qEnd), hy = yF(qEnd);
    flameCrest(ctx, hx, hy, ang + half * 0.55, clamp(R * 0.085, 16, 30) * (0.58 + 0.42 * grow), life * 0.92, low, (seed + 47) & 0x7fffffff, true);
    pxCell(ctx, hx + Math.cos(ang + half * 0.55) * 10, hy + Math.sin(ang + half * 0.55) * 10, 4, 2, COL.core, life * 0.84);
  }

  /* ================================================================
   * NP fire line (fire.lineNp, w>=190, 0.25s): five beats mapped on u.
   * ================================================================ */
  function fireNpLine(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x + y)) return;
    if (!isFinite(x2 + y2)) {
      var an0 = isFinite(+fx.angle) ? +fx.angle : 0, ln0 = isFinite(+fx.distance) ? +fx.distance : 360;
      x2 = x + Math.cos(an0) * ln0; y2 = y + Math.sin(an0) * ln0;
    }
    var dx = x2 - x, dy = y2 - y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 10) return;
    var ang = Math.atan2(dy, dx), w = +fx.width; if (!(w > 0)) w = 194;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.72, 1, u)) * endFade;
    if (life <= 0.004) return;
    var elapsed = u * dur;

    var spread = clamp(w * 0.34, 30, 68);
    var amp = clamp(w * 0.075, 7, 16);
    var head0 = 0.10, headF = head0 + (1 - head0) * easeOut(clamp((u - 0.08) / 0.30, 0, 1));
    if (headF > 1) headF = 1;
    var tailF = 0.04 + 0.30 * smooth(0.20, 0.95, u);
    if (tailF > headF - 0.08) tailF = Math.max(0, headF - 0.08);
    var phase = TAU * 2.4 * dur * u * (0.92 + 0.16 * hs(id, 1)) + hs(id, 2) * TAU;

    /* bounded screen-centre release flash (peak ~u 0.12) */
    var fl = (1 - smooth(0.05, 0.42, u)) * smooth(0.0, 0.06, u + 0.02);
    if (fl > 0.004) centerFlash(ctx, fl, easeOut(clamp((u - 0.04) / 0.3, 0, 1)), low, NP_SPEC);

    var headS = clamp(w * 0.56, 84, 114);
    var headX0 = len * headF;
    var headX = Math.min(Math.max(tailF * len + 20, headX0), len - headS * 0.62 - 2);
    var thickMain = clamp(w * 0.26, 28, 56);
    var primHeadY = 0, primEndX = tailF * len;

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      ctx.save();
      ctx.rotate(ang);

      /* tail fragments pulled back from the visible span */
      var frN = low ? 1 : (len > 260 ? 5 : 3);
      for (var fi = 0; fi < frN; fi++) {
        var fq = (fi + 0.5) / frN;
        var fx0 = Math.max(0, tailF * len - (6 + 20 * fq) * (0.7 + 0.3 * easeOut(u)));
        var fy0 = (hs(id, 180 + fi) - 0.5) * spread * 0.75 + Math.sin(fq * PI) * (fi % 2 ? 4 : -4);
        var fl2 = 8 + 12 * hs(id, 190 + fi);
        pxLine(ctx, fx0, fy0, Math.min(tailF * len, fx0 + fl2), fy0 + (hs(id, 195 + fi) - 0.5) * 5, fi % 2 ? COL.rim : COL.tone, life * 0.82, 2);
        if (fi % 2 === 0) pxCell(ctx, fx0 - 2, fy0 - 2, 2, 2, COL.core, life * 0.90);
      }

      /* ---- 起手: ignition seal at the origin (fire ring, bell shadow, inward flames) ---- */
      /* ignition seal fades continuously into the body (no hard cut at 0.14s) */
      var ign = (1 - smooth(0.05, 0.34, u)) * smooth(0.0, 0.03, u + 0.01);
      if (ign > 0.004) {
        var ignA = life * ign, isx = 6, isy = 0;
        ellipseArc(ctx, isx, isy, 44, 30, 0.15 + u * 2.4, 0.15 + u * 2.4 + 1.6, COL.deep, 0.90 * ignA, 6);
        ellipseArc(ctx, isx, isy, 42, 28, 0.30 + u * 2.4, 0.30 + u * 2.4 + 0.9, COL.tone, 0.90 * ignA, 2);
        ellipseArc(ctx, isx, isy, 30, 20, 3.30 - u * 3.2, 3.30 - u * 3.2 + 1.2, COL.rim, 0.86 * ignA, 2);
        /* 2px outer rim + rotating rune ticks around the ignition seal */
        ellipseArc(ctx, isx, isy, 53, 36, -0.40 + u * 1.8, 0.46 + u * 1.8, COL.pale, 0.62 * ignA, 2);
        var iqN = low ? 2 : 6;
        for (var iq = 0; iq < iqN; iq++) {
          var ia2 = 0.18 + (iq / iqN) * 1.9 + u * 1.5;
          pxCell(ctx, isx + Math.cos(ia2) * 53, isy + Math.sin(ia2) * 36, 2, 4, iq % 2 ? COL.gold : COL.pale, 0.78 * ignA);
        }
        for (var is = 0; is < (low ? 2 : 5); is++) {
          var ia = -PI * 0.5 + (is - ((low ? 2 : 5) - 1) / 2) * 0.42, ir0 = 62 + 8 * hs(id, 900 + is);
          pxLine(ctx, isx + Math.cos(ia) * ir0, isy + Math.sin(ia) * ir0 * 0.62, isx + Math.cos(ia) * 16, isy + Math.sin(ia) * 16 * 0.62,
            is % 2 ? COL.deep : COL.tone, 0.85 * ignA, 2);
        }
        bellGlyph(ctx, isx + 2, isy - 40 * 0.46, 0.46, ignA * 0.90, low, !low);
        flameCrest(ctx, isx + 2, isy - 2, -PI * 0.5, 40 + 26 * smooth(0, 0.12, u), ignA, low, (id ^ 0x7131) & 0x7fffffff, true);
      }

      /* ---- release origin burst: white-hot core + shock ring (emerges over the first ticks) ---- */
      var burst = (1 - smooth(0.10, 0.50, u)) * smooth(-0.02, 0.045, u);
      if (burst > 0.004) {
        var brR = 26 + 54 * easeOut(clamp(u / 0.30, 0, 1));
        ellipseArc(ctx, 8, 0, brR, brR * 0.66, 0.22 + u * 0.5, 0.22 + u * 0.5 + 1.35, COL.deep, 0.90 * burst * life, 6);
        ellipseArc(ctx, 8, 0, brR * 0.96, brR * 0.64, 0.12 + u * 0.6, 0.12 + u * 0.6 + 0.9, COL.rim, 0.90 * burst * life, 2);
        pixelDisc(ctx, 8, 0, clamp(10 + 22 * burst, 4, 30), COL.pale, burst * life * 0.92, id + 21);
        pixelDisc(ctx, 8, 0, clamp(5 + 12 * burst, 3, 17), COL.core, burst * life * 0.97, id + 22);
        star4(ctx, 8, 0, clamp(10 + 22 * burst, 6, 30), burst * life * 0.96);
      }

      /* ---- main serpent body: thick spine + braided lanes ---- */
      var lanes;
      if (low) {
        lanes = [
          { off: 0.0, end: 1.00, thick: 1.0, ph: 0.5 },
          { off: -spread * 0.46, end: 0.80, thick: 0.42, ph: 2.3 }
        ];
      } else {
        lanes = [
          { off: -spread * 0.64, end: 0.80, thick: 0.30, ph: 0.4 },
          { off: -spread * 0.26, end: 0.93, thick: 0.55, ph: 1.5 },
          { off: 0.0, end: 1.00, thick: 1.00, ph: 2.6 },
          { off: spread * 0.34, end: 0.88, thick: 0.48, ph: 3.8 },
          { off: spread * 0.74, end: 0.70, thick: 0.28, ph: 5.0 }
        ];
      }
      var mainLi = low ? 0 : 2;
      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li], primary = li === mainLi;
        var xEnd = len * Math.min(headF, primary ? 1.0 : ln.end + 0.10 * smooth(0.2, 0.9, u));
        if (primary) xEnd = Math.min(xEnd, headX);
        var xStart = tailF * len + (primary ? 0 : (1 - ln.end) * len * 0.22);
        if (xEnd <= xStart + 8) continue;
        var thickL = primary ? thickMain : Math.max(8, thickMain * ln.thick);
        var ampL = primary ? amp : amp * (0.85 + 0.4 * (li % 2));
        var offL = primary ? 0 : ln.off;
        var phL = ln.ph + hs(id, 30 + li) * 0.7;
        var yAt = (function (offC, ampC, phC, prim) {
          return function (t) {
            var base = offC * (1 - (prim ? 0.30 : 0.45) * smooth(0.70, 1, t));
            return base + ampC * Math.sin(t * PI * (prim ? 1.85 : 2.25) + phC - phase * 0.36) *
              (0.42 + 0.58 * Math.sin(t * PI * 0.86 + 0.10));
          };
        })(offL, ampL, phL, primary);
        var xS = xStart, xE = xEnd;
        var xAt = function (t) { return xS + (xE - xS) * t; };
        var thickC = thickL, phC = phL;
        var wFn = function (t) { return 2 + (thickC - 2) * Math.pow(smooth(0.02, 0.90, t), 1.10) * (0.90 + 0.10 * Math.sin(t * 8 + phC)) * (1 - (primary ? 0.50 : 0.68) * smooth(0.82, 1.0, t)); };
        var bfn = brokenFn(id + li * 19, primary ? (low ? 1 : 2) : 2, primary ? 0.035 : 0.060);
        strokeLayers(ctx, xAt, yAt, 0, 1, wFn, low ? FIRE_LOW : FIRE_LAYERS, life * (primary ? 1 : 0.90),
          function (t, q) { return q < 0.56 && bfn(t, q); });
        if (primary && !low) {
          /* 2px pale edge riding the top of the spine + detached tail streak (normal only) */
          strokeFn(ctx, xAt, (function (yFn2, thC) { return function (t) { return yFn2(t) - thC * 0.40 * (1 - 0.50 * smooth(0.82, 1, t)); }; })(yAt, thickC),
            0.52, 0.97, function () { return 2; }, COL.pale, life * 0.74, function (t, q) { return q > 0.22 && q < 0.36; });
          var tailx0 = Math.max(0, xStart - 18);
          pxLine(ctx, tailx0, yAt(0), xStart + 2, yAt(0), COL.tone, life * 0.52, 2);
          pxCell(ctx, tailx0 - 2, yAt(0), 2, 2, COL.core, life * 0.70);
        }
        if (!primary || !low) {
          strokeFn(ctx, xAt, yAt, 0, 0.22, function () { return 2; }, li % 2 ? COL.rim : COL.tone, life * 0.78,
            function (t, q) { return (q > 0.30 && q < 0.46) || (q > 0.68 && q < 0.82); });
        }
        if (primary) {
          primHeadY = yAt(1); primEndX = xEnd;
          var fn2 = low ? 2 : 6;
          for (var fi2 = 2; fi2 < fn2 + 2; fi2++) {
            var fq2 = 0.18 + 0.66 * ((fi2 - 2) / Math.max(1, fn2 - 1));
            var fxp = xAt(fq2), fyp = yAt(fq2), fsz = clamp(thickC * (0.42 + 0.14 * hs(id, 210 + fi2)), 10, 30);
            lobeDraw(ctx, fxp - 4, fyp - thickC * 0.30, -PI * 0.62 + 0.28 * (hs(id, 214 + fi2) - 0.5), fsz, fsz * 0.42, -0.24, life * 0.92, low, id + 220 + fi2, false, null);
            if (!low) {
              scaleFleck(ctx, fxp, fyp + thickC * 0.34, fi2 % 2 ? COL.gold : COL.rim, life * 0.86, fi2 % 2 === 0);
              if (fi2 % 2 === 0) scaleFleck(ctx, fxp, fyp - thickC * 0.40, COL.rim, life * 0.80, true);
            }
          }
          if (!low) {
            for (var bq = 0; bq < 4; bq++) {
              var qt0 = 0.52 + bq * 0.105;
              strokeFn(ctx, xAt, (function (yFn2) { return function (t) { return yFn2(t) + thickC * 0.32; }; })(yAt), qt0, qt0 + 0.055,
                function () { return 2; }, bq % 2 ? COL.gold : COL.rim, life * 0.82, null);
            }
          }
          /* flame tip at the advancing end of the spine: grows in as it clears the body (no full-size pop) */
          var farCs = clamp(headS * 0.48, 30, 52);
          var fg = clamp((xEnd - xStart - farCs) / Math.max(8, farCs * 0.7), 0, 1);
          if (fg > 0.01) {
            flameCrest(ctx, Math.min(len - farCs - 2, xEnd - farCs * 0.30), yAt(1), 0, farCs * (0.55 + 0.45 * fg), life * 0.90 * fg, low, (id ^ 0x6b41) & 0x7fffffff, true);
            if (!low && fg > 0.5) {
              /* leading hot flecks ahead of the far flame crest */
              var ftx = Math.min(len - 8, xEnd - farCs * 0.30 + farCs * 0.86), fty = yAt(1);
              pxCell(ctx, ftx, fty - 4, 4, 2, COL.core, life * 0.86 * fg);
              pxCell(ctx, Math.min(len - 4, ftx + 6), fty - 10, 2, 2, COL.gold, life * 0.78 * fg);
            }
          }
        } else {
          /* side-lane crests emerge with the lane instead of popping at full size on frame 0 */
          var cg = smooth(0.02, 0.24, u);
          if (cg > 0.004) {
            var bx = Math.min(xEnd, len - 26), by = yAt(1);
            var cs = clamp(thickC * 2.1, 14, 40) * (0.50 + 0.50 * cg);
            bx = Math.min(bx, len - cs - 2);
            if (bx > xStart + cs * 0.5) flameCrest(ctx, bx, by, 0, cs, life * 0.90 * cg, low, (id ^ (0x51ed + li * 73)) & 0x7fffffff, true);
          }
        }
      }

      /* ---- dragon head: near the cast origin on the long NP line (the far end is usually off-screen),
       *      otherwise at the front; bell hangs on a chain above its shoulder ---- */
      if (elapsed > 0.015) {
        var hAlpha = life * smooth(0.0, 0.10, u) * (1 - 0.35 * smooth(0.78, 1, u));
        var open = 0.55 + 0.35 * Math.sin(clamp((u - 0.10) / 0.45, 0, 1) * PI);
        var farHead = len <= 520;
        var hxP = farHead ? Math.min(len - headS * 0.62, Math.max(primEndX, tailF * len + 10)) : 0;
        var hdx = farHead ? hxP + headS * 0.10 : headS * 0.40;
        var hdy = farHead ? primHeadY : 4;
        dragonHead(ctx, hdx, hdy, farHead ? (-0.06 + 0.05 * Math.sin(phase)) : (0.03 * Math.sin(phase)), headS, hAlpha, low,
          (id ^ 0x5a31) & 0x7fffffff, DRAGON_FIRE, open);
        var bs = low ? 0.60 : clamp(w / 270, 0.68, 0.86);
        var bxp = farHead ? clamp(hxP - headS * 0.38, 26, Math.max(26, len - 16)) : clamp(headS * 0.24, 26, Math.max(26, len - 16));
        var byp = (farHead ? primHeadY : 0) - 56 * bs;
        pxLine(ctx, bxp, byp + 8 * bs + 22, bxp + 3, byp - 20 * bs, COL.gold, hAlpha * 0.86, 2);
        bellGlyph(ctx, bxp, byp, bs, hAlpha * 0.96, low, !low);
        /* two thin sound arcs above the temple bell (normal only) */
        if (!low) {
          for (var be = 0; be < 2; be++) {
            var ber = 10 + be * 7 + 3 * Math.sin(phase + be);
            ellipseArc(ctx, bxp, byp - 18 * bs, ber, ber * 0.55, -PI * 0.88, -PI * 0.12, be ? COL.gold : COL.rim, hAlpha * (0.54 - 0.16 * be), 2);
          }
        }
        if (!low) star4(ctx, Math.min(len - 4, farHead ? hxP + headS * 0.52 : headS * 0.92), (farHead ? primHeadY : 0) - 12, clamp(headS * 0.10, 6, 11), life * 0.92);
      }

      /* wind slashes near the head */
      var sl = low ? 1 : 5;
      for (var qi = 0; qi < sl; qi++) {
        var side = qi % 2 ? 1 : -1;
        var yy = side * spread * (0.50 + 0.35 * hs(id, 210 + qi));
        var x1 = Math.min(Math.max(tailF * len + 8, headX - 8), len - 8);
        var L = 28 * (0.75 + 0.5 * hs(id, 220 + qi)) * (1 - 0.35 * u);
        var x0 = Math.max(tailF * len, x1 - L);
        if (x1 > x0 + 4) {
          pxLine(ctx, x0, yy, x1, yy + side * 2, COL.deep, life * 0.80, 4);
          pxLine(ctx, x0 + 2, yy, x1, yy + side * 2, qi % 2 ? COL.rim : COL.tone, life * 0.86, 2);
        }
      }

      ctx.restore(); /* rotate back: world-up effects below */

      /* ---- 环境: scorched ticks along the line + rising embers (no floor fire redraw) ---- */
      var scN = low ? 3 : 9;
      var scA = life * smooth(0.35, 0.62, u) * (1 - 0.40 * smooth(0.85, 1, u));
      if (scA > 0.004) {
        for (var sc = 0; sc < scN; sc++) {
          var stF = 0.16 + 0.80 * ((sc + 0.5) / scN) * Math.max(0.25, headF);
          var wx = dx * stF, wy = dy * stF;
          var wl = 10 + 14 * hs(id, 960 + sc);
          pxLine(ctx, wx - wl * 0.5, wy, wx + wl * 0.5, wy + (hs(id, 965 + sc) - 0.5) * 4, COL.deep, 0.80 * scA, 4);
          pxLine(ctx, wx - wl * 0.3, wy, wx + wl * 0.30, wy, COL.claret, 0.82 * scA, 2);
          if (!low) pxCell(ctx, wx + wl * 0.2, wy - 3, 2, 2, sc % 2 ? COL.gold : COL.rim, 0.90 * scA);
        }
      }
      var em = low ? 2 : 18;
      for (var ei = 0; ei < em; ei++) {
        var et = tailF + (Math.max(tailF + 0.05, headF) - tailF) * (0.22 + 0.78 * hs(id, 240 + ei));
        var lx = dx * et, ly = dy * et;
        var ph = frac(u * dur * 0.95 + hs(id, 260 + ei));
        var ex = lx + (hs(id, 250 + ei) - 0.5) * spread * 1.4 + Math.sin(ph * TAU + ei) * 4;
        var ey = ly + (hs(id, 255 + ei) - 0.5) * spread * 0.8 - (12 + 16 * hs(id, 270 + ei)) * ph;
        var ecol = ei % 4 === 0 ? COL.core : (ei % 4 === 1 ? COL.rim : (ei % 4 === 2 ? COL.tone : COL.gold));
        pxCell(ctx, ex, ey, low ? 2 : (ei % 5 === 0 ? 4 : 2), low ? 2 : (ei % 5 === 0 ? 4 : 2), ecol, life * (1 - ph * 0.55) * 0.86);
      }

      /* ---- 余韵: body dissolves to smoke curls rising from the head side ---- */
      var smk = smooth(0.70, 1.0, u);
      if (smk > 0.01) {
        for (var sm = 0; sm < (low ? 1 : 4); sm++) {
          var sa0 = hs(id, 280 + sm) - 0.5;
          var sx0 = dx * Math.min(1, headF) + sa0 * 40, sy0 = dy * Math.min(1, headF) + (hs(id, 285 + sm) - 0.5) * 30;
          var upH = 26 + 44 * smk + 18 * hs(id, 288 + sm);
          strokeFn(ctx, (function (xc, idx) { return function (q) { return xc + Math.sin(q * PI * 1.5 + idx + u * 6) * 7; }; })(sx0, sm),
            (function (yc, hh2) { return function (q) { return yc - hh2 * q; }; })(sy0, upH), 0, 1,
            function (q) { return 2 + 3 * Math.sin(q * PI); }, sm % 2 ? COL.smoke : COL.claret, life * smk * (0.62 - 0.10 * sm), brokenFn(id + 290 + sm, 2, 0.08));
        }
      }

      /* nameplate: fade in over elapsed 0.04-0.16s, hold; breath fans continue it after 0.24s */
      var pa = smooth(0.04, 0.16, elapsed);
      if (pa > 0.004) drawNpPlate(ctx, NP_SPEC, pa, low);
    } finally {
      ctx.restore();
    }
  }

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
    var npTier = R >= 240;
    var npStart = npTier ? npAnchor(state, fx) : -1;
    var elapsed = npStart >= 0 ? (fx.start + u * dur - npStart) : -1;
    /* NP breath LOD: fan #1 is the full cone; later pulses keep the leading lanes only, and every
     * NP fan shares one smooth fade after elapsed 1.15s (no 5x duplicated fire, no hard end). */
    var npPhase = !npTier ? 0 : (elapsed < 0 ? 0 : (elapsed < 0.26 ? 0 : (elapsed < 0.55 ? 1 : 2)));
    if (npTier) {
      var inA = 0.55 + 0.45 * smooth(0.0, 0.10, u);
      var tailOut = elapsed < 0 ? 1 : 1 - 0.95 * smooth(1.15, 1.85, elapsed);
      life *= inA * tailOut;
      if (life <= 0.004) return;
    }
    var half = arc * 0.5;

    var headBase = npTier ? 0.34 : 0.54;
    var headR = R * (headBase + (0.87 - headBase) * easeOut(clamp(u / 0.34, 0, 1)));
    if (headR > R * 0.87) headR = R * 0.87;
    var tailR = R * 0.27 * smooth(npTier ? 0.10 : 0.32, 0.94, u);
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
    if (npTier && !low && npPhase > 0) lanes = [lanes[1], lanes[2]];
    var leadIdx = npTier ? (low ? 0 : (npPhase === 0 ? 1 : 0)) : (low ? 0 : 1);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li], isLead = (li === leadIdx);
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
        var b = brokenFn(id + li * 17, 2, isLead ? 0.045 : 0.07);
        var skip = function (t, q) { return q < 0.64 && b(t, q); };
        strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? FIRE_LOW : FIRE_LAYERS, life * (isLead ? 1 : 0.90), skip);
        /* 2px pale edge along the last third of the lead lane (normal only) */
        if (!low && isLead) {
          strokeFn(ctx, xFn, yFn, 0.60, 0.94, function () { return 2; }, COL.pale, life * 0.72,
            function (t, q) { return q > 0.24 && q < 0.38; });
        }
        /* isolated tail scales */
        if (!low) {
          for (var si = 0; si < 4; si++) {
            var q = 0.12 + si * 0.12;
            var sx = xFn(q), sy = yFn(q);
            pxCell(ctx, sx + Math.cos(thetaFn(q) + PI * 0.5) * (maxW * 0.6), sy + Math.sin(thetaFn(q) + PI * 0.5) * (maxW * 0.6),
              2, 4, si % 2 ? COL.gold : COL.rim, life * 0.76);
          }
        }
        /* head crest at endR, staying inside 0.96R; NP breath replaces the lead crest with a fire dragon head */
        var he = thetaFn(1);
        var hbR = Math.min(endR - R * 0.035, R * 0.885);
        var hx = Math.cos(he) * hbR, hy = Math.sin(he) * hbR;
        var cs = R * (big ? 0.158 : 0.165) * ln.sx;
        cs = clamp(cs, 16, 58);
        cs = Math.min(cs, Math.max(10, R * 0.955 - Math.sqrt(hx * hx + hy * hy) - R * 0.02));
        if (npTier && isLead) {
          var hrLead = Math.max(tailR + 10, hbR - cs * 0.9);
          dragonHead(ctx, Math.cos(he) * hrLead, Math.sin(he) * hrLead, he, clamp(cs * 1.9, 64, 108) * (npPhase === 2 ? 0.88 : 1), life, low,
            (id ^ (0x2f11 + li * 113)) & 0x7fffffff, DRAGON_FIRE, 0.55);
        } else {
          /* side-lane crests fade/grow in with the fan (NP); skill fans keep their original pop-free path */
          var cgF = npTier ? smooth(0.02, 0.22, u) : 1;
          if (cgF > 0.004) flameCrest(ctx, hx, hy, he, cs * (0.50 + 0.50 * cgF), life * (isLead ? 1 : 0.92) * cgF, low, (id ^ (0x2f11 + li * 113)) & 0x7fffffff, true);
        }
        if (isLead) star4(ctx, Math.cos(he) * Math.min(R * 0.94, hbR + cs * 0.72), Math.sin(he) * Math.min(R * 0.94, hbR + cs * 0.72), clamp(cs * 0.16, 5, 9), life * 0.94);
        /* lead speck inside radius */
        if (!low) {
          for (var fl = 0; fl < 2; fl++) {
            var fa = he + (hs(id, 50 + li * 3 + fl) - 0.5) * 0.25;
            var fr = Math.min(R * 0.955, hbR + cs * (0.72 + 0.18 * fl));
            pxCell(ctx, Math.cos(fa) * fr, Math.sin(fa) * fr, 4, 2, fl ? COL.rim : COL.tone, life * 0.86);
          }
        }
      }

      /* NP breath extras: growing serpent-of-flame spine in the throat, ember ring layer, nameplate continuation */
      if (npTier) {
        var spineGrow = easeOut(clamp(u / 0.32, 0, 1));
        npFanSpine(ctx, ang, half, R, phase, life, low, (id ^ 0x4b17) & 0x7fffffff, spineGrow);
        if (!low) {
          ellipseArc(ctx, 0, 0, R * 0.32, R * 0.19, -0.4 + u * 1.6, 0.6 + u * 1.6, COL.deep, 0.78 * life, 4);
          ellipseArc(ctx, 0, 0, R * 0.30, R * 0.175, -0.2 + u * 1.6, 0.45 + u * 1.6, COL.rim, 0.80 * life, 2);
          ellipseArc(ctx, 0, 0, R * 0.24, R * 0.14, 2.5 - u * 1.2, 3.5 - u * 1.2, COL.tone, 0.72 * life, 2);
        }
        if (elapsed >= 0.24) {
          var pa = smooth(0.04, 0.16, elapsed) * (1 - smooth(0.94, 1.30, elapsed));
          if (pa > 0.004) drawNpPlate(ctx, NP_SPEC, pa, low);
        }
      }

      /* 2–3 short claw-like wind strokes along the cone, not filling it (first fan only in the NP chain) */
      if (!low && !(npTier && npPhase > 0)) {
        var wn = big ? 3 : 2;
        for (var wi = 0; wi < wn; wi++) {
          var wa = ang + (wi % 2 ? 1 : -1) * half * (0.50 + 0.28 * hs(id, 60 + wi)) + (hs(id, 63 + wi) - 0.5) * 0.20;
          var wr0 = R * (0.50 + 0.18 * hs(id, 65 + wi)), wr1 = Math.min(R * 0.94, wr0 + R * (0.16 + 0.12 * hs(id, 67 + wi)));
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, COL.deep, life * 0.78, 4);
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, wi % 2 ? COL.tone : COL.rim, life * 0.86, 2);
        }
      }

      /* NP breath: bell hangs from the leanest lane, at 0.6R on the opposite flank (full fan + mid pulse) */
      if (big && !(npTier && npPhase === 2)) {
        var ba = ang - half * 0.30;
        var br = R * 0.62;
        var bs = npTier ? 0.86 : clamp(R / 420, 0.36, 0.62);
        pxLine(ctx, Math.cos(ba) * br, Math.sin(ba) * br, Math.cos(ba) * br, Math.sin(ba) * br - 24 * bs, COL.gold, life * 0.78, 2);
        bellGlyph(ctx, Math.cos(ba) * br, Math.sin(ba) * br - 30 * bs, bs, life * 0.92, low, !low);
        /* two thin sound arcs above the bell (normal only) */
        if (!low) {
          for (var be = 0; be < 2; be++) {
            var ber = 12 + be * 8 + 3 * Math.sin(phase + be);
            ellipseArc(ctx, Math.cos(ba) * br, Math.sin(ba) * br - 30 * bs, ber, ber * 0.55, -PI * 0.88, -PI * 0.12, be ? COL.gold : COL.rim, life * (0.52 - 0.15 * be), 2);
          }
        }
      }

      /* embers rising (world-up, local unrotated) */
      var em = low ? 2 : (big ? (npTier ? (npPhase === 0 ? 22 : (npPhase === 1 ? 12 : 8)) : 16) : 9);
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
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: fireNpLine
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
    COL: COL, NP_SPEC: NP_SPEC, DRAGON_FIRE: DRAGON_FIRE, fireRay: fireRay, firePath: firePath, fireNpLine: fireNpLine,
    fireBloom: fireBloom, fireFan: fireFan, bellArea: bellArea, bellGlyph: bellGlyph, flameCrest: flameCrest,
    dragonHead: dragonHead, npAnchor: npAnchor, drawNpPlate: drawNpPlate
  };
})(typeof window !== 'undefined' ? window : globalThis);
