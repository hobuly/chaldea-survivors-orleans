/* AllFX hero module — 贞德〔Alter〕 / jalter (fire-redraw 2026-12-18)
 * 母题：黑紫暗焰的多叶尖舌 + 黑旗残片 + 灰烬 + 咒印钉。
 * 去掉红黑平行条码与均匀放射十字：所有线/扇/环用不等长、带 S 弯的多叶暗焰构成，
 * 头端厚、尾端细并碎成灰烬/旗片；白热芯只保留在焰腹与头端。
 * 纯渲染：只读 fx，确定性 hash(actionId,i)；无 Math.random/Date/performance.now；save/restore 成对。
 * 路由：curse.ray / curse.fan / curse.ring / curseLine.line / curseBurst.ringNp / curseBurst.ring / brand.ring / ward.circle
 */
(function (root) {
  'use strict';
  var AllFX = root.AllFX;
  if (!AllFX || typeof AllFX.register !== 'function') throw new Error('AllFX core must load before jalter.js');

  var PI = Math.PI, TAU = PI * 2, G = 2;
  var COL = {
    ink: '#180c21', abyss: '#261027', deep: '#371443', mid: '#51184f', body: '#66205f',
    rose: '#9b2b74', tone: '#c0498b', pale: '#f5c3fc', hot: '#fef4e5', ember: '#f6844d',
    gold: '#f7cf6a', ash: '#75477c', paleAsh: '#a370a8', flag: '#43193c'
  };
  var NS = root.AllFXHeroes = root.AllFXHeroes || {};

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function frac(x) { return x - Math.floor(x); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.5); }
  function snap(v) { return Math.round(v / G) * G; }
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function hs(seed, i) { return hash(seed | 0, Math.imul((i | 0) + 17, 7919) + 71); }
  function actionOf(fx) { return (fx.actionId == null ? 0 : fx.actionId) | 0; }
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
  function endFadeOf(u) { return 1 - smooth(0.945, 1, u); }

  /* ---------------------------------------------------------------- 2px pixel primitives */
  function setA(ctx, a) { ctx.globalAlpha = clamp(a, 0, 1); }
  function pxCell(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    w = Math.max(2, Math.round(w / 2) * 2);
    h = Math.max(2, Math.round(h / 2) * 2);
    setA(ctx, alpha); ctx.fillStyle = color;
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
  function star4(ctx, x, y, r, alpha, c1, c2) {
    if (alpha <= 0.004) return;
    x = snap(x); y = snap(y); r = Math.max(4, Math.round(r / 2) * 2);
    pxLine(ctx, x - r, y, x + r, y, c1 || COL.rose, alpha * 0.75, 2);
    pxLine(ctx, x, y - r, x, y + r, c1 || COL.rose, alpha * 0.75, 2);
    pxLine(ctx, x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5, c2 || COL.pale, alpha * 0.90, 2);
    pxLine(ctx, x - r * 0.5, y + r * 0.5, x + r * 0.5, y - r * 0.5, c2 || COL.pale, alpha * 0.90, 2);
    pxCell(ctx, x, y, 6, 6, COL.hot, alpha);
    pxCell(ctx, x, y, 2, 2, COL.hot, alpha);
  }
  /* Uneven 3-ray glint instead of a uniform cross. */
  function darkGlint(ctx, x, y, r, alpha, seed) {
    if (alpha <= 0.004) return;
    var b = hs(seed, 4) * TAU;
    for (var i = 0; i < 3; i++) {
      var a = b + i * 2.13 + (hs(seed, 7 + i) - 0.5) * 0.35;
      var len = r * (i === 0 ? 1.0 : (i === 1 ? 0.66 : 0.40));
      pxLine(ctx, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, i === 0 ? COL.hot : COL.pale, alpha * 0.94, 2);
    }
    pxCell(ctx, x, y, 4, 4, COL.hot, alpha);
  }
  function sampleLen(fx, fy, t0, t1) {
    var len = 0, px = fx(t0), py = fy(t0), i, t, x, y, dx, dy;
    for (i = 1; i <= 8; i++) {
      t = lerp(t0, t1, i / 8); x = fx(t); y = fy(t);
      dx = x - px; dy = y - py; len += Math.sqrt(dx * dx + dy * dy); px = x; py = y;
    }
    return len;
  }
  function strokeFn(ctx, fx, fy, t0, t1, wFn, color, alpha, skip) {
    if (alpha <= 0.004 || !(t1 > t0)) return;
    var n = Math.max(2, Math.min(900, Math.ceil(sampleLen(fx, fy, t0, t1) / 2)));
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
  function strokeLayers(ctx, fx, fy, t0, t1, wFn, layers, alpha, skip) {
    for (var l = 0; l < layers.length; l++) {
      var ly = layers[l];
      var a0 = lerp(t0, t1, ly.s0 == null ? 0 : ly.s0);
      var a1 = lerp(t0, t1, ly.s1 == null ? 1 : ly.s1);
      strokeFn(ctx, fx, fy, a0, a1, (function (lyr) { return function (t) { return wFn(t) * lyr.w; }; })(ly), ly.c, alpha * (ly.a == null ? 1 : ly.a), ly.skip || skip);
    }
  }
  function brokenFn(seed, parts, gap) {
    return function (t, q) {
      for (var k = 0; k < parts; k++) {
        var g = (k + 0.5) / parts + (hs(seed, k) - 0.5) * 0.12;
        var hw = gap * (0.45 + 0.75 * hs(seed, k + 20));
        if (Math.abs(q - g) < hw) return true;
      }
      return false;
    };
  }

  /* Dark-flame layers: ink/deep outer, purple body, rose edge, pale inner, hot belly only near head. */
  var DARK_LAYERS = [
    { w: 1.00, c: COL.deep, a: 0.97, s0: 0.00, s1: 1.00 },
    { w: 0.84, c: COL.body, a: 0.96, s0: 0.02, s1: 0.98 },
    { w: 0.60, c: COL.rose, a: 0.94, s0: 0.08, s1: 0.94 },
    { w: 0.36, c: COL.tone, a: 0.90, s0: 0.24, s1: 0.88 },
    { w: 0.19, c: COL.pale, a: 0.93, s0: 0.40, s1: 0.82 },
    { w: 0.085, c: COL.hot, a: 0.98, s0: 0.54, s1: 0.76 }
  ];
  var DARK_LOW = [
    { w: 1.00, c: COL.deep, a: 0.98, s0: 0.00, s1: 1.00 },
    { w: 0.82, c: COL.body, a: 0.96, s0: 0.04, s1: 0.98 },
    { w: 0.44, c: COL.rose, a: 0.94, s0: 0.22, s1: 0.90 },
    { w: 0.18, c: COL.pale, a: 0.95, s0: 0.48, s1: 0.80 },
    { w: 0.085, c: COL.hot, a: 0.99, s0: 0.58, s1: 0.76 }
  ];

  /* One hooked dark-flame lobe: outer edge dark, inner layers rose/pale, white-hot belly. */
  function darkLobe(ctx, bx, by, ang, len, wid, bend, alpha, low, seed, hot) {
    if (alpha <= 0.004 || len < 4 || wid < 2) return;
    var ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
    var b = bend + (hs(seed, 2) - 0.5) * 0.12;
    var curveX = function (t) { return bx + ca * len * t + nx * len * b * Math.sin(t * PI * 0.95); };
    var curveY = function (t) { return by + sa * len * t + ny * len * b * Math.sin(t * PI * 0.95); };
    var wf = function (t) {
      var q = clamp(t, 0, 1);
      return Math.max(2, wid * Math.pow(Math.sin(Math.pow(q, 0.86) * PI), 0.88));
    };
    strokeLayers(ctx, curveX, curveY, 0, 1, wf, low ? DARK_LOW : DARK_LAYERS, alpha, null);
    /* pale rim accent on one side only: gives readable dark silhouette on dark ground */
    if (!low) {
      var side = hs(seed, 5) > 0.5 ? 1 : -1;
      var rimX = function (t) { return curveX(t) - sa * side * wid * 0.29 * Math.sin(t * PI); };
      var rimY = function (t) { return curveY(t) + ca * side * wid * 0.29 * Math.sin(t * PI); };
      strokeFn(ctx, rimX, rimY, 0.18, 0.78, function () { return 2; }, COL.tone, alpha * 0.68, brokenFn(seed, 2, 0.08));
    }
    if (hot) {
      strokeFn(ctx, curveX, curveY, 0.80, 0.94, function () { return Math.max(2, wid * 0.075); }, COL.hot, alpha * 0.96, null);
    }
  }

  /* Multi-lobed dark flame crest, strongly asymmetric. */
  function darkCrest(ctx, x, y, ang, size, alpha, low, seed, hotTip) {
    if (alpha <= 0.004 || size < 6) return;
    var h0 = hs(seed, 3), h1 = hs(seed, 4), h2 = hs(seed, 5);
    var specs = [
      { a: 0.00, l: 1.00, w: 0.34, b: (h0 - 0.5) * 0.24 },
      { a: -0.50 - 0.18 * h1, l: 0.82 + 0.12 * h2, w: 0.25, b: -0.24 },
      { a: 0.46 + 0.16 * h2, l: 0.64 + 0.14 * h0, w: 0.22, b: 0.22 },
      { a: -1.02 - 0.14 * h0, l: 0.42 + 0.13 * h1, w: 0.15, b: -0.30 },
      { a: 0.96 + 0.14 * h1, l: 0.48 + 0.10 * h2, w: 0.16, b: 0.28 }
    ];
    var n = low ? 3 : 5;
    for (var k = n - 1; k >= 1; k--) {
      var sp = specs[k];
      darkLobe(ctx, x, y, ang + sp.a, size * sp.l, size * sp.w, sp.b, alpha * (0.88 + 0.12 * hs(seed, 20 + k)), low, seed + k * 37, false);
    }
    darkLobe(ctx, x, y, ang, size, size * 0.34, specs[0].b, alpha, low, seed + 5, !!hotTip);
    darkGlint(ctx, x + Math.cos(ang) * size * 0.34, y + Math.sin(ang) * size * 0.34, clamp(size * 0.20, 5, 11), alpha * 0.92, seed + 9);
    if (!low) {
      /* torn flame tip fragments + ash flake in front of the head */
      pxCell(ctx, x + Math.cos(ang) * size * 0.94 + 4, y + Math.sin(ang) * size * 0.94 - 3, 4, 2, COL.rose, alpha * 0.80);
      pxCell(ctx, x + Math.cos(ang + 1.02) * size * 0.46, y + Math.sin(ang + 1.02) * size * 0.46, 2, 4, COL.pale, alpha * 0.76);
    }
  }

  /* Torn black-banner strip (small, reads like burnt silk; no wide ribbon). */
  function bannerStrip(ctx, x, y, ang, len, width, alpha, seed, low) {
    if (alpha <= 0.004 || len < 4) return;
    var ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
    var n = Math.max(2, Math.ceil(len / 2));
    var bend = (hs(seed, 3) - 0.5) * 0.7;
    for (var i = 0; i <= n; i++) {
      var q = i / n;
      if (low && i > 1 && i < n - 1 && i % 2) continue;
      var w = width * (1 - 0.55 * q) * (1 + 0.12 * Math.sin(q * 9 + seed));
      var ox = ca * len * q - nx * len * bend * Math.sin(q * PI * 0.8);
      var oy = sa * len * q - ny * len * bend * Math.sin(q * PI * 0.8);
      pxCell(ctx, x + ox, y + oy, 2, Math.max(2, w), COL.flag, alpha * 0.94);
      pxCell(ctx, x + ox - sa * w * 0.5, y + oy + ca * w * 0.5, 2, 2, i % 3 === 0 ? COL.rose : COL.paleAsh, alpha * 0.84);
    }
    /* forked torn tip (one side missing) */
    pxCell(ctx, x + ca * len * 1.08 - sa * width * 0.30, y + sa * len * 1.08 + ca * width * 0.30, 4, 2, COL.ink, alpha * 0.94);
  }

  /* Small pixel disc with 2px rows, used as a hot core only (no large discs). */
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

  /* Ash scatter, at most ~8% warm embers. */
  function ashField(ctx, u, dur, life, seed, low, count, cx, cy, rx, ry, rise, warmRatio) {
    var n = low ? Math.min(2, count) : count;
    var warmN = low ? 0 : Math.max(0, Math.floor(n * (warmRatio == null ? 0.08 : warmRatio)));
    for (var i = 0; i < n; i++) {
      var ph = frac(u * dur * 0.85 + hs(seed, 240 + i));
      var a = hs(seed, 250 + i) * TAU;
      var r = Math.sqrt(hs(seed, 260 + i)) * 0.82;
      var x = cx + Math.cos(a) * rx * r + Math.sin(ph * TAU + i) * 3;
      var y = cy + Math.sin(a) * ry * r - (rise || 10) * ph;
      var col, sz;
      if (i < warmN) { col = i % 2 ? COL.gold : COL.ember; sz = 2; }
      else {
        col = i % 3 === 0 ? COL.paleAsh : (i % 3 === 1 ? COL.ash : COL.deep);
        sz = i % 5 === 0 ? 4 : 2;
      }
      var alpha = life * (0.90 - 0.42 * ph) * (i % 4 === 0 ? 0.92 : 0.72);
      if (i % 3 === 0) pxCell(ctx, x, y, sz, 2, col, alpha);
      else pxCell(ctx, x, y, sz, sz, col, alpha);
    }
  }

  /* Curse pin mark: small diamond/hex with hot slit, not a cross. */
  function nailMark(ctx, x, y, r, alpha, low) {
    if (alpha <= 0.004 || r < 3) return;
    var x0 = snap(x), y0 = snap(y);
    var w = Math.max(2, Math.round(r * 0.42 / 2) * 2);
    for (var i = 1; i <= 3; i++) {
      pxCell(ctx, x0, y0 - (4 - i) * w, i * w * 2, w, i === 3 ? COL.rose : COL.deep, alpha * (0.88 + 0.04 * i));
    }
    pxCell(ctx, x0, y0 + w, w * 4, w, COL.rose, alpha * 0.95);
    pxCell(ctx, x0, y0, w * 2, w * 2, COL.deep, alpha);
    pxCell(ctx, x0, y0, Math.max(2, w * 0.8), Math.max(6, w * 2.2), COL.hot, alpha * 0.94);
    if (!low) pxCell(ctx, x0 + w, y0 - w, 2, 2, COL.pale, alpha * 0.90);
  }

  /* ---------------------------------------------------------------- 1. curse ray (basic) */
  function curseRay(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x + y)) return;
    if (!isFinite(x2 + y2)) {
      var a0 = isFinite(+fx.angle) ? +fx.angle : 0, l0 = isFinite(+fx.distance) ? +fx.distance : 280;
      x2 = x + Math.cos(a0) * l0; y2 = y + Math.sin(a0) * l0;
    }
    var dx = x2 - x, dy = y2 - y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 8) return;
    var ang = Math.atan2(dy, dx), w = +fx.width; if (!(w > 0)) w = 8;
    w = clamp(w, 4, 20);
    var dur = lifeOf(fx), id = actionOf(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.66, 1, u)) * endFade;
    if (life <= 0.004) return;

    var headF = 0.48 + 0.52 * easeOut(clamp(u / 0.52, 0, 1));
    var tailF = 0.36 * smooth(0.20, 0.92, u);
    if (tailF > headF - 0.09) tailF = Math.max(0, headF - 0.09);
    var headX0 = len * headF, tailX0 = len * tailF;
    var phase = TAU * 2.0 * dur * u + hs(id, 2) * TAU;
    var spread = clamp(8 + w * 1.2, 10, 28);
    var crestSize = clamp(18 + w * 1.05, 22, 38);
    var headX = Math.min(headX0, len - crestSize - 2);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      ctx.rotate(ang);

      /* trailing burnt ribbon + ash behind the tail, not parallel lines */
      for (var fi = 0; fi < (low ? 1 : 2); fi++) {
        var fxx = Math.max(0, tailX0 - 8 - fi * 10);
        var fyy = (fi ? 1 : -1) * spread * (0.28 + 0.18 * hs(id, 30 + fi));
        bannerStrip(ctx, fxx, fyy, 0, 12 + 8 * hs(id, 33 + fi), 4, life * 0.86, id + fi, low);
      }

      /* main S-curved dark flame tongue */
      var amp = clamp(4 + w * 0.34, 5, 10);
      var thick = clamp(5 + w * 0.62, 8, 16);
      var xFn = function (t) { return lerp(tailX0, Math.max(tailX0 + 12, headX), t); };
      var yFn = function (t) {
        return amp * Math.sin(t * PI * 1.65 + phase * 0.35 + 0.5) * (0.35 + 0.65 * t);
      };
      var wFn = function (t) { return 2 + (thick - 2) * Math.pow(smooth(0.04, 0.90, t), 1.15); };
      var brk = brokenFn(id + 4, low ? 1 : 2, 0.055);
      strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? DARK_LOW : DARK_LAYERS, life, function (t, q) { return q < 0.62 && brk(t, q); });
      /* detached tail wisps */
      for (var ti = 0; ti < (low ? 1 : 2); ti++) {
        var t0 = 0.04 + ti * 0.20, t1 = t0 + 0.13;
        strokeFn(ctx, xFn, yFn, t0, t1, function () { return 2; }, ti ? COL.rose : COL.paleAsh, life * 0.74, null);
      }
      /* second, shorter ribbon hugging the opposite side */
      if (!low) {
        var off2 = clamp(3 + w * 0.5, 4, 10);
        var x2Fn = function (t) { return lerp(tailX0 + len * 0.08, Math.max(tailX0 + len * 0.16, headX - 8), t); };
        var y2Fn = function (t) { return off2 + amp * 0.7 * Math.sin(t * PI * 1.45 + phase * 0.35 + 2.3) * (0.25 + 0.75 * t); };
        strokeFn(ctx, x2Fn, y2Fn, 0, 1, function (t) { return 2 + 3 * t; }, COL.deep, life * 0.82, brokenFn(id + 8, 2, 0.07));
        strokeFn(ctx, x2Fn, y2Fn, 0.06, 0.92, function (t) { return 2 + 2 * t; }, COL.rose, life * 0.88, brokenFn(id + 8, 2, 0.07));
        strokeFn(ctx, x2Fn, y2Fn, 0.64, 0.88, function () { return 2; }, COL.pale, life * 0.90, null);
      }

      /* head crest + uneven glint, plus ash flick */
      darkCrest(ctx, Math.min(headX, len - crestSize - 2), yFn(1), 0, crestSize, life, low, (id ^ 0x51ed) & 0x7fffffff, true);
      darkGlint(ctx, Math.min(len - 4, headX + crestSize * 0.72), yFn(1) - 2, clamp(crestSize * 0.20, 5, 9), life * 0.94, id + 11);
      if (!low) {
        for (var si = 0; si < 3; si++) {
          var side = si % 2 ? 1 : -1;
          var yy = side * spread * (0.42 + 0.32 * hs(id, 45 + si));
          var x1 = Math.max(tailX0 + 8, Math.min(headX - 6, len - 14));
          var L = (16 + 12 * hs(id, 47 + si)) * (1 - 0.32 * u);
          var xa = Math.max(tailX0, x1 - L);
          pxLine(ctx, xa, yy, x1, yy + side * 2, COL.deep, life * 0.80, 4);
          pxLine(ctx, xa + 2, yy, x1, yy + side * 2, si % 2 ? COL.rose : COL.paleAsh, life * 0.84, 2);
        }
      }
      ashField(ctx, u, dur, life, id, low, low ? 2 : 5, 0, 0, 14, 12, 10, 0.10);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 2. wide curse line (blade-whip) */
  function curseLine(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x + y)) return;
    if (!isFinite(x2 + y2)) {
      var a0 = isFinite(+fx.angle) ? +fx.angle : 0, l0 = isFinite(+fx.distance) ? +fx.distance : 320;
      x2 = x + Math.cos(a0) * l0; y2 = y + Math.sin(a0) * l0;
    }
    var dx = x2 - x, dy = y2 - y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 10) return;
    var ang = Math.atan2(dy, dx), w = +fx.width; if (!(w > 0)) w = 44;
    w = clamp(w, 20, 140);
    var dur = lifeOf(fx), id = actionOf(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.66, 1, u)) * endFade;
    if (life <= 0.004) return;

    var headF = 0.44 + 0.56 * easeOut(clamp(u / 0.46, 0, 1));
    var tailF = 0.38 * smooth(0.22, 0.93, u);
    if (tailF > headF - 0.11) tailF = Math.max(0, headF - 0.11);
    var headX0 = len * headF, tailX0 = len * tailF;
    var phase = TAU * 2.0 * dur * u + hs(id, 2) * TAU;
    var thick = clamp(w * 0.26, 9, 20);
    var spread = clamp(w * 0.38, 8, Math.max(10, w * 0.42));
    var crestSize = clamp(w * 0.94, 28, 56);
    var headX = Math.min(headX0, len - crestSize - 2);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      ctx.rotate(ang);

      /* torn banner flakes behind the tail */
      for (var fi = 0; fi < (low ? 1 : 3); fi++) {
        var fxx = Math.max(0, tailX0 - 8 - fi * 10);
        bannerStrip(ctx, fxx, (fi - 1) * spread * 0.34, 0, 14 + 8 * hs(id, 50 + fi), 4, life * 0.86, id + fi, low);
      }

      /* main S-shaped black flame blade */
      var amp = clamp(w * 0.14, 6, 14);
      var xFn = function (t) { return lerp(tailX0, Math.max(tailX0 + 16, headX), t); };
      var yFn = function (t) { return amp * Math.sin(t * PI * 1.55 + phase * 0.32 + 0.5) * (0.32 + 0.68 * t); };
      var wFn = function (t) { return 2 + (thick - 2) * Math.pow(smooth(0.05, 0.91, t), 1.10); };
      strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? DARK_LOW : DARK_LAYERS, life, function (t, q) { return q < 0.62 && brokenFn(id + 5, 2, 0.045)(t, q); });

      /* two unequal side tongues, converging toward the head; low keeps only one */
      var sideCount = low ? 1 : 2;
      for (var li = 0; li < sideCount; li++) {
        var side = (li ? 1 : -1);
        var xEndL = Math.min(headX - 4, len * Math.min(headF, 0.86 + 0.10 * li));
        var off = side * spread * (0.52 + 0.12 * li);
        var xaFn = function (t) { return lerp(tailX0 + len * 0.10, Math.max(tailX0 + 16, xEndL), t); };
        var yaFn = (function (offC, sC) {
          return function (t) {
            var conv = 1 - 0.55 * smooth(0.68, 1, t);
            return offC * conv + amp * 0.75 * Math.sin(t * PI * 1.7 + phase * 0.32 + (sC > 0 ? 2.1 : 0.9)) * (0.25 + 0.75 * t);
          };
        })(off, side);
        strokeLayers(ctx, xaFn, yaFn, 0, 1, function (t) { return 2 + (thick * 0.42 - 2) * Math.pow(smooth(0.08, 0.92, t), 1.2); }, low ? DARK_LOW : DARK_LAYERS, life * 0.88, brokenFn(id + 14 + li, 2, 0.065));
        var cs2 = crestSize * (0.48 + 0.06 * li);
        darkCrest(ctx, Math.max(tailX0 + 20, Math.min(xEndL, len - cs2 * 0.9)), yaFn(1), 0, cs2, life * 0.88, low, (id ^ (0x2f11 + li * 57)) & 0x7fffffff, false);
      }

      /* main head crest + glint */
      darkCrest(ctx, Math.min(headX, len - crestSize - 2), yFn(1), 0, crestSize, life, low, (id ^ 0x51ed) & 0x7fffffff, true);
      darkGlint(ctx, Math.min(len - 4, headX + crestSize * 0.70), yFn(1) - 3, clamp(crestSize * 0.18, 5, 10), life * 0.95, id + 13);

      /* 2–4 short slanted speed streaks; never a horizontal barcode */
      if (!low) {
        var sn = 4;
        for (var si = 0; si < sn; si++) {
          var sside = si % 2 ? 1 : -1;
          var yy = sside * spread * (0.56 + 0.28 * hs(id, 70 + si));
          var x1 = Math.max(tailX0 + 10, Math.min(headX - 10, len - 16));
          var L = (22 + 14 * hs(id, 73 + si)) * (1 - 0.30 * u);
          var x0 = Math.max(tailX0, x1 - L);
          pxLine(ctx, x0, yy, x1, yy - sside * 10, COL.deep, life * 0.80, 4);
          pxLine(ctx, x0 + 2, yy, x1, yy - sside * 10, si % 2 ? COL.rose : COL.paleAsh, life * 0.84, 2);
        }
      }

      ashField(ctx, u, dur, life, id, low, low ? 2 : 8, 0, 0, 16, 14, 12, 0.08);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 3. curse fan (3-4 unequal tongues) */
  function curseFan(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 20)) R = 200;
    var arc = +fx.arc; if (!(arc > 0.4)) arc = 2.15; arc = clamp(arc, 0.4, TAU);
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.68, 1, u)) * endFade;
    if (life <= 0.004) return;
    var half = arc * 0.5, big = R >= 220;
    var headR = R * (0.54 + 0.32 * easeOut(clamp(u / 0.34, 0, 1)));
    if (headR > R * 0.86) headR = R * 0.86;
    var tailR = R * 0.24 * smooth(0.32, 0.94, u);
    var phase = TAU * 2.0 * dur * u + hs(id, 2) * TAU;

    var lanes = low ? [{ th: 0.06, len: 0.98, size: 1.0, wid: 1.0 }] : (big ? [
      { th: -0.62, len: 0.82, size: 0.78, wid: 0.74 },
      { th: -0.16, len: 1.00, size: 1.00, wid: 1.00 },
      { th: 0.30, len: 0.88, size: 0.72, wid: 0.68 },
      { th: 0.64, len: 0.64, size: 0.56, wid: 0.48 }
    ] : [
      { th: -0.55, len: 0.84, size: 0.80, wid: 0.78 },
      { th: 0.02, len: 1.00, size: 1.00, wid: 1.00 },
      { th: 0.52, len: 0.70, size: 0.66, wid: 0.56 }
    ]);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li];
        var base = ang + ln.th * half + (hs(id, 10 + li) - 0.5) * 0.10;
        var endR = Math.min(R * 0.88, Math.max(tailR + 12, headR * ln.len));
        var startR = Math.max(4, tailR + R * 0.025 * (li % 2));
        var maxW = clamp(R * 0.070 * ln.wid, 6, big ? 18 : 14);
        var wob = (0.06 + 0.04 * hs(id, 20 + li)) * (s > 0 ? 1 : -1);
        var phL = phase + li * 1.35 + hs(id, 23 + li) * 1.2;
        var thetaFn = (function (b, w, p) { return function (t) { return b + w * Math.sin(t * PI * 1.5 + p) * (1 - 0.25 * t); }; })(base, wob, phL);
        var rFn = (function (r0, r1) { return function (t) { return lerp(r0, r1, t) * (1 + 0.015 * Math.sin(t * 7 + phL)); }; })(startR, endR);
        var xFn = function (t) { return Math.cos(thetaFn(t)) * rFn(t); };
        var yFn = function (t) { return Math.sin(thetaFn(t)) * rFn(t); };
        var maxWC = maxW;
        var wFn = function (t) { return 2 + (maxWC - 2) * Math.pow(smooth(0.05, 0.92, t), 1.25); };
        var brk = brokenFn(id + li * 17, 2, 0.06);
        strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? DARK_LOW : DARK_LAYERS, life * (li === 1 || low ? 1 : 0.90), function (t, q) { return q < 0.64 && brk(t, q); });

        /* head crest at the lane tip, capped inside 0.95R */
        var he = thetaFn(1);
        var hbR = Math.min(endR - R * 0.035, R * 0.875);
        var hx = Math.cos(he) * hbR, hy = Math.sin(he) * hbR;
        var cs = clamp(R * 0.16 * ln.size, 18, 54);
        cs = Math.min(cs, Math.max(12, R * 0.945 - Math.hypot(hx, hy) - R * 0.02));
        darkCrest(ctx, hx, hy, he, cs, life * (li === 1 || low ? 1 : 0.90), low, (id ^ (0x2f11 + li * 113)) & 0x7fffffff, true);
        /* torn banner streamer from two lane shoulders */
        if (!low && li < 2) {
          bannerStrip(ctx, hx * 0.72, hy * 0.72, he + 1.2, R * 0.20, 5, life * 0.82 * (li ? 0.72 : 1), id + 57 + li, low);
        }
        /* detached ash/shards ahead of head */
        if (!low) {
          for (var fl = 0; fl < 2; fl++) {
            var fa = he + (hs(id, 50 + li * 3 + fl) - 0.5) * 0.25;
            var fr = Math.min(R * 0.94, hbR + cs * (0.70 + 0.16 * fl));
            pxCell(ctx, Math.cos(fa) * fr, Math.sin(fa) * fr, fl ? 4 : 2, fl ? 2 : 4, fl ? COL.ash : COL.paleAsh, life * 0.84);
          }
        }
      }

      /* one low dark echo crescent near the cone throat, normal only */
      if (!low) {
        var er = Math.min(R * 0.64, headR * 0.62);
        var ea0 = ang - half * 0.55, ea1 = ang + half * 0.30;
        var exFn = function (q) { var a = lerp(ea0, ea1, q); return Math.cos(a) * er * (0.96 + 0.04 * q); };
        var eyFn = function (q) { var a = lerp(ea0, ea1, q); return Math.sin(a) * er * (0.96 + 0.04 * q); };
        var eb = brokenFn(id + 77, 2, 0.07);
        strokeFn(ctx, exFn, eyFn, 0, 1, function (q) { return 2 + 5 * q; }, COL.deep, life * 0.76, eb);
        strokeFn(ctx, exFn, eyFn, 0.06, 0.94, function (q) { return 2 + 2 * q; }, COL.rose, life * 0.84, eb);
        strokeFn(ctx, exFn, eyFn, 0.68, 0.90, function () { return 2; }, COL.pale, life * 0.88, null);
      }

      /* 2-3 curved dark speed strokes at cone edges */
      if (!low) {
        for (var wi = 0; wi < 2; wi++) {
          var wa = ang + (wi % 2 ? 1 : -1) * half * (0.60 + 0.20 * hs(id, 60 + wi));
          var wr0 = R * (0.32 + 0.16 * hs(id, 62 + wi)), wr1 = Math.min(R * 0.92, wr0 + R * (0.26 + 0.12 * hs(id, 64 + wi)));
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, COL.deep, life * 0.78, 4);
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, COL.rose, life * 0.84, 2);
        }
      }
      ashField(ctx, u, dur, life, id, low, low ? 2 : (big ? 16 : 9), 0, 0, R * 0.74, R * 0.58, 16, 0.08);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 4. curse ring (status; asymmetric flame crescent + pin) */
  function curseRing(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 12)) R = 120;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.70 * smooth(0.64, 1, u)) * endFade;
    if (life <= 0.004) return;

    var rr = R * (0.50 + 0.32 * easeOut(clamp(u / 0.38, 0, 1)));
    if (rr > R * 0.82) rr = R * 0.82;
    var phase = TAU * 2.0 * dur * u + hs(id, 2) * TAU;
    var headA = -PI * (0.42 + 0.38 * hs(id, 4));
    var span = (low ? 2.4 : 4.15) * (0.88 + 0.12 * easeOut(clamp(u / 0.5, 0, 1)));
    var tailQ = 0.42 * smooth(0.18, 0.95, u);
    var thick = clamp(R * 0.150, 8, 22);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* main dark flame crescent, one sweep, heavy head and broken tail */
      var aTail = headA - s * span;
      var angFn = function (q) { return aTail + s * span * q; };
      var radFn = function (q) {
        return Math.min(R * 0.92, rr * (0.85 + 0.15 * q) + Math.sin(q * PI * 2.2 + phase * 0.3) * R * 0.014);
      };
      var xFn = function (q) { return Math.cos(angFn(q)) * radFn(q); };
      var yFn = function (q) { return Math.sin(angFn(q)) * radFn(q); };
      var wFn = function (q) {
        var uq = clamp((q - tailQ) / (1 - tailQ), 0, 1);
        return 2 + (thick - 2) * Math.pow(smooth(0.16, 0.96, uq), 1.6);
      };
      var brk = brokenFn(id + 3, low ? 1 : 2, 0.045);
      strokeLayers(ctx, xFn, yFn, tailQ, 1, wFn, low ? DARK_LOW : DARK_LAYERS, life, function (t, q) { return q < 0.60 && brk(t, q); });

      /* one short auxiliary ash arc at a different radius/centre (not a second ring) */
      if (!low) {
        var er = Math.min(R * 0.52, rr * 0.62);
        var ea0 = headA + PI * 0.72, espan = 0.62 + 0.18 * hs(id, 5);
        var exFn = function (q) { var a = ea0 + s * espan * q; return Math.cos(a) * er; };
        var eyFn = function (q) { var a = ea0 + s * espan * q; return Math.sin(a) * er; };
        strokeFn(ctx, exFn, eyFn, 0, 1, function (q) { return 2 + 4 * q; }, COL.deep, life * 0.78, brokenFn(id + 8, 2, 0.075));
        strokeFn(ctx, exFn, eyFn, 0.10, 0.94, function (q) { return 2 + 2 * q; }, COL.rose, life * 0.84, brokenFn(id + 8, 2, 0.075));
        strokeFn(ctx, exFn, eyFn, 0.68, 0.88, function () { return 2; }, COL.pale, life * 0.88, null);
      }

      /* head crest + flag shred, at the arc's heavy end */
      var hRad = Math.min(R * 0.84, rr);
      var hx = Math.cos(headA) * hRad, hy = Math.sin(headA) * hRad;
      var cs = clamp(R * 0.18, 16, 42);
      cs = Math.min(cs, Math.max(10, R * 0.94 - hRad - 2));
      darkCrest(ctx, hx, hy, headA + s * 0.30, cs, life, low, (id ^ 0x2b71) & 0x7fffffff, true);
      if (!low) bannerStrip(ctx, Math.cos(headA + s * 0.5) * rr * 0.72, Math.sin(headA + s * 0.5) * rr * 0.72, headA + 1.45, R * 0.22, 5, life * 0.82, id + 21, low);

      /* centre: hot core slit + curse pin (hex/diamond, no cross) */
      pixelDisc(ctx, 0, 0, clamp(R * 0.15, 8, 18), COL.deep, life * 0.78, id);
      pixelDisc(ctx, 0, 0, clamp(R * 0.09, 5, 11), COL.rose, life * 0.84, id + 5);
      nailMark(ctx, 0, -R * 0.02, clamp(R * 0.15, 8, 20), life, low);
      darkGlint(ctx, 0, -R * 0.02, clamp(R * 0.12, 6, 12), life * 0.94, id + 7);

      /* tail flakes drifting out/back, independent of main fade */
      if (!low) {
        for (var fi = 0; fi < 4; fi++) {
          var fa = aTail + s * (0.18 + fi * 0.22);
          var fr = rr * (0.64 + 0.06 * fi) + (6 + 5 * u) * (fi % 2 ? 1 : -1);
          fr = Math.max(R * 0.22, Math.min(R * 0.90, fr));
          pxCell(ctx, Math.cos(fa) * fr, Math.sin(fa) * fr, fi % 2 ? 4 : 2, fi % 2 ? 2 : 4, fi % 3 === 0 ? COL.paleAsh : COL.ash, life * (0.68 + 0.30 * (1 - u)));
        }
      }
      ashField(ctx, u, dur, life, id, low, low ? 2 : 7, 0, 0, R * 1.3, R * 0.95, R * 0.6, 0.08);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 5. curse burst (skill ring; asymmetric multi-lobe) */
  function curseBurst(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 20)) R = 115;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.70 * smooth(0.64, 1, u)) * endFade;
    if (life <= 0.004) return;

    var exp = 0.62 + 0.31 * easeOut(clamp(u / 0.38, 0, 1));
    if (exp > 0.93) exp = 0.93;
    var phase = TAU * 2.0 * dur * u + hs(id, 2) * TAU;
    var nLobes = low ? 2 : 4;
    var baseAng = -PI * (0.25 + 0.40 * hs(id, 3));
    var specs = [
      { a: 0.00, len: 0.86, wid: 0.27, bend: 0.22 },
      { a: 1.78, len: 0.67, wid: 0.23, bend: -0.26 },
      { a: 3.42, len: 0.74, wid: 0.21, bend: 0.18 },
      { a: 4.72, len: 0.55, wid: 0.18, bend: -0.22 }
    ];

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* short inner crescent (partial, no full ring) orbiting the hot core */
      if (!low) {
        var cr = R * 0.34 * exp + R * 0.10, a0 = baseAng + 0.6 + phase * 0.12, aSpan = 1.20;
        var cxFn = function (q) { var a = a0 + q * aSpan; return Math.cos(a) * cr; };
        var cyFn = function (q) { var a = a0 + q * aSpan; return Math.sin(a) * cr; };
        strokeFn(ctx, cxFn, cyFn, 0, 1, function (q) { return 2 + 6 * q; }, COL.deep, life * 0.78, brokenFn(id + 9, 2, 0.08));
        strokeFn(ctx, cxFn, cyFn, 0.08, 0.94, function (q) { return 2 + 3 * q; }, COL.rose, life * 0.84, brokenFn(id + 9, 2, 0.08));
        strokeFn(ctx, cxFn, cyFn, 0.62, 0.9, function () { return 2; }, COL.pale, life * 0.88, null);
      }

      /* asymmetric dark flame petals; each is a curved lobe with its own length and bend */
      for (var li = 0; li < nLobes; li++) {
        var sp = specs[li];
        var a = baseAng + sp.a * s + 0.06 * Math.sin(phase + li * 1.8);
        var total = R * (sp.len * exp) * (low ? (li === 0 ? 1.0 : 0.68) : 1);
        total = Math.min(R * 0.94, total);
        var start = R * 0.10;
        var lobeLen = Math.max(8, total - start);
        var bx = Math.cos(a) * start, by = Math.sin(a) * start;
        var wid = clamp(R * sp.wid * exp, 6, 30);
        darkLobe(ctx, bx, by, a, lobeLen, wid, s * sp.bend, life * (li === 0 ? 1 : 0.90), low, id + 31 + li * 47, li === 0);
        if (!low) {
          /* one flame-shard / ash fleck beyond the tip, within 0.95R */
          var fr = Math.min(R * 0.95, total + R * 0.04);
          pxCell(ctx, Math.cos(a + 0.3) * fr, Math.sin(a + 0.3) * fr, 4, 2, li % 2 ? COL.paleAsh : COL.rose, life * 0.84);
        }
      }

      /* centre white-hot core (small pixel disc, no wide flat blob) */
      pixelDisc(ctx, 0, 0, clamp(R * 0.13, 7, 18), COL.deep, life * 0.90, id);
      pixelDisc(ctx, 0, 0, clamp(R * 0.085, 4, 11), COL.rose, life * 0.92, id + 3);
      pixelDisc(ctx, 0, 0, clamp(R * 0.042, 3, 7), COL.pale, life * 0.96, id + 6);
      pxCell(ctx, 0, 0, clamp(R * 0.036, 4, 7), clamp(R * 0.036, 4, 7), COL.hot, life);
      darkGlint(ctx, 0, 0, clamp(R * 0.11, 6, 14), life * 0.95, id + 12);

      /* torn flag strip from the primary lobe shoulder */
      if (!low) bannerStrip(ctx, Math.cos(baseAng + 0.42) * R * 0.42, Math.sin(baseAng + 0.42) * R * 0.42, baseAng + 1.35, R * 0.20, 5, life * 0.82, id + 51, low);

      ashField(ctx, u, dur, life, id, low, low ? 2 : 11, 0, 0, R * 0.86, R * 0.76, R * 0.45, 0.08);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 6. NP curse burst (spiral dark flame pinwheel) */
  function curseBurstNp(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 80)) R = 198;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.70 * smooth(0.64, 1, u)) * endFade;
    if (life <= 0.004) return;

    var exp = 0.56 + 0.34 * easeOut(clamp(u / 0.42, 0, 1));
    if (exp > 0.90) exp = 0.90;
    var phase = TAU * 1.8 * dur * u + hs(id, 2) * TAU;

    /* 4 unequal arms: differing start angles, sweep, end radius, thickness. */
    var armDefs = [
      { a0: 0.20, sweep: 0.92, end: 0.89, wid: 1.00, bend: 0.24 },
      { a0: 1.72, sweep: 0.66, end: 0.72, wid: 0.72, bend: 0.32 },
      { a0: 3.10, sweep: 1.02, end: 0.82, wid: 0.86, bend: 0.20 },
      { a0: 4.52, sweep: 0.54, end: 0.63, wid: 0.58, bend: 0.28 }
    ];
    var nArms = low ? 2 : 4;

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* orbiting smoke crescents: 2 unequal partial arcs at different centers, not rings */
      if (!low) {
        for (var ci = 0; ci < 2; ci++) {
          var cr = R * (0.26 + 0.12 * ci) * (0.40 + 0.60 * exp);
          var c0 = -PI * 0.45 + ci * PI * 1.18 + phase * (ci ? -0.11 : 0.10);
          var cspan = 1.25 - ci * 0.40;
          var cx0 = Math.cos(ci * 1.7) * R * 0.04, cy0 = Math.sin(ci * 1.3) * R * 0.03;
          var cxFn = function (q) { var a = c0 + q * cspan; return cx0 + Math.cos(a) * cr * (0.94 + 0.06 * q); };
          var cyFn = function (q) { var a = c0 + q * cspan; return cy0 + Math.sin(a) * cr * (0.94 + 0.06 * q); };
          var cb = brokenFn(id + 8 + ci, 2, 0.075);
          strokeFn(ctx, cxFn, cyFn, 0, 1, function (q) { return 2 + (ci ? 5 : 8) * q; }, COL.deep, life * 0.76, cb);
          strokeFn(ctx, cxFn, cyFn, 0.08, 0.94, function (q) { return 2 + (ci ? 2 : 4) * q; }, ci ? COL.rose : COL.body, life * 0.84, cb);
          strokeFn(ctx, cxFn, cyFn, 0.64, 0.90, function () { return 2; }, COL.pale, life * 0.88, null);
        }
      }

      /* spiral flame arms: r from inner to outer, angle swept, thickness rises to heavy head */
      for (var li = 0; li < nArms; li++) {
        var ad = armDefs[li];
        var a0 = ad.a0 + (s > 0 ? 0 : PI * 0.5) + 0.10 * Math.sin(phase * 0.6 + li);
        var sweep = ad.sweep * (0.86 + 0.14 * easeOut(clamp(u / 0.55, 0, 1))) * s;
        var r0 = R * (0.12 + 0.02 * li);
        var r1 = R * ad.end * exp;
        if (r1 > R * 0.89) r1 = R * 0.89;
        var armThick = clamp(R * 0.075 * ad.wid, 9, 24);
        var armFnX = (function (aC, swC, r0C, r1C, bendC) {
          return function (q) {
            var a = aC + swC * q;
            var r = lerp(r0C, r1C, q) * (1 + 0.03 * Math.sin(q * PI * 2 + bendC * 10));
            return Math.cos(a) * r;
          };
        })(a0, sweep, r0, r1, ad.bend);
        var armFnY = (function (aC, swC, r0C, r1C, bendC) {
          return function (q) {
            var a = aC + swC * q;
            var r = lerp(r0C, r1C, q) * (1 + 0.03 * Math.sin(q * PI * 2 + bendC * 10));
            return Math.sin(a) * r;
          };
        })(a0, sweep, r0, r1, ad.bend);
        var armW = function (q) { return 2 + (armThick - 2) * Math.pow(smooth(0.04, 0.93, q), 1.35); };
        var armBrk = brokenFn(id + 20 + li, 2, 0.045);
        strokeLayers(ctx, armFnX, armFnY, 0, 1, armW, low ? DARK_LOW : DARK_LAYERS, life * (li === 0 ? 1 : 0.92), function (t, q) { return q < 0.56 && armBrk(t, q); });

        /* big crest at the arm's outer head; cap inside 0.95R */
        var endA0 = a0 + sweep;
        var hx = armFnX(1), hy = armFnY(1);
        var cs = clamp(R * 0.155 * ad.wid, 20, 48);
        var hr = Math.hypot(hx, hy);
        cs = Math.min(cs, Math.max(12, R * 0.95 - hr - R * 0.015));
        darkCrest(ctx, Math.cos(endA0) * Math.min(hr, R * 0.86), Math.sin(endA0) * Math.min(hr, R * 0.86), endA0 + (s > 0 ? 0.68 : -0.68), cs, life * (li === 0 ? 1 : 0.90), low, (id ^ (0x2b71 + li * 89)) & 0x7fffffff, true);

        /* torn banner / ash flakes trailing the arm */
        if (!low) {
          var bt = 0.56 + 0.12 * li;
          bannerStrip(ctx, armFnX(bt), armFnY(bt), endA0 + (s > 0 ? -0.2 : 0.2), R * (0.11 + 0.03 * li), 4, life * 0.82, id + 70 + li, low);
          var shardA = endA0 + (hs(id, 80 + li) - 0.5) * 0.5, shardR = Math.min(R * 0.95, hr + R * 0.045);
          pxCell(ctx, Math.cos(shardA) * shardR, Math.sin(shardA) * shardR, 4, 2, li % 2 ? COL.paleAsh : COL.rose, life * 0.86);
        }
      }

      /* centre: white-hot core with dark petals, no full disk fill */
      var coreR = clamp(R * 0.12, 10, 22);
      for (var ci2 = 0; ci2 < 5; ci2++) {
        var ca = -PI * 0.5 + ci2 * TAU / 5 + (hs(id, 90 + ci2) - 0.5) * 0.25;
        darkLobe(ctx, Math.cos(ca) * coreR * 0.2, Math.sin(ca) * coreR * 0.2, ca, coreR * (1.0 + 0.25 * hs(id, 93 + ci2)), coreR * 0.72, 0.22, life, low, id + 100 + ci2, false);
      }
      pixelDisc(ctx, 0, 0, clamp(coreR * 0.52, 4, 11), COL.rose, life * 0.94, id + 39);
      pixelDisc(ctx, 0, 0, clamp(coreR * 0.27, 3, 6), COL.hot, life);
      darkGlint(ctx, 0, 0, clamp(coreR * 0.9, 8, 16), life * 0.95, id + 43);

      /* embers/ash field across the domain */
      ashField(ctx, u, dur, life, id, low, low ? 3 : 20, 0, 0, R * 0.82, R * 0.78, R * 0.50, 0.08);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 7. brand ring (field; 3 claw sigil, no ring wall) */
  function brandRing(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 16)) R = 99;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var intro = 0.68 + 0.32 * smooth(0, 0.08, u);
    var life = intro * endFade;
    if (life <= 0.004) return;
    var phase = TAU * u * dur * 0.50 + hs(id, 2) * TAU;
    var pulse = 0.94 + 0.06 * Math.sin(phase);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* partial ground ellipse: two disconnected pieces, different centres/offsets (no full ring) */
      var rx = R * 0.84, ry = R * 0.48;
      var e1 = function (q) { var a = 0.18 + q * 1.05; return [Math.cos(a) * rx, R * 0.05 + Math.sin(a) * ry]; };
      var e2 = function (q) { var a = -2.72 + q * 0.72; return [Math.cos(a) * rx * 0.82 - R * 0.04, R * 0.02 + Math.sin(a) * ry * 0.82]; };
      strokeFn(ctx, function (q) { return e1(q)[0]; }, function (q) { return e1(q)[1]; }, 0, 1, function () { return 6; }, COL.deep, life * 0.82, brokenFn(id + 3, 2, 0.06));
      strokeFn(ctx, function (q) { return e1(q)[0]; }, function (q) { return e1(q)[1]; }, 0.06, 0.94, function () { return 2; }, COL.rose, life * 0.84, brokenFn(id + 3, 2, 0.06));
      strokeFn(ctx, function (q) { return e1(q)[0]; }, function (q) { return e1(q)[1]; }, 0.62, 0.88, function () { return 2; }, COL.pale, life * 0.88, null);
      strokeFn(ctx, function (q) { return e2(q)[0]; }, function (q) { return e2(q)[1]; }, 0, 1, function () { return 4; }, COL.deep, life * 0.74, brokenFn(id + 5, 2, 0.07));
      strokeFn(ctx, function (q) { return e2(q)[0]; }, function (q) { return e2(q)[1]; }, 0.06, 0.94, function () { return 2; }, COL.tone, life * 0.80, brokenFn(id + 5, 2, 0.07));

      /* 3 curved claw-flame brand strokes in an asymmetric triskelion; heavy outer heads */
      var nArms = low ? 1 : 3;
      var defs = [
        { a0: -2.35, sweep: 2.05, r0: 0.13, r1: 0.80, wid: 1.0, bend: 0.20 },
        { a0: 0.95, sweep: 1.55, r0: 0.16, r1: 0.68, wid: 0.78, bend: 0.26 },
        { a0: 3.36, sweep: 1.80, r0: 0.12, r1: 0.75, wid: 0.88, bend: 0.22 }
      ];
      for (var li = 0; li < nArms; li++) {
        var ad = defs[li];
        var a0 = ad.a0 + 0.10 * Math.sin(phase * 0.5 + li) + (s > 0 ? 0 : 0.4);
        var sw = ad.sweep * s;
        var armThick = clamp(R * 0.095 * ad.wid * pulse, 7, 22);
        var fnX = (function (aC, swC, r0C, r1C, bendC) {
          return function (q) { var a = aC + swC * q; var r = lerp(r0C, r1C, q) * R; return Math.cos(a) * r * (1 + 0.05 * Math.sin(q * PI + bendC * 6)); };
        })(a0, sw, ad.r0, ad.r1, ad.bend);
        var fnY = (function (aC, swC, r0C, r1C, bendC) {
          return function (q) { var a = aC + swC * q; var r = lerp(r0C, r1C, q) * R; return Math.sin(a) * r * (1 + 0.05 * Math.sin(q * PI + bendC * 6)); };
        })(a0, sw, ad.r0, ad.r1, ad.bend);
        var armW = function (q) { return 2 + (armThick - 2) * Math.pow(smooth(0.04, 0.92, q), 1.30); };
        strokeLayers(ctx, fnX, fnY, 0, 1, armW, low ? DARK_LOW : DARK_LAYERS, life, function (t, q) { return q < 0.58 && brokenFn(id + 10 + li, 2, 0.055)(t, q); });
        var endA0 = a0 + sw;
        var hx = fnX(1), hy = fnY(1);
        var hr = Math.hypot(hx, hy);
        var cs = clamp(R * 0.14 * ad.wid, 12, 28);
        cs = Math.min(cs, Math.max(8, R * 0.94 - hr - 2));
        darkCrest(ctx, hx, hy, endA0 + (s > 0 ? 0.58 : -0.58), cs, life * 0.94, low, (id ^ (0x2b71 + li * 53)) & 0x7fffffff, true);
        /* nail/escutcheon marks at the head and root, not a cross */
        nailMark(ctx, Math.cos(endA0) * R * 0.21, Math.sin(endA0) * R * 0.21, clamp(R * 0.085, 5, 10), life * 0.88, low);
        bannerStrip(ctx, fnX(0.45), fnY(0.45), endA0 - 0.4 * s, R * 0.16, 4, life * 0.78, id + 60 + li, low);
      }

      /* centre sigil: small hot core + nail, no huge disc */
      var cr = clamp(R * 0.13, 6, 14);
      pixelDisc(ctx, 0, 0, cr, COL.deep, life * 0.82, id);
      pixelDisc(ctx, 0, 0, cr * 0.58, COL.rose, life * 0.86, id + 4);
      nailMark(ctx, 0, 0, cr * 1.0, life, low);
      darkGlint(ctx, 0, 0, cr * 1.1, life * 0.94, id + 8);

      ashField(ctx, u, dur, life, id, low, low ? 2 : 8, 0, 0, R * 0.76, R * 0.56, R * 0.30, 0.08);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 8. ward circle (status; twisted flame wreath, no cross bars) */
  function wardCircle(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 12)) R = 62;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.64, 1, u)) * endFade;
    if (life <= 0.004) return;
    var phase = TAU * 1.8 * dur * u + hs(id, 2) * TAU;
    var open = 0.66 + 0.32 * easeOut(clamp(u / 0.38, 0, 1));

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* two S-curved flame ribbons crossing as a twisted wreath, not parallel bars */
      for (var li = 0; li < (low ? 1 : 2); li++) {
        var sign = li ? -1 : 1;
        var a0 = -PI * (li ? 0.72 : 0.28) + 0.08 * Math.sin(phase + li);
        var a1 = a0 + sign * PI * (0.94 + 0.10 * li) * (s > 0 ? 1 : -1);
        var rBase = R * (0.55 + 0.07 * li);
        var xFn = (function (aC, rC, sC) {
          return function (q) {
            var a = aC + (sC > 0 ? 1 : -1) * q * PI * 1.55;
            var rr = rC * (0.78 + 0.22 * q) + Math.sin(q * PI * 2.2) * R * 0.055;
            return Math.cos(a) * rr;
          };
        })(a0, rBase, (li ? -1 : 1));
        var yFn = (function (aC, rC, sC) {
          return function (q) {
            var a = aC + (sC > 0 ? 1 : -1) * q * PI * 1.55;
            var rr = rC * (0.78 + 0.22 * q) + Math.sin(q * PI * 2.2) * R * 0.055;
            return Math.sin(a) * rr * 0.90;
          };
        })(a0, rBase, (li ? -1 : 1));
        var thick = clamp(R * 0.15, 6, 16);
        var wFn = function (q) { return 2 + (thick - 2) * Math.pow(smooth(0.05, 0.92, q), 1.35); };
        var brk = brokenFn(id + 4 + li * 7, 2, 0.06);
        strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? DARK_LOW : DARK_LAYERS, life * (li ? 0.88 : 1), function (t, q) { return q < 0.58 && brk(t, q); });
        /* head crest at outer end, capped */
        var he = a0 + (li ? -1 : 1) * PI * 1.55;
        var endX = xFn(1), endY = yFn(1), er = Math.hypot(endX, endY);
        var cs = clamp(R * 0.19, 12, 28);
        cs = Math.min(cs, Math.max(8, R * 0.94 - er - 2));
        darkCrest(ctx, endX, endY, he + 0.63, cs, life * 0.94, low, (id ^ (0x2f11 + li * 67)) & 0x7fffffff, true);
        if (!low && li === 0) bannerStrip(ctx, endX * 0.6, endY * 0.6, he + 1.0, R * 0.26, 4, life * 0.80, id + 31, low);
      }

      /* inner hot core + small ward nail, no solid disc */
      var cr = clamp(R * 0.12, 5, 11);
      pixelDisc(ctx, 0, 0, cr * open, COL.deep, life * 0.82, id);
      pixelDisc(ctx, 0, 0, cr * open * 0.55, COL.rose, life * 0.88, id + 4);
      nailMark(ctx, 0, -R * 0.01, cr * 0.9, life, low);
      darkGlint(ctx, 0, 0, cr * 1.05, life * 0.94, id + 8);

      /* partial inner arc + ash, all within 0.92R */
      if (!low) {
        var ar = R * 0.34 * open, aa0 = -PI * 0.25 + phase * 0.10;
        var axFn = function (q) { var a = aa0 + q * 1.38; return Math.cos(a) * ar; };
        var ayFn = function (q) { var a = aa0 + q * 1.38; return Math.sin(a) * ar; };
        strokeFn(ctx, axFn, ayFn, 0, 1, function (q) { return 2 + 4 * q; }, COL.deep, life * 0.78, brokenFn(id + 12, 2, 0.08));
        strokeFn(ctx, axFn, ayFn, 0.08, 0.92, function (q) { return 2 + 2 * q; }, COL.rose, life * 0.84, brokenFn(id + 12, 2, 0.08));
        strokeFn(ctx, axFn, ayFn, 0.62, 0.88, function () { return 2; }, COL.pale, life * 0.88, null);
      }
      ashField(ctx, u, dur, life, id, low, low ? 2 : 5, 0, 0, R * 0.72, R * 0.60, R * 0.30, 0.06);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- routes */
  function withContact(fn) {
    return function (ctx, fx, u, low, state, env) {
      fn(ctx, fx, u, low, state, env);
      if (AllFX.fire && typeof AllFX.fire.draw === 'function') AllFX.fire.draw(ctx, fx, u, low, state, env);
      return true;
    };
  }

  AllFX.register({
    id: 'jalter.curse.ray', ownerDef: 'jalter', kinds: ['curse'], shapes: ['line'],
    match: {}, tier: 'basic', priority: 200,
    replaceStock: true, suppressGlow: true, suppressSwing: true, draw: withContact(curseRay)
  });
  AllFX.register({
    id: 'jalter.curse.fan', ownerDef: 'jalter', kinds: ['curse'], shapes: ['fan'],
    match: {}, tier: 'skill', priority: 200,
    replaceStock: true, suppressGlow: true, suppressSwing: true, draw: withContact(curseFan)
  });
  AllFX.register({
    id: 'jalter.curse.ring', ownerDef: 'jalter', kinds: ['curse'], shapes: ['ring'],
    match: {}, tier: 'status', priority: 200,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: withContact(curseRing)
  });
  AllFX.register({
    id: 'jalter.curseLine.line', ownerDef: 'jalter', kinds: ['curseLine'], shapes: ['line'],
    match: {}, tier: 'skill', priority: 200,
    replaceStock: true, suppressGlow: true, suppressSwing: true, draw: withContact(curseLine)
  });
  AllFX.register({
    id: 'jalter.curseBurst.ringNp', ownerDef: 'jalter', kinds: ['curseBurst'], shapes: ['ring'],
    match: { radiusMin: 190 }, tier: 'np', priority: 240,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: withContact(curseBurstNp)
  });
  AllFX.register({
    id: 'jalter.curseBurst.ring', ownerDef: 'jalter', kinds: ['curseBurst'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 200,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: withContact(curseBurst)
  });
  AllFX.register({
    id: 'jalter.brand.ring', ownerDef: 'jalter', kinds: ['brand'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 150,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: withContact(brandRing)
  });
  AllFX.register({
    id: 'jalter.ward.circle', ownerDef: 'jalter', kinds: ['ward'], shapes: ['circle'],
    match: {}, tier: 'status', priority: 200,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: withContact(wardCircle)
  });

  NS.jalter = {
    COL: COL, curseRay: curseRay, curseLine: curseLine, curseFan: curseFan, curseRing: curseRing,
    curseBurst: curseBurst, curseBurstNp: curseBurstNp, brandRing: brandRing, wardCircle: wardCircle,
    darkLobe: darkLobe, darkCrest: darkCrest
  };
})(typeof window !== 'undefined' ? window : globalThis);
