/* AllFX hero module — 贞德〔Alter〕 / jalter (V4 FGO NP five-beat rebuild 2026-12-18)
 * 母题：黑旗 + 旗桩 + 黑赤紫暗焰 + 灰烬 + 咒印钉（FGO 宝具「La Grondement Du Haine / 咆哮吧，吾之愤怒」）。
 * 宝具五段式（纯渲染；NP fx 时长 0.28s，brand 139 field 实际承载 4.0s）：
 *   起手 curseBurst(hit===end) → 裂纹法阵 + 8 旗桩升起 + 螺旋聚焰 + 卷旗黑旗 + 中心星芒 + 铭牌淡入；
 *   释放 curseBurst(hit===start) → 屏幕中心受限闪白 + 地面冲击弧/地裂 + 8 旗桩 + 中央大黑旗展开
 *        + 黑赤紫火柱 + 余烬/灰烬 + 铭牌；
 *   主体/环境/余韵 brand(radius>=100, 4s) → 0-1.25s 旗桩/黑旗/火柱强余韵；1.25-2.35s 旗桩炭化下沉、黑旗烧尽；
 *        2.4-3.6s 焦土环/地裂余烟与紫烟，endFade 收束；之后交给 AllFXAfterglow。
 * 配色以黑/绯红为主、紫焰为辅（原稿偏紫，已修正）：deep=黑红底、body/rose=赤红、violet=紫。
 * 铭牌与全队同一套：1024 空间顶部居中固定 y，Georgia 英文名 + 微软雅黑副标（与 artoria/alter 的 drawNpPlate 同版）。
 * 纯渲染：只读 fx；确定性 hash(actionId,i)；无 Math.random/Date/performance.now；save/restore 成对。
 * 路由：curse.ray / curse.fan / curse.ring / curseLine.line / curseBurst.ringNp / curseBurst.ring /
 *        brand.npAfterglow(radius>=100) / brand.ring / ward.circle
 */
