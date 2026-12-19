/* AllFX hero module — 伊丽莎白 / elizabeth (V4 FGO NP five-beat rebuild 2026-12-18)
 * 母题：舞台 + 单向音波 + 高音谱号/符头/符杆 + 粉紫龙徽（FGO 宝具「鲜血魔女 / Báthory Erzsébet」）。
 * 宝具五段式（纯渲染；concert ring radius 427 = 0.28s 释放帧；stage field radius 265 = 3.1s 承接主体/环境/余韵）：
 *   起手 ring u 0-0.18 → 舞台帘幕聚光/破裂舞台边/脚灯点亮序列/音符内旋 + 龙徽；
 *   释放 ring u 0.03-0.62 → 屏幕中心受限白→粉闪 + 主音波月牙/副弧扩张 + 冲击月牙 + 谱号/音符簇；
 *   主体 stage e 0.28-1.55 → 音箱塔（低音圈/声波）+ 粉紫龙徽（谱号角/青灯眼/音符齿/声波圈）+ 巨谱号 +
 *        主音波 + 3 条谱线回波 + 副音波 + 音符螺旋 + 两束聚光描边；
 *   环境 stage e 1.55-2.35 → 安可回波弧 + 8 道火花喷泉 + 18 彩带 + 脚灯脉冲；
 *   余韵 stage e 2.1-3.1 → 龙徽/谱号/聚光/音符渐暗，残余音符上浮，endFade 收束。
 * 铭牌与全队同一套：1024 空间顶部居中固定 y，Georgia 英文名 + 微软雅黑副标（与 artoria/alter 同版 drawNpPlate）。
 * 纯渲染：只读 fx；确定性 hash(actionId,i)；无 Math.random/Date/performance.now；save/restore 成对。
 * 路由：note.ray / note.fan / note.line / note.ring / concert.ring(NP ring) / concert.ringPulse / concert.fan / stage.area
 */
