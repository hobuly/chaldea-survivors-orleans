/* V32 AllFX hero module — alter (黑呆 / 阿尔托莉雅〔Alter〕) — R2 render-only rework.
 * Motif: torn black aurora blades — ink/black streams, crimson inner ribbons, magenta rim,
 * short white-hot inner edge, amber teeth, falling ash. Pure visual: reads fx only, no writes,
 * no Math.random / Date / performance.now, no DOM/network, ctx save/restore paired.
 * Route set: alter.black.fan, alter.black.beamNp, alter.black.lineWide, alter.black.lineThin,
 * alter.black.ring, alter.black.circleMark, alter.court.area.
 * Geometry/timing untouched: fan radius/arc/angle, line width/x2/y2, ring radius, mark radius.
 * Layers stay inside the real radius/width (dust, star points and ash exceed by a few px only).
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX) throw new Error('AllFX core must load before alter.js');
  var PI = Math.PI, TAU = PI * 2, G = 2;

  var COL = {
    deep: '#32133a', body: '#a41b4b', tone: '#f65970', rim: '#f64c6d', core: '#fefcf2',
    accent: '#f89f71', accent2: '#f9d790', ink: '#200c24', black: '#140a1c',
    violet: '#754382', ash: '#834960', ashDark: '#47233d', ember: '#f9b587'
  };

  /* ---------- deterministic helpers (self-contained) ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.4); }
  function snap(v) { return Math.round(v / G) * G; }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function hash(a, b) {
    var x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  function frac(v) { return v - Math.floor(v); }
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
  function angleOf(fx) {
    var a = num(fx.angle, NaN);
    if (!isFinite(a) && isFinite(fx.x2) && isFinite(fx.y2)) a = Math.atan2(fx.y2 - fx.y, fx.x2 - fx.x);
    return isFinite(a) ? a : 0;
  }
  function centerSnap(ctx, fx) {
    ctx.save();
    ctx.translate(snap(num(fx.x, 0)), snap(num(fx.y, 0)));
    ctx.globalCompositeOperation = 'source-over';
  }
  function fillPoly(ctx, pts, color, alpha) {
    if (alpha <= 0.004 || !pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fill();
  }
  function linePx(ctx, x0, y0, x1, y1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.4) return;
    var n = Math.max(1, Math.ceil(len / G)), i, x, y;
    th = th || 2;
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1);
    for (i = 0; i <= n; i++) {
      x = snap(x0 + dx * i / n); y = snap(y0 + dy * i / n);
      ctx.fillRect(x - th / 2, y - th / 2, th, th);
    }
  }
  function px(ctx, x, y, size, color, alpha) {
    if (alpha <= 0.004) return;
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - size / 2, snap(y) - size / 2, size, size);
  }
  function star4(ctx, x, y, r, a, alpha, tint) {
    if (alpha <= 0.004 || r < 1.5) return;
    var ca = Math.cos(a), sa = Math.sin(a);
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, COL.core, alpha, 2);
    linePx(ctx, x + sa * r * 0.78, y - ca * r * 0.78, x - sa * r * 0.78, y + ca * r * 0.78, COL.core, alpha, 2);
    var d = r * 0.58, dg = 0.7071, k, ux, uy, qx, qy;
    for (k = 0; k < 4; k++) {
      ux = (k < 2 ? 1 : -1) * dg; uy = (k % 2 ? 1 : -1) * dg;
      qx = x + (ca * ux - sa * uy) * d; qy = y + (sa * ux + ca * uy) * d;
      px(ctx, qx, qy, 2, tint || COL.accent2, alpha * 0.9);
    }
    px(ctx, x, y, 4, COL.core, alpha);
  }
  function lineFrame(fx) {
    var ox = num(fx.x, 0), oy = num(fx.y, 0);
    var x2 = num(fx.x2, ox + Math.cos(num(fx.angle, 0)) * 100);
    var y2 = num(fx.y2, oy + Math.sin(num(fx.angle, 0)) * 100);
    var dx = x2 - ox, dy = y2 - oy, L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 1)) { dx = 1; dy = 0; L = 1; }
    return { L: L, ux: dx / L, uy: dy / L, nx: -dy / L, ny: dx / L, ang: Math.atan2(dy, dx) };
  }
  function arcSplit(f0, f1, breaks, halfHole) {
    var out = [], cur = f0, i, c;
    for (i = 0; i < breaks.length; i++) {
      c = f0 + (f1 - f0) * breaks[i];
      if (c - halfHole > cur + 0.0016) out.push([cur, Math.min(f1, c - halfHole)]);
      cur = Math.max(cur, c + halfHole);
    }
    if (f1 > cur + 0.0016) out.push([cur, f1]);
    return out;
  }
  function polarRibbon(ctx, env, f0, f1, lo, hi, color, alpha) {
    if (alpha <= 0.004 || f1 <= f0 + 0.0004) return;
    var n = Math.max(2, Math.min(110, Math.ceil(env.arc * (f1 - f0) * env.R / 4)));
    var i, f, t, a, r, x, y;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      f = f0 + (f1 - f0) * i / n;
      t = lo(f); a = env.aBase + env.s * env.arc * f;
      r = env.outer(f) - env.thick(f) * t;
      x = snap(Math.cos(a) * r); y = snap(Math.sin(a) * r);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (i = n; i >= 0; i--) {
      f = f0 + (f1 - f0) * i / n;
      t = hi(f); a = env.aBase + env.s * env.arc * f;
      r = env.outer(f) - env.thick(f) * t;
      ctx.lineTo(snap(Math.cos(a) * r), snap(Math.sin(a) * r));
    }
    ctx.closePath();
    ctx.fillStyle = color; ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fill();
  }

  /* Falling ash: deterministic, drifts +y (world), small bounce near floor. */
  function drawAsh(ctx, fx, u, low, count, spreadR, baseY, startU, life) {
    var aid = fx.actionId | 0, i, h1, h2, h3, su, k, xx, yy, floorY, yy0, sz, col, alpha, b;
    for (i = 0; i < count; i++) {
      h1 = hash(aid + i, 101); h2 = hash(aid + i, 211); h3 = hash(aid + i, 307);
      su = startU + 0.045 * i;
      k = (u - su) / (1.02 - su);
      if (k <= 0 || k >= 1) continue;
      xx = (h1 - 0.5) * spreadR * 1.7 + (h2 - 0.5) * 16 * k;
      yy0 = baseY * (0.45 + 0.5 * h3) - 10;
      floorY = yy0 + 26 + 26 * h1;
      yy = yy0 + (floorY - yy0) * Math.min(1, k * 1.18);
      if (k > 0.78) {
        b = (k - 0.78) / 0.22;
        yy = floorY - (h2 > 0.45 ? 5 : 2) * Math.abs(Math.sin(b * PI)) * (1 - b);
      }
      sz = (i < 2) ? 4 : 2;
      col = i % 5 === 0 ? COL.rim : (i % 3 === 0 ? COL.ash : COL.ashDark);
      alpha = (0.80 - 0.55 * k) * (life || 1);
      px(ctx, xx, yy, sz, col, alpha);
      if (sz === 4 && !low) px(ctx, xx + 2, yy - 2, 2, (i % 2) ? COL.accent2 : COL.ash, alpha * 0.8);
    }
  }

  /* ================================================================
   * 1. LINE ENGINE — torn black veil, dashed white-hot core, ash
   * ================================================================ */
  var LC = {
    np:   { head0: 0.44, headEnd: 0.22, tailMax: 0.56, fadeStart: 0.64, fadeK: 0.90,
            holeBase: 0.008, holeGrow: 0.070, glyphs: 5, hatch: 18, ash: 14, embers: 4, streaks: 5, peel: 4, starK: 0.095, spikes: 8, teeth: 16 },
    wide: { head0: 0.54, headEnd: 0.20, tailMax: 0.58, fadeStart: 0.66, fadeK: 0.90,
            holeBase: 0.007, holeGrow: 0.064, glyphs: 3, hatch: 9, ash: 8, embers: 2, streaks: 3, peel: 3, starK: 0.11, spikes: 5, teeth: 8 },
    thin: { head0: 0.57, headEnd: 0.18, tailMax: 0.56, fadeStart: 0.70, fadeK: 0.88,
            holeBase: 0.006, holeGrow: 0.052, glyphs: 1, hatch: 4, ash: 4, embers: 1, streaks: 2, peel: 2, starK: 0.12, spikes: 3, teeth: 0 }
  };

  function drawTearLine(ctx, fx, u, low, mode) {
    var fr = lineFrame(fx), L = fr.L;
    var defW = mode === 'np' ? 202 : (mode === 'wide' ? 92 : 34);
    var w = num(fx.width, defW); if (!(w > 4)) w = defW;
    var H = w * 0.5, aid = fx.actionId | 0, cfg = LC[mode];
    var headT = cfg.head0 + (1 - cfg.head0) * easeOut(u / cfg.headEnd);
    var tailT = cfg.tailMax * Math.pow(smooth(0.10, 0.88, u), 1.7);
    if (tailT > headT - 0.05) tailT = headT - 0.05;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - cfg.fadeK * smooth(cfg.fadeStart, 0.995, u)) * endFade;
    if (spanT <= 0.001 || life <= 0.004) return;

    centerSnap(ctx, fx);

    function P(d, off) { return [fr.ux * d + fr.nx * off, fr.uy * d + fr.ny * off]; }
    function cAt(cc, p) { return typeof cc === 'function' ? cc(p) : cc; }
    function q2p(q) { return clamp((q - tailT) / spanT, 0, 1); }
    function qOf(p) { return tailT + spanT * clamp(p, 0, 1); }
    function shapeAt(p) {
      p = clamp(p, 0, 1);
      /* Narrow ash tail -> full torn veil at mid -> inward-drawn tip. */
      var grow = smooth(0.00, 0.58, p);
      var tip = smooth(0.58, 1.00, p);
      return (0.14 + 0.86 * grow) * (1 - 0.74 * tip);
    }
    function braidOff(p, ph) {
      /* torn veil wave: wider, slower sine; dark cloth should breathe, not zigzag */
      return Math.sin(p * 4.6 + ph) * H * 0.10 * (0.30 + 0.70 * p);
    }
    /* Outer black veils peel away at the tail and curl in toward the spearhead.
       The .88 flare leaves room for the veil wave inside the real fx.width. */
    function flank(p, side, ph) {
      return side * 0.88 * (0.56 - 0.46 * smooth(0.03, 0.96, p) +
        0.095 * Math.sin(p * 4.6 + ph) * (1 - 0.25 * p));
    }
    var fullGap = cfg.holeBase + cfg.holeGrow * smooth(0.36, 0.96, u);
    function segsOf(qa, qb, breaks, mul) { return arcSplit(qa, qb, breaks, spanT * fullGap * (mul || 1) * 0.5); }
    function ribbonPiece(qa, qb, halfK, centerK, ph, color, alpha, gn, seed, ampFn) {
      if (alpha <= 0.004 || qb <= qa + 0.0015) return;
      var n = Math.max(2, Math.min(84, Math.ceil((qb - qa) * L / 6)));
      var up = [], dn = [], i, q, p, d, off, half, o, x, y, amp;
      /* Asymmetric feathered caps replace the flat cut ends of every veil segment. */
      var tL = 0.11 + 0.11 * hash(seed, 67), tR = 0.11 + 0.13 * hash(seed, 69);
      for (i = 0; i <= n; i++) {
        q = qa + (qb - qa) * i / n; p = q2p(q); d = q * L;
        var lt = i / n;
        var cap = 0.10 + 0.90 * smooth(0, tL, lt) * (1 - smooth(1 - tR, 1, lt));
        off = H * cAt(centerK, p) + braidOff(p, ph);
        amp = ampFn ? ampFn(p) : 1;
        half = Math.max(0.8, H * halfK * shapeAt(p) * (1 + 0.09 * Math.sin(p * 8.3 + ph * 1.7)) * amp * cap);
        x = fr.ux * d + fr.nx * off; y = fr.uy * d + fr.ny * off;
        o = gn ? (hash(seed + i, 13) - 0.5) * 3.4 : 0;
        up.push([snap(x + fr.nx * (half + o)), snap(y + fr.ny * (half + o))]);
        o = gn ? (hash(seed + i, 17) - 0.5) * 3.4 : 0;
        dn.push([snap(x - fr.nx * (half + o)), snap(y - fr.ny * (half + o))]);
      }
      fillPoly(ctx, up.concat(dn.reverse()), color, alpha);
    }
    function rimLine(halfK, centerK, ph, color, alpha, extraK, breaks) {
      if (alpha <= 0.004) return;
      var segs = segsOf(tailT + spanT * 0.02, headT - spanT * 0.02, breaks || [0.30, 0.62], 2.4);
      var s2, i, q, p, d, off, pt, prev, qa, qb, n;
      for (s2 = 0; s2 < segs.length; s2++) {
        qa = segs[s2][0]; qb = segs[s2][1];
        n = Math.max(2, Math.ceil((qb - qa) * L / 6)); prev = null;
        for (i = 0; i <= n; i++) {
          q = qa + (qb - qa) * i / n; p = q2p(q); d = q * L;
          off = H * cAt(centerK, p) + braidOff(p, ph) + H * (halfK + extraK) * shapeAt(p);
          pt = P(d, off);
          if (prev) linePx(ctx, prev[0], prev[1], pt[0], pt[1], color, alpha, 2);
          prev = pt;
        }
      }
    }
    function drawZig(d, off, size, color, alpha, seed) {
      var cx = fr.ux * d + fr.nx * off, cy = fr.uy * d + fr.ny * off;
      var ax = fr.ux, ay = fr.uy, bx = fr.nx, by = fr.ny;
      var sg = seed & 1 ? 1 : -1;
      function Q(pu, pv) { return [cx + ax * pu + bx * pv, cy + ay * pu + by * pv]; }
      var p0 = Q(-size, -size * 0.34 * sg), p1 = Q(-size * 0.12, 0), p2 = Q(-size * 0.36, size * 0.46 * sg), p3 = Q(size, size * 0.20 * sg);
      linePx(ctx, p0[0], p0[1], p1[0], p1[1], color, alpha, 2);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
    }

    /* ---- tail peel: severed dark slivers ---- */
    (function () {
      var n = low ? Math.min(2, cfg.peel) : cfg.peel;
      var pe = smooth(0.22, 0.92, u), i, side, pa, pb, col;
      for (i = 0; i < n; i++) {
        side = (i % 2) ? 1 : -1;
        pa = 0.010 + 0.064 * i; pb = pa + 0.050 - 0.007 * (i % 2);
        if (pb > 0.36) pb = 0.36;
        col = [COL.deep, COL.body, COL.rim, COL.ink, COL.tone][i % 5];
        ribbonPiece(qOf(pa), qOf(pb), 0.075 + 0.025 * (i % 2),
          function (p) { return flank(p, side, i * 1.3) + side * 0.24 * pe * smooth(0.04, 0.90, p); },
          i * 1.3, col, 0.80 * life * (1 - 0.30 * pe), 1, aid + i * 53,
          function (p) { return 1 - 0.45 * smooth(0.15, 0.7, p); });
      }
    })();

    /* ---- body strands: staggered torn veils ---- */
    var strands;
    if (mode === 'thin') {
      strands = [
        { k: 0.52, c: 0.00, ph: 0.0, col: COL.ink, a: 0.86, br: [0.46, 0.76], t0: 0.00, t1: 0.03, gn: 1 },
        { k: 0.34, c: 0.00, ph: 1.2, col: COL.deep, a: 0.88, br: [0.30, 0.60], t0: 0.02, t1: 0.06, gn: 0 },
        { k: 0.19, c: 0.04, ph: 2.4, col: COL.body, a: 0.84, br: [0.54], t0: 0.08, t1: 0.10, gn: 0 },
        { k: 0.085, c: -0.05, ph: 3.6, col: COL.tone, a: 0.72, br: [0.40], t0: 0.10, t1: 0.12, gn: 0 }
      ];
    } else {
      strands = [
        { k: 0.27, c: function (p) { return flank(p, -1, 0.1); }, ph: 0.1, col: COL.ink, a: 0.76, br: [0.14, 0.40, 0.66, 0.88], t0: 0.00, t1: 0.03, gn: 1 },
        { k: 0.27, c: function (p) { return flank(p, 1, 1.9); }, ph: 1.9, col: COL.ink, a: 0.76, br: [0.09, 0.35, 0.62, 0.85], t0: 0.02, t1: 0.00, gn: 1 },
        { k: 0.13, c: 0.00, ph: 3.7, col: COL.black, a: 0.80, br: [0.24, 0.52, 0.77], t0: 0.04, t1: 0.00, gn: 0 },
        { k: 0.11, c: function (p) { return flank(p, -1, 0.1); }, ph: 1.0, col: COL.body, a: 0.86, br: [0.22, 0.48, 0.72], t0: 0.03, t1: 0.05, gn: 0 },
        { k: 0.10, c: function (p) { return flank(p, 1, 1.9); }, ph: 2.8, col: COL.body, a: 0.82, br: [0.15, 0.41, 0.68], t0: 0.06, t1: 0.03, gn: 0 },
        { k: 0.055, c: function (p) { return flank(p, -1, 0.1); }, ph: 2.4, col: COL.violet, a: 0.52, br: [0.30, 0.58], t0: 0.05, t1: 0.06, gn: 0 },
        { k: 0.050, c: function (p) { return flank(p, 1, 1.9); }, ph: 0.6, col: COL.tone, a: 0.74, br: [0.20, 0.46, 0.72], t0: 0.08, t1: 0.04, gn: 0 },
        { k: 0.038, c: 0.00, ph: 4.4, col: COL.rim, a: 0.62, br: [0.34, 0.62], t0: 0.10, t1: 0.12, gn: 0 },
        { k: 0.045, c: function (p) { return flank(p, 1, 1.9) * 0.86; }, ph: 5.2, col: COL.violet, a: 0.42, br: [0.28, 0.56], t0: 0.09, t1: 0.10, gn: 0 }
      ];
    }
    var si, k, S, sa, sb, segs, qa, qb, pc, cf;
    for (si = 0; si < strands.length; si++) {
      if (low && si > 6) continue;
      S = strands[si];
      sa = tailT + spanT * S.t0; sb = headT - spanT * S.t1;
      segs = segsOf(sa, sb, S.br, 1);
      for (k = 0; k < segs.length; k++) {
        qa = segs[k][0]; qb = segs[k][1];
        if (qb <= qa + 0.002) continue;
        pc = ((qa + qb) * 0.5 - tailT) / spanT;
        cf = 1 - 0.45 * smooth(0.58, 0.96, u) * (1 - pc);
        ribbonPiece(qa, qb, S.k, S.c, S.ph, S.col, S.a * life * cf, S.gn, aid + si * 41);
      }
    }

    /* ---- magenta rims + inner hairline ---- */
    rimLine(0.26, function (p) { return flank(p, -1, 0.1); }, 0.1, COL.rim, 0.66 * life, 0.012,
      [0.08, 0.18, 0.29, 0.41, 0.52, 0.63, 0.75, 0.86]);
    rimLine(0.26, function (p) { return flank(p, 1, 1.9); }, 1.9, COL.rim, 0.66 * life, 0.012,
      [0.06, 0.15, 0.27, 0.38, 0.50, 0.61, 0.73, 0.84]);
    if (!low) rimLine(0.125, 0.0, 3.7, COL.tone, 0.42 * life, 0.012, [0.22, 0.36, 0.50, 0.64, 0.78]);
    if (!low) rimLine(0.27, function (p) { return flank(p, -1, 0.1); }, 0.1, COL.violet, 0.30 * life, 0.030,
      [0.14, 0.30, 0.46, 0.62, 0.78]);

    /* ---- diagonal ripped hatch ---- */
    (function () {
      var n = low ? 0 : cfg.hatch, i, p, q, d, off, len, slope, o2, pt0, pt1, col, al;
      for (i = 0; i < n; i++) {
        p = 0.08 + 0.80 * hash(aid + i, 311);
        q = qOf(p); d = q * L;
        off = (hash(aid + i, 313) - 0.5) * H * 1.16;
        len = clamp(H * (0.10 + 0.12 * hash(aid + i, 317)), 3, 16);
        slope = (hash(aid + i, 319) - 0.5) * H * 0.20;
        o2 = clamp(off + slope, -H * 0.88, H * 0.88);
        pt0 = P(d, off); pt1 = P(Math.min(L, d + len), o2);
        col = i % 4 === 0 ? COL.rim : (i % 3 === 0 ? COL.accent : COL.ash);
        al = (0.44 + 0.26 * hash(aid + i, 323)) * life;
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], col, al, 2);
      }
    })();

    /* ---- serrated amber/magenta teeth ---- */
    (function () {
      var n = low ? 2 : cfg.teeth, i, p, q, d, side, off, tl, o2, pt0, pt1, fp, cc;
      for (i = 0; i < n; i++) {
        p = 0.18 + 0.70 * hash(aid + i, 331);
        q = qOf(p); d = q * L; side = (i % 2) ? 1 : -1;
        fp = q2p(q);
        cc = flank(fp, side, side > 0 ? 1.9 : 0.1);
        off = clamp(H * (cc + side * (0.27 * shapeAt(fp) + 0.025 + 0.045 * hash(aid + i, 337))), -H * 0.96, H * 0.96);
        tl = clamp(H * 0.10, 3, 10) * (0.6 + 0.8 * hash(aid + i, 349));
        o2 = clamp(off + side * tl * 0.55, -H * 0.97, H * 0.97);
        pt0 = P(d, off); pt1 = P(Math.max(0, d - tl), o2);
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], i % 4 === 0 ? COL.accent2 : COL.rim,
          (0.56 + 0.2 * hash(aid + i, 353)) * life, 2);
      }
    })();

    /* ---- lightning rift nicks instead of runes ---- */
    (function () {
      var n = low ? Math.min(2, cfg.glyphs) : cfg.glyphs, i, p, d, off, sz;
      for (i = 0; i < n; i++) {
        p = 0.16 + 0.68 * (i + 0.5) / n;
        d = qOf(p) * L;
        off = ((i % 2) ? 1 : -1) * H * (0.40 + 0.08 * hash(aid + i, 809));
        sz = clamp(H * 0.10, 3, 12);
        drawZig(d, off, sz, i % 2 ? COL.accent2 : COL.tone, 0.72 * life, aid + i);
      }
    })();

    /* ---- white-hot inner edge: short, broken, strong head only ---- */
    (function () {
      var cs = 0.40, csegs, i, ampFn;
      csegs = segsOf(qOf(cs), headT, [0.70], 0.44);
      ampFn = function (p) { return smooth(cs, 0.72, p); };
      for (i = 0; i < csegs.length; i++) {
        ribbonPiece(csegs[i][0], csegs[i][1], 0.100, 0, 0, COL.accent, 0.42 * life, 0, 0, ampFn);
        ribbonPiece(csegs[i][0], csegs[i][1], 0.052, 0, 0, COL.core, 0.96 * life, 0, 0, ampFn);
      }
      /* broken 2px-hot hairline: four tapered slim polys, no per-dot fillRect flood. */
      var qa0 = qOf(cs + 0.04), qb0 = headT - spanT * 0.006;
      var hairSegs = arcSplit(qa0, qb0, [0.30, 0.55, 0.78], 0.010), hs, hq, hp, hlt, hoff, hw2, hx0, hy0, ha, hb, hup, hdn, hn;
      for (hs = 0; hs < hairSegs.length; hs++) {
        ha = hairSegs[hs][0]; hb = hairSegs[hs][1];
        hn = Math.max(2, Math.min(20, Math.ceil((hb - ha) * L / 8)));
        hup = []; hdn = [];
        for (i = 0; i <= hn; i++) {
          hq = ha + (hb - ha) * i / hn; hp = q2p(hq); hlt = i / hn;
          hoff = Math.sin(hp * PI) * H * 0.012;
          hw2 = Math.max(0.8, 1.2 * Math.pow(Math.sin(Math.PI * hlt), 0.45));
          hx0 = fr.ux * hq * L + fr.nx * hoff; hy0 = fr.uy * hq * L + fr.ny * hoff;
          hup.push([snap(hx0 + fr.nx * hw2), snap(hy0 + fr.ny * hw2)]);
          hdn.push([snap(hx0 - fr.nx * hw2), snap(hy0 - fr.ny * hw2)]);
        }
        fillPoly(ctx, hup.concat(hdn.reverse()), COL.core, 0.82 * life);
      }
    })();

    /* ---- head: white-hot spear + amber star + fanned spikes ---- */
    var dTip = headT * L;
    (function () {
      var hb = Math.max(2, Math.min(H * 0.30, 15));
      var dBase = Math.max(0, dTip - Math.min(L * 0.07, 9 + H * 0.50));
      /* Kite spearhead: rear tip merges into the torn veil, shoulder widest
         forward of the base, head closes to one point (no square cap). */
      function spear(d0, d1, hw) {
        var a = d0 + (d1 - d0) * 0.14, b = d0 + (d1 - d0) * 0.49;
        return [P(d0, 0), P(a, hw * 0.74), P(b, hw * 0.48), P(d1, 0), P(b, -hw * 0.48), P(a, -hw * 0.74)];
      }
      fillPoly(ctx, spear(dBase - Math.min(L * 0.025, 4 + H * 0.14), dTip, hb), COL.accent, 0.60 * life);
      var hb2 = hb * 0.44;
      fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.08, dTip, hb2), COL.core, 0.96 * life);
    })();
    var hx = fr.ux * dTip, hy = fr.uy * dTip;
    var hk = 1 - smooth(0, 0.22, u), sLife = 1 - smooth(0.84, 0.998, u);
    var starR = clamp(H * cfg.starK, 4.5, 15) + 4 * hk;
    star4(ctx, hx, hy, starR * 0.85, fr.ang, (0.50 + 0.45 * hk) * sLife * 0.6, COL.accent);
    star4(ctx, hx, hy, starR, fr.ang, (0.62 + 0.34 * hk) * sLife, COL.accent2);
    (function () {
      var n = low ? Math.min(3, cfg.spikes) : cfg.spikes, i, fa, sl;
      for (i = 0; i < n; i++) {
        fa = fr.ang + (i - (n - 1) / 2) * 0.17 + 0.05 * Math.sin(i * 2.3 + aid);
        sl = clamp(H * (0.16 + 0.26 * hash(aid + i, 711)), 7, 32) * (1 - 0.25 * u);
        linePx(ctx, hx + Math.cos(fa) * 3, hy + Math.sin(fa) * 3, hx + Math.cos(fa) * sl, hy + Math.sin(fa) * sl,
          i % 3 === 1 ? COL.accent2 : (i % 2 ? COL.core : COL.rim), 0.82 * sLife * (0.5 + 0.5 * life), 2);
      }
    })();

    /* ---- speed streaks (tone / amber) ---- */
    (function () {
      var n = low ? 1 : cfg.streaks, i, p, q, d, side, off, len, o2, pt0, pt1;
      for (i = 0; i < n; i++) {
        p = 0.06 + 0.84 * hash(aid + i, 431);
        p = clamp(p - 0.12 * smooth(0.1, 0.9, u), 0.02, 0.93);
        q = qOf(p); d = q * L; side = (i % 2) ? 1 : -1;
        off = side * H * (0.56 + 0.24 * hash(aid + i, 433));
        len = clamp(H * (0.22 + 0.30 * hash(aid + i, 439)), 8, 32) * (1 - 0.35 * u);
        o2 = clamp(off - side * H * 0.12, -H * 0.94, H * 0.94);
        pt0 = P(d, off); pt1 = P(Math.max(0, d - len), o2);
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], i % 3 === 0 ? COL.accent2 : COL.tone,
          (0.56 - 0.05 * i) * (1 - smooth(0.75, 0.995, u)) * life, 2);
      }
    })();

    /* ---- falling ash + rising amber embers ---- */
    (function () {
      var n = low ? 3 : cfg.ash, i, h1, h2, h3, pp, dd, oo, pt, fall, rise, col, al;
      for (i = 0; i < n; i++) {
        h1 = hash(aid + i, 501); h2 = hash(aid + i, 509); h3 = hash(aid + i, 517);
        pp = clamp(0.06 + 0.84 * h1 - 0.10 * smooth(0.1, 0.9, u), 0.02, 0.94);
        dd = qOf(pp) * L;
        oo = clamp((h2 - 0.5) * H * 1.7, -H * 0.94, H * 0.94);
        fall = 6 + 22 * smooth(0.12, 0.92, u) * (0.4 + 0.6 * h3);
        pt = P(dd, oo);
        col = i % 5 === 0 ? COL.rim : (i % 3 === 0 ? COL.ash : COL.ashDark);
        al = (0.70 - 0.25 * h3) * life * (1 - 0.55 * smooth(0.82, 0.995, u));
        px(ctx, pt[0], pt[1] + fall, i < 2 ? 4 : 2, col, al);
        if (i < 2 && !low) px(ctx, pt[0] + 2, pt[1] + fall - 2, 2, COL.accent, al * 0.8);
      }
      var ne = low ? 1 : cfg.embers;
      for (i = 0; i < ne; i++) {
        h1 = hash(aid + i, 601); h2 = hash(aid + i, 607);
        dd = qOf(0.30 + 0.50 * h1) * L; oo = (h2 - 0.5) * H * 1.5;
        rise = 8 + 18 * smooth(0.22, 0.95, u) + 5 * hash(aid + i, 613);
        pt = P(dd, oo);
        px(ctx, pt[0], pt[1] - rise, 2, i % 2 ? COL.accent2 : COL.ember, 0.76 * life * (1 - smooth(0.84, 0.995, u)));
      }
    })();

    ctx.restore();
  }

  /* ================================================================
   * 2. FAN — torn black-aurora curtain from severed veil strips
   * ================================================================ */
  function drawFan(ctx, fx, u, low) {
    var R0 = num(fx.radius, 155); if (!(R0 > 20)) R0 = 155;
    var R = Math.floor(R0 * 0.955 / G) * G;
    var arc = num(fx.arc, 2.56); if (!(arc > 0.3)) arc = 2.56; if (arc > TAU) arc = TAU;
    var ang = angleOf(fx), s = sweepSign(fx), aid = fx.actionId | 0;
    var headT = 0.46 + 0.54 * easeOut(u / 0.26);
    var tailT = 0.64 * Math.pow(smooth(0.12, 0.88, u), 1.8);
    if (tailT > headT - 0.04) tailT = headT - 0.04;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.90 * smooth(0.58, 0.985, u)) * endFade;
    if (spanT <= 0.001 || life <= 0.004) return;
    var Wmax = 0.265 * R;
    var Weff = Wmax * Math.pow(clamp(spanT / 0.85, 0.42, 1), 0.30);
    var inset = 0.10 * R;
    var aBase = ang - s * arc * 0.5;
    var BODY0 = 0.13;

    /* 4 deep torn notches in the outer edge (deterministic per action) */
    var tears = [0.22 + 0.08 * hash(aid, 3), 0.40 + 0.09 * hash(aid, 5), 0.58 + 0.09 * hash(aid, 7), 0.74 + 0.07 * hash(aid, 9)];
    var tearH = [0.030 + 0.012 * hash(aid, 11), 0.022 + 0.012 * hash(aid, 13), 0.030 + 0.010 * hash(aid, 15), 0.020 + 0.012 * hash(aid, 17)];
    var tearD = [0.55 + 0.30 * hash(aid, 19), 0.40 + 0.30 * hash(aid, 21), 0.50 + 0.30 * hash(aid, 23), 0.36 + 0.30 * hash(aid, 25)];
    function notchDepth(f) {
      var d = 0, i, t;
      for (i = 0; i < tears.length; i++) {
        t = Math.abs(f - tears[i]) / tearH[i];
        if (t < 1) { t = 1 - t; if (t * tearD[i] > d) d = t * tearD[i]; }
      }
      return d;
    }
    function qf(f) { return clamp((f - tailT) / spanT, 0, 1); }
    function taper(q) {
      var v = 0.54 + 0.46 * Math.pow(clamp(q, 0, 1), 0.62);
      if (q > 0.93) v *= 1 - 0.22 * ((q - 0.93) / 0.07);
      return v;
    }
    function outer(f) {
      var q = qf(f);
      return Math.min(R0 - 3, R - inset * Math.pow(1 - q, 1.4) - Weff * notchDepth(f));
    }
    function thick(f) { return Weff * taper(qf(f)); }
    var env = { aBase: aBase, s: s, arc: arc, R: R, outer: outer, thick: thick };
    var gap = 0.010 + 0.055 * smooth(0.40, 0.96, u);
    function c(v) { return function () { return v; }; }
    function band(q0, q1, loK, hiK, color, alpha) {
      var f0 = tailT + spanT * q0, f1 = tailT + spanT * q1;
      if (alpha <= 0.004 || f1 <= f0 + 0.0005) return;
      polarRibbon(ctx, env, f0, f1,
        function (f) { return loK(qf(f)); },
        function (f) { return hiK(qf(f)); }, color, alpha);
    }
    function bodySegs(breaks, mul) { return arcSplit(BODY0, 0.995, breaks, gap * (mul || 1) * 0.5); }

    centerSnap(ctx, fx);

    /* detached tail slivers in the peeled tail zone */
    (function () {
      var pe = smooth(0.26, 0.94, u), i, a, b, k;
      var list = [[0.010, 0.050], [0.058, 0.094], [0.102, 0.128]];
      var cols = [COL.deep, COL.body, COL.rim];
      for (i = 0; i < list.length; i++) {
        if (low && i > 1) break;
        a = list[i][0]; b = list[i][1]; k = i;
        band(a + 0.01 * pe, b + 0.01 * pe,
          function () { return 0.12 + k * 0.08 + 0.18 * pe; },
          function () { return 0.34 + k * 0.08 + 0.18 * pe; },
          cols[i], (0.82 - 0.12 * i) * life);
      }
    })();

    /* main veil strips, split into segments with widening gaps */
    var body = bodySegs([0.18, 0.42, 0.66, 0.86], 1), i, qa, qb, pc, cf, seg2;
    for (i = 0; i < body.length; i++) {
      qa = body[i][0]; qb = body[i][1]; pc = (qa + qb) * 0.5;
      cf = 1 - 0.45 * smooth(0.58, 0.96, u) * (1 - pc);
      /* soft violet under-veil */
      band(qa, qb, c(0.05), c(0.86), COL.deep, 0.74 * life * cf);
      /* ink main body */
      band(qa + 0.004, qb - 0.004, c(0.06), c(0.50), COL.ink, 0.96 * life * cf);
      /* black inner slit */
      band(qa + 0.008, qb - 0.008, c(0.16), c(0.38), COL.black, 0.95 * life * cf);
      /* crimson ribbon */
      band(qa + 0.01, qb - 0.01, c(0.42), c(0.60), COL.body, 0.90 * life * cf);
      /* tone hairline just inside the rim */
      if (!low) band(qa + 0.012, qb - 0.012, c(0.585), c(0.64), COL.tone, 0.55 * life * cf);
      /* violet outer soft edge */
      band(qa, qb, c(0.0), c(0.055), COL.violet, 0.52 * life * cf);
      /* magenta rim */
      band(qa, qb, c(0.0), c(0.032), COL.rim, 0.92 * life * cf);
      /* amber teeth slivers along the front third */
      if (!low && qb > 0.62) band(Math.max(qa, 0.62), qb, c(0.62), c(0.66), COL.accent, 0.55 * life * cf);
    }

    /* white-hot inner edge, head only (gated by sweep) */
    function whiteLo(q) { var am = smooth(0.50, 0.72, q); return 0.71 - 0.065 * am; }
    function whiteHi(q) { var am = smooth(0.50, 0.72, q); return 0.71 + 0.065 * am; }
    seg2 = bodySegs([0.42, 0.68, 0.86], 0.42);
    for (i = 0; i < seg2.length; i++) {
      band(Math.max(seg2[i][0], 0.50), seg2[i][1], whiteLo, whiteHi, COL.core, 0.94 * life);
    }
    /* amber sliver at the inner rim of the head */
    band(0.66, 0.99, c(0.785), c(0.83), COL.accent2, 0.80 * life);

    /* torn crack cuts running inward from each outer tear */
    (function () {
      var ti, f, q, a, ro, ri, fmid, a2;
      for (ti = 0; ti < tears.length; ti++) {
        f = tears[ti]; if (f < tailT || f > headT) continue;
        q = qf(f); a = aBase + s * arc * f;
        ro = outer(f); ri = ro - Weff * taper(q) * (0.52 + 0.26 * hash(aid + ti, 41));
        linePx(ctx, Math.cos(a) * ro, Math.sin(a) * ro, Math.cos(a) * ri, Math.sin(a) * ri, COL.black, 0.92 * life, 4);
        linePx(ctx, Math.cos(a + s * 0.010) * (ro - 4), Math.sin(a + s * 0.010) * (ro - 4),
          Math.cos(a + s * 0.010) * (ri + 6), Math.sin(a + s * 0.010) * (ri + 6), COL.tone, 0.55 * life, 2);
        fmid = f + s * 0.020; a2 = aBase + s * arc * fmid;
        linePx(ctx, Math.cos(a) * (ro - Weff * 0.18), Math.sin(a) * (ro - Weff * 0.18),
          Math.cos(a2) * (ro - Weff * 0.55), Math.sin(a2) * (ro - Weff * 0.55), COL.rim, 0.46 * life, 2);
      }
    })();

    /* pixel teeth along the outer edge */
    (function () {
      var n = Math.max(8, Math.min(120, Math.ceil(arc * spanT * R / 8)));
      var step = low ? 7 : 4, j, q, f, a, ro, sz, col;
      for (j = 2; j < n; j += step) {
        q = j / n; if (q < 0.14) continue; f = tailT + spanT * q;
        a = aBase + s * arc * f; ro = Math.min(R0 - 3, outer(f) + 2);
        sz = (j % 9 === 0) ? 4 : 2;
        col = j % 5 === 0 ? COL.accent2 : (j % 3 === 0 ? COL.accent : COL.rim);
        px(ctx, Math.cos(a) * ro, Math.sin(a) * ro, sz, col, (0.76 - 0.10 * (q < 0.3 ? 1 : 0)) * life);
      }
    })();

    /* speed lines along the tangent */
    (function () {
      var anchors = low ? [0.16, 0.56] : [0.10, 0.28, 0.46, 0.64, 0.80], j, q, f, a, ro, tx, ty, LL;
      for (j = 0; j < anchors.length; j++) {
        q = anchors[j]; f = tailT + spanT * q; a = aBase + s * arc * f;
        ro = Math.min(R0 - 5, outer(f) + 3); tx = -Math.sin(a) * s; ty = Math.cos(a) * s;
        LL = clamp((30 - 3 * j) * (R0 / 155), 14, 30) * (1 - 0.38 * u);
        linePx(ctx, Math.cos(a) * ro, Math.sin(a) * ro, Math.cos(a) * ro + tx * LL, Math.sin(a) * ro + ty * LL,
          j % 2 ? COL.accent2 : COL.rim, (0.68 - 0.06 * j) * (1 - smooth(0.78, 0.995, u)) * life, 2);
      }
    })();

    /* falling ash + amber sparks */
    drawAsh(ctx, fx, u, low, low ? 3 : 10, R * 0.72, 0, 0.30, life);
    for (i = 0; i < (low ? 1 : 3); i++) {
      var sa = aBase + s * arc * (tailT + spanT * (0.25 + 0.25 * i));
      var sr = R * (0.45 + 0.18 * i);
      var rise = 8 + 16 * smooth(0.25, 0.95, u) + 6 * hash(aid + i, 61);
      px(ctx, Math.cos(sa) * sr + 8 * (hash(aid + i, 67) - 0.5), Math.sin(sa) * sr - rise, 2,
        i === 0 ? COL.accent2 : COL.accent, 0.76 * (1 - smooth(0.84, 0.995, u)) * life);
    }

    /* head star + chips (first frame visible) */
    var ha = aBase + s * arc * headT;
    var hr = Math.max(10, Math.min(R0 - 4, outer(headT) - thick(headT) * 0.36));
    var hx = Math.cos(ha) * hr, hy = Math.sin(ha) * hr;
    var hk = 1 - smooth(0, 0.26, u), sLife = 1 - smooth(0.84, 0.998, u);
    var starR = Math.min(16, (low ? 5 : 7) + 4 * hk + R0 * 0.012);
    star4(ctx, hx, hy, starR * 0.75, ha, 0.50 * sLife * (0.5 + 0.5 * life), COL.accent);
    star4(ctx, hx, hy, starR, ha, (0.60 + 0.36 * hk) * sLife * (0.5 + 0.5 * life), COL.accent2);
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ca = ha + s * ((i - 1.5) * 0.07 + 0.05 * u);
      var cr = Math.min(R0 - 4, hr - 1 - (i === 0 ? 2 : 4 + i));
      px(ctx, Math.cos(ca) * cr, Math.sin(ca) * cr, i === 0 ? 4 : 2, i % 2 ? COL.rim : COL.accent2, 0.80 * sLife * life);
    }
    ctx.restore();
  }

  /* ================================================================
   * 3. RING ROUTES
   * ================================================================ */

  /* alter.black.ring — shattered dark burst: 2 torn arcs + radial cracks + black sun */
  function drawBurst(ctx, fx, u, low) {
    var R0 = num(fx.radius, 78); if (!(R0 > 10)) R0 = 78;
    var R = Math.max(8, Math.floor(R0 * 0.94 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.985, 1, u);
    var e = 0.36 + 0.64 * easeOut(u / 0.42);
    var life = (1 - 0.91 * smooth(0.56, 0.985, u)) * endFade;
    if (life <= 0.004) return;
    var rO = Math.max(8, R * e);
    var th = clamp(R0 * 0.14, 4, 12);
    var ang = angleOf(fx) + (0.4 + 0.9 * hash(aid, 3)) * s;
    centerSnap(ctx, fx);
    var z = function () { return 0; };
    var i, j, a, rA, rB, seg;

    /* main torn arc (3.2 rad) */
    var env1 = {
      aBase: ang, s: s, arc: 3.2, R: R,
      outer: function (f) { return Math.min(R0 - 3, rO * (1 + 0.03 * Math.sin(f * 7 + aid))); },
      thick: function (f) {
        var m = Math.pow(Math.sin(PI * clamp(f, 0.02, 0.98)), 0.55);
        return th * (0.22 + 0.78 * m) * (0.55 + 0.45 * f);
      }
    };
    seg = arcSplit(0, 1, [0.28, 0.56, 0.80], 0.018 + 0.048 * smooth(0.30, 0.95, u));
    for (i = 0; i < seg.length; i++) {
      polarRibbon(ctx, env1, seg[i][0], seg[i][1], z, function () { return 1; }, COL.deep, 0.86 * life);
      polarRibbon(ctx, env1, seg[i][0] + 0.004, seg[i][1] - 0.004, function () { return 0.30; }, function () { return 0.86; }, COL.ink, 0.95 * life);
      polarRibbon(ctx, env1, seg[i][0], seg[i][1], z, function () { return 0.06; }, COL.rim, 0.92 * life);
      polarRibbon(ctx, env1, seg[i][0] + 0.01, seg[i][1] - 0.01, function () { return 0.50; }, function () { return 0.64; }, COL.body, 0.70 * life);
    }
    seg = arcSplit(0.48, 0.97, [0.52], 0.020 + 0.03 * smooth(0.3, 0.95, u));
    for (i = 0; i < seg.length; i++) {
      polarRibbon(ctx, env1, seg[i][0], seg[i][1], function () { return 0.60; }, function () { return 0.70; }, COL.core, 0.94 * life);
      polarRibbon(ctx, env1, seg[i][0] + 0.03, seg[i][1] - 0.03, function () { return 0.72; }, function () { return 0.77; }, COL.accent2, 0.72 * life);
    }
    /* short secondary arc, different radius and angle */
    if (!low) {
      var env2 = {
        aBase: ang + s * 1.9, s: s, arc: 1.25, R: R,
        outer: function (f) { return Math.min(R0 - 3, rO * 0.64 * (1 + 0.05 * Math.sin(f * 5 + 1))); },
        thick: function (f) { return th * 0.60 * Math.pow(Math.sin(PI * clamp(f, 0.02, 0.98)), 0.6); }
      };
      seg = arcSplit(0.05, 0.92, [0.48], 0.03);
      for (i = 0; i < seg.length; i++) {
        polarRibbon(ctx, env2, seg[i][0], seg[i][1], z, function () { return 1; }, COL.deep, 0.80 * life);
        polarRibbon(ctx, env2, seg[i][0] + 0.02, seg[i][1] - 0.02, function () { return 0.20; }, function () { return 0.78; }, COL.ink, 0.90 * life);
        polarRibbon(ctx, env2, seg[i][0], seg[i][1], z, function () { return 0.10; }, COL.rim, 0.86 * life);
      }
      polarRibbon(ctx, env2, 0.20, 0.80, function () { return 0.44; }, function () { return 0.56; }, COL.core, 0.80 * life);
    }

    /* jagged radial cracks (4 / 2): ink under-stroke + tone centre */
    var nc = low ? 2 : 4;
    for (j = 0; j < nc; j++) {
      a = ang + 0.6 + (j + 0.45) * TAU / (nc + 1) + 0.14 * hash(aid + j, 11);
      rA = rO * (0.42 + 0.10 * hash(aid + j, 13));
      rB = Math.min(R0 - 3, rO * (0.95 + 0.12 * hash(aid + j, 17)));
      var kink = (hash(aid + j, 19) - 0.5) * 0.14;
      var rm = (rA + rB) * 0.5;
      var p0 = [Math.cos(a) * rA, Math.sin(a) * rA];
      var p1 = [Math.cos(a + kink) * rm, Math.sin(a + kink) * rm];
      var p2 = [Math.cos(a) * rB, Math.sin(a) * rB];
      linePx(ctx, p0[0], p0[1], p1[0], p1[1], COL.ink, 0.92 * life, 4);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], COL.ink, 0.92 * life, 4);
      linePx(ctx, p0[0], p0[1], p1[0], p1[1], j % 2 ? COL.rim : COL.tone, 0.80 * life, 2);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], j % 2 ? COL.rim : COL.tone, 0.80 * life, 2);
    }

    /* black sun core: jagged star-polygon + white-hot centre */
    var cr = Math.min(28, Math.max(4, R0 * 0.20 * (0.55 + 0.45 * e)));
    (function () {
      var pts = [], k, an, rad, nn = low ? 8 : 12;
      for (k = 0; k < nn; k++) {
        an = 0.2 * s * u + (k / nn) * TAU;
        rad = cr * (k % 2 === 0 ? 1.0 : 0.58);
        pts.push([Math.cos(an) * rad, Math.sin(an) * rad]);
      }
      fillPoly(ctx, pts, COL.ink, 0.95 * life);
    })();
    var hk = 1 - smooth(0, 0.26, u), sLife = 1 - smooth(0.82, 0.998, u);
    star4(ctx, 0, 0, Math.min(16, (low ? 6 : 8) + 5 * hk + R0 * 0.03), 0.3, (0.66 + 0.34 * hk) * sLife * life, COL.accent2);

    /* ash + amber sparks */
    drawAsh(ctx, fx, u, low, low ? 3 : 8, Math.min(R0 * 0.62, 110), 0, 0.26, life);
    for (i = 0; i < (low ? 1 : 3); i++) {
      a = s * (i / 3) * TAU + 0.5;
      px(ctx, Math.cos(a) * (rO + 4 + 5 * u), Math.sin(a) * (rO + 4 + 5 * u), 2,
        i % 2 ? COL.accent : COL.accent2, 0.80 * (1 - smooth(0.80, 0.995, u)) * life);
    }
    ctx.restore();
  }

  /* alter.black.circleMark — 2s black-sun status mark, 12Hz stepped (corona arcs + eclipse petals) */
  function drawMark(ctx, fx, u, low) {
    var R0 = num(fx.radius, 65); if (!(R0 > 8)) R0 = 65;
    var R = Math.max(8, Math.floor(R0 * 0.90 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.94, 1, u);
    if (endFade <= 0.004) return;
    var step = Math.floor(clamp(u, 0, 0.9999) * 24);   /* 2s x 12Hz */
    var rot = s * (step % 48) * (TAU / 48) * 0.35;
    var flick = low ? 0.76 : (0.82 + 0.14 * hash(aid + step, 5));
    var baseA = (low ? 0.62 : 0.80) * flick * endFade;
    centerSnap(ctx, fx);
    var z = function () { return 0; };
    var i, j;

    /* torn corona: 3 broken arcs at different spans */
    var specs = [[0.0, 1.35], [1.95, 1.10], [3.55, 0.90]];
    for (j = 0; j < specs.length; j++) {
      if (low && j > 0) break;
      var st = rot + specs[j][0] * s;
      var env = (function (st, j) {
        return {
          aBase: st, s: s, arc: specs[j][1], R: R,
          outer: function (f) { return Math.min(R0 - 3, R * 0.88 * (1 + 0.04 * Math.sin(f * 5 + j + step))); },
          thick: function (f) {
            return (9 + 3 * j) * Math.pow(Math.sin(PI * clamp(f, 0.04, 0.96)), 0.55);
          }
        };
      })(st, j);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 1; }, COL.deep, 0.74 * baseA);
      polarRibbon(ctx, env, 0.04, 0.96, function () { return 0.15; }, function () { return 0.86; }, COL.ink, 0.92 * baseA);
      polarRibbon(ctx, env, 0.06, 0.94, function () { return 0.22; }, function () { return 0.60; }, COL.violet, 0.55 * baseA);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 0.10; }, COL.rim, 0.88 * baseA);
      polarRibbon(ctx, env, 0.05, 0.95, function () { return 0.70; }, function () { return 0.80; }, COL.tone, 0.60 * baseA);
      if (j === 0) polarRibbon(ctx, env, 0.52, 0.92, function () { return 0.36; }, function () { return 0.48; }, COL.core, 0.86 * baseA);
    }

    /* eclipse petals: 5 curved black tongues spiralling out */
    var petals = low ? 3 : 5;
    for (j = 0; j < petals; j++) {
      var pa = rot + j * TAU / petals + 0.22;
      var env2 = (function (pa, j) {
        return {
          aBase: pa, s: s, arc: 0.62, R: R,
          outer: function (f) { return R * (0.36 + 0.38 * f + 0.02 * j); },
          thick: function (f) { return R * (0.12 + 0.03 * (j % 2)) * Math.pow(Math.sin(PI * clamp(f, 0.05, 0.95)), 0.65); }
        };
      })(pa, j);
      polarRibbon(ctx, env2, 0.05, 0.94, function () { return 0.10; }, function () { return 0.94; }, COL.deep, 0.82 * baseA);
      polarRibbon(ctx, env2, 0.06, 0.92, function () { return 0.18; }, function () { return 0.78; }, COL.ink, 0.90 * baseA);
      polarRibbon(ctx, env2, 0.08, 0.90, function () { return 0.20; }, function () { return 0.34; }, COL.violet, 0.60 * baseA);
      polarRibbon(ctx, env2, 0.08, 0.90, z, function () { return 0.10; }, COL.rim, 0.74 * baseA);
      if (j === 0) polarRibbon(ctx, env2, 0.55, 0.90, function () { return 0.42; }, function () { return 0.52; }, COL.core, 0.82 * baseA);
      if (j === 2) polarRibbon(ctx, env2, 0.40, 0.80, function () { return 0.80; }, function () { return 0.90; }, COL.accent2, 0.60 * baseA);
    }

    /* centre black sun */
    var cr = Math.min(18, Math.max(3, R * 0.24 * (0.9 + 0.1 * flick)));
    (function () {
      var pts = [], k, an, rad, nn = low ? 8 : 10;
      for (k = 0; k < nn; k++) {
        an = rot + (k / nn) * TAU;
        rad = cr * (k % 2 === 0 ? 1.0 : 0.60);
        pts.push([Math.cos(an) * rad, Math.sin(an) * rad]);
      }
      fillPoly(ctx, pts, COL.black, 0.94 * baseA);
    })();
    star4(ctx, 0, 0, Math.min(11, 5 + R * 0.055 + 2 * flick), rot, 0.90 * baseA, COL.accent2);

    /* 12Hz stepped tick points + sparse ash */
    for (j = 0; j < (low ? 4 : 8); j++) {
      var a = rot + (j / (low ? 4 : 8)) * TAU;
      var rr = Math.min(R0 - 2, R * 0.88 + 3 + (j % 3 === 0 ? 2 : 0));
      px(ctx, Math.cos(a) * rr, Math.sin(a) * rr, j % 2 === 0 ? 2 : 4, j % 3 === 0 ? COL.accent2 : COL.rim,
        (0.50 + 0.34 * hash(aid + step + j, 9)) * endFade);
    }
    drawAsh(ctx, fx, u, low, low ? 1 : 3, R * 0.7, 0, 0.15, endFade);
    ctx.restore();
  }

  /* alter.court.area — 4s thorn-court ground mark (r130): broken thorn arcs + rune ticks + black sun */
  function drawCourt(ctx, fx, u, low) {
    var R0 = num(fx.radius, 130); if (!(R0 > 12)) R0 = 130;
    var R = Math.max(10, Math.floor(R0 * 0.94 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.50 * smooth(0.90, 0.995, u)) * endFade;
    if (life <= 0.004) return;
    var step = Math.floor(clamp(u, 0, 0.9999) * 96);   /* 4s x 24Hz slow rotation */
    var rot = s * (step % 96) * (TAU / 96) * 0.25;
    var pulse = 0.86 + 0.14 * hash(aid + Math.floor(step / 2), 7);
    centerSnap(ctx, fx);
    var z = function () { return 0; };
    var i, j;

    /* 4 thorn arcs around R*0.86 with sharp gaps */
    var arcs = [[0.00, 1.10], [1.42, 0.95], [2.62, 1.20], [4.08, 0.95]];
    for (j = 0; j < arcs.length; j++) {
      if (low && j > 1) break;
      var a0 = rot + arcs[j][0];
      var env = (function (a0, j) {
        return {
          aBase: a0, s: s, arc: arcs[j][1], R: R,
          outer: function (f) { return Math.min(R0 - 3, R * 0.87 * (1 + 0.025 * Math.sin(f * 7 + j + step))); },
          thick: function (f) { return R * 0.070 * Math.pow(Math.sin(PI * clamp(f, 0.03, 0.97)), 0.5) * (0.9 + 0.1 * pulse); }
        };
      })(a0, j);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 1; }, COL.deep, 0.56 * life);
      polarRibbon(ctx, env, 0.04, 0.96, function () { return 0.12; }, function () { return 0.82; }, COL.ink, 0.86 * life * pulse);
      polarRibbon(ctx, env, 0.02, 0.98, z, function () { return 0.09; }, COL.rim, 0.62 * life);
      if (!low) polarRibbon(ctx, env, 0.08, 0.92, function () { return 0.58; }, function () { return 0.72; }, COL.tone, 0.42 * life);
    }
    /* thorns: short 2px spikes outward along the arc */
    for (j = 0; j < (low ? 4 : 10); j++) {
      var f = (j + 0.5) / 10, a = rot + s * (0.2 + f * 5.2);
      var r0 = R0 * 0.87, r1 = Math.min(R0 - 2, r0 + 6 + 4 * (j % 2));
      linePx(ctx, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1,
        j % 3 === 0 ? COL.accent2 : COL.rim, (0.60 + 0.15 * hash(aid + j, 13)) * life * pulse, 2);
    }
    /* inner rune ticks: 6 small brand diamonds at R*0.55 */
    var ticks = low ? 3 : 6;
    for (j = 0; j < ticks; j++) {
      var ta = rot + 0.35 + (j / 6) * TAU + 0.18 * hash(aid + j, 21);
      var tr = R * (0.52 + 0.06 * hash(aid + j, 23));
      var tx = Math.cos(ta) * tr, ty = Math.sin(ta) * tr;
      var sz = 3 + (j % 2) * 1.5;
      fillPoly(ctx, [[tx + Math.cos(ta) * sz * 1.6, ty + Math.sin(ta) * sz * 1.6], [tx - Math.sin(ta) * sz, ty + Math.cos(ta) * sz],
        [tx - Math.cos(ta) * sz * 1.6, ty - Math.sin(ta) * sz * 1.6], [tx + Math.sin(ta) * sz, ty - Math.cos(ta) * sz]],
        j % 2 ? COL.tone : COL.accent, 0.72 * life * pulse);
    }
    /* centre: jagged black sun + white-hot spark */
    var cr = Math.min(18, Math.max(4, R * 0.15));
    (function () {
      var pts = [], k, an, rad, nn = low ? 8 : 10;
      for (k = 0; k < nn; k++) {
        an = rot * 0.5 + (k / nn) * TAU;
        rad = cr * (k % 2 === 0 ? 1.0 : 0.58);
        pts.push([Math.cos(an) * rad, Math.sin(an) * rad]);
      }
      fillPoly(ctx, pts, COL.black, 0.86 * life);
      star4(ctx, 0, 0, Math.min(10, 4.5 + R * 0.035 + 1.5 * pulse), rot, 0.84 * life * pulse, COL.accent2);
    })();
    /* slow ash motes */
    for (j = 0; j < (low ? 2 : 6); j++) {
      var ma = rot * 0.5 + j * 1.13 + 0.3 * hash(aid + j, 31);
      var mr = R * (0.30 + 0.50 * hash(aid + j, 37)) + 4 * u;
      px(ctx, Math.cos(ma) * mr, Math.sin(ma) * mr, j % 3 === 0 ? 4 : 2, j % 2 ? COL.ash : COL.rim,
        (0.48 + 0.24 * hash(aid + j, 41)) * life);
    }
    ctx.restore();
  }

  /* ================================================================
   * 4. Registrations
   * ================================================================ */
  AFX.register({
    id: 'alter.black.fan', ownerDef: 'alter', kinds: ['black'], shapes: ['fan'],
    match: {}, tier: 'basic', priority: 150,
    replaceStock: true, suppressGlow: true, suppressSwing: true,
    draw: function (ctx, fx, u, low) { drawFan(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.beamNp', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMin: 180 }, tier: 'np', priority: 150,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawTearLine(ctx, fx, u, low, 'np'); return true; }
  });
  AFX.register({
    id: 'alter.black.lineWide', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMin: 60, widthMax: 179.9 }, tier: 'skill', priority: 130,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawTearLine(ctx, fx, u, low, 'wide'); return true; }
  });
  AFX.register({
    id: 'alter.black.lineThin', ownerDef: 'alter', kinds: ['black'], shapes: ['line'],
    match: { widthMax: 59.9 }, tier: 'skill', priority: 120,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawTearLine(ctx, fx, u, low, 'thin'); return true; }
  });
  AFX.register({
    id: 'alter.black.ring', ownerDef: 'alter', kinds: ['black'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawBurst(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.black.circleMark', ownerDef: 'alter', kinds: ['black'], shapes: ['circle'],
    match: {}, tier: 'status', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawMark(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'alter.court.area', ownerDef: 'alter', kinds: ['court'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 140,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawCourt(ctx, fx, u, low); return true; }
  });

  root.AllFXHeroesAlter = {
    palette: COL, routes: 7,
    params: { line: LC, fan: { wMax: 0.265, inset: 0.10, body0: 0.13, gap: [0.010, 0.055] } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
