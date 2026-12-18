/* A3_saber_visual.js — 蓝 Saber(artoria) 基础近战 light fan 130° / 0.28s 纯渲染层 (A3 软收刃)
 * 相对 A2 的改动只在收刃段 (u>0.30): 尾端慢起追、3 段逐渐剥离的碎刃 + 6 颗连续剥落碎光,
 * 刃体保持头重尾细到 u≈0.9 后以整体透明度柔和消散, 不再把弧快速吸成小团。
 * 接口: window.SaberDSH.draw(ctx, fx, u, low)
 *   ctx : 世界坐标, 尚未平移到 fx.x/fx.y
 *   fx  : {x,y,radius,angle,arc,start,end,actionId,owner, facing?, sweep?} 只读
 *   u   : 0..1
 *   low : 低画质档 (保留主弧 + 白芯 + 头端冲击, 去掉柔光/碎光/大部分加速线)
 * 纯函数: 不读写 state / 随机数 / 时间; 只读 fx; 自带 save/restore。
 * 几何: 圆心 fx.x/fx.y (脚底), 中线 fx.angle, 全角 min(fx.arc,130°), 外缘 <= 0.955*radius。
 * sweep: fx.sweep > fx.facing > ((actionId&1)?1:-1)  (与 stock slash 回退一致)。
 */