(function (root) {
  'use strict';
  var AllFX = root.AllFX;
  if (!AllFX || typeof AllFX.register !== 'function') throw new Error('AllFX core must load before jalter.js');

  var PI = Math.PI, TAU = PI * 2, G = 2;
  /* Black / crimson flame with a violet secondary tongue (FGO Jalter NP palette). */
  var COL = {
    ink: '#10060c', abyss: '#1a0810', deep: '#2b0912', mid: '#48101c', body: '#701524',
    rose: '#b51d31', tone: '#e84146', pale: '#ffb49b', hot: '#fff3e1', ember: '#ff9a3c',
    gold: '#f7cf6a', ash: '#4d282f', paleAsh: '#8f5c56', flag: '#150a10',
    violet: '#8a2f9e', violetDeep: '#4e1658', violetPale: '#e2a4f0'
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

  /* Dark-flame layers: black-maroon outer → crimson body → scarlet edge → violet second tongue → pale inner → hot belly. */
  var DARK_LAYERS = [
    { w: 1.00, c: COL.deep, a: 0.97, s0: 0.00, s1: 1.00 },
    { w: 0.84, c: COL.body, a: 0.96, s0: 0.02, s1: 0.98 },
    { w: 0.62, c: COL.rose, a: 0.95, s0: 0.08, s1: 0.94 },
    { w: 0.40, c: COL.violet, a: 0.86, s0: 0.18, s1: 0.88 },
    { w: 0.18, c: COL.pale, a: 0.94, s0: 0.42, s1: 0.82 },
    { w: 0.085, c: COL.hot, a: 0.99, s0: 0.55, s1: 0.76 }
  ];
  var DARK_LOW = [
    { w: 1.00, c: COL.deep, a: 0.98, s0: 0.00, s1: 1.00 },
    { w: 0.82, c: COL.body, a: 0.96, s0: 0.04, s1: 0.98 },
    { w: 0.46, c: COL.rose, a: 0.95, s0: 0.20, s1: 0.90 },
    { w: 0.19, c: COL.pale, a: 0.95, s0: 0.48, s1: 0.80 },
    { w: 0.085, c: COL.hot, a: 0.99, s0: 0.58, s1: 0.76 }
  ];
  /* NP-only serpent-of-flame / white-hot layers (5 passes, cheaper than DARK_LAYERS). */
  var NP_FIRE_LAYERS = [
    { w: 1.00, c: COL.deep, a: 0.96, s0: 0.00, s1: 1.00 },
    { w: 0.70, c: COL.body, a: 0.97, s0: 0.02, s1: 0.98 },
    { w: 0.44, c: COL.rose, a: 0.96, s0: 0.12, s1: 0.94 },
    { w: 0.22, c: COL.tone, a: 0.94, s0: 0.34, s1: 0.88 },
    { w: 0.10, c: COL.hot, a: 0.98, s0: 0.58, s1: 0.80 }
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

  /* ================================================================
   * 6. NP KIT — 咆哮吧，吾之愤怒 / La Grondement Du Haine
   *    Five-beat arc, pure render (no state writes, deterministic hash only):
   *      起手  curseBurst(hit===end, 0.28s)      curse seal + intake spiral + 8 flag stakes rise + furled great banner + gathering flame + plate
   *      释放  curseBurst(hit===start, 0.28s)    bounded screen-centre flash + shock arcs + stakes erupt + great black banner unfurls
   *                                              + black-crimson-violet flame pillar + ground cracks + embers + plate
   *      主体/环境/余韵  brand(radius>=100, 4s)   0.00-1.25s full banner/stakes + decaying pillar; 1.25-2.35s stakes char & sink,
   *                                              banner burns down; 2.4-3.6s burnt ring/cracks + violet smoke; endFade closes
   *    Position contract: NP_STAKE ring coords and banner base are fixed absolute pixels so release and brand afterglow line up.
   * ================================================================ */
  var NP_SPEC = {
    en: 'LA GRONDEMENT DU HAINE', sub: "咆哮吧，吾之愤怒  ·  JEANNE D'ARC (ALTER)",
    gold: '#ff5268', pale: '#ffe4d9', name: 'jalter', np: 'La Grondement Du Haine'
  };
  var NP_PILLAR_H = 184, NP_PILLAR_W = 122, NP_CRACK_R = 200;
  var NP_STAKE = (function () {
    var out = [], hh = [74, 92, 64, 86, 78, 96, 68, 84];
    for (var k = 0; k < 8; k++) {
      var an = -PI * 0.5 + (k + 0.5) * TAU / 8 + (hs(0x4a17, k) - 0.5) * 0.10;
      var rr = 126 + 10 * hs(0x4a18, k);
      out.push({
        x: Math.round(Math.cos(an) * rr / 2) * 2, y: Math.round((Math.sin(an) * rr * 0.72 + 6) / 2) * 2,
        h: hh[k], a: an, seed: 4100 + k * 37, lean: (hs(0x4a19, k) - 0.5) * 0.08
      });
    }
    return out;
  })();

  /* Cast-shared nameplate: 1024-space top-centre, fixed y, same type stack as the rest of the cast. */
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

  /* broken ellipse arc in local coords (seal ring / ground shock). */
  function sealArc(ctx, rx, ry, a0, a1, color, alpha, th, skip) {
    if (alpha <= 0.004 || !(a1 > a0)) return;
    strokeFn(ctx,
      function (q) { return Math.cos(a0 + (a1 - a0) * q) * rx; },
      function (q) { return Math.sin(a0 + (a1 - a0) * q) * ry; }, 0, 1,
      function () { return th; }, color, alpha, skip || null);
  }

  /* One torn black flag stake: pole + spear tip + banner strip + crimson knot + socket ember. */
  function stakeDraw(ctx, st, hf, alpha, low, unfurl, wave) {
    if (alpha <= 0.004 || hf < 3) return;
    var sx = st.x, sy = st.y, tipX = sx + st.lean * hf, tipY = sy - hf;
    pxLine(ctx, sx, sy, tipX, tipY, COL.ink, alpha * 0.97, 4);
    pxLine(ctx, sx - 1, sy, tipX - 1, tipY, COL.deep, alpha * 0.95, 2);
    pxLine(ctx, sx - 2, sy, tipX - 2, tipY, COL.rose, alpha * 0.62, 2);
    pxCell(ctx, sx - 3, sy - hf * 0.5, 2, 8, COL.violetPale, alpha * 0.48);
    pxCell(ctx, tipX, tipY - 4, 4, 6, COL.rose, alpha * 0.97);
    pxCell(ctx, tipX, tipY - 8, 2, 4, COL.pale, alpha * 0.92);
    pxCell(ctx, sx, sy, 8, 2, COL.rose, alpha * 0.85);
    pxCell(ctx, sx, sy - 1, 2, 4, COL.violetPale, alpha * 0.55);
    var fl = (30 + 10 * hs(st.seed, 3)) * unfurl;
    if (fl > 4) {
      bannerStrip(ctx, tipX + 2, tipY + 4, 0.20 + 0.10 * Math.sin(wave + st.a * 2.2), fl, 8, alpha * 0.94, st.seed, low);
      pxCell(ctx, tipX + 2, tipY + 4, 4, 4, COL.rose, alpha * 0.95);
    }
  }

  /* Central great black banner: tall pole, spear tip, waving torn flag with crimson/violet hems and white-hot rune. */
  function greatBanner(ctx, prog, alpha, low, unfurl, wave, yBase) {
    prog = clamp(prog, 0, 1); unfurl = clamp(unfurl, 0, 1);
    if (alpha <= 0.004 || prog <= 0.01) return;
    var H = 168, by = yBase == null ? 8 : yBase, topY = by - H * prog;
    pxLine(ctx, 0, by, 0, topY, COL.ink, alpha * 0.97, 6);
    pxLine(ctx, -2, by, -2, topY, COL.deep, alpha * 0.95, 2);
    pxLine(ctx, -3, by, -3, topY, COL.rose, alpha * 0.72, 2);
    pxLine(ctx, 3, by, 3, topY, COL.violetDeep, alpha * 0.60, 2);
    pxCell(ctx, 4, topY + 22, 2, 12, COL.violetPale, alpha * 0.58);
    pxCell(ctx, 4, topY + 52, 2, 8, COL.pale, alpha * 0.54);
    pxCell(ctx, 0, topY - 8, 6, 10, COL.rose, alpha * 0.97);
    pxCell(ctx, 0, topY - 15, 4, 6, COL.pale, alpha * 0.94);
    pxCell(ctx, 0, topY - 19, 2, 4, COL.hot, alpha * 0.96);
    var fl = 88 * unfurl;
    if (fl > 6) {
      var fh = 72, rows = Math.ceil(fh / 4), cols = Math.ceil(fl / 4);
      for (var c4 = 0; c4 < cols; c4++) {
        var qq = (c4 + 0.5) / cols;
        var wob = Math.sin(qq * 5.2 + wave) * (1.5 + 5.0 * qq);
        for (var r4 = 0; r4 < rows; r4++) {
          var q = (r4 + 0.5) / rows;
          if (qq > 1 - 0.22 * q * q) continue;
          if (r4 === rows - 1 && hs(7300 + c4, r4) > 0.45) continue;
          var col;
          if (c4 === 0 || q < 0.10) col = COL.rose;
          else if (q > 0.90) col = (qq > 0.6 ? COL.violetDeep : COL.violet);
          else if (qq > 0.88) col = COL.violetDeep;
          else col = hs(7500 + c4, r4) > 0.92 ? COL.deep : COL.flag;
          pxCell(ctx, c4 * 4 + wob, topY + 8 + r4 * 4 + Math.sin(qq * 4 + wave) * 1.5, 4, 4, col, alpha * 0.96);
        }
      }
      /* 2px white-hot thread along the flag's top edge, moving with the wave (normal only) */
      if (!low) {
        for (var e4 = 0; e4 < 6; e4++) {
          var eq = 0.16 + 0.12 * e4, ew = Math.sin(eq * 5.2 + wave) * (1.5 + 5.0 * eq);
          pxCell(ctx, 4 + eq * fl + ew, topY + 8 + Math.sin(eq * 4 + wave) * 1.5, 8, 2, e4 % 2 ? COL.pale : COL.hot, alpha * 0.78);
        }
      }
      var ra = alpha * smooth(0, 0.55, unfurl);
      if (ra > 0.004) {
        var rx = 24, ry = topY + 20;
        pxLine(ctx, rx, ry, rx, ry + 30, COL.hot, ra * 0.96, 2);
        pxCell(ctx, rx, ry - 5, 6, 6, COL.rose, ra * 0.96);
        pxCell(ctx, rx + 6, ry + 9, 8, 2, COL.pale, ra * 0.86);
        pxCell(ctx, rx - 6, ry + 17, 8, 2, COL.pale, ra * 0.86);
        pxCell(ctx, rx, ry + 35, 4, 4, COL.violetPale, ra * 0.86);
      }
      if (unfurl > 0.5) {
        bannerStrip(ctx, fl * 0.86, topY + 24, 0.30 + 0.20 * Math.sin(wave), 20 * unfurl, 5, alpha * 0.80, 7200, low);
        bannerStrip(ctx, fl * 0.62, topY + 54, -0.40 + 0.20 * Math.sin(wave + 1), 16 * unfurl, 4, alpha * 0.72, 7201, low);
      }
    }
  }

  /* Towering black-crimson-violet flame pillar, base at local (0, 4), rising screen-up. */
  function flamePillar(ctx, alpha, low, seed, h, w, phase) {
    if (alpha <= 0.004 || h < 8) return;
    if (!low) {
      darkLobe(ctx, -w * 0.30, 4, -PI * 0.5 - 0.42, h * 0.50, w * 0.30, -0.34, alpha * 0.86, low, seed + 1, false);
      darkLobe(ctx, w * 0.30, 4, -PI * 0.5 + 0.42, h * 0.46, w * 0.30, 0.34, alpha * 0.86, low, seed + 2, false);
      darkLobe(ctx, -w * 0.48, 4, -PI * 0.5 - 0.86, h * 0.30, w * 0.22, -0.26, alpha * 0.80, low, seed + 3, false);
      darkLobe(ctx, w * 0.48, 4, -PI * 0.5 + 0.86, h * 0.30, w * 0.22, 0.26, alpha * 0.80, low, seed + 6, false);
    }
    darkLobe(ctx, w * 0.02, 4, -PI * 0.5 - 0.14 + 0.08 * Math.sin(phase), h * 0.78, w * 0.40, -0.18, alpha * 0.94, low, seed + 4, false);
    darkLobe(ctx, -w * 0.06, 4, -PI * 0.5 + 0.05 + 0.06 * Math.sin(phase + 1.2), h, w * 0.52, 0.16, alpha, low, seed + 5, true);
    strokeFn(ctx, function (t) { return Math.sin(t * PI * 1.25 + phase * 0.35) * w * 0.12 * t; },
      function (t) { return 4 - h * 0.94 * t; }, 0.10, 0.90,
      function (t) { return 2 + (low ? 3 : 5) * Math.sin(t * PI); }, COL.violet, alpha * 0.62, brokenFn(seed + 8, 6, 0.06));
    strokeFn(ctx, function (t) { return Math.sin(t * PI * 1.25 + phase * 0.35 + 0.5) * w * 0.08 * t; },
      function (t) { return 4 - h * 0.80 * t; }, 0.16, 0.84,
      function (t) { return 2 + (low ? 2 : 4) * Math.sin(t * PI); }, COL.hot, alpha * 0.90, brokenFn(seed + 9, 4, 0.08));
    /* thin outer side tongues: reads as a torn flame edge instead of a solid column (normal only) */
    if (!low) {
      strokeFn(ctx, function (t) { return w * 0.40 + Math.sin(t * PI * 1.45 + phase * 0.4) * w * 0.10 * t; },
        function (t) { return 4 - h * 0.66 * t; }, 0.06, 0.72,
        function (t) { return 2 + 3 * Math.sin(t * PI); }, COL.rose, alpha * 0.78, brokenFn(seed + 12, 3, 0.06));
      strokeFn(ctx, function (t) { return -w * 0.38 + Math.cos(t * PI * 1.35 + phase * 0.5) * w * 0.10 * t; },
        function (t) { return 4 - h * 0.58 * t; }, 0.06, 0.68,
        function (t) { return 2 + 3 * Math.sin(t * PI); }, COL.violetDeep, alpha * 0.72, brokenFn(seed + 13, 3, 0.06));
    }
    /* leading sparks at the flame tip, drifting with the phase (one cell in low) */
    var tipY = 4 - h * 0.94;
    pxCell(ctx, Math.sin(phase * 1.3) * 8, tipY - 6, 4, 4, COL.hot, alpha * (0.62 + 0.26 * Math.sin(phase * 2.1)));
    if (!low) {
      pxCell(ctx, Math.cos(phase * 1.1) * 12 + 4, tipY - 14, 2, 4, COL.rose, alpha * 0.70);
      pxCell(ctx, -Math.sin(phase * 0.9) * 14 - 3, tipY - 20, 2, 2, COL.violetPale, alpha * 0.74);
    }
    pixelDisc(ctx, 0, 4, low ? 8 : 14, COL.deep, alpha * 0.90, seed + 11);
    pxCell(ctx, 0, 2, 10, 4, COL.rose, alpha * 0.85);
  }

  /* Jagged ground cracks radiating from centre (environment reaction, pure draw). */
  function groundCracks(ctx, reach, alpha, low, seed, grow) {
    if (alpha <= 0.004 || grow <= 0.01) return;
    var n = low ? 4 : 8;
    for (var i = 0; i < n; i++) {
      var a = i * TAU / n + (hs(seed, i) - 0.5) * 0.34;
      var rr = reach * (0.55 + 0.42 * hs(seed, 20 + i)) * grow;
      var x0 = 0, y0 = 0;
      for (var s = 0; s < 2; s++) {
        var q1 = (s + 1) / 2;
        var a1 = a + (hs(seed, 40 + i * 3 + s) - 0.5) * 0.28;
        var x1 = Math.cos(a1) * rr * q1, y1 = Math.sin(a1) * rr * q1 * 0.66;
        pxLine(ctx, x0, y0, x1, y1, COL.deep, alpha * 0.90, 4);
        var mx = lerp(x0, x1, 0.55), my = lerp(y0, y1, 0.55);
        pxLine(ctx, mx, my, x1, y1, s === 1 ? COL.ember : COL.rose, alpha * 0.86, 2);
        x0 = x1; y0 = y1;
      }
      if (!low) pxCell(ctx, x0, y0, 4, 2, COL.ember, alpha * 0.92);
    }
  }

  /* Inward-pulled dark motes for the charge beat. */
  function chargeMotes(ctx, p, low, count, R, alpha, seed) {
    var n = low ? 2 : count;
    for (var i = 0; i < n; i++) {
      var ph = frac(p * 1.15 + hs(seed, 620 + i));
      var a = hs(seed, 630 + i) * TAU + ph * 2.6;
      var r = R * (1.05 - 0.92 * ph);
      var x = Math.cos(a) * r, y = Math.sin(a) * r * 0.72;
      var col = i % 4 === 0 ? COL.violetPale : (i % 3 === 0 ? COL.hot : (i % 2 ? COL.rose : COL.ember));
      var sz = i % 5 === 0 ? 4 : 2;
      pxCell(ctx, x, y, sz, sz, col, alpha * (0.35 + 0.65 * ph) * (0.85 - 0.35 * ph));
      if (!low && i % 3 === 0) pxLine(ctx, x, y, x + Math.cos(a) * 10, y + Math.sin(a) * 10 * 0.72, COL.deep, alpha * 0.5 * (0.3 + 0.7 * ph), 2);
    }
  }

  /* World-up rising embers / violet wisps for release + afterglow. */
  function riseEmbers(ctx, p, low, count, R, alpha, seed, violetEvery) {
    var n = low ? 2 : count;
    for (var i = 0; i < n; i++) {
      var ph = frac(p * 0.9 + hs(seed, 700 + i));
      var a = hs(seed, 720 + i) * TAU;
      var r = R * (0.20 + 0.72 * hs(seed, 740 + i));
      var x = Math.cos(a) * r + Math.sin(ph * TAU + i * 1.4) * 5;
      var y = Math.sin(a) * r * 0.62 + 8 - (46 + 54 * hs(seed, 760 + i)) * ph;
      var col = (violetEvery && i % 5 === 0) ? COL.violetPale : (i % 4 === 0 ? COL.hot : (i % 3 === 0 ? COL.ember : (i % 2 ? COL.rose : COL.tone)));
      var sz = i % 6 === 0 ? 4 : 2;
      pxCell(ctx, x, y, sz, sz, col, alpha * (0.35 + 0.65 * Math.sin(ph * PI)) * (0.85 - 0.3 * ph));
      if (!low && i % 7 === 0) pxCell(ctx, x + 2, y + 6, 2, 4, COL.violet, alpha * 0.5);
    }
  }

  /* ---- 6a. NP charge (起手预告): curse seal, intake spiral, stakes rise, banner furls, flame gathers. ---- */
  function npCharge(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 80)) R = 198;
    var id = actionOf(fx);
    var dur = lifeOf(fx);
    var hitT = (+fx.hit) - (+fx.start);   /* charge completes at the hit time; release starts on the same frame */
    if (!(hitT > 0.02) || hitT > dur) hitT = dur;
    var tSec = u * dur;
    var e = clamp(tSec / hitT, 0, 1);
    var post = clamp((tSec - hitT) / Math.max(0.05, dur - hitT), 0, 1);
    var endFade = endFadeOf(u) * (1 - smooth(0.0, 0.38, post));   /* residue fades under the release flash */
    if (endFade <= 0.002) return;
    var life = endFade;
    var phase = TAU * 1.4 * e + hs(id, 2) * TAU;
    var core = smooth(0.0, 0.85, e);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* 1) ground curse seal + 8 stake sockets lighting in sequence */
      var sealA = (0.18 + 0.82 * smooth(0.0, 0.35, e)) * life;
      sealArc(ctx, R * 0.86, R * 0.60, 0.16 + e * 0.5, 2.30 + e * 0.5, COL.deep, 0.90 * sealA, 6, brokenFn(id + 61, 3, 0.06));
      sealArc(ctx, R * 0.80, R * 0.55, 2.86 + e * 0.5, 4.25 + e * 0.5, COL.violetDeep, 0.90 * sealA, 4, brokenFn(id + 62, 3, 0.08));
      sealArc(ctx, R * 0.72, R * 0.50, -0.90 + e * 0.7, 0.42 + e * 0.7, COL.rose, 0.86 * sealA, 2, null);
      sealArc(ctx, R * 0.58, R * 0.40, 3.40 - e * 0.6, 3.95 - e * 0.6, COL.violet, 0.80 * sealA, 2, null);
      /* 2px outer rim highlight + rotating rune ticks (normal keeps the full ring of ticks) */
      sealArc(ctx, R * 0.89, R * 0.63, -0.48 + e * 0.9, 0.34 + e * 0.9, COL.pale, 0.62 * sealA, 2, brokenFn(id + 63, 4, 0.05));
      sealArc(ctx, R * 0.53, R * 0.36, 0.90 - e * 0.8, 1.74 - e * 0.8, COL.violetPale, 0.62 * sealA, 2, null);
      var rnN = low ? 2 : 7;
      for (var rn = 0; rn < rnN; rn++) {
        var rnA = 0.62 + (rn + 0.5) / rnN * 0.36 + e * 0.14, rnR = R * (rn % 2 ? 0.66 : 0.50);
        pxCell(ctx, Math.cos(rnA) * rnR * 1.30, Math.sin(rnA) * rnR * 1.30 * 0.70, 2, 4, rn % 2 ? COL.pale : COL.violetPale, 0.78 * sealA);
      }
      for (var si = 0; si < NP_STAKE.length; si++) {
        var sk = NP_STAKE[si], lit = smooth(0.04 + si * 0.07, 0.22 + si * 0.07, e);
        pxCell(ctx, sk.x, sk.y, 8, 4, COL.deep, 0.90 * sealA * lit);
        pxCell(ctx, sk.x, sk.y, 4, 2, (si % 2 ? COL.violetPale : COL.rose), 0.90 * sealA * lit);
      }

      /* 2) inward intake spiral (2 unequal arms) + pulled motes */
      for (var li = 0; li < (low ? 1 : 2); li++) {
        var sgn = li ? -1 : 1, a0 = hs(id, 5 + li) * TAU + phase * (li ? -0.5 : 0.55), turns = 1.35 + 0.15 * li;
        var r0 = R * (1.02 - 0.10 * li), r1 = R * 0.12, lenC = 2.9 * turns;
        var sx = (function (aC, sgC, r0C, r1C, lenP) {
          return function (q) { var a = aC + sgC * q * lenP; var r = lerp(r0C, r1C, q) * (0.92 + 0.08 * q); return Math.cos(a) * r; };
        })(a0, sgn, r0, r1, lenC);
        var sy = (function (aC, sgC, r0C, r1C, lenP) {
          return function (q) { var a = aC + sgC * q * lenP; var r = lerp(r0C, r1C, q) * (0.92 + 0.08 * q); return Math.sin(a) * r * 0.72; };
        })(a0, sgn, r0, r1, lenC);
        var ib = brokenFn(id + 70 + li, 2, 0.07);
        strokeLayers(ctx, sx, sy, 0, 1, function (q) { return 2 + 9 * Math.pow(q, 1.4) * (li ? 0.7 : 1); },
          low ? DARK_LOW : DARK_LAYERS, life * 0.86, function (t, q) { return q < 0.45 && ib(t, q); });
      }
      chargeMotes(ctx, e, low, 14, R * 0.9, life, id);

      /* 3) 8 flag stakes rise as their flags curl in */
      var riseA = smooth(0.10, 0.62, e);
      var unfA = 0.16 + 0.26 * smooth(0.42, 0.92, e);
      for (var k = 0; k < NP_STAKE.length; k++) {
        var st = NP_STAKE[k];
        stakeDraw(ctx, st, st.h * (0.12 + 0.88 * riseA), life, low, unfA, phase + k);
      }

      /* 4) flame gathers, then the central furled banner rises in front of it */
      var ph = NP_PILLAR_H * (0.34 + 0.66 * smooth(0.0, 0.88, e));
      flamePillar(ctx, life * (0.42 + 0.52 * smooth(0.0, 0.9, e)), low, id + 300, ph, NP_PILLAR_W * (0.50 + 0.36 * smooth(0, 0.9, e)), phase);
      var bg = 0.16 + 0.84 * smooth(0.08, 0.72, e);
      greatBanner(ctx, bg, life * smooth(0.05, 0.40, e), low, 0.10 + 0.22 * smooth(0.50, 0.95, e), phase, 8);

      /* 5) hot core accelerating into the release flash */
      pixelDisc(ctx, 0, 4, 16 + 16 * core, COL.deep, life * 0.90, id);
      pixelDisc(ctx, 0, 4, 8 + 11 * core, COL.rose, life * 0.92, id + 3);
      pixelDisc(ctx, 0, 4, 4 + 7 * core, COL.pale, life * 0.95, id + 6);
      darkGlint(ctx, 0, 4, 10 + 16 * core, life * 0.96, id + 9);
      var pre = smooth(0.80, 1.0, e) * life;
      if (pre > 0.004) {
        pxCell(ctx, 0, 4, 10 + 18 * pre, 10 + 18 * pre, COL.hot, pre * 0.96);
        star4(ctx, 0, 4, 16 + 26 * pre, pre * 0.94, COL.hot, COL.violetPale);
        if (!low) {
          for (var q = 0; q < 4; q++) {
            var qa = hs(id, 160 + q) * TAU;
            pxLine(ctx, Math.cos(qa) * 26, 4 + Math.sin(qa) * 26 * 0.7, Math.cos(qa) * (52 + 26 * pre), 4 + Math.sin(qa) * (52 + 26 * pre) * 0.7, q % 2 ? COL.pale : COL.violetPale, pre * 0.86, 2);
          }
        }
      }

      /* 6) cast nameplate: fully up before the release flash takes over */
      drawNpPlate(ctx, NP_SPEC, smooth(0.34, 0.52, e), low);
    } finally {
      ctx.restore();
    }
  }

  /* ---- 6b. NP release (释放瞬间): flash, shock, 8 stakes erupt, great banner unfurls, flame pillar, cracks. ---- */
  function npRelease(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 80)) R = 198;
    var dur = lifeOf(fx), id = actionOf(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    /* fades out over u 0.45-0.98 so the brand afterglow takes over without a brightness step */
    var life = (1 - 0.85 * smooth(0.45, 0.98, u)) * (0.62 + 0.38 * smooth(0.0, 0.08, u)) * endFade;
    if (life <= 0.004) return;
    var grow = easeOut(clamp(u / 0.34, 0, 1));
    var wave = TAU * (0.55 + 1.1 * u) + hs(id, 7) * TAU;

    /* bounded screen-centre flash: peaks on the first frame, gone inside ~0.24s */
    var fl = 1 - smooth(0.02, 0.26, u);
    if (fl > 0.004) centerFlash(ctx, fl * (0.84 + 0.16 * grow), grow, low, NP_SPEC);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* ground shock: expanding broken ring (2 arcs) */
      var sr = R * (0.30 + 0.72 * easeOut(clamp(u / 0.62, 0, 1)));
      var shA = (1 - 0.55 * smooth(0.5, 1, u)) * life;
      for (var ri = 0; ri < 2; ri++) {
        var ra0 = (ri ? 2.5 : 0.15) + (ri ? -1 : 1) * u * 0.5, rspan = ri ? 1.25 : 1.75;
        var ry = sr * 0.70 * (ri ? 0.94 : 1), rx = sr * (ri ? 0.94 : 1);
        var rb = brokenFn(id + 90 + ri, 2, 0.08);
        sealArc(ctx, rx, ry, ra0, ra0 + rspan, COL.deep, 0.90 * shA, ri ? 6 : 8, rb);
        sealArc(ctx, rx, ry, ra0 + 0.10, ra0 + rspan * 0.55, ri ? COL.violet : COL.rose, 0.90 * shA, 2, null);
      }
      /* 2px rim highlight on the shock front + leading sparks riding it (normal only) */
      sealArc(ctx, sr * 0.985, sr * 0.70 * 0.985, 2.62 - u * 0.5, 3.86 - u * 0.5, COL.pale, 0.72 * shA, 2, brokenFn(id + 93, 3, 0.06));
      if (!low) {
        for (var sp = 0; sp < 5; sp++) {
          var spa = 0.42 + sp * 1.18 + u * 0.6, spr = sr * (0.98 + 0.05 * hs(id, 610 + sp));
          pxCell(ctx, Math.cos(spa) * spr, Math.sin(spa) * spr * 0.70, sp % 2 ? 4 : 2, 2, sp % 2 ? COL.pale : COL.hot, 0.84 * shA);
        }
      }
      groundCracks(ctx, NP_CRACK_R, life * (0.6 + 0.4 * grow), low, id + 5, 0.35 + 0.65 * grow);

      /* 8 flag stakes erupt at their fixed ring coords (afterglow keeps the same coords) */
      for (var k = 0; k < NP_STAKE.length; k++) {
        var st = NP_STAKE[k], d = 0.04 + 0.03 * (k % 4);
        var rk = easeOut(clamp((u - d) / 0.30, 0, 1));
        /* height starts at the charge-held 86% and pushes to 100%: no vanish-and-repop at the handoff */
        stakeDraw(ctx, st, st.h * (0.86 + 0.14 * rk), life * (0.62 + 0.38 * smooth(0.0, 0.14, u)), low, 0.55 + 0.45 * smooth(0.02, 0.32, u), wave + k);
        if (!low && rk > 0.02 && k % 2 === 0) {
          darkCrest(ctx, st.x, st.y - 2, -PI * 0.5 + 0.3 * (k % 2 ? 1 : -1), 20 + 8 * rk, life * 0.80, low, id + 320 + k, true);
          pxCell(ctx, st.x + 6 - 12 * (k % 2), st.y - st.h * 0.80 - 6 * rk, 2, 4, COL.pale, life * 0.72 * rk);
        }
      }

      /* main shape: towering black-crimson-violet flame pillar, then the great black banner unfurls in front */
      /* starts from the charge silhouette (86%) and surges to full, so no hole at the swap */
      flamePillar(ctx, life, low, id + 400, NP_PILLAR_H * (0.86 + 0.14 * grow), NP_PILLAR_W * (0.88 + 0.12 * grow), wave * 0.8 + 0.7);
      var bg = 0.86 + 0.14 * easeOut(clamp(u / 0.30, 0, 1));
      greatBanner(ctx, bg, life * (0.64 + 0.36 * smooth(0.0, 0.14, u)), low, 0.42 + 0.58 * smooth(0.0, 0.40, u), wave, 8);

      /* centre white-hot burst */
      var burst = (1 - smooth(0.10, 0.62, u)) * smooth(-0.04, 0.05, u);
      if (burst > 0.004) {
        pixelDisc(ctx, 4, -8, clamp(R * 0.20 * burst, 4, 42), COL.pale, 0.90 * burst, id + 11);
        pixelDisc(ctx, 4, -8, clamp(R * 0.11 * burst, 3, 24), COL.hot, 0.96 * burst, id + 12);
        star4(ctx, 4, -8, clamp(R * 0.16 * burst, 6, 30), burst * 0.96, COL.hot, COL.violetPale);
      }

      /* environment reaction: rising embers + drifting ash */
      riseEmbers(ctx, u, low, 26, R * 0.96, life, id + 17, 1);
      ashField(ctx, u, dur, life, id + 21, low, low ? 2 : 16, 0, 0, R * 0.92, R * 0.78, R * 0.52, 0.20);

      /* nameplate stays readable through the release */
      drawNpPlate(ctx, NP_SPEC, 1, low);
    } finally {
      ctx.restore();
    }
  }

  /* ---- 6c. NP afterglow/body (brand field r>=100, 4s): stakes + banner burn/sink, scorched ring, violet smoke. ---- */
  function npAfterglow(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 80)) R = 139;
    var dur = lifeOf(fx), id = actionOf(fx);
    var e = u * dur;                       /* seconds since the release frame began */
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (0.45 + 0.55 * smooth(0.0, 0.22, e)) * endFade;
    if (life <= 0.004) return;
    var wave = TAU * (e * 0.62) + hs(id, 7) * TAU;

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* scorched ground: broken burn ring + fading cracks (outlives the flames) */
      var burnA = (1 - 0.35 * smooth(1.2, 2.4, e)) * (1 - smooth(2.4, 3.7, e)) * life;
      sealArc(ctx, R * 1.02, R * 0.66, 0.22 + 0.10 * Math.sin(e * 0.9), 2.15 + 0.10 * Math.sin(e * 0.9), COL.deep, 0.90 * burnA, 6, brokenFn(id + 51, 3, 0.07));
      sealArc(ctx, R * 0.96, R * 0.62, 2.70, 3.95, COL.violetDeep, 0.85 * burnA, 4, brokenFn(id + 52, 2, 0.09));
      sealArc(ctx, R * 0.84, R * 0.54, -0.86, 0.52, COL.rose, 0.80 * burnA, 2, null);
      sealArc(ctx, R * 0.66, R * 0.44, 3.30, 3.96, COL.ember, 0.70 * burnA, 2, null);
      /* 2px white edge + slow leading embers riding the burn ring (normal only) */
      sealArc(ctx, R * 1.035, R * 0.668, 0.30 + e * 0.06, 1.80 + e * 0.06, COL.pale, 0.50 * burnA, 2, brokenFn(id + 53, 4, 0.06));
      if (!low) {
        for (var br = 0; br < 5; br++) {
          var ba = 0.2 + br * 1.22 + Math.sin(e * 0.7 + br) * 0.08;
          pxCell(ctx, Math.cos(ba) * R * 1.03, Math.sin(ba) * R * 0.66 - 4 - 8 * frac(e * 0.6 + br * 0.2),
            2, 4, br % 2 ? COL.violetPale : COL.ember, burnA * 0.78);
        }
      }
      groundCracks(ctx, NP_CRACK_R * 0.92, burnA * 0.92, low, id + 9, 1);

      /* stakes: stand through the strong afterglow, then char and sink */
      var sink = smooth(1.25, 2.35, e);
      var unf = 1 - 0.82 * smooth(1.15, 2.05, e);
      var stakeA = (1 - 0.45 * smooth(1.3, 2.6, e)) * life;
      for (var k = 0; k < NP_STAKE.length; k++) {
        var st = NP_STAKE[k];
        stakeDraw(ctx, st, st.h * (1 - 0.52 * sink), stakeA, low, unf, wave + k);
        if (!low && k % 3 === 0 && e < 2.4) {
          var fph = frac(e * 1.4 + k * 0.31);
          pxCell(ctx, st.x + 10 * Math.sin(fph * TAU + k), st.y - st.h * (0.3 + 0.5 * fph) - 8 - 18 * fph, 2, 2, COL.ember, life * (1 - fph) * 0.70);
        }
      }

      /* residual flame pillar holds through the release, then decays; violet smoke curls cross-fade in
       * while the pillar is still at ~20% and fade out over e 2.15-3.0 (no smoke pop). */
      var pf = 1 - smooth(0.86, 1.70, e);
      if (pf > 0.01) {
        flamePillar(ctx, life * pf, low, id + 400, NP_PILLAR_H * (0.35 + 0.65 * pf), NP_PILLAR_W * (0.6 + 0.4 * pf), wave);
      }
      if (e > 1.45 && e < 3.0) {
        var smIn = smooth(1.45, 1.95, e), smOut = 1 - smooth(2.15, 3.0, e);
        for (var sm = 0; sm < (low ? 1 : 3); sm++) {
          var smx = (sm - 1) * R * 0.30 + Math.sin(e * 1.7 + sm) * 6;
          var smA = life * (0.55 - 0.14 * sm) * smIn * smOut;
          var sl = R * 0.50 + 40 * hs(id, 500 + sm);
          strokeFn(ctx, (function (xc, idx) { return function (qq) { return xc + Math.sin(qq * PI * 1.6 + e * 1.2 + idx) * 9; }; })(smx, sm),
            function (qq) { return 4 - sl * qq; }, 0, 1,
            function () { return 2; }, sm === 0 ? COL.violet : COL.violetDeep, smA, brokenFn(id + 510 + sm, 2, 0.10));
        }
      }

      /* central great banner (in front of the pillar) burning down into a bare pole */
      var burn = smooth(1.15, 2.25, e);
      greatBanner(ctx, 1 - 0.20 * burn, life * (1 - 0.55 * burn), low, 1 - 0.72 * smooth(1.0, 1.9, e), wave + 1.3, 8);

      /* embers / violet wisps thin out */
      var emA = (1 - smooth(1.3, 3.2, e)) * life;
      if (emA > 0.01) riseEmbers(ctx, e * 0.25 + 0.12, low, 18, R * 1.0, emA, id + 17, 1);
      if (!low && e < 3.4) {
        for (var wisp = 0; wisp < 3; wisp++) {
          var wa = hs(id, 560 + wisp) * TAU + e * 0.35;
          var wr = R * (0.42 + 0.20 * wisp);
          pxCell(ctx, Math.cos(wa) * wr, Math.sin(wa) * wr * 0.66 - (6 + 14 * frac(e * 0.5 + wisp * 0.3)), 2, 4, wisp === 0 ? COL.violetPale : COL.violet, life * 0.60 * (1 - smooth(2.4, 3.4, e)));
        }
      }

      /* cast nameplate continues after the release frame, then fades */
      var pa = (e < 0.30) ? 0 : (1 - smooth(0.95, 1.38, e));
      if (pa > 0.004) drawNpPlate(ctx, NP_SPEC, pa, low);
    } finally {
      ctx.restore();
    }
  }

  /* ---- 6. NP curse burst: charge when hit===end (telegraph), release when hit===start (the hit frame). ---- */
  function curseBurstNp(ctx, fx, u, low, state, env) {
    var hit = +fx.hit, start = +fx.start, end = +fx.end, span = end - start;
    /* heroes.js keeps NP fx alive >= 0.9s, so the charge fx arrives with hit=start+0.28, end=start+0.9.
     * Charge is the one whose hit sits inside its own lifetime; release fx have hit === start. */
    var charge = isFinite(hit) && (hit - start) > 0.02 &&
      (Math.abs(hit - end) < 0.002 || (hit - start) < span * 0.8);
    if (charge) return npCharge(ctx, fx, u, low, state, env);
    return npRelease(ctx, fx, u, low, state, env);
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
    id: 'jalter.brand.npAfterglow', ownerDef: 'jalter', kinds: ['brand'], shapes: ['ring'],
    match: { radiusMin: 100 }, tier: 'np', priority: 160,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: withContact(npAfterglow)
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
    COL: COL, NP_SPEC: NP_SPEC, curseRay: curseRay, curseLine: curseLine, curseFan: curseFan, curseRing: curseRing,
    curseBurst: curseBurst, curseBurstNp: curseBurstNp, npCharge: npCharge, npRelease: npRelease, npAfterglow: npAfterglow,
    brandRing: brandRing, wardCircle: wardCircle, darkLobe: darkLobe, darkCrest: darkCrest, drawNpPlate: drawNpPlate
  };
})(typeof window !== 'undefined' ? window : globalThis);