(function (root) {
  'use strict';
  var A = root.AllFX;
  if (!A || typeof A.register !== 'function') throw new Error('AllFX core must load before elizabeth.js');

  var PI = Math.PI, TAU = PI * 2, G = 2;
  var COL = {
    ink: '#3a1433', deep: '#661f5b', body: '#a53086', tone: '#e95db9', hot: '#f98bd2',
    rim: '#fcc8ec', core: '#fef5fb', gold: '#f8d075', cyan: '#79f2f8', cyanDeep: '#2995ae',
    pinkPale: '#fddaf2', violet: '#824ccc'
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
  function hs(seed, i) { return hash(seed | 0, Math.imul((i | 0) + 13, 7919) + 53); }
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
  function rectPx(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    w = Math.max(2, Math.round(w / 2) * 2);
    h = Math.max(2, Math.round(h / 2) * 2);
    setA(ctx, alpha); ctx.fillStyle = color;
    ctx.fillRect(snap(x), snap(y), w, h);
  }
  function box(ctx, x, y, w, h, color, alpha) { rectPx(ctx, x - w * 0.5, y - h * 0.5, w, h, color, alpha); }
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
    pxLine(ctx, x - r, y, x + r, y, c1 || COL.rim, alpha * 0.92, 2);
    pxLine(ctx, x, y - r, x, y + r, c1 || COL.rim, alpha * 0.92, 2);
    pxLine(ctx, x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5, c2 || COL.cyan, alpha * 0.76, 2);
    pxLine(ctx, x - r * 0.5, y + r * 0.5, x + r * 0.5, y - r * 0.5, c2 || COL.cyan, alpha * 0.76, 2);
    box(ctx, x, y, 6, 6, COL.core, alpha);
    box(ctx, x, y, 2, 2, COL.core, alpha);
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

  /* Sound ribbon layers: deep edge -> magenta body -> hot/tone -> rim -> head-only white core. */
  var SOUND_LAYERS = [
    { w: 1.00, c: COL.deep, a: 0.95, s0: 0.00, s1: 1.00 },
    { w: 0.72, c: COL.body, a: 0.97, s0: 0.02, s1: 0.98 },
    { w: 0.46, c: COL.tone, a: 0.96, s0: 0.10, s1: 0.94 },
    { w: 0.25, c: COL.rim, a: 0.95, s0: 0.32, s1: 0.90 },
    { w: 0.11, c: COL.core, a: 0.99, s0: 0.64, s1: 0.92 }
  ];
  var SOUND_LOW = [
    { w: 1.00, c: COL.deep, a: 0.96, s0: 0.00, s1: 1.00 },
    { w: 0.70, c: COL.body, a: 0.98, s0: 0.04, s1: 0.98 },
    { w: 0.38, c: COL.hot, a: 0.95, s0: 0.24, s1: 0.94 },
    { w: 0.14, c: COL.core, a: 0.99, s0: 0.64, s1: 0.92 }
  ];
  var CYAN_LAYERS = [
    { w: 1.00, c: COL.deep, a: 0.86, s0: 0.00, s1: 1.00 },
    { w: 0.58, c: COL.cyanDeep, a: 0.94, s0: 0.04, s1: 0.96 },
    { w: 0.26, c: COL.cyan, a: 0.92, s0: 0.30, s1: 0.90 },
    { w: 0.10, c: COL.core, a: 0.94, s0: 0.74, s1: 0.92 }
  ];

  /* One crisp 2px-grid musical note. s=1 -> 8x6 head + 2x18 stem; s=2 doubles. */
  function drawNote(ctx, x, y, s, alpha, variant, low) {
    if (alpha <= 0.004) return;
    s = Math.max(1, Math.min(4, Math.round(s || 1)));
    var u = 2 * s, x0 = snap(x), y0 = snap(y);
    var v = ((variant | 0) % 3 + 3) % 3;
    var headCol = v === 0 ? COL.tone : (v === 1 ? COL.cyan : COL.gold);
    var stemCol = v === 0 ? COL.rim : (v === 1 ? COL.cyan : COL.hot);
    /* deep offset under-stamp for readability over ground fire */
    rectPx(ctx, x0 - 2 * u + 2, y0 + 2, 4 * u, 3 * u, COL.deep, alpha * 0.88);
    rectPx(ctx, x0 + u + 2, y0 - 9 * u + 2, u, 10 * u, COL.deep, alpha * 0.88);
    if (v !== 2) rectPx(ctx, x0 + 2 * u + 2, y0 - 9 * u + 2, 2 * u, 2 * u, COL.deep, alpha * 0.84);
    /* stem and flag */
    rectPx(ctx, x0 + u, y0 - 9 * u, u, 10 * u, stemCol, alpha);
    if (v === 0) {
      rectPx(ctx, x0 + 2 * u, y0 - 9 * u, 2 * u, u, stemCol, alpha * 0.95);
      rectPx(ctx, x0 + 3 * u, y0 - 8 * u, u, 2 * u, v === 0 ? COL.hot : COL.core, alpha * 0.95);
      rectPx(ctx, x0 + 2 * u, y0 - 6 * u, 2 * u, u, stemCol, alpha * 0.90);
    } else if (v === 1) {
      /* sixteenth: double flag as stepped pixels */
      rectPx(ctx, x0 + 2 * u, y0 - 9 * u, 2 * u, u, stemCol, alpha * 0.95);
      rectPx(ctx, x0 + 3 * u, y0 - 8 * u, u, u, COL.core, alpha * 0.95);
      rectPx(ctx, x0 + 2 * u, y0 - 6 * u, 2 * u, u, stemCol, alpha * 0.90);
      rectPx(ctx, x0 + 3 * u, y0 - 5 * u, u, u, COL.core, alpha * 0.90);
    }
    /* head */
    rectPx(ctx, x0 - 2 * u, y0, 4 * u, 3 * u, COL.deep, alpha);
    rectPx(ctx, x0 - 2 * u, y0 - u * 0.5, 4 * u, 2.5 * u, headCol, alpha);
    rectPx(ctx, x0 - 2 * u, y0 + u * 0.5, 4 * u, u, v === 0 ? COL.body : (v === 1 ? COL.cyanDeep : COL.body), alpha * 0.90);
    rectPx(ctx, x0 - u, y0 - u * 0.5, u, u, COL.core, alpha * 0.96);
    if (!low && s >= 2) rectPx(ctx, x0 - 2 * u, y0 - u * 0.5, 2 * u, u * 0.5, COL.core, alpha * 0.84);
    /* stem highlight pixel */
    rectPx(ctx, x0 + u, y0 - 8 * u, u * 0.5, 2 * u, COL.core, alpha * 0.62);
  }

  /* Pixel treble clef (approx 66px tall at s=1). */
  function drawClef(ctx, x, y, s, alpha, low, flip) {
    if (alpha <= 0.004) return;
    s = clamp(s || 1, 0.55, 2.4);
    var dir = flip ? -1 : 1;
    var x0 = snap(x), y0 = snap(y);
    function P(px, py) { return [x0 + dir * px * s, y0 + py * s]; }
    var stem = [[0, -30], [0, -25], [0, -18], [0, -8], [0, 2], [0, 12], [0, 20], [0, 25]];
    var topLoop = [[0, -30], [-4, -29], [-7, -26], [-8, -22], [-6, -18], [-2, -16], [2, -17], [5, -20], [5, -24], [3, -28], [0, -30]];
    var spiral = [[0, -14], [5, -12], [9, -8], [11, -2], [11, 5], [7, 11], [2, 15], [-4, 16], [-9, 14], [-12, 10], [-12, 4], [-9, -1], [-4, -3], [1, -3], [5, 0], [6, 4], [4, 7], [0, 8], [-3, 7], [-4, 5]];
    var tail = [[0, 20], [0, 25], [-1, 28], [-4, 31], [-9, 31], [-12, 28], [-12, 24], [-9, 21], [-4, 20], [0, 21], [2, 23]];
    function pathPx(pts, col, a, th) {
      for (var i = 0; i + 1 < pts.length; i++) {
        var a0 = P(pts[i][0], pts[i][1]), a1 = P(pts[i + 1][0], pts[i + 1][1]);
        pxLine(ctx, a0[0], a0[1], a1[0], a1[1], col, a, th);
      }
    }
    var deepT = Math.max(2, Math.round(6 * s / 2) * 2);
    var midT = Math.max(2, Math.round(4 * s / 2) * 2);
    pathPx(stem, COL.deep, alpha * 0.96, deepT);
    pathPx(topLoop, COL.deep, alpha * 0.96, deepT);
    pathPx(spiral, COL.deep, alpha * 0.96, deepT);
    pathPx(tail, COL.deep, alpha * 0.96, deepT);
    pathPx(stem, COL.tone, alpha * 0.94, midT);
    pathPx(topLoop, COL.hot, alpha * 0.95, midT);
    pathPx(spiral, COL.tone, alpha * 0.92, midT);
    pathPx(tail, COL.rim, alpha * 0.94, midT);
    /* white core only on top loop and bottom curl, not the whole glyph */
    pathPx(topLoop.slice(0, 6), COL.core, alpha * 0.96, 2);
    pathPx(tail.slice(0, 6), COL.core, alpha * 0.94, 2);
    pathPx(spiral.slice(2, 7), COL.rim, alpha * 0.80, 2);
    if (!low) {
      box(ctx, x0 + dir * 11 * s, y0 + 4 * s, Math.max(2, 2 * s), Math.max(2, 2 * s), COL.cyan, alpha * 0.86);
      box(ctx, x0 - dir * 12 * s, y0 - 10 * s, Math.max(2, 2 * s), Math.max(2, 2 * s), COL.gold, alpha * 0.82);
    }
  }

  function drawShard(ctx, x, y, kind, color, alpha, size) {
    if (alpha <= 0.004) return;
    var s = size || 2;
    if (kind % 4 === 0) box(ctx, x, y, s * 2, s, color, alpha);
    else if (kind % 4 === 2) box(ctx, x, y, s, s * 2, color, alpha);
    else if (kind % 4 === 1) {
      box(ctx, x, y, s * 2, s * 2, color, alpha);
      box(ctx, x, y, s, s, COL.core, alpha * 0.82);
    } else {
      box(ctx, x, y, s * 2, s, color, alpha);
      box(ctx, x + s * 0.5, y - s, s, s, color, alpha * 0.80);
    }
  }
  function drawConfetti(ctx, u, dur, life, seed, low, count, cx, cy, rx, ry, lift) {
    var n = low ? Math.min(2, count) : count;
    for (var i = 0; i < n; i++) {
      var ph = frac(u * dur * 0.9 + hs(seed, 300 + i));
      var a = hs(seed, 310 + i) * TAU;
      var r = Math.sqrt(hs(seed, 320 + i));
      var x = cx + Math.cos(a) * rx * r + Math.sin(ph * TAU + i) * 3;
      var y = cy + Math.sin(a) * ry * r - (lift || 8) * ph;
      var kind = i % 4;
      var col = i % 5 === 0 ? COL.cyan : (i % 5 === 1 ? COL.gold : (i % 5 === 2 ? COL.rim : (i % 5 === 3 ? COL.hot : COL.pinkPale)));
      drawShard(ctx, x, y, kind, col, life * (0.88 - ph * 0.36), low ? 2 : (i % 6 === 0 ? 3 : 2));
    }
  }
  function noteHead(ctx, x, y, size, alpha, seed, varBase) {
    drawNote(ctx, x, y, size, alpha, (varBase + Math.floor(hs(seed, 8) * 3)) % 3, false);
  }
  /* A small vertical impact crescent at a wave head: thick middle, 2px tapered ends. */
  function impactCrescent(ctx, x, y, h, maxW, alpha, low, seed, dir) {
    if (alpha <= 0.004 || h < 8) return;
    var d = dir < 0 ? -1 : 1;
    var xc = x, yc = y;
    var fx = function (t) { return xc + d * Math.sin(t * PI) * maxW * 0.42; };
    var fy = function (t) { return yc + (t - 0.5) * h; };
    var wf = function (t) { return 2 + (maxW - 2) * Math.pow(Math.sin(t * PI), 1.2); };
    strokeLayers(ctx, fx, fy, 0, 1, wf, low ? SOUND_LOW : SOUND_LAYERS, alpha, null);
    /* detached inner white core window at the middle */
    var seg = function (t) { return [xc + d * Math.sin(t * PI) * maxW * 0.42, yc + (t - 0.5) * h]; };
    strokeFn(ctx, function (t) { return seg(t)[0]; }, function (t) { return seg(t)[1]; }, 0.36, 0.64, function () { return 2; }, COL.core, alpha * 0.95, null);
    star4(ctx, xc + d * maxW * 0.50, yc, clamp(maxW * 0.32, 4, 8), alpha * 0.94, COL.core, COL.cyan);
  }

  /* ---------------------------------------------------------------- 1. note ray (basic) */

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
  function noteRay(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x + y)) return;
    if (!isFinite(x2 + y2)) {
      var a0 = isFinite(+fx.angle) ? +fx.angle : 0, l0 = +fx.distance || 220;
      x2 = x + Math.cos(a0) * l0; y2 = y + Math.sin(a0) * l0;
    }
    var dx = x2 - x, dy = y2 - y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 8) return;
    var ang = Math.atan2(dy, dx), w = +fx.width; if (!(w > 0)) w = 11;
    w = clamp(w, 5, 18);
    var dur = lifeOf(fx), id = actionOf(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.66, 1, u)) * endFade;
    if (life <= 0.004) return;

    var headF = 0.46 + 0.54 * easeOut(clamp(u / 0.50, 0, 1));
    var tailF = 0.36 * smooth(0.22, 0.94, u);
    if (tailF > headF - 0.08) tailF = Math.max(0, headF - 0.08);
    var headX = len * headF, tailX = len * tailF;
    var phase = TAU * 2.2 * dur * u + hs(id, 1) * TAU;
    var amp = clamp(w * 0.30, 4, 9);
    var maxHead = len - 42;

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      ctx.rotate(ang);
      const mask=trailRamp(ctx,tailX,Math.min(60,(headX-tailX)*.32));

      /* trailing fragments behind the tail */
      for (var fi = 0; fi < (low ? 1 : 2); fi++) {
        var fx0 = Math.max(0, tailX - 6 - fi * 12), fy0 = (hs(id, 20 + fi) - 0.5) * w * 0.7;
        pxLine(ctx, fx0, fy0, Math.min(tailX, fx0 + 12), fy0 + (hs(id, 22 + fi) - 0.5) * 4, fi ? COL.cyan : COL.rim, life * 0.26, 2);
      }

      /* main sound ribbon: S-curved, 2px stepped, tail thin; white core only at head */
      var xEnd = Math.max(tailX + 16, Math.min(headX, maxHead + 12));
      var xFn = function (t) { return lerp(tailX, xEnd, t); };
      var yFn = function (t) {
        return amp * Math.sin(t * PI * 1.35 + phase * 0.35 + 0.7) * (0.35 + 0.65 * t);
      };
      var wFn = function (t) { return 2 + (w * 0.90 - 2) * smooth(0.04, 0.88, t); };
      var brk = brokenFn(id + 2, low ? 1 : 2, 0.055);
      strokeLayers(ctx, xFn, yFn, 0, 1, wFn, (low ? SOUND_LOW : SOUND_LAYERS).map(ly=>({...ly,c:mask(ly.c)})), life, function (t, q) { return q < 0.64 && brk(t, q); });

      /* broken staff hairlines */
      var lines = low ? [-0.34, 0.34] : [-0.42, -0.14, 0.16, 0.42];
      for (var li = 0; li < lines.length; li++) {
        var off = w * lines[li];
        var stFn = function (t) { return lerp(tailX + 4, xEnd - 4, t); };
        var syFn = (function (offC) { return function (t) { return offC + amp * 0.80 * Math.sin(t * PI * 1.35 + phase * 0.35 + 0.7) * (0.35 + 0.65 * t); }; })(off);
        var seg0 = 0.14 + 0.08 * (li % 2), seg1 = 0.90 - 0.06 * ((li + 1) % 2);
        strokeFn(ctx, stFn, syFn, seg0, seg1, function () { return 4; }, mask(COL.deep), life * 0.74, brokenFn(id + 30 + li, 2, 0.055));
        strokeFn(ctx, stFn, syFn, seg0 + 0.02, seg1 - 0.04, function () { return 2; }, mask(li === 1 ? COL.cyan : COL.rim), life * 0.84, brokenFn(id + 30 + li, 2, 0.055));
      }

      /* small notes riding the ribbon, then the dominant head note */
      var noteTs = low ? [0.48] : [0.28, 0.55];
      for (var ni = 0; ni < noteTs.length; ni++) {
        var nt = noteTs[ni];
        var nx = xFn(nt) - 4, ny = yFn(nt) - 4 + (ni % 2 ? 4 : -3);
        drawNote(ctx, nx, ny, 1, life * 0.93, ni + id, false);
      }

      /* speed dashes behind the head, non-uniform (3 normal / 1 low) */
      var sn = low ? 1 : 3;
      for (var si = 0; si < sn; si++) {
        var side = si % 2 ? 1 : -1;
        var yy = side * (w * 0.56 + 4 * hs(id, 40 + si));
        var x1 = Math.max(tailX + 8, Math.min(headX, len - 12));
        var L = (16 + 12 * hs(id, 45 + si)) * (1 - 0.30 * u);
        var xa = Math.max(tailX, x1 - L);
        pxLine(ctx, xa, yy, x1, yy + side * 2, COL.deep, life * 0.78, 4);
        pxLine(ctx, xa + 2, yy, x1, yy + side * 2, si % 2 ? COL.cyan : COL.rim, life * 0.86, 2);
      }

      /* dominant head note + star at the line end (inside len) */
      var hxp = Math.min(xEnd + 4, len - 22);
      var hyp = -w * 0.40 - 4;
      drawNote(ctx, hxp, hyp, 2, life, (id + 1) % 3, low);
      star4(ctx, Math.min(len - 6, hxp + 18), -2, clamp(5 + w * 0.20, 6, 9), life * 0.95, COL.core, COL.cyan);
      if (!low) {
        drawNote(ctx, Math.max(tailX + 8, hxp - 22), w * 0.42, 1, life * 0.92, (id + 2) % 3, false);
      }

      /* tiny beat ticks */
      var tk = low ? 2 : 4;
      for (var ti = 0; ti < tk; ti++) {
        box(ctx, Math.min(len - 4, xEnd + 8 + ti * 2), -w * 0.62 + ti * w * 0.34, 2, 4, ti % 2 ? COL.cyan : COL.gold, life * 0.82);
      }
      drawConfetti(ctx, u, dur, life, id, low, 4, 0, 0, 0, 0, 0);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 2. wide note line */
  function noteLine(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x + y)) return;
    if (!isFinite(x2 + y2)) {
      var a0 = isFinite(+fx.angle) ? +fx.angle : 0, l0 = +fx.distance || 300;
      x2 = x + Math.cos(a0) * l0; y2 = y + Math.sin(a0) * l0;
    }
    var dx = x2 - x, dy = y2 - y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 10) return;
    var ang = Math.atan2(dy, dx), w = +fx.width; if (!(w > 0)) w = 44;
    w = clamp(w, 19, 140);
    var dur = lifeOf(fx), id = actionOf(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.66, 1, u)) * endFade;
    if (life <= 0.004) return;

    var headF = 0.44 + 0.56 * easeOut(clamp(u / 0.46, 0, 1));
    var tailF = 0.38 * smooth(0.22, 0.94, u);
    if (tailF > headF - 0.10) tailF = Math.max(0, headF - 0.10);
    var headX = len * headF, tailX = len * tailF;
    var phase = TAU * 2.1 * dur * u + hs(id, 1) * TAU;
    var big = w >= 50;
    var amp = clamp(w * 0.10, 4, 12);
    var thick = clamp(w * 0.10, 6, 16);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      ctx.rotate(ang);
      const mask=trailRamp(ctx,tailX,Math.min(60,(headX-tailX)*.32));

      /* separate trailing 2px ribbons */
      for (var fi = 0; fi < (low ? 1 : 4); fi++) {
        var fq = (fi + 0.5) / 4;
        var fx0 = Math.max(0, tailX - 10 - fi * 8 * fq);
        var fy0 = (hs(id, 50 + fi) - 0.5) * w * 0.55;
        pxLine(ctx, fx0, fy0, Math.min(tailX, fx0 + 14 + 8 * fq), fy0 + (hs(id, 52 + fi) - 0.5) * 5, fi % 2 ? COL.cyan : COL.rim, life * 0.26, 2);
      }

      /* main long sound ribbon */
      var xFn = function (t) { return lerp(tailX, Math.min(headX, len - 30), t); };
      var yFn = function (t) { return amp * Math.sin(t * PI * 1.55 + phase * 0.35 + 0.6) * (0.35 + 0.65 * t); };
      var wFn = function (t) { return 2 + (thick - 2) * Math.pow(smooth(0.06, 0.92, t), 1.15); };
      var brk = brokenFn(id + 3, low ? 1 : 2, 0.04);
      strokeLayers(ctx, xFn, yFn, 0, 1, wFn, (low ? SOUND_LOW : SOUND_LAYERS).map(ly=>({...ly,c:mask(ly.c)})), life, function (t, q) { return q < 0.65 && brk(t, q); });

      /* five-line staff (3 low), each line broken at different spots and not a filled band */
      var lc = low ? 3 : 5;
      for (var li = 0; li < lc; li++) {
        var q = lc === 1 ? 0 : (li - (lc - 1) / 2) / ((lc - 1) / 2);
        var off = q * w * 0.31;
        var lph = phase * 0.5 + li * 0.9;
        var lxFn = function (t) { return lerp(tailX + 4, Math.min(headX, len - 24), t); };
        var lyFn = (function (offC, phC) {
          return function (t) { return offC + amp * 0.86 * Math.sin(t * PI * 1.55 + phC + 0.6) * (0.35 + 0.65 * t); };
        })(off, lph * 0.35);
        var start = 0.12 + 0.06 * (li % 2), end = 0.92 - 0.05 * ((li + 2) % 2);
        var b1 = brokenFn(id + 70 + li, 2, 0.055);
        strokeFn(ctx, lxFn, lyFn, start, end, function () { return 4; }, mask(COL.deep), life * 0.78, b1);
        strokeFn(ctx, lxFn, lyFn, start + 0.025, end - 0.03, function () { return 2; }, mask(li === Math.floor(lc / 2) ? COL.cyan : (li % 2 ? COL.rim : COL.tone)), life * 0.84, b1);
        if (!low && li === 0) strokeFn(ctx, lxFn, lyFn, 0.62, 0.86, function () { return 2; }, mask(COL.core), life * 0.88, b1);
      }

      /* riding notes (3 normal, 1 low) */
      var npos = low ? [0.46] : [0.18, 0.38, 0.58];
      var nsizes = w >= 70 ? [2, 1, 2] : [1, 1, 2];
      for (var ni = 0; ni < npos.length; ni++) {
        var nt = npos[ni];
        var nx = lerp(tailX + 8, Math.min(headX, len - 34), nt);
        var ny = (ni % 2 ? w * 0.14 : -w * 0.06) + Math.sin(nt * PI * 1.55 + phase * 0.35 + 0.6) * amp * 0.6;
        drawNote(ctx, nx, ny, nsizes[ni], life * 0.94, ni + id, false);
      }

      /* treble clef just behind the head (not in low; low keeps note + core) */
      if (!low) {
        var cs = clamp(w / 90, 0.62, 1.05);
        drawClef(ctx, Math.min(len - 80, headX - 62), -w * 0.16, cs, life * 0.92, false, (id & 1) === 1);
      }

      /* leading impact crescent: the actual head of the wave */
      var hx = Math.min(len - 10, headX);
      var ch = clamp(w * 0.94, 30, 86);
      var cw = clamp(thick * 1.18, 8, 20);
      impactCrescent(ctx, hx, -2, ch, cw, life, low, id, -1);
      star4(ctx, Math.min(len - 4, hx - cw * 0.35), -ch * 0.32, clamp(cw * 0.38, 5, 9), life * 0.95, COL.core, COL.cyan);

      /* lead note cluster inside the line end */
      var leadS = low ? 2 : (w >= 74 ? 3 : 2);
      drawNote(ctx, Math.min(len - 12 * leadS - 2, hx - cw * 1.1), -w * 0.28, leadS, life, (id + 1) % 3, low);
      if (!low) drawNote(ctx, Math.max(tailX + 16, hx - cw * 1.1 - 18), w * 0.28, 1, life * 0.92, (id + 2) % 3, false);

      /* speed lines: 3–5 slashes at flanks */
      var sn = low ? 1 : 4;
      for (var si = 0; si < sn; si++) {
        var side = si % 2 ? 1 : -1;
        var yy = side * (w * 0.22 + 5 * hs(id, 90 + si));
        var x1 = Math.max(tailX + 8, Math.min(hx - 22, len - 22));
        var L = (24 + 16 * hs(id, 94 + si)) * (1 - 0.34 * u);
        var xa = Math.max(tailX, x1 - L);
        if (x1 > xa + 4) {
          pxLine(ctx, xa, yy, x1, yy + side * 2, COL.deep, life * 0.80, 4);
          pxLine(ctx, xa + 2, yy, x1, yy + side * 2, si % 2 ? COL.cyan : COL.rim, life * 0.86, 2);
        }
      }

      drawConfetti(ctx, u, dur, life, id, low, low ? 2 : 10, 0, 0, len * 0.38, w * 0.68, 10);
      /* confetti uses line-local coordinates, so shifts it to center of the effect */
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 3. note fan (3 asymmetric lashes + 1 small wave) */
  function noteFan(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 10)) R = 124;
    var arc = +fx.arc; if (!(arc > 0.4)) arc = 2.5; arc = clamp(arc, 0.4, TAU);
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.68, 1, u)) * endFade;
    if (life <= 0.004) return;
    var half = arc * 0.5, big = R >= 220;
    var headR = R * (0.52 + 0.34 * easeOut(clamp(u / 0.34, 0, 1)));
    if (headR > R * 0.86) headR = R * 0.86;
    var tailR = R * 0.24 * smooth(0.32, 0.94, u);
    var phase = TAU * 2.1 * dur * u + hs(id, 2) * TAU;

    var lanes = low ? [{ th: 0.08, len: 0.98, size: 1.0, wid: 0.80 }] : (big ? [
      { th: -0.60, len: 0.84, size: 0.82, wid: 0.78 },
      { th: -0.14, len: 1.00, size: 1.00, wid: 1.00 },
      { th: 0.34, len: 0.84, size: 0.76, wid: 0.70 },
      { th: 0.64, len: 0.62, size: 0.58, wid: 0.48 }
    ] : [
      { th: -0.54, len: 0.86, size: 0.85, wid: 0.82 },
      { th: 0.02, len: 1.00, size: 1.00, wid: 1.00 },
      { th: 0.52, len: 0.72, size: 0.72, wid: 0.60 }
    ]);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li];
        var base = ang + ln.th * half + (hs(id, 10 + li) - 0.5) * 0.08;
        var endR = Math.min(R * 0.90, Math.max(tailR + 12, headR * ln.len));
        var startR = Math.max(4, tailR + R * 0.025 * (li % 2));
        var maxW = clamp(R * 0.080 * ln.wid, 5, big ? 16 : 12);
        var wob = (0.05 + 0.035 * hs(id, 20 + li)) * (s > 0 ? 1 : -1);
        var phL = phase + li * 1.2 + hs(id, 23 + li) * 1.1;
        var thetaFn = (function (b, w, p) { return function (t) { return b + w * Math.sin(t * PI * 1.5 + p) * (1 - 0.30 * t); }; })(base, wob, phL);
        var rFn = (function (r0, r1) { return function (t) { return lerp(r0, r1, t) * (1 + 0.015 * Math.sin(t * 7 + phL)); }; })(startR, endR);
        var xFn = function (t) { return Math.cos(thetaFn(t)) * rFn(t); };
        var yFn = function (t) { return Math.sin(thetaFn(t)) * rFn(t); };
        var maxWC = maxW;
        var wFn = function (t) { return 2 + (maxWC - 2) * Math.pow(smooth(0.05, 0.92, t), 1.25); };
        var brk = brokenFn(id + li * 11, 2, 0.055);
        strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? SOUND_LOW : SOUND_LAYERS, life * (li === 1 || low ? 1 : 0.90), function (t, q) { return q < 0.62 && brk(t, q); });

        /* trailing notes along each lash (normal only, 1-2) */
        if (!low) {
          for (var ni = 0; ni < 2; ni++) {
            var nt = 0.34 + ni * 0.28;
            var nx = xFn(nt) + Math.cos(thetaFn(nt) + PI * 0.5) * 5;
            var ny = yFn(nt) + Math.sin(thetaFn(nt) + PI * 0.5) * 5;
            drawNote(ctx, nx - 4, ny - 4, 1, life * 0.88, ni + li + id, false);
          }
        }
        /* note head at the lash tip, plus star for main lane */
        var he = thetaFn(1);
        var hxa = Math.cos(he) * (endR - R * 0.04), hya = Math.sin(he) * (endR - R * 0.04);
        var nsz = (li === 1 || low) ? 2 : 1;
        var hx2 = Math.cos(he) * Math.min(R * 0.88, endR + R * 0.03);
        var hy2 = Math.sin(he) * Math.min(R * 0.88, endR + R * 0.03);
        star4(ctx, hxa, hya, clamp(R * 0.024, 5, 9), life * 0.94, COL.core, COL.cyan);
        drawNote(ctx, hx2 - 4, hy2 - 24, nsz, life * (li === 1 || low ? 1 : 0.90), (id + li + 1) % 3, low);
        if (!low) {
          for (var fl = 0; fl < 2; fl++) {
            var fa = he + (hs(id, 40 + li * 3 + fl) - 0.5) * 0.25;
            var fr = Math.min(R * 0.94, endR + R * (0.04 + 0.04 * fl));
            drawShard(ctx, Math.cos(fa) * fr, Math.sin(fa) * fr, li + fl, fl ? COL.cyan : COL.gold, life * 0.86, 2);
          }
        }
      }

      /* one short echo wave connecting the fan (normal): partial arc, not a ring */
      if (!low) {
        var er = Math.min(R * 0.78, headR * 0.86);
        var a0 = ang - half * 0.72, a1 = ang + half * 0.42;
        var exFn = function (t) { var a = lerp(a0, a1, t); return Math.cos(a) * er * (0.97 + 0.03 * t); };
        var eyFn = function (t) { var a = lerp(a0, a1, t); return Math.sin(a) * er * (0.97 + 0.03 * t); };
        strokeFn(ctx, exFn, eyFn, 0, 1, function (t) { return 2 + 3 * t; }, COL.deep, life * 0.70, brokenFn(id + 77, 2, 0.07));
        strokeFn(ctx, exFn, eyFn, 0.08, 0.94, function (t) { return 2 + 2 * t; }, COL.rim, life * 0.80, brokenFn(id + 77, 2, 0.07));
        strokeFn(ctx, exFn, eyFn, 0.66, 0.90, function () { return 2; }, COL.core, life * 0.88, null);
      }

      /* small clef near the fan throat */
      if (!low) {
        drawClef(ctx, Math.cos(ang) * R * 0.18, Math.sin(ang) * R * 0.18 - R * 0.10, clamp(R / 300, 0.55, 0.78), life * 0.88, false, (id & 1) === 1);
      }

      /* sound streaks along cone edges */
      if (!low) {
        for (var wi = 0; wi < 2; wi++) {
          var wa = ang + (wi % 2 ? 1 : -1) * half * (0.62 + 0.20 * hs(id, 60 + wi));
          var wr0 = R * (0.36 + 0.16 * hs(id, 62 + wi)), wr1 = Math.min(R * 0.92, wr0 + R * (0.24 + 0.10 * hs(id, 64 + wi)));
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, COL.deep, life * 0.76, 4);
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, COL.cyan, life * 0.84, 2);
        }
      }

      drawConfetti(ctx, u, dur, life, id, low, low ? 2 : (big ? 12 : 7), 0, 0, R * 0.72, R * 0.55, 10);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 4. note ring (skill) */
  function noteRing(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 10)) R = 90;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.70 * smooth(0.64, 1, u)) * endFade;
    if (life <= 0.004) return;

    var rr = R * (0.48 + 0.33 * easeOut(clamp(u / 0.38, 0, 1)));
    if (rr > R * 0.82) rr = R * 0.82;
    var phase = TAU * 2.1 * dur * u + hs(id, 1) * TAU;
    var headA = -PI * (0.45 + 0.36 * hs(id, 4));
    var span = (low ? 2.5 : 4.1) * (0.87 + 0.13 * easeOut(clamp(u / 0.5, 0, 1)));
    var headQ = 1.0, tailQ = 0.42 * smooth(0.18, 0.95, u);
    var thick = clamp(R * 0.155, 7, 22);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));
      /* main asymmetric crescent: heavy at head, broken at tail */
      var aTail = headA - s * span;
      var angFn = function (q) { return aTail + s * span * q; };
      var radFn = function (q) { return Math.min(R * 0.93, rr * (0.86 + 0.14 * q) + Math.sin(q * PI * 2 + phase * 0.3) * R * 0.012); };
      var xFn = function (q) { return Math.cos(angFn(q)) * radFn(q); };
      var yFn = function (q) { return Math.sin(angFn(q)) * radFn(q); };
      var wFn = function (q) {
        var uq = clamp((q - tailQ) / (headQ - tailQ), 0, 1);
        return 2 + (thick - 2) * Math.pow(smooth(0.16, 0.96, uq), 1.6);
      };
      var bMain = brokenFn(id + 2, low ? 1 : 2, 0.045);
      strokeLayers(ctx, xFn, yFn, tailQ, headQ, wFn, low ? SOUND_LOW : SOUND_LAYERS, life, function (t, q) { return q < 0.60 && bMain(t, q); });

      /* one short echo arc, different radius + offset center, never a second full ring */
      if (!low) {
        var er = Math.min(R * 0.55, rr * 0.64);
        var ea0 = headA + PI * 0.75, espan = 0.62 + 0.20 * hs(id, 5);
        var exFn = function (q) { var a = ea0 + s * espan * q; return Math.cos(a) * er; };
        var eyFn = function (q) { var a = ea0 + s * espan * q; return Math.sin(a) * er; };
        strokeFn(ctx, exFn, eyFn, 0, 1, function (q) { return 2 + 4 * q; }, COL.deep, life * 0.78, brokenFn(id + 9, 2, 0.075));
        strokeFn(ctx, exFn, eyFn, 0.08, 0.95, function (q) { return 2 + 2 * q; }, COL.rim, life * 0.86, brokenFn(id + 9, 2, 0.075));
      }

      /* head: big note + star + clef, within R */
      var hRad = Math.min(R * 0.86, rr);
      var hx = Math.cos(headA) * hRad, hy = Math.sin(headA) * hRad;
      star4(ctx, hx, hy, clamp(R * 0.055, 5, 8), life * 0.95, COL.core, COL.cyan);
      var noteS = low ? 2 : (R >= 120 ? 3 : 2);
      drawNote(ctx, Math.cos(headA) * Math.min(R * 0.80, hRad + 2) - 4, Math.sin(headA) * Math.min(R * 0.80, hRad + 2) - 4 * noteS, noteS, life, (id + 1) % 3, low);
      if (!low) drawClef(ctx, Math.cos(headA + 0.55) * rr * 0.52, Math.sin(headA + 0.55) * rr * 0.52 - 6, clamp(R / 115, 0.60, 0.92), life * 0.92, false, (id & 1) === 1);

      /* spiral note trajectory from centre out toward head (asymmetric) */
      var nn = low ? 1 : 4;
      for (var ni = 0; ni < nn; ni++) {
        var tq = (ni + 0.6) / nn;
        var na = headA - s * (0.55 + 0.75 * (1 - tq)) + 0.25 * Math.sin(phase + ni);
        var nr = rr * (0.18 + 0.58 * tq);
        var nsz = tq > 0.55 ? 2 : 1;
        var nx = Math.cos(na) * nr, ny = Math.sin(na) * nr;
        pxLine(ctx, nx - 2, ny + 2, nx + 6, ny - 8 * nsz, COL.deep, life * 0.68, 2);
        drawNote(ctx, nx - 4, ny - 2, nsz, life * 0.92, ni + id, false);
      }
      /* a few 2px rune-like ticks on the outer arc head */
      if (!low) {
        for (var ti = 0; ti < 3; ti++) {
          var ta = headA - s * (0.14 + 0.12 * ti);
          var tr = Math.min(R * 0.93, rr + thick * 0.34);
          drawShard(ctx, Math.cos(ta) * tr, Math.sin(ta) * tr, ti, ti === 0 ? COL.cyan : COL.gold, life * 0.82, 2);
        }
      }
      drawConfetti(ctx, u, dur, life, id, low, low ? 2 : 7, 0, 0, R * 0.68, R * 0.58, 9);
    } finally {
      ctx.restore();
    }
  }

  /* ================================================================
   * NP KIT — 鲜血魔女 / Bathory Erzsebet (pink-violet stage + sonic waves + dragon, five-beat, pure render)
   *   起手    concert.ring(radius 427, 0.28s) u 0-0.18: curtain spotlight beams snap in, broken stage lip + footlights
   *           sequence, notes spiral toward centre;
   *   释放    u 0.03-0.62: bounded screen-centre white->pink flash, crescent shock wave + aux arc expand from the stage;
   *   主体    concert.ring carries the giant sound-wave crescent/staff arcs/impact crescent/note cluster/clef + dragon emblem;
   *           stage field (radius 265, 3.1s) takes over: speaker towers + dragon emblem roaring sonic rings, big clef,
   *           main sound wave + 3 staff echo arcs + aux wave, notes spiral, spotlight outlines;
   *   环境    encore band e 1.55-2.35s: extra echo arc, spark fountain, 18 confetti, note shower, footlight pulses;
   *   余韵    e 2.1-3.1s: emblem/clef/notes/spotlights dim, residual note wisps rise and fade, endFade closes;
   *   nameplate continues from stage after e=0.30s and fades e 1.02-1.46 (same plate as the rest of the cast).
   *   NP detect: beatRing radius >= 400, stage radius >= 240 (other stages stay skill-level rendering).
   * ================================================================ */
  var NP_SPEC = {
    en: 'BATHORY ERZSEBET', sub: '鲜血魔女  ·  ELIZABETH BATHORY',
    gold: '#ff7fd2', pale: '#ffe9fb', name: 'elizabeth', np: 'Bathory Erzsebet'
  };
  var STAGE_DRAGON = {
    deep: COL.deep, body: COL.body, tone: COL.tone, rim: COL.rim, core: COL.core,
    eye: COL.cyan, accent: COL.gold, violet: COL.violet, pale: COL.pinkPale
  };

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

  /* Stage "idol dragon" emblem: clef-curled horns, angular prop head, cyan eye, note in the jaw, sonic arcs from the mouth. */
  function dragonEmblem(ctx, x, y, ang, s, alpha, low, seed, open, pulse) {
    if (alpha <= 0.004 || s < 8) return;
    var P = STAGE_DRAGON;
    open = clamp(open == null ? 0.5 : open, 0, 1);
    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.rotate(ang);
      function C(px, py, w, h, col, a) { box(ctx, px * s, py * s, Math.max(2, w * s), Math.max(2, h * s), col, alpha * a); }
      /* clef-curled horns */
      pxLine(ctx, 0.04 * s, -0.20 * s, -0.16 * s, -0.34 * s, P.deep, alpha * 0.96, Math.max(2, s * 0.065));
      pxLine(ctx, -0.16 * s, -0.34 * s, -0.32 * s, -0.50 * s, P.deep, alpha * 0.96, Math.max(2, s * 0.055));
      pxLine(ctx, -0.32 * s, -0.50 * s, -0.24 * s, -0.64 * s, P.deep, alpha * 0.96, Math.max(2, s * 0.050));
      pxLine(ctx, -0.24 * s, -0.64 * s, -0.12 * s, -0.60 * s, P.deep, alpha * 0.96, Math.max(2, s * 0.045));
      pxLine(ctx, 0.04 * s, -0.20 * s, -0.32 * s, -0.50 * s, P.rim, alpha * 0.84, 2);
      pxLine(ctx, -0.32 * s, -0.50 * s, -0.24 * s, -0.64 * s, P.rim, alpha * 0.84, 2);
      pxLine(ctx, -0.24 * s, -0.64 * s, -0.12 * s, -0.60 * s, P.eye, alpha * 0.86, 2);
      pxLine(ctx, -0.02 * s, -0.17 * s, -0.26 * s, -0.30 * s, P.deep, alpha * 0.94, Math.max(2, s * 0.05));
      pxLine(ctx, -0.02 * s, -0.17 * s, -0.26 * s, -0.30 * s, P.tone, alpha * 0.84, 2);
      /* violet back-fin spikes */
      if (!low) {
        for (var fi = 0; fi < 3; fi++) {
          pxLine(ctx, (-0.16 - 0.08 * fi) * s, (-0.02 + 0.05 * fi) * s, (-0.34 - 0.10 * fi) * s, (-0.14 + 0.06 * fi) * s, P.violet, alpha * 0.88, Math.max(2, s * 0.05));
        }
      }
      /* speaker-neck behind the head */
      pxLine(ctx, -0.42 * s, 0.08 * s, -0.02 * s, 0.02 * s, P.deep, alpha * 0.96, Math.max(4, s * 0.22));
      pxLine(ctx, -0.40 * s, 0.05 * s, -0.02 * s, 0.0 * s, P.violet, alpha * 0.90, Math.max(2, s * 0.12));
      /* angular skull */
      C(-0.02, -0.06, 0.46, 0.28, P.deep, 0.97);
      C(-0.02, -0.07, 0.40, 0.20, P.body, 0.95);
      C(-0.06, -0.12, 0.36, 0.08, P.tone, 0.95);
      C(-0.02, -0.155, 0.30, 0.035, P.rim, 0.92);
      C(-0.10, 0.005, 0.26, 0.028, COL.hot, 0.62);
      /* upper snout */
      C(0.32, -0.03, 0.30, 0.14, P.deep, 0.97);
      C(0.32, -0.04, 0.26, 0.09, P.body, 0.95);
      C(0.48, -0.035, 0.12, 0.05, P.tone, 0.95);
      C(0.56, -0.035, 0.04, 0.03, P.rim, 0.90);
      /* sound-light eye + brow */
      C(0.24, -0.10, 0.09, 0.07, P.deep, 0.98);
      C(0.24, -0.10, 0.055, 0.04, P.eye, 0.98);
      C(0.255, -0.098, 0.022, 0.022, P.core, 1);
      pxLine(ctx, 0.30 * s, -0.16 * s, 0.14 * s, -0.13 * s, P.rim, alpha * 0.90, 2);
      /* gold-tipped upper fangs */
      C(0.40, 0.05, 0.035, 0.085, P.core, 0.96);
      C(0.48, 0.05, 0.03, 0.07, P.core, 0.94);
      C(0.55, 0.045, 0.026, 0.055, P.accent, 0.94);
      /* lower jaw: opens with `open`, carries a tiny note in the mouth (normal) */
      ctx.save();
      ctx.translate(0.05 * s, 0.07 * s);
      ctx.rotate(0.10 + 0.24 * open);
      ctx.translate(-0.05 * s, -0.07 * s);
      pxLine(ctx, 0.02 * s, 0.16 * s, 0.52 * s, 0.13 * s, P.deep, alpha * 0.96, Math.max(4, s * 0.13));
      pxLine(ctx, 0.04 * s, 0.155 * s, 0.50 * s, 0.13 * s, P.tone, alpha * 0.94, Math.max(2, s * 0.075));
      pxLine(ctx, 0.10 * s, 0.20 * s, 0.36 * s, 0.185 * s, P.rim, alpha * 0.90, 2);
      C(0.36, 0.105, 0.035, 0.08, P.core, 0.95);
      C(0.46, 0.10, 0.03, 0.07, P.core, 0.93);
      if (!low) drawNote(ctx, 0.30 * s, 0.06 * s, 1, alpha * 0.92, 1, false);
      ctx.restore();
      /* sonic rings from the mouth (partial arcs, pulsing) */
      if (!low) {
        ctx.save();
        ctx.translate(0.72 * s, 0.06 * s);
        var pk = clamp(pulse == null ? 0.6 : pulse, 0, 1);
        for (var ri = 0; ri < 3; ri++) {
          var rr = s * (0.26 + 0.16 * ri) * (0.72 + 0.28 * pk);
          ellipseArc(ctx, 0, 0, rr, rr * 0.84, -0.78 + ri * 0.06, 0.78 - ri * 0.06,
            ri === 0 ? COL.rim : (ri === 1 ? COL.tone : COL.cyan), alpha * (0.82 - 0.16 * ri), 2);
        }
        ctx.restore();
      }
    } finally {
      ctx.restore();
    }
  }

  /* ---- NP concert ring (radius 427, 0.9s): release instant + stage curtain + giant wave + dragon emblem.
   * Holds full through the first ~0.45s, then fades out under the stage field (no giant-wave pop). ---- */
  function npConcertRing(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 80)) R = 427;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.96 * smooth(0.50, 0.98, u)) * (0.62 + 0.38 * smooth(0.0, 0.05, u)) * endFade;
    if (life <= 0.004) return;
    var grow = easeOut(clamp(u / 0.40, 0, 1));
    var wave = TAU * u * 1.2 + hs(id, 1) * TAU;

    /* release instant: bounded screen-centre flash, gone inside ~0.22s */
    var fl = 1 - smooth(0.02, 0.26, u);
    if (fl > 0.004) centerFlash(ctx, fl, grow, low, NP_SPEC);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* 起手: curtain spotlight beams snap from the stage lip toward centre */
      var beamA = smooth(0.0, 0.10, u) * (1 - 0.65 * smooth(0.5, 1, u));
      if (beamA > 0.004) {
        var bn = low ? 2 : 6;
        for (var bi = 0; bi < bn; bi++) {
          var sideB = bi % 2 ? 1 : -1;
          var bx0 = sideB * R * (0.60 + 0.14 * ((bi >> 1) % 3));
          var btx = -bx0 * 0.22, bty = -R * 0.42;
          pxLine(ctx, bx0, R * 0.38, btx, bty, COL.deep, 0.42 * beamA * life, 4);
          pxLine(ctx, bx0, R * 0.38, btx, bty, bi % 2 ? COL.rim : COL.cyan, 0.60 * beamA * life, 2);
        }
      }

      /* stage lip: broken ellipse, snapping on from the release */
      var lipA = smooth(0.0, 0.18, u) * life;
      var rx = R * 0.80 * (0.72 + 0.28 * grow), ry = R * 0.44 * (0.72 + 0.28 * grow);
      ellipseArc(ctx, 0, R * 0.10, rx + 2, ry + 2, 0.10, 2.96, COL.deep, 0.92 * lipA, 6);
      ellipseArc(ctx, 0, R * 0.10, rx, ry, 0.26, 1.38, COL.body, 0.92 * lipA, 4);
      ellipseArc(ctx, 0, R * 0.10, rx, ry, 1.42, 2.72, COL.tone, 0.90 * lipA, 4);
      ellipseArc(ctx, 0, R * 0.10, rx, ry, 0.60, 2.05, COL.rim, 0.86 * lipA, 2);
      /* 2px pale lip edge + inner cyan echo arc (extra ring layer, both tiers) */
      ellipseArc(ctx, 0, R * 0.10, rx * 0.985, ry * 0.985, 0.36, 1.62, COL.pale, 0.56 * lipA, 2, brokenFn(id + 31, 3, 0.06));
      ellipseArc(ctx, 0, R * 0.10, rx * 0.72, ry * 0.72, 1.80, 2.60, COL.cyan, 0.50 * lipA, 2);
      var fln = low ? 2 : 5;
      for (var fi = 0; fi < fln; fi++) {
        var fa = 0.42 + (fi + 0.5) / fln * 1.92;
        var fx2 = Math.cos(fa) * rx, fy2 = R * 0.10 + Math.sin(fa) * ry;
        var fc = fi % 3 === 0 ? COL.cyan : (fi % 3 === 1 ? COL.gold : COL.rim);
        box(ctx, fx2, fy2, 4, 4, COL.deep, 0.84 * life);
        box(ctx, fx2, fy2, 2, 2, fc, 0.95 * life);
        if (!low) pxLine(ctx, fx2, fy2, fx2 + Math.cos(fa - 1.45) * R * 0.09, fy2 + Math.sin(fa - 1.45) * R * 0.09, fc, 0.50 * life, 2);
      }

      /* main sound-wave crescent + staff echoes + aux arc */
      var rr = R * (0.40 + 0.46 * smooth(0.02, 0.92, u));
      if (rr > R * 0.88) rr = R * 0.88;
      var headA = -PI * (0.42 + 0.38 * hs(id, 4));
      var span = 5.0 * (low ? 0.68 : 1.0) * (0.78 + 0.22 * grow);
      var tailQ = 0.40 * smooth(0.10, 0.85, u);
      var thick = clamp(R * 0.070, 18, 32) * (0.55 + 0.45 * grow);
      var aTail = headA - s * span;
      var angFn = function (q) { return aTail + s * span * q; };
      var radFn = function (q) { return Math.min(R * 0.93, rr * (0.85 + 0.15 * q) + Math.sin(q * PI * 2.4 + wave * 0.2) * R * 0.008); };
      var xFn = function (q) { return Math.cos(angFn(q)) * radFn(q); };
      var yFn = function (q) { return Math.sin(angFn(q)) * radFn(q); };
      var wFn = function (q) {
        var uq = clamp((q - tailQ) / (1 - tailQ), 0, 1);
        return 2 + (thick - 2) * Math.pow(smooth(0.14, 0.96, uq), 1.55) * (0.90 + 0.10 * Math.sin(q * 14 + wave));
      };
      var brk = brokenFn(id + 3, low ? 1 : 2, 0.034);
      strokeLayers(ctx, xFn, yFn, tailQ, 1, wFn, low ? SOUND_LOW : SOUND_LAYERS, life, function (t, q) { return q < 0.58 && brk(t, q); });
      /* 2px pale rim on the outer edge of the front half + leading sparks ahead of the head */
      var rimQX = function (q) { var a = angFn(q), rq = Math.min(R * 0.94, radFn(q) + thick * 0.46); return Math.cos(a) * rq; };
      var rimQY = function (q) { var a = angFn(q), rq = Math.min(R * 0.94, radFn(q) + thick * 0.46); return Math.sin(a) * rq; };
      strokeFn(ctx, rimQX, rimQY, tailQ + 0.35 * (1 - tailQ), 0.985, function () { return 2; }, COL.pale, life * 0.72, brokenFn(id + 9, 3, 0.05));
      if (!low) {
        for (var ls = 0; ls < 5; ls++) {
          var lsa = headA + (ls - 2) * 0.22 + 0.10 * Math.sin(wave + ls);
          var lsr = Math.min(R * 0.95, radFn(0.96) + thick * (0.55 + 0.10 * ls));
          box(ctx, Math.cos(lsa) * lsr, Math.sin(lsa) * lsr, ls % 2 ? 4 : 2, 2, ls % 2 ? COL.pale : COL.hot, life * 0.84);
        }
      }
      var auxR = R * 0.40, auxA0 = headA + PI * 0.70, auxSpan = 1.15;
      if (!low) {
        for (var si = 0; si < 3; si++) {
          var dr = (si - 1) * (thick * 0.82 + 3), sr = Math.min(R * 0.92, Math.max(R * 0.22, rr + dr));
          var sxFn = function (q) { var a = lerp(aTail + 0.35, headA - 0.20, q); return Math.cos(a) * sr * (0.98 + 0.02 * q); };
          var syFn = function (q) { var a = lerp(aTail + 0.35, headA - 0.20, q); return Math.sin(a) * sr * (0.98 + 0.02 * q); };
          var sb = brokenFn(id + 50 + si, 3, 0.055);
          strokeFn(ctx, sxFn, syFn, 0.04, 0.95, function () { return 2; }, COL.deep, life * 0.72, sb);
          strokeFn(ctx, sxFn, syFn, 0.06, 0.92, function () { return 2; }, si === 0 ? COL.cyan : (si % 2 ? COL.rim : COL.gold), life * 0.80, sb);
        }
        var axFn = function (q) { var a = auxA0 + s * auxSpan * q; return Math.cos(a) * auxR * (0.94 + 0.06 * q); };
        var ayFn = function (q) { var a = auxA0 + s * auxSpan * q; return Math.sin(a) * auxR * (0.94 + 0.06 * q); };
        var abrk = brokenFn(id + 17, 2, 0.07);
        strokeFn(ctx, axFn, ayFn, 0, 1, function (q) { return 2 + 6 * q; }, COL.deep, life * 0.80, abrk);
        strokeFn(ctx, axFn, ayFn, 0.06, 0.95, function (q) { return 2 + 4 * q; }, COL.rim, life * 0.86, abrk);
      }

      /* 龙: big stage dragon emblem roaring from centre-left */
      var embS = R * 0.40, embA = life * smooth(0.02, 0.22, u);
      dragonEmblem(ctx, -R * 0.14, -R * 0.06, 0.10, embS, embA, low, (id ^ 0x6d21) & 0x7fffffff,
        0.55 + 0.30 * Math.sin(u * PI * 1.4 + 0.5), 0.60 + 0.40 * Math.sin(u * PI * 2.2));

      /* big head: clef + note cluster + crescent impact + star */
      var hRad = Math.min(R * 0.88, rr * 1.00);
      var hx = Math.cos(headA) * hRad, hy = Math.sin(headA) * hRad;
      var cw = clamp(thick * 1.3, 8, 24), ch = clamp(R * 0.20, 24, 96);
      impactCrescent(ctx, Math.cos(headA) * Math.min(R * 0.87, rr - thick * 0.1), Math.sin(headA) * Math.min(R * 0.87, rr - thick * 0.1), ch, cw, life, low, id, s > 0 ? 1 : -1);
      star4(ctx, Math.cos(headA) * Math.min(R * 0.94, hRad + cw * 0.4), Math.sin(headA) * Math.min(R * 0.94, hRad + cw * 0.4), clamp(cw * 0.34, 5, 10), life * 0.95, COL.core, COL.cyan);
      var clefS = clamp(R / 300, 1.20, 1.65);
      var clefX = Math.cos(headA - s * 0.35) * hRad * 0.77, clefY = Math.sin(headA - s * 0.35) * hRad * 0.77 - clefS * 8;
      drawClef(ctx, clefX, clefY, clefS, life * 0.94, low, s < 0);
      drawNote(ctx, Math.cos(headA - s * 0.70) * hRad * 0.82 - 4, Math.sin(headA - s * 0.70) * hRad * 0.82 - 30, low ? 2 : 4, life, (id + 1) % 3, low);
      if (!low) drawNote(ctx, Math.max(-R * 0.72, clefX - 24), clefY + 32, 2, life * 0.92, (id + 2) % 3, false);

      /* spiral notes from the aux arc to the main head */
      var nn = low ? 2 : 8;
      for (var ni = 0; ni < nn; ni++) {
        var tq = (ni + 0.5) / nn;
        var na = auxA0 + s * auxSpan * 0.5 + s * (auxSpan * 0.4 + tq * (headA - auxA0 - s * 0.4)) * (0.86 + 0.14 * Math.sin(wave + ni));
        var nr = lerp(R * 0.44, rr * 0.86, Math.pow(tq, 0.82));
        nr = Math.min(nr, R * 0.88);
        var nx = Math.cos(na) * nr, ny = Math.sin(na) * nr;
        var nsz = (ni % 3 === 0) ? 2 : 1;
        drawNote(ctx, nx - 4, ny - 3, nsz, life * (0.78 + 0.18 * tq), (ni + id) % 3, false);
        if (ni % 2 === 0) pxLine(ctx, nx - 4, ny - 6 * nsz, nx + 2, ny - 10 * nsz, COL.deep, life * 0.58, 2);
      }

      /* environment: confetti + light slashes */
      drawConfetti(ctx, u, dur, life, id, low, low ? 2 : 18, 0, 8, R * 0.75, R * 0.62, 16);
      if (!low) {
        for (var qi = 0; qi < 6; qi++) {
          var qa = (hs(id, 120 + qi) - 0.5) * TAU, qr = R * (0.38 + 0.48 * hs(id, 124 + qi));
          var qx = Math.cos(qa) * qr, qy = Math.sin(qa) * qr;
          pxLine(ctx, qx, qy, qx + Math.cos(qa + 0.9) * 14, qy + Math.sin(qa + 0.9) * 14, qi % 2 ? COL.cyan : COL.gold, life * 0.78, 2);
        }
      }

      /* nameplate fades in over the first frames and stays full for the stage hand-off */
      drawNpPlate(ctx, NP_SPEC, smooth(0.04, 0.28, u), low);
    } finally {
      ctx.restore();
    }
  }

  /* ---- NP stage field (radius 265, 3.1s): body / environment / afterglow of the concert ---- */
  function stageNp(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 20)) R = 265;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var e = u * dur;
    var phase = TAU * u * dur * 0.6 + hs(id, 3) * TAU;
    var intro = 0.66 + 0.34 * smooth(0, 0.08, u);
    var life = intro * endFade;
    if (life <= 0.004) return;
    var introFade = 0.62 + 0.38 * smooth(0.0, 0.12, e);   /* stage enters under the release ring, never as a slab */
    var floorA = life * introFade;
    var bob = 4 * Math.sin(TAU * u * dur * 0.55 + hs(id, 5) * TAU);
    var grow = 0.72 + 0.28 * smooth(0.0, 0.26, e);
    var dim = 1 - 0.30 * smooth(1.95, 2.95, e);
    var bodyA = smooth(0.20, 0.42, e) * life;
    var afterA = smooth(1.55, 1.95, e) * (1 - smooth(2.2, 3.05, e));
    var rotW = e * 0.22 + hs(id, 9);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* ---------- 1) stage floor: asymmetric broken ellipses, no full ring wall ---------- */
      var rx = R * 0.82 * grow, ry = R * 0.47 * grow;
      ellipseArc(ctx, 0, R * 0.08, rx + 2, ry + 2, 0.14, 2.78, COL.deep, 0.92 * floorA, 6);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 0.30, 1.34, COL.body, 0.92 * floorA, 4);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 1.20, 2.55, COL.tone, 0.88 * floorA, 4);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 0.56, 1.90, COL.rim, 0.84 * floorA, 2);
      ellipseArc(ctx, -R * 0.08, R * 0.00, rx * 0.74, ry * 0.74, -2.78, -2.05, COL.deep, 0.80 * floorA, 4);
      ellipseArc(ctx, -R * 0.08, R * 0.00, rx * 0.74, ry * 0.74, -2.62, -2.10, COL.cyanDeep, 0.84 * floorA, 2);
      ellipseArc(ctx, -R * 0.08, R * 0.00, rx * 0.74, ry * 0.74, -2.46, -2.26, COL.cyan, 0.86 * floorA, 2);
      ellipseArc(ctx, R * 0.10, R * 0.10, rx * 0.55, ry * 0.55, 3.45, 4.55, COL.violet, 0.70 * floorA, 2);
      /* 2px pale floor rim + an inner cyan echo arc (extra ring layer, both tiers) */
      ellipseArc(ctx, 0, R * 0.08, rx * 1.01, ry * 1.01, 0.62, 2.36, COL.pinkPale, 0.50 * floorA, 2, brokenFn(id + 32, 4, 0.06));
      ellipseArc(ctx, -R * 0.05, R * 0.04, rx * 0.84, ry * 0.84, 2.98, 4.40, COL.cyanDeep, 0.46 * floorA, 2);

      /* footlights: 6 normal / 2 low, pulsing upward rays */
      var fl = low ? 2 : 6;
      for (var fi = 0; fi < fl; fi++) {
        var fa = 0.38 + (fi + 0.5) / fl * 2.0;
        var fx2 = Math.cos(fa) * rx * 0.97, fy2 = R * 0.08 + Math.sin(fa) * ry * 0.97;
        var fc = fi % 3 === 0 ? COL.cyan : (fi % 3 === 1 ? COL.gold : COL.rim);
        var fsnap = 0.55 + 0.45 * Math.sin(e * 3.0 + fi * 1.3);
        box(ctx, fx2, fy2, 4, 4, COL.deep, floorA * 0.82);
        box(ctx, fx2, fy2, 2, 2, fc, floorA * (0.6 + 0.4 * fsnap));
        if (!low) {
          var rayL = R * (0.09 + 0.05 * fsnap);
          pxLine(ctx, fx2, fy2, fx2 + Math.cos(fa - 1.45) * rayL, fy2 + Math.sin(fa - 1.45) * rayL, fc, floorA * 0.42 * (0.6 + 0.4 * fsnap), 2);
        }
      }

      /* ---------- 2) speaker towers (stage props) + pulsing sonic crescents ---------- */
      if (bodyA > 0.004) {
        for (var sp = 0; sp < 2; sp++) {
          var sd = sp ? 1 : -1;
          var spx = sd * R * 0.60, spy = R * 0.10 + 12;
          var spH = R * 0.40 * grow, spW = R * 0.15;
          pxLine(ctx, spx, spy, spx, spy - spH, COL.ink, 0.94 * bodyA, spW);
          pxLine(ctx, spx - spW * 0.34, spy - 2, spx - spW * 0.34, spy - spH + 2, COL.violet, 0.86 * bodyA, 2);
          pxLine(ctx, spx + spW * 0.34, spy - 2, spx + spW * 0.34, spy - spH + 2, COL.tone, 0.80 * bodyA, 2);
          pxLine(ctx, spx - spW * 0.30, spy - spH + 4, spx + spW * 0.30, spy - spH + 4, COL.rim, 0.86 * bodyA, 2);
          for (var wf = 0; wf < (low ? 1 : 2); wf++) {
            var wy = spy - spH * (wf ? 0.36 : 0.66), wr = spW * (wf ? 0.26 : 0.34);
            ellipseArc(ctx, spx, wy, wr, wr, 0.3, 2.5, COL.deep, 0.94 * bodyA, 4);
            ellipseArc(ctx, spx, wy, wr * 0.82, wr * 0.82, 0.5, 2.3, wf ? COL.tone : COL.hot, 0.86 * bodyA, 2);
            box(ctx, spx, wy, 4, 4, COL.cyan, 0.90 * bodyA * (0.6 + 0.4 * Math.sin(e * 3.4 + wf + sp)));
          }
          if (!low) {
            var sax = spx + sd * spW * 0.42, say = spy - spH * 0.66;
            var srr = spW * (0.50 + 0.22 * frac(e * 1.25 + sp * 0.5));
            ellipseArc(ctx, sax, say, srr, srr * 0.86, sd > 0 ? -0.85 : PI - 0.85, sd > 0 ? 0.75 : PI + 0.75, COL.rim, 0.72 * bodyA, 2);
            if (e > 1.5) ellipseArc(ctx, sax, say, srr * 1.32, srr * 1.15, sd > 0 ? -0.7 : PI - 0.7, sd > 0 ? 0.6 : PI + 0.6, COL.cyan, 0.56 * bodyA, 2);
          }
        }
      }

      /* ---------- 3) main sound wave + staff echo arcs + aux wave (asymmetric, never a ring wall) ---------- */
      var wr = R * (0.44 + 0.30 * easeOut(clamp(u / 0.50, 0, 1)));
      if (wr > R * 0.89) wr = R * 0.89;
      var aHead = -PI * 0.72 + rotW, aSpan = 3.0 * (0.9 + 0.1 * easeOut(clamp(u / 0.60, 0, 1)));
      var aTail = aHead - s * aSpan;
      var wxFn = function (q) { var a = aTail + s * aSpan * q; return Math.cos(a) * wr * (0.90 + 0.10 * q); };
      var wyFn = function (q) { var a = aTail + s * aSpan * q; return Math.sin(a) * wr * (0.90 + 0.10 * q); };
      var wTh = clamp(R * 0.082, 9, 26);
      var wf = function (q) { return 2 + (wTh - 2) * Math.pow(smooth(0.14, 0.95, q), 1.5); };
      var wb = brokenFn(id + 13, low ? 1 : 2, 0.045);
      var waveA = life * dim * (0.66 + 0.34 * smooth(0.0, 0.14, e));
      strokeLayers(ctx, wxFn, wyFn, 0.20 * smooth(0.2, 0.96, u), 1, wf, low ? SOUND_LOW : SOUND_LAYERS, waveA * 0.94,
        function (t, q) { return q < 0.58 && wb(t, q); });
      /* 2px pale rim on the outer edge of the head half + notes riding the wave front */
      strokeFn(ctx,
        function (q) { var a = aTail + s * aSpan * q; return Math.cos(a) * Math.min(R * 0.92, wr * (0.90 + 0.10 * q) + wTh * 0.46); },
        function (q) { var a = aTail + s * aSpan * q; return Math.sin(a) * Math.min(R * 0.92, wr * (0.90 + 0.10 * q) + wTh * 0.46); },
        0.70, 0.97, function () { return 2; }, COL.pale, waveA * 0.70, brokenFn(id + 17, 3, 0.05));
      if (!low) {
        for (var ln2 = 0; ln2 < 3; ln2++) {
          var la = aHead + (ln2 - 1) * 0.26 + 0.08 * Math.sin(e * 1.7 + ln2);
          var lr = Math.min(R * 0.93, wr * 1.02 + wTh * (0.8 + 0.25 * ln2));
          drawNote(ctx, Math.cos(la) * lr - 4, Math.sin(la) * lr - 6, ln2 === 1 ? 2 : 1, waveA * 0.86, ln2 + id, false);
          box(ctx, Math.cos(la) * (lr + 15), Math.sin(la) * (lr + 15), 2, 4, ln2 === 1 ? COL.core : COL.gold, waveA * 0.74);
        }
      }
      if (!low) {
        for (var sa = 0; sa < 3; sa++) {
          var sr2 = Math.min(R * 0.92, Math.max(R * 0.22, wr + (sa - 1) * (wTh * 0.72 + 3)));
          var sxx = function (q) { var a = lerp(aTail + 0.30, aHead - 0.16, q); return Math.cos(a) * sr2 * (0.97 + 0.03 * q); };
          var syy = function (q) { var a = lerp(aTail + 0.30, aHead - 0.16, q); return Math.sin(a) * sr2 * (0.97 + 0.03 * q); };
          var sbb = brokenFn(id + 70 + sa, 3, 0.055);
          strokeFn(ctx, sxx, syy, 0.04, 0.95, function () { return 2; }, COL.deep, waveA * 0.66, sbb);
          strokeFn(ctx, sxx, syy, 0.06, 0.92, function () { return 2; }, sa === 1 ? COL.cyan : (sa ? COL.rim : COL.gold), waveA * 0.76, sbb);
        }
        var ar = R * 0.42, aa0 = -PI * 1.02 + rotW, aa1 = -PI * 0.62 + rotW;
        var axFn = function (q) { var a = lerp(aa0, aa1, q); return Math.cos(a) * ar + R * 0.05; };
        var ayFn = function (q) { var a = lerp(aa0, aa1, q); return Math.sin(a) * ar * 0.86 - R * 0.02; };
        var aeb = brokenFn(id + 29, 2, 0.07);
        strokeFn(ctx, axFn, ayFn, 0, 1, function (q) { return 2 + 5 * q; }, COL.deep, waveA * 0.72, aeb);
        strokeFn(ctx, axFn, ayFn, 0.06, 0.94, function (q) { return 2 + 2 * q; }, COL.rim, waveA * 0.80, aeb);
        strokeFn(ctx, axFn, ayFn, 0.68, 0.92, function () { return 2; }, COL.core, waveA * 0.86, null);
      }

      /* ---------- 4) dragon emblem: the "龙" centrepiece roaring a sonic ring toward the wave ---------- */
      var embA = life * smooth(0.24, 0.52, e) * (1 - 0.52 * smooth(2.1, 2.95, e));
      if (embA > 0.004) {
        var embS = R * 0.50 * (0.86 + 0.14 * grow);
        dragonEmblem(ctx, R * 0.02, -R * 0.40 + bob * 0.60, 0.05, embS, embA, low,
          (id ^ 0x6d21) & 0x7fffffff, 0.50 + 0.32 * Math.sin(e * 2.7 + 0.6), 0.55 + 0.45 * Math.sin(e * 3.6));
      }

      /* ---------- 5) centrepiece clef + big note + notes trajectory ---------- */
      var cs = clamp(R / 250, 0.86, 1.26);
      drawClef(ctx, -R * 0.24, -R * 0.10 + bob, cs, life * dim * introFade, low, false);
      star4(ctx, -R * 0.24 + 28 * cs, -R * 0.10 + bob - 34 * cs, clamp(R * 0.024, 5, 9), life * 0.94 * introFade, COL.core, COL.cyan);
      drawNote(ctx, R * 0.06, -R * 0.16 + bob * 0.7, low ? 2 : 3, life * dim * introFade, (id + 1) % 3, low);
      var nn = low ? 1 : 5;
      for (var ni = 0; ni < nn; ni++) {
        var tq = (ni + 0.5) / nn;
        var na = lerp(0.45, -0.55, tq) + 0.10 * Math.sin(e * 1.4 + ni);
        var nr = R * (0.50 + 0.16 * tq);
        var nx = Math.cos(na) * nr, ny = Math.sin(na) * nr * 0.74 - R * 0.03 + bob * 0.5;
        drawNote(ctx, nx - 4, ny - 4, ni === Math.floor(nn / 2) ? 2 : 1, life * 0.92 * dim * introFade, ni + id, false);
      }

      /* ---------- 6) two thin spotlight outlines from the stage lip upward ---------- */
      if (!low) {
        var spotA = life * introFade * (1 - smooth(1.9, 2.8, e));
        if (spotA > 0.004) {
          for (var si = 0; si < 2; si++) {
            var slx = (si ? 1 : -1) * R * 0.52, sly = R * 0.18;
            var eex = (si ? 1 : -1) * R * 0.24, eey = -R * 0.42;
            pxLine(ctx, slx, sly, eex, eey, COL.deep, 0.44 * spotA, 4);
            pxLine(ctx, slx, sly, eex, eey, COL.cyanDeep, 0.56 * spotA, 2);
            pxLine(ctx, slx + (si ? -R * 0.14 : R * 0.14), sly, eex + (si ? -R * 0.10 : R * 0.10), eey + R * 0.08, COL.tone, 0.46 * spotA, 2);
            box(ctx, slx, sly, 4, 4, COL.gold, 0.86 * spotA);
          }
        }
      }

      /* ---------- 7) environment reaction / encore band (e 1.55-2.35s): echo arc + spark fountain ---------- */
      if (afterA > 0.004) {
        var er2 = R * (0.30 + 0.50 * smooth(1.55, 2.5, e));
        ellipseArc(ctx, 0, -R * 0.02, er2, er2 * 0.66, -PI * 0.92 + rotW, -PI * 0.25 + rotW, COL.deep, 0.60 * afterA, 4);
        ellipseArc(ctx, 0, -R * 0.02, er2, er2 * 0.66, -PI * 0.90 + rotW, -PI * 0.40 + rotW, COL.rim, 0.72 * afterA, 2);
        /* 2px pale edge on the encore echo arc */
        ellipseArc(ctx, 0, -R * 0.02, er2 * 0.99, er2 * 0.66 * 0.99, -PI * 0.84 + rotW, -PI * 0.34 + rotW, COL.pale, 0.62 * afterA, 2);
        star4(ctx, 0, R * 0.16, clamp(R * 0.05, 8, 16), afterA * 0.86, COL.core, COL.cyan);
        if (!low) {
          for (var ef = 0; ef < 8; ef++) {
            var efa = -PI * 0.5 + (ef - 3.5) * 0.16;
            var efR0 = R * (0.26 + 0.30 * hs(id, 300 + ef));
            var efR1 = Math.min(R * 0.90, efR0 + R * (0.28 + 0.18 * hs(id, 305 + ef)) * smooth(1.5, 2.3, e));
            pxLine(ctx, Math.cos(efa) * efR0, Math.sin(efa) * efR0 * 0.7 - R * 0.05, Math.cos(efa) * efR1, Math.sin(efa) * efR1 * 0.7 - R * 0.05,
              ef % 2 ? COL.cyan : COL.gold, afterA * 0.80, 2);
            /* 2px hot head on each spark fountain */
            box(ctx, Math.cos(efa) * efR1, Math.sin(efa) * efR1 * 0.7 - R * 0.05, 4, 2, COL.core, afterA * 0.82);
          }
        }
      }

      /* ---------- 8) confetti + residual rising notes in the afterglow ---------- */
      drawConfetti(ctx, u, dur, life * introFade, id, low, low ? 2 : (e > 1.6 ? 18 : 12), 0, -R * 0.02, R * 0.66, R * 0.50, 16);
      if (e > 1.9) {
        var resA = (1 - smooth(1.9, 2.95, e)) * smooth(1.7, 2.1, e) * life;
        if (resA > 0.004) {
          for (var rn = 0; rn < (low ? 1 : 5); rn++) {
            var rna = hs(id, 420 + rn) * TAU, rph = frac(e * 0.55 + hs(id, 425 + rn));
            var rnx = Math.cos(rna) * R * (0.30 + 0.42 * rph), rny = Math.sin(rna) * R * 0.34 - R * 0.30 * rph;
            drawNote(ctx, rnx, rny, rn % 3 === 0 ? 2 : 1, resA * (0.90 - 0.40 * rph), (rn + id) % 3, low);
          }
        }
      }
      star4(ctx, R * 0.02, R * 0.20, clamp(R * 0.032, 5, 9), life * 0.90 * introFade, COL.core, COL.gold);

      /* ---------- 9) nameplate continues after the release ring, fades e 1.02-1.46 ---------- */
      var pa = (e < 0.30) ? 0 : (1 - smooth(1.02, 1.46, e));
      if (pa > 0.004) drawNpPlate(ctx, NP_SPEC, pa, low);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 5. concert ring / pulse (1 main wave + 1 aux arc) */
  function beatRing(ctx, fx, u, low, state, env) {
    var Rn0 = +fx.radius; if (!(Rn0 > 20)) Rn0 = 200;
    if (Rn0 >= 400) { npConcertRing(ctx, fx, u, low, state, env); return; }
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 20)) R = 200;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.64, 1, u)) * endFade;
    if (life <= 0.004) return;

    var np = R >= 400;
    var rr = R * (0.50 + 0.29 * easeOut(clamp(u / 0.40, 0, 1)));
    if (rr > R * 0.82) rr = R * 0.82;
    var phase = TAU * 2.05 * dur * u + hs(id, 1) * TAU;
    var headA = -PI * (0.42 + 0.38 * hs(id, 4));
    var spanFull = np ? 5.0 : 4.0;
    var span = spanFull * (low ? 0.68 : 1.0) * (0.88 + 0.12 * easeOut(clamp(u / 0.55, 0, 1)));
    var tailQ = 0.44 * smooth(0.18, 0.95, u);
    var thick = np ? clamp(R * 0.060, 16, 28) : clamp(R * 0.135, 9, 20);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* main sound wave: a single asymmetric crescent, heavy at head, broken at tail */
      var aTail = headA - s * span;
      var angFn = function (q) { return aTail + s * span * q; };
      var radFn = function (q) {
        return Math.min(R * 0.93, rr * (0.85 + 0.15 * q) + Math.sin(q * PI * 2.4 + phase * 0.22) * R * 0.008);
      };
      var xFn = function (q) { return Math.cos(angFn(q)) * radFn(q); };
      var yFn = function (q) { return Math.sin(angFn(q)) * radFn(q); };
      var wFn = function (q) {
        var uq = clamp((q - tailQ) / (1 - tailQ), 0, 1);
        return 2 + (thick - 2) * Math.pow(smooth(0.14, 0.96, uq), 1.55) * (0.9 + 0.1 * Math.sin(q * 14 + phase));
      };
      var brk = brokenFn(id + 3, low ? 1 : 2, np ? 0.034 : 0.045);
      strokeLayers(ctx, xFn, yFn, tailQ, 1, wFn, low ? SOUND_LOW : SOUND_LAYERS, life, function (t, q) { return q < 0.58 && brk(t, q); });

      /* staff echo arcs near the main wave: 2 thin broken arcs, offset radii, not filled bands */
      if (!low) {
        for (var si = 0; si < (np ? 3 : 2); si++) {
          var dr = (si - (np ? 1 : 0.5)) * (thick * 0.82 + 3);
          var sr = Math.min(R * 0.92, Math.max(R * 0.22, rr + dr));
          var sxFn = function (q) { var a = lerp(aTail + 0.35, headA - 0.20, q); return Math.cos(a) * sr * (0.98 + 0.02 * q); };
          var syFn = function (q) { var a = lerp(aTail + 0.35, headA - 0.20, q); return Math.sin(a) * sr * (0.98 + 0.02 * q); };
          var sb = brokenFn(id + 50 + si, 3, 0.055);
          strokeFn(ctx, sxFn, syFn, 0.04, 0.95, function () { return 2; }, COL.deep, life * 0.72, sb);
          strokeFn(ctx, sxFn, syFn, 0.06, 0.92, function () { return 2; }, si === 0 ? COL.cyan : (si % 2 ? COL.rim : COL.gold), life * 0.80, sb);
        }
      }

      /* one auxiliary arc far from the main radius (short, no core, not concentric array) */
      var auxR = np ? R * 0.40 : R * 0.34;
      var auxA0 = headA + PI * 0.70, auxSpan = np ? 1.15 : 0.72;
      var axFn = function (q) { var a = auxA0 + s * auxSpan * q; return Math.cos(a) * auxR * (0.94 + 0.06 * q); };
      var ayFn = function (q) { var a = auxA0 + s * auxSpan * q; return Math.sin(a) * auxR * (0.94 + 0.06 * q); };
      var abrk = brokenFn(id + 17, 2, 0.07);
      strokeFn(ctx, axFn, ayFn, 0, 1, function (q) { return 2 + (np ? 6 : 4) * q; }, COL.deep, life * 0.80, abrk);
      strokeFn(ctx, axFn, ayFn, 0.06, 0.95, function (q) { return 2 + (np ? 4 : 2) * q; }, COL.rim, life * 0.86, abrk);

      /* big head: clef + note cluster + crescent impact + star */
      var hRad = Math.min(R * 0.88, rr * 1.00);
      var hx = Math.cos(headA) * hRad, hy = Math.sin(headA) * hRad;
      var cw = clamp(thick * 1.3, 8, np ? 24 : 16);
      var ch = clamp(np ? R * 0.20 : R * 0.26, 24, 96);
      impactCrescent(ctx, Math.cos(headA) * Math.min(R * 0.87, rr - thick * 0.1), Math.sin(headA) * Math.min(R * 0.87, rr - thick * 0.1), ch, cw, life, low, id, s > 0 ? 1 : -1);
      star4(ctx, Math.cos(headA) * Math.min(R * 0.94, hRad + cw * 0.4), Math.sin(headA) * Math.min(R * 0.94, hRad + cw * 0.4), clamp(cw * 0.34, 5, 10), life * 0.95, COL.core, COL.cyan);
      var clefS = np ? clamp(R / 300, 1.20, 1.65) : clamp(R / 190, 0.78, 1.05);
      var clefX = Math.cos(headA - s * 0.35) * hRad * 0.77;
      var clefY = Math.sin(headA - s * 0.35) * hRad * 0.77 - clefS * 8;
      drawClef(ctx, clefX, clefY, clefS, life * 0.94, low, s < 0);
      drawNote(ctx, Math.cos(headA - s * 0.70) * hRad * 0.82 - 4, Math.sin(headA - s * 0.70) * hRad * 0.82 - 30, low ? 2 : (np ? 4 : 2), life, (id + 1) % 3, low);
      if (!low) {
        drawNote(ctx, Math.max(-R * 0.72, clefX - 24), clefY + 32, np ? 2 : 1, life * 0.92, (id + 2) % 3, false);
      }
      /* central clef only for NP: anchor the grand stage */
      if (np && !low) {
        drawClef(ctx, -R * 0.08, -R * 0.05, clamp(R / 235, 1.25, 1.9), life * 0.88, false, false);
        pxLine(ctx, -R * 0.02, R * 0.25, R * 0.02, R * 0.32, COL.gold, life * 0.74, 2);
      }

      /* spiral note trajectory: from aux arc toward the main head (3 notes low, 5/8 normal) */
      var nn = low ? 2 : (np ? 8 : 4);
      for (var ni = 0; ni < nn; ni++) {
        var tq = (ni + 0.5) / nn;
        var na = auxA0 + s * auxSpan * 0.5 + s * (auxSpan * 0.4 + tq * (headA - auxA0 - s * 0.4)) * (0.86 + 0.14 * Math.sin(phase + ni));
        var nr = lerp(auxR * 1.1, rr * 0.86, Math.pow(tq, 0.82));
        nr = Math.min(nr, R * 0.88);
        var nx = Math.cos(na) * nr, ny = Math.sin(na) * nr;
        var nsz = (ni % 3 === 0) ? 2 : 1;
        drawNote(ctx, nx - 4, ny - 3, nsz, life * (0.78 + 0.18 * tq), (ni + id) % 3, false);
        if (ni % 2 === 0) pxLine(ctx, nx - 4, ny - 6 * nsz, nx + 2, ny - 10 * nsz, COL.deep, life * 0.58, 2);
      }

      /* stage confetti + short light slashes, within R */
      drawConfetti(ctx, u, dur, life, id, low, low ? 2 : (np ? 16 : 9), 0, 0, R * 0.72, R * 0.62, 16);
      if (!low) {
        for (var qi = 0; qi < (np ? 6 : 3); qi++) {
          var qa = (hs(id, 120 + qi) - 0.5) * TAU;
          var qr = R * (0.38 + 0.48 * hs(id, 124 + qi));
          var qx = Math.cos(qa) * qr, qy = Math.sin(qa) * qr;
          pxLine(ctx, qx, qy, qx + Math.cos(qa + 0.9) * 14, qy + Math.sin(qa + 0.9) * 14, qi % 2 ? COL.cyan : COL.gold, life * 0.78, 2);
        }
      }
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 6. concert fan */
  function beatFan(ctx, fx, u, low, state, env) {
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 10)) R = 290;
    var arc = +fx.arc; if (!(arc > 0.4)) arc = 2.1; arc = clamp(arc, 0.4, TAU);
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var life = (1 - 0.72 * smooth(0.68, 1, u)) * endFade;
    if (life <= 0.004) return;
    var half = arc * 0.5;
    var phase = TAU * 2.0 * dur * u + hs(id, 1) * TAU;

    /* main wavefront spans most of the fan arc; heavy on the leading edge, hairline on the tail */
    var headR = R * (0.58 + 0.29 * easeOut(clamp(u / 0.36, 0, 1)));
    if (headR > R * 0.88) headR = R * 0.88;
    var tailR = R * 0.18 * smooth(0.34, 0.95, u);
    var headA = ang + s * half * 0.72;
    var tailA = ang - s * half * 0.78;
    var headF = 0.86 + 0.14 * easeOut(clamp(u / 0.5, 0, 1));
    var thick = clamp(R * 0.085, 10, 26);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* main wavefront: partial arc (not full), 2px layered, core only near its heavy end */
      var aFn = function (q) { return lerp(tailA, headA, q); };
      var rFn = function (q) {
        var r = lerp(tailR * 0.6, headR * headF, q);
        return r * (1 + 0.025 * Math.sin(q * PI * 2.2 + phase * 0.35)) * (0.94 + 0.06 * q);
      };
      var xFn = function (q) { return Math.cos(aFn(q)) * rFn(q); };
      var yFn = function (q) { return Math.sin(aFn(q)) * rFn(q); };
      var wFn = function (q) { return 2 + (thick - 2) * Math.pow(smooth(0.10, 0.92, q), 1.55); };
      var brk = brokenFn(id + 4, low ? 1 : 2, 0.045);
      strokeLayers(ctx, xFn, yFn, 0, 1, wFn, low ? SOUND_LOW : SOUND_LAYERS, life, function (t, q) { return q < 0.55 && brk(t, q); });

      /* one short secondary wave at a lower radius, offset angular span */
      if (!low) {
        var er = Math.min(R * 0.70, headR * 0.68);
        var ea0 = ang - s * half * 0.46, ea1 = ang + s * half * 0.36;
        var exFn = function (q) { var a = lerp(ea0, ea1, q); return Math.cos(a) * er * (0.96 + 0.04 * q); };
        var eyFn = function (q) { var a = lerp(ea0, ea1, q); return Math.sin(a) * er * (0.96 + 0.04 * q); };
        var eb = brokenFn(id + 22, 2, 0.07);
        strokeFn(ctx, exFn, eyFn, 0, 1, function (q) { return 2 + 6 * q; }, COL.deep, life * 0.76, eb);
        strokeFn(ctx, exFn, eyFn, 0.05, 0.95, function (q) { return 2 + 3 * q; }, COL.tone, life * 0.84, eb);
        strokeFn(ctx, exFn, eyFn, 0.66, 0.90, function () { return 2; }, COL.core, life * 0.88, null);
      }

      /* staff arcs near the main wave (2 thin arcs, not filled) */
      if (!low) {
        for (var si = 0; si < 2; si++) {
          var dr = (si === 0 ? -1 : 1) * (thick * 0.82 + 3);
          var sr = Math.max(R * 0.2, Math.min(R * 0.92, headR * headF + dr));
          var sxFn = function (q) { var a = lerp(tailA + 0.15, headA - 0.10, q); return Math.cos(a) * sr * (0.97 + 0.03 * q); };
          var syFn = function (q) { var a = lerp(tailA + 0.15, headA - 0.10, q); return Math.sin(a) * sr * (0.97 + 0.03 * q); };
          var sb = brokenFn(id + 40 + si, 3, 0.06);
          strokeFn(ctx, sxFn, syFn, 0.04, 0.94, function () { return 2; }, COL.deep, life * 0.70, sb);
          strokeFn(ctx, sxFn, syFn, 0.06, 0.92, function () { return 2; }, si ? COL.rim : COL.cyan, life * 0.80, sb);
        }
      }

      /* wave head: big note + clef + star + impact crescent */
      var hx = Math.cos(headA) * Math.min(R * 0.88, rFn(1));
      var hy = Math.sin(headA) * Math.min(R * 0.88, rFn(1));
      var cw = clamp(thick * 1.15, 8, 22), ch = clamp(R * 0.22, 24, 72);
      impactCrescent(ctx, Math.cos(headA) * Math.max(0, rFn(1) - cw * 0.3), Math.sin(headA) * Math.max(0, rFn(1) - cw * 0.3), ch, cw, life, low, id, s > 0 ? -1 : 1);
      star4(ctx, Math.min(R * 0.93, hx * 1.03), Math.min(R * 0.93, hy * 1.03), clamp(R * 0.025, 5, 9), life * 0.95, COL.core, COL.cyan);
      drawNote(ctx, hx - 8, hy - 24, low ? 2 : (R >= 300 ? 3 : 2), life, (id + 1) % 3, low);
      if (!low) drawClef(ctx, Math.cos(headA - s * 0.34) * headR * 0.70, Math.sin(headA - s * 0.34) * headR * 0.70 - 10, clamp(R / 380, 0.62, 0.92), life * 0.92, false, s < 0);

      /* notes along the wave arc (3 normal, 1 low) */
      var nn = low ? 1 : 3;
      for (var ni = 0; ni < nn; ni++) {
        var nt = low ? 0.52 : 0.24 + ni * 0.24;
        var a = lerp(tailA + 0.20, headA - 0.24, nt);
        var rr2 = rFn(nt) - clamp(R * 0.045, 10, 26);
        drawNote(ctx, Math.cos(a) * rr2 - 4, Math.sin(a) * rr2 - 4, ni === 1 ? 2 : 1, life * 0.92, ni + id, false);
      }

      /* two or three long sound streaks from the throat toward the wave */
      if (!low) {
        for (var wi = 0; wi < (R >= 260 ? 3 : 2); wi++) {
          var wa = ang + (wi - 1) * half * 0.46 + (hs(id, 60 + wi) - 0.5) * 0.12;
          var wr0 = R * (0.18 + 0.12 * hs(id, 62 + wi)), wr1 = Math.min(R * 0.89, wr0 + R * (0.28 + 0.14 * hs(id, 64 + wi)));
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, COL.deep, life * 0.76, 4);
          pxLine(ctx, Math.cos(wa) * wr0, Math.sin(wa) * wr0, Math.cos(wa) * wr1, Math.sin(wa) * wr1, wi % 2 ? COL.cyan : COL.rim, life * 0.84, 2);
        }
      }

      /* small clef near the base (normal only) */
      if (!low) drawClef(ctx, Math.cos(ang) * R * 0.22, Math.sin(ang) * R * 0.22 - 8, clamp(R / 480, 0.48, 0.68), life * 0.86, false, false);

      drawConfetti(ctx, u, dur, life, id, low, low ? 2 : (R >= 280 ? 12 : 8), 0, 0, R * 0.68, R * 0.55, 14);
    } finally {
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 7. stage area (field) */
  function ellipseArc(ctx, cx, cy, rx, ry, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || a1 <= a0) return;
    var n = Math.max(3, Math.min(240, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 2)));
    setA(ctx, alpha); ctx.fillStyle = color;
    var t = Math.max(2, Math.round((th || 2) / 2) * 2);
    for (var i = 0; i <= n; i++) {
      var a = lerp(a0, a1, i / n);
      ctx.fillRect(snap(cx + Math.cos(a) * rx) - t * 0.5, snap(cy + Math.sin(a) * ry) - t * 0.5, t, t);
    }
  }
  function stageArea(ctx, fx, u, low, state, env) {
    if ((+fx.radius || 0) >= 240) { stageNp(ctx, fx, u, low, state, env); return; }
    u = clamp(+u, 0, 1);
    var x = +fx.x, y = +fx.y, R = +fx.radius; if (!(R > 20)) R = 265;
    var dur = lifeOf(fx), id = actionOf(fx), s = sweepSign(fx);
    var endFade = endFadeOf(u);
    if (endFade <= 0.002) return;
    var intro = 0.66 + 0.34 * smooth(0, 0.08, u);
    var life = intro * endFade;
    if (life <= 0.004) return;
    var phase = TAU * u * dur * 0.6 + hs(id, 3) * TAU;
    var bob = 4 * Math.sin(TAU * u * dur * 0.55 + hs(id, 5) * TAU);

    ctx.save();
    try {
      ctx.translate(snap(x), snap(y));

      /* asymmetric broken stage ellipse: no full circle, no concentric wall */
      var rx = R * 0.82, ry = R * 0.47;
      ellipseArc(ctx, 0, R * 0.08, rx + 2, ry + 2, 0.14, 2.78, COL.deep, 0.92 * life, 6);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 0.30, 1.34, COL.body, 0.92 * life, 4);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 1.20, 2.55, COL.tone, 0.88 * life, 4);
      ellipseArc(ctx, 0, R * 0.08, rx, ry, 0.56, 1.90, COL.rim, 0.84 * life, 2);
      /* rear arc using a different radius/centre; one short broken piece, not a symmetric ring */
      ellipseArc(ctx, -R * 0.08, R * 0.00, rx * 0.74, ry * 0.74, -2.78, -2.05, COL.deep, 0.80 * life, 4);
      ellipseArc(ctx, -R * 0.08, R * 0.00, rx * 0.74, ry * 0.74, -2.62, -2.10, COL.cyanDeep, 0.84 * life, 2);
      ellipseArc(ctx, -R * 0.08, R * 0.00, rx * 0.74, ry * 0.74, -2.46, -2.26, COL.cyan, 0.86 * life, 2);

      /* footlights riding the front arc (5 normal, 2 low) */
      var fl = low ? 2 : 6;
      for (var fi = 0; fi < fl; fi++) {
        var fa = 0.38 + (fi + 0.5) / fl * 2.0;
        var fx2 = Math.cos(fa) * rx * 0.97, fy2 = R * 0.08 + Math.sin(fa) * ry * 0.97;
        var fc = fi % 3 === 0 ? COL.cyan : (fi % 3 === 1 ? COL.gold : COL.rim);
        box(ctx, fx2, fy2, 4, 4, COL.deep, life * 0.82);
        box(ctx, fx2, fy2, 2, 2, fc, life);
        if (!low) {
          pxLine(ctx, fx2, fy2, fx2 + Math.cos(fa - 1.45) * R * 0.10, fy2 + Math.sin(fa - 1.45) * R * 0.10, fc, life * 0.40, 2);
        }
      }

      /* main sound wave sweeping around the clef (one asymmetric crescent, not a full ring) */
      var wr = R * (0.52 + 0.22 * easeOut(clamp(u / 0.45, 0, 1)));
      if (wr > R * 0.89) wr = R * 0.89;
      var aHead = -PI * 0.72, aSpan = 3.0 * (0.9 + 0.1 * easeOut(clamp(u / 0.6, 0, 1)));
      var aTail = aHead - s * aSpan;
      var wxFn = function (q) { var a = aTail + s * aSpan * q; return Math.cos(a) * wr * (0.90 + 0.10 * q); };
      var wyFn = function (q) { var a = aTail + s * aSpan * q; return Math.sin(a) * wr * (0.90 + 0.10 * q); };
      var wTh = clamp(R * 0.070, 9, 22);
      var wf = function (q) { return 2 + (wTh - 2) * Math.pow(smooth(0.14, 0.95, q), 1.5); };
      var wb = brokenFn(id + 13, low ? 1 : 2, 0.045);
      strokeLayers(ctx, wxFn, wyFn, 0.20 * smooth(0.2, 0.96, u), 1, wf, low ? SOUND_LOW : SOUND_LAYERS, life * 0.94, function (t, q) { return q < 0.58 && wb(t, q); });

      /* aux short wave on the other side (different radius & center) */
      if (!low) {
        var ar = R * 0.42;
        var aa0 = -PI * 1.02, aa1 = -PI * 0.56;
        var axFn = function (q) { var a = lerp(aa0, aa1, q); return Math.cos(a) * ar + R * 0.05; };
        var ayFn = function (q) { var a = lerp(aa0, aa1, q); return Math.sin(a) * ar * 0.86 - R * 0.02; };
        strokeFn(ctx, axFn, ayFn, 0, 1, function (q) { return 2 + 5 * q; }, COL.deep, life * 0.76, brokenFn(id + 29, 2, 0.07));
        strokeFn(ctx, axFn, ayFn, 0.06, 0.94, function (q) { return 2 + 2 * q; }, COL.rim, life * 0.84, brokenFn(id + 29, 2, 0.07));
        strokeFn(ctx, axFn, ayFn, 0.68, 0.92, function () { return 2; }, COL.core, life * 0.88, null);
      }

      /* centrepiece: big treble clef on the left, floating with deterministic bob */
      var cs = clamp(R / 260, 0.82, 1.20);
      drawClef(ctx, -R * 0.24, -R * 0.10 + bob, cs, life, low, false);
      star4(ctx, -R * 0.24 + 28 * cs, -R * 0.10 + bob - 34 * cs, clamp(R * 0.024, 5, 9), life * 0.94, COL.core, COL.cyan);
      /* one big head note right of centre */
      drawNote(ctx, R * 0.06, -R * 0.16 + bob * 0.7, low ? 2 : 3, life, (id + 1) % 3, low);

      /* note trajectory spiralling from lower-right to upper-right (4 normal / 1 low) */
      var nn = low ? 1 : 4;
      for (var ni = 0; ni < nn; ni++) {
        var tq = (ni + 0.5) / nn;
        var na = lerp(0.45, -0.55, tq);
        var nr = R * (0.50 + 0.16 * tq);
        var nx = Math.cos(na) * nr, ny = Math.sin(na) * nr * 0.74 - R * 0.03 + bob * 0.5;
        drawNote(ctx, nx - 4, ny - 4, ni === Math.floor(nn / 2) ? 2 : 1, life * 0.92, ni + id, false);
      }

      /* two thin spotlight outlines from the stage lip upward (no fills) */
      if (!low) {
        for (var si = 0; si < 2; si++) {
          var slx = (si ? 1 : -1) * R * 0.52, sly = R * 0.18;
          var eex = (si ? 1 : -1) * R * 0.24, eey = -R * 0.42;
          pxLine(ctx, slx, sly, eex, eey, COL.deep, life * 0.44, 4);
          pxLine(ctx, slx, sly, eex, eey, COL.cyanDeep, life * 0.56, 2);
          pxLine(ctx, slx + (si ? -R * 0.14 : R * 0.14), sly, eex + (si ? -R * 0.10 : R * 0.10), eey + R * 0.08, COL.tone, life * 0.46, 2);
          box(ctx, slx, sly, 4, 4, COL.gold, life * 0.86);
        }
      }

      /* sound ticks / confetti */
      drawConfetti(ctx, u, dur, life, id, low, low ? 2 : 10, 0, -R * 0.02, R * 0.66, R * 0.50, 16);
      star4(ctx, R * 0.02, R * 0.20, clamp(R * 0.032, 5, 9), life * 0.90, COL.core, COL.gold);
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
    id: 'elizabeth.note.ray', ownerDef: 'elizabeth', kinds: ['note'], shapes: ['line'],
    match: { widthMax: 18, durMax: 0.5 }, tier: 'basic', priority: 140,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: noteRay
  });
  reg({
    id: 'elizabeth.note.fan', ownerDef: 'elizabeth', kinds: ['note'], shapes: ['fan'],
    match: {}, tier: 'basic', priority: 120,
    replaceStock: true, suppressGlow: true, suppressSwing: false, draw: noteFan
  });
  reg({
    id: 'elizabeth.note.line', ownerDef: 'elizabeth', kinds: ['note'], shapes: ['line'],
    match: {}, tier: 'skill', priority: 100,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: noteLine
  });
  reg({
    id: 'elizabeth.note.ring', ownerDef: 'elizabeth', kinds: ['note'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: noteRing
  });
  reg({
    id: 'elizabeth.concert.ring', ownerDef: 'elizabeth', kinds: ['concert'], shapes: ['ring'],
    match: { radiusMin: 400 }, tier: 'np', priority: 160,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: beatRing
  });
  reg({
    id: 'elizabeth.concert.ringPulse', ownerDef: 'elizabeth', kinds: ['concert'], shapes: ['ring'],
    match: { radiusMax: 399.9 }, tier: 'skill', priority: 120,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: beatRing
  });
  reg({
    id: 'elizabeth.concert.fan', ownerDef: 'elizabeth', kinds: ['concert'], shapes: ['fan'],
    match: {}, tier: 'skill', priority: 120,
    replaceStock: true, suppressGlow: true, suppressSwing: false, draw: beatFan
  });
  reg({
    id: 'elizabeth.stage.area', ownerDef: 'elizabeth', kinds: ['stage'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 100,
    replaceStock: true, suppressGlow: false, suppressSwing: false, draw: stageArea
  });

  NS.elizabeth = {
    COL: COL, NP_SPEC: NP_SPEC, STAGE_DRAGON: STAGE_DRAGON, noteRay: noteRay, noteLine: noteLine, noteFan: noteFan,
    noteRing: noteRing, beatRing: beatRing, beatFan: beatFan, stageArea: stageArea, npConcertRing: npConcertRing,
    stageNp: stageNp, dragonEmblem: dragonEmblem, drawNote: drawNote, drawClef: drawClef, drawNpPlate: drawNpPlate
  };
})(typeof window !== 'undefined' ? window : globalThis);