(function (root) {
  'use strict';
  var DEG = Math.PI / 180;
  var CFG = {
    grid: 2,
    reach: 0.955,
    wFrac: 0.235,      // 刃头最大厚度 = 0.235*Rdraw ≈ 0.222R (125->27.7px,177->39.5px)
    head0: 0.62,       // u=0 刃头已扫到 62% 弧
    headEnd: 0.30,     // 刃头扫完的时刻
    tailDelay: 0.20,   // 尾端晚一点再开始追
    tailEnd: 1.00,
    tailPow: 2.1,      // 尾端位移 p^2.1: 前段稳、后段加速但不塌成团
    tailMax: 0.70,     // 尾端只追到 70% 弧: 末尾保留一截可读的月牙头, 让它在原地碎裂淡出
    fadeStart: 0.80,
    fadeK: 0.86,       // 刃体末尾降到 ~14%, 由碎刃/碎光接住
    coreStart: 0.40,   // 白芯从可见带 40% 处起, 只覆盖头段
    coreFull: 0.66,
    bevel: 0.15,       // 刃头斜切角(rad)
    tailInset: 0.20    // 尾端外缘向内收 0.20R, 形成偏心月牙
  };
  var COL = {
    deep: '#0c2480', royal: '#2459ea', azure: '#4b8dff',
    ice: '#a8ecff', iceWhite: '#e8fcff', core: '#ffffff',
    halo: '#bfefff', gold: '#ffd166', goldHi: '#fff1b8', ink: '#071640'
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.4); }
  function hash(i, k) {
    var x = (Math.imul(i | 0, 374761393) ^ Math.imul(k | 0, 668265263)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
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

  function draw(ctx, fx, u, low) {
    if (!ctx || !fx) return;
    u = +u;
    if (!isFinite(u)) u = 0;
    u = clamp(u, 0, 1);

    var R0 = +fx.radius; if (!(R0 > 20)) R0 = 125;
    var arc = +fx.arc;
    if (!(arc > 0)) arc = 130 * DEG;
    if (arc > 130 * DEG) arc = 130 * DEG;       // 硬上限: 永远不越过 130°
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var ox = +fx.x, oy = +fx.y;
    if (!isFinite(ox)) ox = 0;
    if (!isFinite(oy)) oy = 0;
    low = !!low;

    var G = CFG.grid;
    var Rdraw = Math.floor(R0 * CFG.reach / G) * G;
    if (Rdraw < 30) return;
    var s = sweepSign(fx);

    /* ---------- 寿命曲线 ---------- */
    var headT = CFG.head0 + (1 - CFG.head0) * easeOut(u / CFG.headEnd);
    var tp = clamp((u - CFG.tailDelay) / (CFG.tailEnd - CFG.tailDelay), 0, 1);
    var tailT = CFG.tailMax * Math.pow(tp, CFG.tailPow);
    if (tailT > headT - 0.02) tailT = headT - 0.02;
    var spanT = headT - tailT;
    if (spanT <= 0.0005) return;
    var endFade = 1 - smooth(0.985, 1.0, u);      // u=1 时全部归零, 最后一帧不硬切
    var life = (1 - CFG.fadeK * smooth(CFG.fadeStart, 1.0, u)) * endFade;
    if (life <= 0.004) return;

    var Wmax = CFG.wFrac * Rdraw;
    var Weff = Wmax * Math.pow(clamp(spanT / 0.86, 0.45, 1), 0.30);
    var inset = CFG.tailInset * Rdraw;
    var aBase0 = ang - s * arc * 0.5;

    function Ro(p) {
      p = clamp(p, 0, 1);
      return Rdraw - inset * Math.pow(1 - p, 1.5);
    }
    function prof(p) {
      p = clamp(p, 0, 1);
      if (p < 0.90) return Math.pow(p / 0.90, 1.55);
      var z = (p - 0.90) / 0.10;
      return 1 - 0.14 * z * z;
    }
    function thick(p) { return 1.5 + (Weff - 1.5) * prof(p); }
    function cfn(v) { return function () { return v; }; }
    function snap(v) { return Math.round(v / G) * G; }
    function amp(q) { return smooth(CFG.coreStart, CFG.coreFull, q); }

    /* 尾段: 3 段剥离碎刃 + 占比随 u 增大的断点间隙; 到末尾仍留一段可读的头部月牙 */
    var tailFrac = Math.min(0.36, 0.10 + 0.26 * smooth(0.52, 0.96, u));
    var fragSpan = spanT * tailFrac;
    var g = fragSpan * 0.085;
    var c1 = fragSpan * 0.30, c2 = fragSpan * 0.22, c3 = fragSpan * 0.14;
    var ch1a = tailT, ch1b = ch1a + c1;
    var ch2a = ch1b + g, ch2b = ch2a + c2;
    var ch3a = ch2b + g, ch3b = ch3a + c3;
    var bodyStart = ch3b + g * 1.2;
    if (bodyStart > headT - 0.02) bodyStart = headT - 0.02;

    var spanA = arc * (headT - bodyStart);
    var bevelAng = Math.min(CFG.bevel, spanA * 0.22);
    var baseSpan = spanA - bevelAng;
    var aStart = aBase0 + s * arc * bodyStart;
    var N = Math.max(6, Math.min(120, Math.ceil(spanA * Rdraw / 2.2)));

    function angAt(q, t) {
      var hw = smooth(0.78, 1, q);
      return aStart + s * (baseSpan * q + bevelAng * (0.5 - t) * hw);
    }

    /* 一条沿月牙的像素带: lo(q)/hi(q) 为厚度比例 0=外缘, 1=内缘 */
    function band(q0, q1, loFn, hiFn, fill, alpha) {
      if (alpha <= 0.004 || q1 <= q0 + 0.0005) return;
      var n = Math.max(2, Math.round(N * (q1 - q0)));
      var i, q, t, a, r, x, y;
      ctx.beginPath();
      for (i = 0; i <= n; i++) {
        q = q0 + (q1 - q0) * i / n; t = loFn(q);
        a = angAt(q, t); r = Ro(q) - thick(q) * t;
        x = snap(Math.cos(a) * r); y = snap(Math.sin(a) * r);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (i = n; i >= 0; i--) {
        q = q0 + (q1 - q0) * i / n; t = hiFn(q);
        a = angAt(q, t); r = Ro(q) - thick(q) * t;
        ctx.lineTo(snap(Math.cos(a) * r), snap(Math.sin(a) * r));
      }
      ctx.closePath();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = fill;
      ctx.fill();
    }

    function linePx(x0, y0, x1, y1, color, alpha, th) {
      if (alpha <= 0.004) return;
      var dx = x1 - x0, dy = y1 - y0;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len < 0.5) return;
      var n = Math.max(1, Math.ceil(len / G));
      var i, x, y;
      th = th || 2;
      ctx.fillStyle = color;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      for (i = 0; i <= n; i++) {
        x = snap(x0 + dx * i / n); y = snap(y0 + dy * i / n);
        ctx.fillRect(x - th / 2, y - th / 2, th, th);
      }
    }
    function star4(x, y, r, a, alpha) {
      if (alpha <= 0.004) return;
      var ca = Math.cos(a), sa = Math.sin(a);
      linePx(x - ca * r, y - sa * r, x + ca * r, y + sa * r, COL.core, alpha, 2);
      linePx(x + sa * r * 0.78, y - ca * r * 0.78, x - sa * r * 0.78, y + ca * r * 0.78, COL.core, alpha, 2);
      var d = r * 0.58, dg = 0.7071;
      ctx.fillStyle = COL.iceWhite;
      ctx.globalAlpha = clamp(alpha * 0.9, 0, 1);
      for (var k = 0; k < 4; k++) {
        var ux = (k < 2 ? 1 : -1) * dg, uy = (k % 2 ? 1 : -1) * dg;
        var px = x + (ca * ux - sa * uy) * d, py = y + (sa * ux + ca * uy) * d;
        ctx.fillRect(snap(px) - 1, snap(py) - 1, 2, 2);
      }
      ctx.fillStyle = COL.core;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillRect(snap(x) - 2, snap(y) - 2, 4, 4);
    }

    ctx.save();
    ctx.translate(Math.round(ox / G) * G, Math.round(oy / G) * G);
    ctx.globalCompositeOperation = 'source-over';

    /* ---------- 0. 刃头小范围柔光 (半径受 R 约束, 不越判定半径) ---------- */
    var hq = 1, ht = 0.52;
    var hAng = 0, hRad = 0, hx = 0, hy = 0;
    function computeHead() {
      hAng = angAt(hq, ht);
      hRad = Ro(hq) - thick(hq) * ht;
      hx = Math.cos(hAng) * hRad; hy = Math.sin(hAng) * hRad;
    }
    computeHead();
    if (!low) {
      var gr = Math.min(R0 - hRad - 1.5, Weff * 1.15);
      if (gr > 3) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var grd = ctx.createRadialGradient(hx, hy, 0, hx, hy, gr);
        grd.addColorStop(0, 'rgba(130,190,255,0.32)');
        grd.addColorStop(0.5, 'rgba(60,120,255,0.15)');
        grd.addColorStop(1, 'rgba(30,70,200,0)');
        ctx.fillStyle = grd;
        ctx.globalAlpha = clamp(life, 0, 1);
        ctx.beginPath(); ctx.arc(hx, hy, gr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    /* ---------- 1. 尾部剥离碎刃 (3 段, 随 u 逐渐离弧漂开; 末段比刃体更晚消失) ---------- */
    var peel = smooth(0.56, 0.97, u);
    function chunk(fa, fb, color, alpha, cap, kOff) {
      fb = Math.min(fb, bodyStart - g * 0.25);
      if (fb - fa < 0.001 || alpha <= 0.004) return;
      var n = Math.max(3, Math.min(26, Math.ceil(arc * (fb - fa) * Rdraw / 2.2)));
      var i, f, p, lq, w, a, rO, x, y;
      var dAng = -s * kOff * 0.014 * peel;
      var dRad = kOff * 1.6 * peel;
      ctx.beginPath();
      for (i = 0; i <= n; i++) {
        lq = i / n; f = fa + (fb - fa) * lq;
        p = clamp((f - tailT) / spanT, 0, 1);
        a = aBase0 + s * arc * f + dAng;
        rO = Ro(p) - 1 + dRad;
        x = snap(Math.cos(a) * rO); y = snap(Math.sin(a) * rO);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (i = n; i >= 0; i--) {
        lq = i / n; f = fa + (fb - fa) * lq;
        p = clamp((f - tailT) / spanT, 0, 1);
        w = 1.4 + cap * Math.pow(lq, 1.15);
        a = aBase0 + s * arc * f + dAng;
        rO = Ro(p) - 1 + dRad;
        ctx.lineTo(snap(Math.cos(a) * (rO - w)), snap(Math.sin(a) * (rO - w)));
      }
      ctx.closePath();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = color;
      ctx.fill();
    }
    var fragLife = (0.72 + 0.28 * life) * endFade;
    chunk(ch1a, ch1b, COL.ice, 0.92 * fragLife, 3.0, 1);
    chunk(ch2a, ch2b, COL.gold, 0.86 * fragLife, 4.0, 2);
    chunk(ch3a, ch3b, COL.iceWhite, 0.90 * fragLife, 5.0, 3);

    /* ---------- 2. 月牙主体 (蓝白金配色, 白芯仅头段) ---------- */
    band(0, 1, cfn(0), cfn(1), COL.deep, 0.98 * life);
    band(0.01, 1, cfn(0.04), cfn(0.92), COL.royal, 0.98 * life);
    band(0.03, 1, cfn(0.055), cfn(0.37), COL.azure, 0.92 * life);
    band(0, 1, cfn(0), cfn(0.085), COL.ice, 1.0 * life);
    band(0.02, 1, cfn(0.885), cfn(1.0), COL.ink, 0.92 * life);
    band(0.60, 1, cfn(0.905), cfn(0.997), COL.goldHi, 0.95 * life);
    band(0.78, 1, cfn(0.852), cfn(0.905), COL.gold, 0.80 * life);
    /* 白芯外晕 */
    band(CFG.coreStart, 1,
      function (q) { return 0.56 - 0.25 * amp(q); },
      function (q) { return 0.56 + 0.25 * amp(q); }, COL.halo, 0.55 * life);
    /* 白芯本体: 头段粗, 尾端(可见带 40% 处)收尖 */
    band(CFG.coreStart, 1,
      function (q) { return 0.56 - 0.20 * amp(q); },
      function (q) { return 0.56 + 0.20 * amp(q); }, COL.core, 1.0 * life);
    /* 刃头白热帽(斜切口) */
    band(0.958, 1, cfn(0.14), cfn(0.88), COL.core, 0.96 * life);

    /* ---------- 3. 像素齿与边沿高光 ---------- */
    if (!low) {
      var i2, q2, a2, r2, px2, py2;
      for (i2 = 2; i2 < N; i2 += 3) {
        q2 = i2 / N; if (q2 < 0.22) continue;
        a2 = angAt(q2, 0);
        r2 = Math.min(R0 - G - 1, Ro(q2) + 1.5);
        ctx.fillStyle = (i2 % 9 === 0 && q2 > 0.72) ? COL.goldHi : COL.ice;
        ctx.globalAlpha = clamp((q2 < 0.35 ? 0.45 : 0.72) * life, 0, 1);
        ctx.fillRect(snap(Math.cos(a2) * r2) - 1, snap(Math.sin(a2) * r2) - 1, 2, 2);
      }
      for (i2 = 3; i2 < N; i2 += 4) {
        q2 = i2 / N; if (q2 < 0.30) continue;
        a2 = angAt(q2, 1);
        r2 = Ro(q2) - thick(q2) - 1;
        ctx.fillStyle = (i2 % 8 === 3) ? COL.ice : COL.ink;
        ctx.globalAlpha = clamp(0.60 * life, 0, 1);
        ctx.fillRect(snap(Math.cos(a2) * r2) - 1, snap(Math.sin(a2) * r2) - 1, 2, 2);
      }
      for (i2 = 0; i2 < N; i2 += 2) {
        q2 = i2 / N; if (q2 < 0.52) continue;
        a2 = angAt(q2, 0.04);
        r2 = Ro(q2) - thick(q2) * 0.04;
        ctx.fillStyle = COL.iceWhite;
        ctx.globalAlpha = clamp(0.85 * life, 0, 1);
        px2 = snap(Math.cos(a2) * r2); py2 = snap(Math.sin(a2) * r2);
        ctx.fillRect(px2 - 1, py2 - 1, 2, 2);
        if (q2 > 0.80) ctx.fillRect(px2 + 2, py2 - 1, 2, 2);
      }
    }

    /* ---------- 4. 加速线: 3-5 条 18-32px 长斜切线, 沿切线向后拖 ---------- */
    var qAnchors = [0.06, 0.22, 0.40, 0.58];
    var qIdx = low ? [0, 2] : [0, 1, 2, 3];
    var li, idx, ql, al, rl, ax, ay, tx, ty, rx, ry, dx, dy, dl, L, bx, by, br, f1, lalpha;
    for (li = 0; li < qIdx.length; li++) {
      idx = qIdx[li];
      ql = qAnchors[idx];
      al = angAt(ql, 0);
      rl = Ro(ql) + 3;
      if (rl > R0 - 4) rl = R0 - 4;
      ax = Math.cos(al) * rl; ay = Math.sin(al) * rl;
      tx = -Math.sin(al); ty = Math.cos(al);
      rx = Math.cos(al); ry = Math.sin(al);
      dx = -s * tx + 0.16 * rx; dy = -s * ty + 0.16 * ry;
      dl = Math.sqrt(dx * dx + dy * dy); dx /= dl; dy /= dl;
      L = clamp((32 - 4 * idx) * (R0 / 125), 18, 32) * (1 - 0.42 * u);
      bx = ax + dx * L; by = ay + dy * L;
      br = Math.sqrt(bx * bx + by * by);
      if (br > R0 - 6) { f1 = (R0 - 6) / br; bx *= f1; by *= f1; }
      lalpha = (0.86 - 0.07 * idx) * (1 - 0.30 * u) * (1 - smooth(0.88, 0.995, u));
      if (low) lalpha *= 0.9;
      linePx(ax, ay, bx, by, (idx % 2 === 1) ? COL.iceWhite : COL.ice, lalpha, 2);
      /* 2px 飞散端头: 在尾向末端再点一颗 2px 碎点 (半径压到 R-5 以内) */
      var ex = bx + dx * 3, ey = by + dy * 3;
      br = Math.sqrt(ex * ex + ey * ey);
      if (br > R0 - 5) { f1 = (R0 - 5) / br; ex *= f1; ey *= f1; }
      ctx.fillStyle = COL.iceWhite;
      ctx.globalAlpha = clamp(lalpha * 0.85, 0, 1);
      ctx.fillRect(snap(ex) - 1, snap(ey) - 1, 2, 2);
    }

    /* ---------- 5. 连续剥落的碎光: 6 颗从 u=0.30 起依次离开尾端, 漂到 u≈0.99; 不那么硬地断在 0.9 ---------- */
    if (!low) {
      var si, t0, k, tp0, tail0, a0s, r0s, aa, rr, size, col, sa, ga;
      var dustCols = [COL.ice, COL.gold, COL.core, COL.ice, COL.azure, COL.core];
      for (si = 0; si < 6; si++) {
        t0 = 0.30 + 0.11 * si;                 // 0.30, 0.41, 0.52, 0.63, 0.74, 0.85
        k = (u - t0) / (1.02 - t0);
        if (k <= 0 || k >= 1) continue;
        tp0 = clamp((t0 - CFG.tailDelay) / (CFG.tailEnd - CFG.tailDelay), 0, 1);
        tail0 = CFG.tailMax * Math.pow(tp0, CFG.tailPow);
        a0s = aBase0 + s * arc * tail0;
        r0s = Ro(0) - 1;
        aa = a0s - s * (0.025 + 0.17 * k) + s * 0.05 * (hash(si, 27) - 0.5);
        rr = r0s + 2 + 7 * k + 2 * Math.sin(k * 6 + si * 1.7);
        if (rr > R0 - 6) rr = R0 - 6;
        size = k < 0.20 ? 4 : 2;
        col = dustCols[si];
        sa = (1 - Math.pow(k, 2.3)) * (1 - smooth(0.975, 1.0, u)) * 0.95;
        ctx.fillStyle = col; ctx.globalAlpha = clamp(sa, 0, 1);
        ctx.fillRect(snap(Math.cos(aa) * rr) - size / 2, snap(Math.sin(aa) * rr) - size / 2, size, size);
        /* 拖尾的 2px 淡像素: 让每颗碎光有离开弧的余韵 */
        ga = sa * 0.45 * (1 - k);
        if (ga > 0.01) {
          var ag = aa + s * 0.018, rg = Math.min(R0 - 5, rr + 1);
          ctx.globalAlpha = clamp(ga, 0, 1);
          ctx.fillRect(snap(Math.cos(ag) * rg) - 1, snap(Math.sin(ag) * rg) - 1, 2, 2);
        }
      }
    }

    /* ---------- 6. 刃头四角星(压在刃头外缘的蓝带上, 避免在白芯里消失) + 金蓝像素碎光 ---------- */
    var hk = 1 - smooth(0.0, 0.20, u);
    var sLife = 1 - smooth(0.86, 0.998, u);
    var starA = (0.60 + 0.40 * hk) * sLife;
    var stt = 0.30;
    var stAng = angAt(1, stt);
    var stRad = Ro(1) - thick(1) * stt;
    var stx = Math.cos(stAng) * stRad, sty = Math.sin(stAng) * stRad;
    var starR = (low ? 6 : 7) + 4 * hk;
    var maxStar = R0 - 5 - stRad;
    if (starR > maxStar) starR = maxStar;
    if (starA > 0.008 && starR > 2) {
      var backR = Math.min(starR + 2.5, maxStar);
      star4(stx, sty, backR, stAng, starA * 0.55);   // 冰蓝底星
      star4(stx, sty, starR, stAng, starA);
    }
    var ci, nChips = low ? 2 : 4;
    var cAngs = [-0.02, 0.05, -0.075, 0.045];
    var maxAhead = Math.max(0, 0.5 * bevelAng - 0.02);
    for (ci = 0; ci < nChips; ci++) {
      var cr = Rdraw - (ci === 0 ? 3 : 8 + 2 * (ci % 2)) + 2 * u * (ci % 2 ? 1 : 0.5);
      if (cr > R0 - 6) cr = R0 - 6;
      if (cr < Rdraw - 16) cr = Rdraw - 16;
      var cOff = cAngs[ci] + 0.05 * u;
      if (cOff > maxAhead) cOff = maxAhead;
      var ca2 = angAt(1, 0.5) + s * cOff;
      var cal = (1 - smooth(0.84, 0.995, u)) * (ci === 0 ? 0.98 : 0.86);
      var csz = ci === 0 ? (low ? 3 : 4) : 2;
      ctx.fillStyle = ci === 1 ? COL.gold : (ci === 2 ? COL.core : COL.ice);
      ctx.globalAlpha = clamp(cal, 0, 1);
      ctx.fillRect(snap(Math.cos(ca2) * cr) - csz / 2, snap(Math.sin(ca2) * cr) - csz / 2, csz, csz);
    }

    ctx.restore();
  }

  root.SaberDSH = root.SaberDSH || {};
  root.SaberDSH.draw = draw;
  root.SaberDSH.CFG = CFG;
  root.SaberDSH.COLORS = COL;
  if (typeof module !== 'undefined' && module.exports) module.exports = { draw: draw, CFG: CFG, COLORS: COL };
})(typeof window !== 'undefined' ? window : globalThis);
