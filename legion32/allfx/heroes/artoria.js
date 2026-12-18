/* V32 AllFX hero module — artoria (蓝 Saber) — R2 render-only rework.
 * Contract: registers on global AllFX at load. Pure visual: reads fx only, never writes state/fx,
 * no Math.random / Date / performance.now, no DOM/network, ctx save/restore paired.
 * Route set:
 *   artoria.light.fan130  -> direct window.SaberDSH.draw(ctx, fx, u, low) (approved A3, untouched)
 *   artoria.light.beamNp  -> Excalibur-class NP beam: braided streams, breaks, runes, hatch, white-hot head
 *   artoria.light.lineWide / lineThin -> light cut, residual path (w29 long life), thin rays
 *   artoria.light.ring    -> asymmetric impact arc burst (not concentric rings)
 *   artoria.wind.fan / wind.line / wind.ring -> wind-king braided blades / cyclone arms / wind hold
 *   artoria.wish.area     -> small wish star marker (r27, 5s)
 *   artoria.light.fanTau is intentionally NOT registered (handed back to stock, see report).
 * Layers stay inside the real geometry: radius <= floor(0.955R/2)*2 for fans, beams inside fx.width,
 * rings inside fx.radius. Only dust/star tips exceed by a few px.
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX) throw new Error('AllFX core must load before artoria.js');
  var PI = Math.PI, TAU = PI * 2, G = 2;

  /* Palette exactly matches drafts/allfx-routes.json artoria. */
  var COL = {
    deep: '#142d8a', royal: '#3866e2', azure: '#5d95f6', ice: '#b0ebfb',
    iceWhite: '#eafbfe', core: '#ffffff', halo: '#c5eefc', gold: '#f8d075',
    goldHi: '#fcf0bf', ink: '#0d1f50', windDeep: '#12466b', windBody: '#2077a3',
    windTone: '#5fc0de', windRim: '#cdf5fc'
  };
  var LIGHT = {
    deep: COL.deep, ink: COL.ink, body: COL.royal, body2: COL.azure, edge: COL.ice,
    edgeHi: COL.iceWhite, halo: COL.halo, core: COL.core, accent: COL.gold, accentHi: COL.goldHi
  };
  var WIND = {
    deep: COL.windDeep, ink: '#0c2c44', body: COL.windBody, body2: COL.windTone,
    edge: COL.windTone, edgeHi: COL.windRim, halo: COL.ice, core: COL.core,
    accent: COL.gold, accentHi: COL.goldHi
  };

  /* ---------- deterministic helpers ---------- */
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
      px(ctx, qx, qy, 2, tint || COL.iceWhite, alpha * 0.9);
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
  /* Split [f0,f1] at normalized break positions; halfHole is in the same units as f. */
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
  /* Polar ribbon: env = {aBase, s, arc, R, outer(f), thick(f)}; lo/hi are fractions of thick(f). */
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

  /* ================================================================
   * 1. LIGHT / WIND LINE ENGINE (cuts, NP beam, residual ray)
   *    head-heavy multi-stream ribbon with breaks, diagonal hatch,
   *    rune glyphs, torn tail pieces, white-hot spearhead and star.
   * ================================================================ */
  var LC = {
    np:   { head0: 0.46, headEnd: 0.22, tailMax: 0.56, fadeStart: 0.64, fadeK: 0.88,
            holeBase: 0.008, holeGrow: 0.066, glyphs: 6, hatch: 20, chips: 22, streaks: 6, peel: 5, starK: 0.095, spikes: 8, teeth: 16 },
    wide: { head0: 0.55, headEnd: 0.20, tailMax: 0.58, fadeStart: 0.66, fadeK: 0.88,
            holeBase: 0.007, holeGrow: 0.060, glyphs: 3, hatch: 10, chips: 12, streaks: 4, peel: 3, starK: 0.11, spikes: 5, teeth: 8 },
    thin: { head0: 0.58, headEnd: 0.18, tailMax: 0.56, fadeStart: 0.70, fadeK: 0.86,
            holeBase: 0.006, holeGrow: 0.050, glyphs: 1, hatch: 4, chips: 6, streaks: 2, peel: 2, starK: 0.12, spikes: 3, teeth: 0 }
  };

  function drawSaberLine(ctx, fx, u, low, mode, pal, braid) {
    var fr = lineFrame(fx), L = fr.L;
    var defW = mode === 'np' ? 231 : (mode === 'wide' ? 115 : 29);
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
      /* Thin frayed tail -> full belly around p=.56 -> drawn-in point at the head. */
      var grow = smooth(0.00, 0.56, p);
      var tip = smooth(0.60, 1.00, p);
      return (0.16 + 0.84 * grow) * (1 - 0.70 * tip);
    }
    function braidOff(p, ph) {
      if (!braid) return Math.sin(p * 5.4 + ph) * H * 0.050 * (0.30 + 0.70 * p);
      return Math.sin(p * 6.6 - u * 9.0 + ph) * H * 0.170 * (0.25 + 0.75 * p);
    }
    /* Flanking sheaths flare apart at the shredded tail and curve in to the head.
       flare k keeps braided wind strands inside the real fx.width. */
    var flareK = braid ? 0.80 : 1.0;
    function flank(p, side, ph) {
      return side * flareK * (0.56 - 0.46 * smooth(0.02, 0.96, p) +
        0.075 * Math.sin(p * 5.4 + ph) * (1 - 0.30 * p));
    }
    var fullGap = cfg.holeBase + cfg.holeGrow * smooth(0.36, 0.96, u);
    function segsOf(qa, qb, breaks, mul) {
      return arcSplit(qa, qb, breaks, spanT * fullGap * (mul || 1) * 0.5);
    }
    function ribbonPiece(qa, qb, halfK, centerK, ph, color, alpha, gn, seed, ampFn) {
      if (alpha <= 0.004 || qb <= qa + 0.0015) return;
      var n = Math.max(2, Math.min(84, Math.ceil((qb - qa) * L / 6)));
      var up = [], dn = [], i, q, p, d, off, half, o, x, y, amp;
      /* Every segment owns a bevel: narrow, slightly asymmetric tapers at
         both ends turn flat strip caps into cut shards / feather tips. */
      var tL = 0.10 + 0.10 * hash(seed, 71), tR = 0.10 + 0.12 * hash(seed, 73);
      for (i = 0; i <= n; i++) {
        q = qa + (qb - qa) * i / n; p = q2p(q); d = q * L;
        var lt = i / n;
        var cap = 0.10 + 0.90 * smooth(0, tL, lt) * (1 - smooth(1 - tR, 1, lt));
        off = H * cAt(centerK, p) + braidOff(p, ph);
        amp = ampFn ? ampFn(p) : 1;
        half = Math.max(0.8, H * halfK * shapeAt(p) * (1 + 0.08 * Math.sin(p * 10.7 + ph * 1.9)) * amp * cap);
        x = fr.ux * d + fr.nx * off; y = fr.uy * d + fr.ny * off;
        o = gn ? (hash(seed + i, 13) - 0.5) * 3.0 : 0;
        up.push([snap(x + fr.nx * (half + o)), snap(y + fr.ny * (half + o))]);
        o = gn ? (hash(seed + i, 17) - 0.5) * 3.0 : 0;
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
    function drawRune(d, off, size, kind, color, alpha) {
      var cx = fr.ux * d + fr.nx * off, cy = fr.uy * d + fr.ny * off;
      var ax = fr.ux, ay = fr.uy, bx = fr.nx, by = fr.ny;
      function Q(pu, pv) { return [cx + ax * pu + bx * pv, cy + ay * pu + by * pv]; }
      var p1, p2, p3, p4, i;
      if (kind === 0) {
        p1 = Q(size, 0); p2 = Q(0, size * 0.55); p3 = Q(-size, 0); p4 = Q(0, -size * 0.55);
        linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
        linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
        linePx(ctx, p3[0], p3[1], p4[0], p4[1], color, alpha, 2);
        linePx(ctx, p4[0], p4[1], p1[0], p1[1], color, alpha, 2);
      } else if (kind === 1) {
        for (i = 0; i < 2; i++) {
          p1 = Q(-size * 0.6 + i * size * 0.7, -size * 0.55);
          p2 = Q(-size * 0.1 + i * size * 0.7, 0);
          p3 = Q(-size * 0.6 + i * size * 0.7, size * 0.55);
          linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
          linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
        }
      } else {
        p1 = Q(0, -size); p2 = Q(0, size);
        linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
        p1 = Q(-size * 0.5, -size * 0.35); p2 = Q(size * 0.5, -size * 0.35);
        linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
        p1 = Q(-size * 0.42, size * 0.4); p2 = Q(size * 0.42, size * 0.42);
        linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      }
    }

    /* ---- tail peel: severed slivers flanking the fractured tail ---- */
    (function () {
      var n = low ? Math.min(2, cfg.peel) : cfg.peel;
      var pe = smooth(0.22, 0.92, u), i, side, pa, pb, col;
      for (i = 0; i < n; i++) {
        side = (i % 2) ? 1 : -1;
        pa = 0.010 + 0.064 * i; pb = pa + 0.048 - 0.006 * (i % 2);
        if (pb > 0.36) pb = 0.36;
        col = [pal.edge, pal.body2, pal.accent, pal.edgeHi, pal.body][i % 5];
        ribbonPiece(qOf(pa), qOf(pb), 0.070 + 0.025 * (i % 2),
          function (p) { return flank(p, side, i * 1.3) + side * 0.24 * pe * smooth(0.04, 0.90, p); },
          i * 1.3, col, 0.78 * life * (1 - 0.30 * pe), 0, 0,
          function (p) { return 1 - 0.45 * smooth(0.15, 0.7, p); });
      }
    })();

    /* ---- body strands ---- */
    var strands;
    if (mode === 'thin') {
      strands = [
        { k: 0.52, c: 0.00, ph: 0.0, col: pal.deep, a: 0.78, br: [0.48, 0.78], t0: 0.00, t1: 0.03, gn: 1 },
        { k: 0.32, c: 0.00, ph: 1.1, col: pal.body, a: 0.90, br: [0.30, 0.62], t0: 0.02, t1: 0.06, gn: 0 },
        { k: 0.16, c: 0.05, ph: 2.5, col: pal.body2, a: 0.86, br: [0.55], t0: 0.08, t1: 0.10, gn: 0 }
      ];
    } else {
      strands = [
        { k: 0.26, c: function (p) { return flank(p, -1, 0.2); }, ph: 0.2, col: pal.deep, a: 0.60, br: [0.16, 0.42, 0.68, 0.88], t0: 0.00, t1: 0.035, gn: 1 },
        { k: 0.26, c: function (p) { return flank(p, 1, 2.3); }, ph: 2.3, col: pal.deep, a: 0.60, br: [0.10, 0.36, 0.63, 0.85], t0: 0.02, t1: 0.00, gn: 1 },
        { k: 0.125, c: 0.00, ph: 4.1, col: pal.ink, a: 0.68, br: [0.26, 0.54, 0.78], t0: 0.02, t1: 0.00, gn: 0 },
        { k: 0.125, c: function (p) { return flank(p, -1, 0.2); }, ph: 1.2, col: pal.body, a: 0.86, br: [0.24, 0.50, 0.74], t0: 0.03, t1: 0.06, gn: 0 },
        { k: 0.120, c: function (p) { return flank(p, 1, 2.3); }, ph: 3.0, col: pal.body, a: 0.86, br: [0.16, 0.43, 0.70], t0: 0.05, t1: 0.04, gn: 0 },
        { k: 0.060, c: 0.00, ph: 5.0, col: pal.body2, a: 0.80, br: [0.38, 0.64], t0: 0.08, t1: 0.12, gn: 0 },
        { k: 0.045, c: function (p) { return flank(p, -1, 0.2); }, ph: 2.8, col: pal.body2, a: 0.76, br: [0.30, 0.60], t0: 0.06, t1: 0.12, gn: 0 },
        { k: 0.042, c: function (p) { return flank(p, 1, 2.3); }, ph: 0.8, col: pal.edge, a: 0.70, br: [0.21, 0.47, 0.73], t0: 0.09, t1: 0.14, gn: 0 },
        { k: 0.028, c: 0.00, ph: 4.8, col: pal.edgeHi, a: 0.62, br: [0.40, 0.70], t0: 0.14, t1: 0.18, gn: 0 }
      ];
    }
    var si, k, S, sa, sb, segs, qa, qb, pc, cf;
    for (si = 0; si < strands.length; si++) {
      if (low && si > 5) continue;
      S = strands[si];
      sa = tailT + spanT * S.t0; sb = headT - spanT * S.t1;
      segs = segsOf(sa, sb, S.br, 1);
      for (k = 0; k < segs.length; k++) {
        qa = segs[k][0]; qb = segs[k][1];
        if (qb <= qa + 0.002) continue;
        pc = ((qa + qb) * 0.5 - tailT) / spanT;
        cf = 1 - 0.45 * smooth(0.58, 0.96, u) * (1 - pc);
        ribbonPiece(qa, qb, S.k, S.c, S.ph, S.col, S.a * life * cf, S.gn, aid + si * 37);
      }
    }

    /* ---- ice rims on the silhouettes (broken, 2px) ---- */
    rimLine(0.25, function (p) { return flank(p, -1, 0.2); }, 0.2, pal.edge, 0.64 * life, 0.012,
      [0.08, 0.18, 0.29, 0.41, 0.52, 0.63, 0.75, 0.86]);
    rimLine(0.25, function (p) { return flank(p, 1, 2.3); }, 2.3, pal.edge, 0.64 * life, 0.012,
      [0.06, 0.15, 0.27, 0.38, 0.50, 0.61, 0.73, 0.84]);
    if (!low) rimLine(0.120, 0.0, 4.1, pal.edgeHi, 0.40 * life, 0.012, [0.22, 0.36, 0.50, 0.64, 0.78]);

    /* ---- diagonal hatch inside the body ---- */
    (function () {
      var n = low ? 0 : cfg.hatch, i, p, q, d, off, len, slope, o2, pt0, pt1, col, al;
      for (i = 0; i < n; i++) {
        p = 0.08 + 0.80 * hash(aid + i, 311);
        q = qOf(p); d = q * L;
        off = (hash(aid + i, 313) - 0.5) * H * 1.18;
        len = clamp(H * (0.10 + 0.12 * hash(aid + i, 317)), 3, 16);
        slope = (hash(aid + i, 319) - 0.5) * H * 0.18;
        o2 = clamp(off + slope, -H * 0.88, H * 0.88);
        pt0 = P(d, off); pt1 = P(Math.min(L, d + len), o2);
        col = i % 6 === 0 ? pal.accentHi : (i % 3 === 0 ? pal.edgeHi : pal.edge);
        al = (0.46 + 0.28 * hash(aid + i, 323)) * life;
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], col, al, 2);
      }
    })();

    /* ---- serrated teeth along the outer edges ---- */
    (function () {
      var n = low ? 2 : cfg.teeth, i, p, q, d, side, off, tl, o2, pt0, pt1, fp, cc;
      for (i = 0; i < n; i++) {
        p = 0.18 + 0.70 * hash(aid + i, 331);
        q = qOf(p); d = q * L; side = (i % 2) ? 1 : -1;
        fp = q2p(q);
        cc = flank(fp, side, side > 0 ? 2.3 : 0.2);
        /* anchored on the curved sheath edge, so side spines ride the silhouette
           instead of sticking out of an old straight bar */
        off = clamp(H * (cc + side * (0.26 * shapeAt(fp) + 0.025 + 0.045 * hash(aid + i, 337))), -H * 0.96, H * 0.96);
        tl = clamp(H * 0.10, 3, 10) * (0.6 + 0.8 * hash(aid + i, 349));
        o2 = clamp(off + side * tl * 0.55, -H * 0.97, H * 0.97);
        pt0 = P(d, off); pt1 = P(Math.max(0, d - tl), o2);
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], i % 3 === 0 ? pal.accentHi : pal.edge,
          (0.55 + 0.2 * hash(aid + i, 353)) * life, 2);
      }
    })();

    /* ---- rune glyphs ---- */
    (function () {
      var n = low ? Math.min(2, cfg.glyphs) : cfg.glyphs, i, p, d, off, sz, col;
      for (i = 0; i < n; i++) {
        p = 0.14 + 0.72 * (i + 0.5) / n;
        d = qOf(p) * L;
        off = ((i % 2) ? 1 : -1) * H * (0.40 + 0.08 * hash(aid + i, 809));
        sz = clamp(H * 0.085, 3, 11);
        col = i % 3 === 0 ? pal.accentHi : pal.edgeHi;
        drawRune(d, off, sz, i % 3, col, 0.80 * life);
      }
    })();

    /* ---- white-hot core: only the forward section, thinning into the tail ---- */
    (function () {
      var cs = 0.38, csegs, i, ampFn;
      csegs = segsOf(qOf(cs), headT, [0.72], 0.5);
      ampFn = function (p) { return smooth(cs, 0.68, p); };
      for (i = 0; i < csegs.length; i++) {
        ribbonPiece(csegs[i][0], csegs[i][1], 0.105, 0, 0, pal.halo, 0.50 * life, 0, 0, ampFn);
        ribbonPiece(csegs[i][0], csegs[i][1], 0.050, 0, 0, pal.core, 0.97 * life, 0, 0, ampFn);
      }
      /* 2px white-hot filament ties the core shards together; one slim poly
         instead of per-dot fillRect calls keeps the hot path cheap. */
      var qa0 = qOf(cs + 0.03), qb0 = headT - spanT * 0.006, q, p;
      var n = Math.max(2, Math.min(72, Math.ceil((qb0 - qa0) * L / 4)));
      var fup = [], fdn = [], foff, fw, fx0, fy0, flt;
      for (i = 0; i <= n; i++) {
        q = qa0 + (qb0 - qa0) * i / n; p = q2p(q); flt = i / n;
        foff = Math.sin(p * PI) * H * 0.012;
        fw = Math.max(0.8, 1.2 * Math.pow(Math.sin(Math.PI * flt), 0.45));
        fx0 = fr.ux * q * L + fr.nx * foff; fy0 = fr.uy * q * L + fr.ny * foff;
        fup.push([snap(fx0 + fr.nx * fw), snap(fy0 + fr.ny * fw)]);
        fdn.push([snap(fx0 - fr.nx * fw), snap(fy0 - fr.ny * fw)]);
      }
      fillPoly(ctx, fup.concat(fdn.reverse()), pal.core, 0.86 * life);
    })();

    /* ---- head: white-hot spear + star + fanned spikes ---- */
    var dTip = headT * L;
    (function () {
      var hb = Math.max(2, Math.min(H * 0.34, 18));
      var dBase = Math.max(0, dTip - Math.min(L * 0.07, 10 + H * 0.55));
      /* Feathered kite: the rear tip grows out of the body, widest shoulders
         sit forward, then the head closes to a single point (no blunt base). */
      function spear(d0, d1, hw) {
        var a = d0 + (d1 - d0) * 0.13, b = d0 + (d1 - d0) * 0.48;
        return [P(d0, 0), P(a, hw * 0.74), P(b, hw * 0.48), P(d1, 0), P(b, -hw * 0.48), P(a, -hw * 0.74)];
      }
      fillPoly(ctx, spear(dBase - Math.min(L * 0.025, 4 + H * 0.14), dTip, hb), pal.halo, 0.80 * life);
      var hb2 = hb * 0.46;
      fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.08, dTip, hb2), pal.core, 0.96 * life);
    })();
    var hx = fr.ux * dTip, hy = fr.uy * dTip;
    var hk = 1 - smooth(0, 0.22, u), sLife = 1 - smooth(0.84, 0.998, u);
    var starR = clamp(H * cfg.starK, 4.5, 15) + 4 * hk;
    star4(ctx, hx, hy, starR * 0.85, fr.ang, (0.55 + 0.45 * hk) * sLife * 0.6, pal.edge);
    star4(ctx, hx, hy, starR, fr.ang, (0.66 + 0.34 * hk) * sLife, pal.edgeHi);
    (function () {
      var n = low ? Math.min(3, cfg.spikes) : cfg.spikes, i, fa, sl;
      for (i = 0; i < n; i++) {
        fa = fr.ang + (i - (n - 1) / 2) * 0.16 + 0.05 * Math.sin(i * 2.3 + aid);
        sl = clamp(H * (0.16 + 0.26 * hash(aid + i, 711)), 7, 34) * (1 - 0.25 * u);
        linePx(ctx, hx + Math.cos(fa) * 3, hy + Math.sin(fa) * 3, hx + Math.cos(fa) * sl, hy + Math.sin(fa) * sl,
          i % 3 === 1 ? pal.accentHi : (i % 2 ? pal.core : pal.edgeHi), 0.82 * sLife * (0.5 + 0.5 * life), 2);
      }
    })();

    /* ---- speed streaks trailing from the head ---- */
    (function () {
      var n = low ? 1 : cfg.streaks, i, p, q, d, side, off, len, o2, pt0, pt1;
      for (i = 0; i < n; i++) {
        p = 0.06 + 0.84 * hash(aid + i, 431);
        p = clamp(p - 0.12 * smooth(0.1, 0.9, u), 0.02, 0.93);
        q = qOf(p); d = q * L; side = (i % 2) ? 1 : -1;
        off = side * H * (0.56 + 0.24 * hash(aid + i, 433));
        len = clamp(H * (0.22 + 0.30 * hash(aid + i, 439)), 8, 34) * (1 - 0.35 * u);
        o2 = clamp(off - side * H * 0.12, -H * 0.94, H * 0.94);
        pt0 = P(d, off); pt1 = P(Math.max(0, d - len), o2);
        linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], i % 3 === 0 ? pal.accentHi : pal.edgeHi,
          (0.62 - 0.05 * i) * (1 - smooth(0.75, 0.995, u)) * life, 2);
      }
    })();

    /* ---- dust chips ---- */
    (function () {
      var n = low ? 3 : cfg.chips, i, h1, h2, h3, pp, qq, dd, oo, pt, sz, ca;
      var cols = [pal.accent, pal.core, pal.edge, pal.edgeHi, pal.accentHi, pal.edge];
      for (i = 0; i < n; i++) {
        h1 = hash(aid + i, 401); h2 = hash(aid + i, 409); h3 = hash(aid + i, 419);
        pp = clamp(0.06 + 0.86 * h1 - 0.16 * smooth(0.1, 0.9, u) * (0.4 + 0.6 * h3), 0, 1);
        qq = qOf(pp); dd = qq * L;
        oo = clamp((h2 - 0.5) * H * 1.72, -H * 0.94, H * 0.94);
        pt = P(dd, oo);
        sz = i < 2 ? 4 : 2;
        ca = (0.86 - 0.4 * h3) * life * (1 - 0.55 * smooth(0.80, 0.995, u));
        px(ctx, pt[0], pt[1], sz, cols[i % cols.length], ca);
      }
    })();

    ctx.restore();
  }

  /* Residual Excalibur path (w29, 1.5s / 8s): persistent rune rail, not a slash. */
  function drawResidual(ctx, fx, u, low) {
    var fr = lineFrame(fx), L = fr.L;
    var w = num(fx.width, 29); if (!(w > 2)) w = 29; if (w > 48) w = 48;
    var H = w * 0.5, aid = fx.actionId | 0;
    var headT = 0.62 + 0.38 * easeOut(u / 0.10);
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.86 * smooth(0.90, 0.995, u)) * endFade;
    if (life <= 0.004) return;
    centerSnap(ctx, fx);
    function P(d, off) { return [fr.ux * d + fr.nx * off, fr.uy * d + fr.ny * off]; }
    function rail(qa, qb, halfPx, centerPx, color, alpha) {
      if (alpha <= 0.004 || qb <= qa + 0.001) return;
      var n = Math.max(2, Math.min(60, Math.ceil((qb - qa) * L / 6)));
      var up = [], dn = [], i, q, p, d, off, x, y, half, lt, cap;
      for (i = 0; i <= n; i++) {
        q = qa + (qb - qa) * i / n; d = q * L; lt = i / n;
        /* pointed feather caps instead of cut rail ends */
        cap = 0.18 + 0.82 * smooth(0, 0.22, lt) * (1 - smooth(0.78, 1, lt));
        off = centerPx + Math.sin(q * 7.6 + aid) * H * 0.13 * (0.25 + 0.75 * q);
        half = Math.max(0.8, halfPx * cap);
        x = fr.ux * d + fr.nx * off; y = fr.uy * d + fr.ny * off;
        up.push([snap(x + fr.nx * half), snap(y + fr.ny * half)]);
        dn.push([snap(x - fr.nx * half), snap(y - fr.ny * half)]);
      }
      fillPoly(ctx, up.concat(dn.reverse()), color, alpha);
    }
    var gap = (0.004 + 0.020 * smooth(0.15, 0.96, u)) * headT;
    var segs = arcSplit(0, headT, [0.22, 0.46, 0.70, 0.90], gap * 0.5);
    var i, qa, qb;
    for (i = 0; i < segs.length; i++) {
      qa = segs[i][0]; qb = segs[i][1];
      rail(qa, qb, Math.min(H * 0.92, 6), 0, COL.deep, 0.86 * life);
      rail(qa + gap * 0.3, qb - gap * 0.3, Math.min(H * 0.55, 3.4), 0, COL.royal, 0.90 * life);
      rail(qa + gap * 0.7, qb - gap * 0.7, 1, 0, COL.azure, 0.80 * life);
    }
    /* detached tail slivers: the old trail splits into unequal feathers */
    var shN = low ? 1 : 4, peR = smooth(0.18, 0.92, u);
    for (i = 0; i < shN; i++) {
      var shA = 0.012 + 0.055 * i;
      var shB = Math.min(headT - 0.02, shA + 0.040 + 0.030 * hash(aid + i, 47));
      if (shB <= shA + 0.004) continue;
      rail(shA, shB, 1.2 + 0.8 * (i % 2), (i % 2 ? 1 : -1) * H * (0.34 + 0.24 * peR),
        i % 2 ? COL.ice : COL.royal, (0.64 - 0.08 * i) * life * (1 - 0.30 * peR));
    }
    /* moving white core dashes */
    var nDash = low ? 4 : 13;
    for (i = 0; i < nDash; i++) {
      var p0 = frac(hash(aid + i, 51) + u * 0.55 * (0.6 + 0.5 * hash(aid + i, 53)));
      if (p0 > 0.92) continue;
      var q0 = p0 * headT, q1 = Math.min(headT, q0 + 0.035);
      if (q1 <= q0 + 0.004) continue;
      var a0 = P(q0 * L, 0), a1 = P(q1 * L, 0);
      linePx(ctx, a0[0], a0[1], a1[0], a1[1], COL.core, 0.88 * life, 2);
    }
    /* rune diamonds riding the rail (two alternating colours) */
    var nDia = low ? 2 : 7;
    for (i = 0; i < nDia; i++) {
      var qd = ((i + 0.5) / nDia + 0.06 * u) * headT;
      if (qd > headT - 0.01) qd = headT - 0.02;
      var c0 = P(qd * L, 0), rr = 3 + (i % 2) * 2;
      var col = i % 3 === 0 ? COL.goldHi : (i % 2 ? COL.iceWhite : COL.ice);
      fillPoly(ctx, [[c0[0] + fr.ux * rr, c0[1] + fr.uy * rr], [c0[0] + fr.nx * rr * 0.6, c0[1] + fr.ny * rr * 0.6],
        [c0[0] - fr.ux * rr, c0[1] - fr.uy * rr], [c0[0] - fr.nx * rr * 0.6, c0[1] - fr.ny * rr * 0.6]],
        col, 0.72 * life);
    }
    /* flanking streaks */
    var nS = low ? 1 : 4;
    for (i = 0; i < nS; i++) {
      var sp = 0.12 + 0.10 * i, e0 = P(sp * L, (i % 2 ? 1 : -1) * H * 0.62), e1 = P((sp + 0.42) * L, (i % 2 ? 1 : -1) * H * 0.50);
      linePx(ctx, e0[0], e0[1], e1[0], e1[1], i % 2 ? COL.iceWhite : COL.ice, (0.30 - 0.03 * i) * life * (1 - smooth(0.6, 0.98, u)), 2);
    }
    /* dust trailing the head */
    var nC = low ? 2 : 6;
    for (i = 0; i < nC; i++) {
      var cp = clamp(frac(hash(aid + i, 61) + u * 0.4) * 0.85, 0, 0.9) * headT;
      var co = (hash(aid + i, 67) - 0.5) * H * 1.7, cpt = P(cp * L, co);
      px(ctx, cpt[0], cpt[1], i < 2 ? 4 : 2, i % 2 ? COL.gold : COL.iceWhite,
        0.70 * life * (1 - smooth(0.82, 0.995, u)));
    }
    var hx = fr.ux * headT * L, hy = fr.uy * headT * L;
    star4(ctx, hx, hy, (low ? 5 : 7) * (1.15 - 0.22 * u), fr.ang, 0.86 * life, COL.ice);
    ctx.restore();
  }

  function drawLightLine(ctx, fx, u, low) {
    var dur = num(fx.end, 0) - num(fx.start, 0);
    var w = num(fx.width, 20);
    if (dur >= 0.9 && w <= 48) { drawResidual(ctx, fx, u, low); return true; }
    if (w >= 60) drawSaberLine(ctx, fx, u, low, 'wide', LIGHT, false);
    else drawSaberLine(ctx, fx, u, low, 'thin', LIGHT, false);
    return true;
  }

  /* ---------- artoria.light.fan130 — approved A3 direct call ---------- */
  function drawFan130(ctx, fx, u, low) {
    window.SaberDSH.draw(ctx, fx, u, low);
    return true;
  }

  /* ================================================================
   * 2. FAN ENGINE — feathered crescent built from thin polar strips
   * ================================================================ */

  /* artoria.light.fanTau — full-circle wind-king ring slash: broken crescents + hatches + star */
  function drawTau(ctx, fx, u, low) {
    var R0 = num(fx.radius, 125); if (!(R0 > 20)) R0 = 125;
    var arc = num(fx.arc, TAU); if (!(arc > 3.0)) arc = TAU; if (arc > TAU) arc = TAU;
    var R = Math.floor(R0 * 0.955 / G) * G;
    if (R < 30) return;
    var ang = angleOf(fx), s = sweepSign(fx), aid = fx.actionId | 0;
    var headT = 0.48 + 0.52 * easeOut(u / 0.30);
    var tailT = 0.58 * Math.pow(smooth(0.12, 0.88, u), 1.9);
    if (tailT > headT - 0.04) tailT = headT - 0.04;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.90 * smooth(0.72, 0.995, u)) * endFade;
    if (spanT <= 0.001 || life <= 0.004) return;
    var Wmax = 0.22 * R;
    var Weff = Wmax * Math.pow(clamp(spanT / 0.84, 0.45, 1), 0.30);
    var inset = 0.17 * R;
    var aBase = ang - s * arc * 0.5;
    var BODY0 = 0.10;
    var tears = [], tearH = [], tearD = [], ti;
    for (ti = 0; ti < 5; ti++) {
      tears.push(0.12 + 0.16 * ti + 0.05 * hash(aid + ti, 3));
      tearH.push(0.020 + 0.010 * hash(aid + ti, 7));
      tearD.push(0.30 + 0.35 * hash(aid + ti, 11));
    }
    function qf(f) { return clamp((f - tailT) / spanT, 0, 1); }
    function notch(f) {
      var d = 0, i, t;
      for (i = 0; i < tears.length; i++) {
        t = Math.abs(f - tears[i]) / tearH[i];
        if (t < 1) { t = 1 - t; if (t * tearD[i] > d) d = t * tearD[i]; }
      }
      return d;
    }
    function taper(q) {
      var v = 0.50 + 0.50 * Math.pow(clamp(q, 0, 1), 0.8);
      if (q > 0.93) v *= 1 - 0.20 * ((q - 0.93) / 0.07);
      return v;
    }
    function outer(f) {
      var q = qf(f);
      return Math.min(R0 - 3, R - inset * Math.pow(1 - q, 1.5) - Weff * notch(f));
    }
    function thick(f) { return Weff * taper(qf(f)); }
    var env = { aBase: aBase, s: s, arc: arc, R: R, outer: outer, thick: thick };
    var gap = 0.010 + 0.060 * smooth(0.40, 0.96, u);
    function c(v) { return function () { return v; }; }
    function band(q0, q1, loK, hiK, color, alpha) {
      var f0 = tailT + spanT * q0, f1 = tailT + spanT * q1;
      if (alpha <= 0.004 || f1 <= f0 + 0.0005) return;
      polarRibbon(ctx, env, f0, f1,
        function (f) { return loK(qf(f)); },
        function (f) { return hiK(qf(f)); }, color, alpha);
    }
    centerSnap(ctx, fx);

    /* severed tail slivers */
    (function () {
      var pe = smooth(0.28, 0.94, u), i, a, b;
      var list = [[0.010, 0.045], [0.052, 0.085], [0.092, 0.115]];
      var cols = [COL.deep, COL.azure, COL.ice];
      for (i = 0; i < list.length; i++) {
        if (low && i > 1) break;
        a = list[i][0]; b = list[i][1];
        band(a + 0.01 * pe, b + 0.01 * pe,
          function () { return 0.14 + 0.16 * pe; }, function () { return 0.36 + 0.16 * pe; },
          cols[i], (0.82 - 0.12 * i) * life);
      }
    })();

    /* body: 4 broken crescent blocks with widening gaps */
    var body = arcSplit(BODY0, 0.995, [0.20, 0.44, 0.69, 0.88], gap * 0.5);
    var i, qa, qb, pc, cf;
    for (i = 0; i < body.length; i++) {
      qa = body[i][0]; qb = body[i][1]; pc = (qa + qb) * 0.5;
      cf = 1 - 0.45 * smooth(0.60, 0.96, u) * (1 - pc);
      band(qa, qb, c(0), c(0.92), COL.deep, 0.90 * life * cf);
      band(qa + 0.006, qb - 0.006, c(0.08), c(0.74), COL.royal, 0.95 * life * cf);
      band(qa + 0.012, qb - 0.012, c(0.26), c(0.52), COL.azure, 0.90 * life * cf);
      band(qa, qb, c(0), c(0.055), COL.ice, 0.94 * life * cf);
      band(qa, qb, c(0.88), c(0.98), COL.ink, 0.92 * life * cf);
      if (qb > 0.56) band(Math.max(qa, 0.56), qb, c(0.78), c(0.85), COL.gold, 0.80 * life * cf);
    }
    /* white core: leading 55% only */
    function coreLo(q) { var am = smooth(0.42, 0.70, q); return 0.49 - 0.085 * am; }
    function coreHi(q) { var am = smooth(0.42, 0.70, q); return 0.49 + 0.085 * am; }
    var csegs = arcSplit(0.46, 0.995, [0.38, 0.70], gap * 0.42);
    for (i = 0; i < csegs.length; i++) band(csegs[i][0], csegs[i][1], coreLo, coreHi, COL.core, 0.95 * life);
    band(0.955, 1, c(0.20), c(0.82), COL.core, 0.95 * life);

    /* diagonal hatch + 4 diamond runes following the circle */
    if (!low) {
      var nh = 16, j, p, q, f, a, ro, th, c0, c1, sl;
      for (j = 0; j < nh; j++) {
        p = 0.12 + 0.80 * hash(aid + j, 311);
        q = clamp(p, 0.12, 0.92); f = tailT + spanT * q;
        a = aBase + s * arc * f;
        ro = outer(f) - thick(f) * (0.18 + 0.5 * hash(aid + j, 313));
        th = thick(f);
        sl = th * 0.28 * (0.5 + hash(aid + j, 317));
        c0 = [Math.cos(a) * (ro - sl), Math.sin(a) * (ro - sl)];
        c1 = [Math.cos(a + s * 0.045) * (ro + sl), Math.sin(a + s * 0.045) * (ro + sl)];
        linePx(ctx, c0[0], c0[1], c1[0], c1[1], j % 5 === 0 ? COL.goldHi : (j % 2 ? COL.ice : COL.iceWhite),
          (0.46 + 0.26 * hash(aid + j, 323)) * life, 2);
      }
      for (j = 0; j < 4; j++) {
        p = 0.18 + 0.20 * j; q = clamp(p, 0.12, 0.9);
        f = tailT + spanT * q; a = aBase + s * arc * f;
        ro = outer(f) - thick(f) * 0.42;
        var cx = Math.cos(a) * ro, cy = Math.sin(a) * ro, sz = clamp(Weff * 0.16, 3, 8);
        fillPoly(ctx, [[cx + Math.cos(a) * sz * 1.5, cy + Math.sin(a) * sz * 1.5],
          [cx - Math.sin(a) * sz * 0.7, cy + Math.cos(a) * sz * 0.7],
          [cx - Math.cos(a) * sz * 1.5, cy - Math.sin(a) * sz * 1.5],
          [cx + Math.sin(a) * sz * 0.7, cy - Math.cos(a) * sz * 0.7]],
          j % 2 ? COL.goldHi : COL.iceWhite, 0.76 * life);
      }
    }

    /* tangential speed streaks + head star + tail chips */
    (function () {
      var anchors = low ? [0.14, 0.52] : [0.06, 0.22, 0.40, 0.58, 0.76], j, q, f, a, ro, tx, ty, LL;
      for (j = 0; j < anchors.length; j++) {
        q = anchors[j]; f = tailT + spanT * q; a = aBase + s * arc * f;
        ro = Math.min(R0 - 4, outer(f) + 3); tx = -Math.sin(a) * s; ty = Math.cos(a) * s;
        LL = clamp(28 * (R0 / 125), 16, 32) * (1 - 0.4 * u);
        linePx(ctx, Math.cos(a) * ro, Math.sin(a) * ro, Math.cos(a) * ro + tx * LL, Math.sin(a) * ro + ty * LL,
          j % 2 ? COL.iceWhite : COL.ice, (0.70 - 0.06 * j) * (1 - 0.25 * u) * (1 - smooth(0.86, 0.995, u)) * life, 2);
      }
    })();
    var nC = low ? 2 : 7;
    for (i = 0; i < nC; i++) {
      var tp0 = clamp(0.24 + 0.10 * i - 0.06 * u, 0, 0.94), tq = tailT + spanT * tp0;
      var ta = aBase + s * arc * tq + s * 0.05 * (hash(aid + i, 27) - 0.5);
      var tr = Math.min(R0 - 5, R - inset + 2 + 8 * smooth(0.25, 0.95, u));
      px(ctx, Math.cos(ta) * tr, Math.sin(ta) * tr, i < 2 ? 4 : 2, i % 3 === 0 ? COL.gold : COL.ice,
        0.80 * (1 - smooth(0.78, 0.995, u)) * life);
    }
    var hf = headT, ha = aBase + s * arc * hf;
    var hr = Math.min(R0 - 4, outer(hf) - thick(hf) * 0.34);
    var hk = 1 - smooth(0, 0.22, u), sLife = 1 - smooth(0.84, 0.998, u);
    star4(ctx, Math.cos(ha) * hr, Math.sin(ha) * hr, Math.min(16, (low ? 6 : 8) + 4 * hk), ha,
      (0.66 + 0.34 * hk) * sLife * (0.5 + 0.5 * life), COL.ice);
    for (i = 0; i < (low ? 2 : 4); i++) {
      var cr = Math.min(R0 - 4, hr - 1 - (i === 0 ? 2 : 4 + i));
      var ca2 = ha + s * ((i - 1.5) * 0.07 + 0.05 * u);
      px(ctx, Math.cos(ca2) * cr, Math.sin(ca2) * cr, i === 0 ? 4 : 2, i % 2 ? COL.gold : COL.iceWhite, 0.84 * sLife * life);
    }
    ctx.restore();
  }

  /* artoria.wind.fan — wind-king braided blade */
  function drawWindFan(ctx, fx, u, low) {
    var R0 = num(fx.radius, 203); if (!(R0 > 20)) R0 = 203;
    var R = Math.floor(R0 * 0.955 / G) * G;
    var arc = num(fx.arc, 2.7); if (!(arc > 0.3)) arc = 2.7; if (arc > TAU) arc = TAU;
    var ang = angleOf(fx), s = sweepSign(fx), aid = fx.actionId | 0;
    var headT = 0.50 + 0.50 * easeOut(u / 0.30);
    var tailT = 0.58 * Math.pow(smooth(0.12, 0.86, u), 1.8);
    if (tailT > headT - 0.04) tailT = headT - 0.04;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.90 * smooth(0.68, 0.995, u)) * endFade;
    if (spanT <= 0.001 || life <= 0.004) return;
    var Wmax = 0.215 * R;
    var Weff = Wmax * Math.pow(clamp(spanT / 0.85, 0.45, 1), 0.30);
    var inset = 0.16 * R;
    var aBase = ang - s * arc * 0.5;
    var BODY0 = 0.10;
    function qf(f) { return clamp((f - tailT) / spanT, 0, 1); }
    function outer(f) {
      var q = qf(f);
      var v = R - inset * Math.pow(1 - q, 1.35) + 3.0 * Math.sin(f * 31 + u * 7 * s);
      return Math.min(R0 - 3, v);
    }
    function thick(f) {
      var q = qf(f);
      return Weff * (0.46 + 0.54 * Math.pow(q, 0.8)) * (1 + 0.07 * Math.sin(f * 23 + u * 6));
    }
    var env = { aBase: aBase, s: s, arc: arc, R: R, outer: outer, thick: thick };
    var gap = 0.012 + 0.058 * smooth(0.40, 0.95, u);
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

    /* detached tail slivers (fan130 vocabulary) */
    (function () {
      var pe = smooth(0.40, 0.96, u), i, a, b, k;
      var list = [[0.010, 0.050], [0.060, 0.095], [0.104, 0.132]];
      var cols = [COL.windDeep, COL.windBody, COL.windRim];
      for (i = 0; i < list.length; i++) {
        if (low && i > 1) break;
        a = list[i][0]; b = list[i][1];
        k = i;
        band(a + 0.02 * pe, b + 0.02 * pe,
          function () { return 0.10 + k * 0.10 + 0.18 * pe; },
          function () { return 0.34 + k * 0.10 + 0.18 * pe; },
          cols[i], (0.80 - 0.12 * i) * life);
      }
    })();

    /* main body, split into 3-4 segments with widening gaps */
    var body = bodySegs([0.30, 0.58, 0.82], 1), i, qa, qb, cf, pc;
    for (i = 0; i < body.length; i++) {
      qa = body[i][0]; qb = body[i][1]; pc = (qa + qb) * 0.5;
      cf = 1 - 0.42 * smooth(0.60, 0.96, u) * (1 - pc);
      band(qa, qb, c(0), c(0.90), COL.windDeep, 0.92 * life * cf);
      band(qa + 0.01, qb - 0.01, c(0.07), c(0.74), COL.windBody, 0.95 * life * cf);
      band(qa + 0.02, qb - 0.02, c(0.24), c(0.52), COL.windTone, 0.90 * life * cf);
      band(qa, qb, c(0), c(0.06), COL.windRim, 0.94 * life * cf);
      band(qa, qb, c(0.86), c(0.98), COL.windDeep, 0.92 * life * cf);
    }
    /* gold inner slivers, only in the forward half of the arc */
    (function () {
      var gs = bodySegs([0.42, 0.70], 0.7), j;
      for (j = 0; j < gs.length; j++) {
        band(Math.max(gs[j][0], 0.55), gs[j][1], c(0.78), c(0.85), COL.gold, 0.80 * life);
      }
    })();
    /* white core: only the leading part of the visible span */
    function coreLo(q) { var am = smooth(0.40, 0.68, q); return 0.49 - 0.085 * am; }
    function coreHi(q) { var am = smooth(0.40, 0.68, q); return 0.49 + 0.085 * am; }
    band(0.42, 0.995, coreLo, coreHi, COL.core, 0.95 * life);
    band(0.955, 1, c(0.20), c(0.82), COL.core, 0.95 * life);

    /* three wind filament arcs outside the crescent */
    (function () {
      var nf = low ? 1 : 3, fi, j, n, prev, q, f, a, rr, pt;
      for (fi = 0; fi < nf; fi++) {
        n = Math.max(10, Math.min(64, Math.ceil(arc * spanT * R / 10)));
        prev = null;
        for (j = 0; j <= n; j++) {
          q = 0.05 + 0.90 * j / n; f = tailT + spanT * q; a = aBase + s * arc * f;
          rr = Math.min(R0 - 4, R + 4 + fi * 4 + 2.5 * Math.sin(q * 10 + fi * 2));
          pt = [Math.cos(a) * rr, Math.sin(a) * rr];
          if (prev) linePx(ctx, prev[0], prev[1], pt[0], pt[1],
            fi === 0 ? COL.windRim : (fi === 1 ? COL.ice : COL.gold), (0.62 - 0.13 * fi) * life, 2);
          prev = pt;
        }
      }
    })();

    /* tangential speed lines */
    (function () {
      var anchors = low ? [0.14, 0.52] : [0.06, 0.20, 0.38, 0.56, 0.74], j, q, f, a, rl, ax, ay, tx, ty, LL;
      for (j = 0; j < anchors.length; j++) {
        q = anchors[j]; f = tailT + spanT * q; a = aBase + s * arc * f;
        rl = Math.min(R0 - 5, R - inset * Math.pow(1 - q, 1.35) + 3);
        ax = Math.cos(a) * rl; ay = Math.sin(a) * rl;
        tx = -Math.sin(a) * s; ty = Math.cos(a) * s;
        LL = clamp(26 * (R0 / 150), 14, 30) * (1 - 0.4 * u);
        linePx(ctx, ax, ay, ax + tx * LL, ay + ty * LL, j % 2 ? COL.iceWhite : COL.windRim,
          (0.66 - 0.06 * j) * (1 - 0.25 * u) * (1 - smooth(0.86, 0.995, u)) * life, 2);
      }
    })();

    /* drifting leaf / ice chips */
    (function () {
      var n = low ? 2 : 7, j, q, f, a, rr, col;
      for (j = 0; j < n; j++) {
        q = 0.10 + 0.12 * j;
        q = clamp(q - 0.08 * u, 0.02, 0.95);
        f = tailT + spanT * q;
        a = aBase + s * arc * f + s * 0.05 * (hash(aid + j, 13) - 0.5);
        rr = Math.min(R0 - 4, R - inset * 0.4 + 2 + 6 * u + 4 * hash(aid + j, 29));
        col = j % 4 === 0 ? COL.gold : (j % 3 === 0 ? COL.iceWhite : COL.windRim);
        px(ctx, Math.cos(a) * rr, Math.sin(a) * rr, j % 3 === 0 ? 4 : 2, col,
          0.80 * (1 - smooth(0.78, 0.995, u)) * life);
      }
    })();

    /* head star + 2 chips (leading end) */
    var ha = aBase + s * arc * headT;
    var hr = Math.min(R0 - 4, R - 2);
    var hk = 1 - smooth(0, 0.22, u), sLife = 1 - smooth(0.84, 0.998, u);
    star4(ctx, Math.cos(ha) * hr, Math.sin(ha) * hr, Math.min(16, (low ? 6 : 8) + 4 * hk), ha, (0.64 + 0.36 * hk) * sLife * (0.5 + 0.5 * life), COL.ice);
    for (i = 0; i < (low ? 1 : 3); i++) {
      var ca = ha + s * ((i - 1) * 0.07 + 0.04 * u), cr = Math.min(R0 - 5, hr - 2 - 3 * i);
      px(ctx, Math.cos(ca) * cr, Math.sin(ca) * cr, i === 0 ? 4 : 2, i % 2 ? COL.iceWhite : COL.gold, 0.82 * sLife * life);
    }
    ctx.restore();
  }

  /* ================================================================
   * 3. RING / BURST ROUTES
   * ================================================================ */

  /* artoria.light.ring — asymmetric impact arc burst, not concentric rings */
  function drawLightRing(ctx, fx, u, low) {
    var R0 = num(fx.radius, 46); if (!(R0 > 8)) R0 = 46;
    var R = Math.max(8, Math.floor(R0 * 0.94 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.985, 1, u);
    var e = 0.38 + 0.62 * easeOut(u / 0.40);
    var life = (1 - 0.88 * smooth(0.52, 0.985, u)) * endFade;
    if (life <= 0.004) return;
    var rO = Math.max(7, R * e);
    var th = clamp(R0 * 0.15, 4, 11);
    var ang = angleOf(fx) + s * (0.25 + 0.5 * hash(aid, 3));
    centerSnap(ctx, fx);
    /* main arc: crescent, heavier toward its leading end */
    var arc1 = 3.5;
    var env1 = {
      aBase: ang, s: s, arc: arc1, R: R,
      outer: function (f) { return rO * (1 + 0.025 * Math.sin(f * 7 + aid)); },
      thick: function (f) {
        var m = Math.pow(Math.sin(PI * clamp(f, 0.02, 0.98)), 0.55);
        return th * (0.22 + 0.78 * m) * (0.55 + 0.45 * f);
      }
    };
    var gap = 0.018 + 0.048 * smooth(0.30, 0.95, u);
    var segs = arcSplit(0, 1, [0.30, 0.58, 0.82], gap * 0.5);
    var i, qa, qb, z = function () { return 0; }, amF;
    amF = function () { return smooth(0.34, 0.70, 0); };
    for (i = 0; i < segs.length; i++) {
      qa = segs[i][0]; qb = segs[i][1];
      polarRibbon(ctx, env1, qa, qb, z, function () { return 1; }, COL.deep, 0.90 * life);
      polarRibbon(ctx, env1, qa + 0.006, qb - 0.006, function () { return 0.08; }, function () { return 0.86; }, COL.royal, 0.94 * life);
      polarRibbon(ctx, env1, qa + 0.012, qb - 0.012, function () { return 0.24; }, function () { return 0.55; }, COL.azure, 0.90 * life);
      polarRibbon(ctx, env1, qa, qb, z, function () { return 0.07; }, COL.ice, 0.92 * life);
    }
    /* white core only on the forward half of the leading arc */
    var cseg = arcSplit(0.48, 0.985, [0.24], gap * 0.4);
    for (i = 0; i < cseg.length; i++) {
      qa = cseg[i][0]; qb = cseg[i][1];
      polarRibbon(ctx, env1, qa, qb, function () { return 0.40; }, function () { return 0.52; }, COL.core, 0.95 * life);
    }
    polarRibbon(ctx, env1, 0.62, 0.94, function () { return 0.68; }, function () { return 0.75; }, COL.goldHi, 0.72 * life);

    /* short secondary arc at a different radius, offset angle */
    if (!low) {
      var arc2 = 1.35;
      var env2 = {
        aBase: ang + s * 1.7, s: s, arc: arc2, R: R,
        outer: function (f) { return rO * 0.74 * (1 + 0.04 * Math.sin(f * 5 + 1)); },
        thick: function (f) { return th * 0.62 * Math.pow(Math.sin(PI * clamp(f, 0.02, 0.98)), 0.6); }
      };
      var s2 = arcSplit(0.06, 0.92, [0.46], 0.03);
      for (i = 0; i < s2.length; i++) {
        polarRibbon(ctx, env2, s2[i][0], s2[i][1], z, function () { return 1; }, COL.deep, 0.82 * life);
        polarRibbon(ctx, env2, s2[i][0] + 0.02, s2[i][1] - 0.02, function () { return 0.15; }, function () { return 0.7; }, COL.royal, 0.88 * life);
        polarRibbon(ctx, env2, s2[i][0] + 0.04, s2[i][1] - 0.04, function () { return 0.34; }, function () { return 0.55; }, COL.iceWhite, 0.80 * life);
      }
      polarRibbon(ctx, env2, 0.15, 0.85, function () { return 0.05; }, function () { return 0.10; }, COL.ice, 0.85 * life);
    }

    /* asymmetric impact rays (4 / 2), short outward from the arc only */
    var nr = low ? 2 : 4, j, a, rA, rB;
    for (j = 0; j < nr; j++) {
      a = ang + 1.4 + (j + 0.35) * TAU / (nr + 1) + 0.14 * hash(aid + j, 11);
      rA = rO * (0.56 + 0.12 * hash(aid + j, 13));
      rB = Math.min(R0 - 3, rO * (0.96 + 0.10 * hash(aid + j, 17)));
      linePx(ctx, Math.cos(a) * rA, Math.sin(a) * rA, Math.cos(a) * rB, Math.sin(a) * rB,
        j % 3 === 0 ? COL.goldHi : (j % 2 ? COL.iceWhite : COL.ice), (0.76 - 0.05 * (j % 3)) * life, 2);
    }
    var hk = 1 - smooth(0, 0.26, u), sLife = 1 - smooth(0.82, 0.998, u);
    star4(ctx, 0, 0, Math.min(16, (low ? 7 : 9) + 6 * hk + R0 * 0.05), 0.3, (0.7 + 0.3 * hk) * sLife, COL.ice);
    for (j = 0; j < (low ? 2 : 5); j++) {
      a = s * (j / 5) * TAU + 0.4 + 0.5 * hash(aid + j, 23);
      var cr = Math.min(R0 - 4, rO + 3 + 4 * u * (0.5 + hash(aid + j, 29)));
      px(ctx, Math.cos(a) * cr, Math.sin(a) * cr, j === 0 ? 4 : 2, j % 2 ? COL.gold : COL.ice, 0.86 * sLife * life);
    }
    ctx.restore();
  }

  /* artoria.wind.ring — cyclone burst (short) or wind hold (long ground area) */
  function drawWindRing(ctx, fx, u, low) {
    var R0 = num(fx.radius, 158); if (!(R0 > 10)) R0 = 158;
    var R = Math.max(8, Math.floor(R0 * 0.94 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var dur = num(fx.end, 0) - num(fx.start, 0);
    var ang = angleOf(fx);
    if (dur > 0.7) { drawWindHold(ctx, fx, u, low, R0, R, s, aid, ang); return; }
    var endFade = 1 - smooth(0.985, 1, u);
    var e = 0.36 + 0.64 * easeOut(u / 0.42);
    var life = (1 - 0.88 * smooth(0.56, 0.985, u)) * endFade;
    if (life <= 0.004) return;
    var rO = Math.max(8, R * e);
    var th = clamp(R0 * 0.10, 3, 12);
    var a0 = ang + s * (0.20 + 0.40 * hash(aid, 5));
    centerSnap(ctx, fx);
    var arms = low ? 1 : 3, ai, env, span, z = function () { return 0; }, i, seg, f0;
    for (ai = 0; ai < arms; ai++) {
      span = ai === 0 ? 2.9 : (ai === 1 ? 2.2 : 1.5);
      f0 = a0 + s * ai * 2.0;
      env = (function (ai, span, f0) {
        return {
          aBase: f0, s: s, arc: span, R: R,
          outer: function (f) { return Math.min(R0 - 3, rO * (0.50 + 0.45 * f + 0.05 * Math.sin(f * 7 + ai))); },
          thick: function (f) {
            var m = Math.pow(Math.sin(PI * clamp(f, 0.03, 0.97)), 0.6);
            return th * (0.35 + 0.65 * m) * (ai === 0 ? 1 : 0.72);
          }
        };
      })(ai, span, f0);
      seg = arcSplit(0.02, 0.96, ai === 0 ? [0.36, 0.66] : [0.46], 0.018 + 0.04 * smooth(0.3, 0.95, u));
      for (i = 0; i < seg.length; i++) {
        polarRibbon(ctx, env, seg[i][0], seg[i][1], z, function () { return 1; }, COL.windDeep, 0.86 * life);
        polarRibbon(ctx, env, seg[i][0] + 0.02, seg[i][1] - 0.02, function () { return 0.10; }, function () { return 0.80; }, COL.windBody, 0.92 * life);
        polarRibbon(ctx, env, seg[i][0] + 0.04, seg[i][1] - 0.04, function () { return 0.26; }, function () { return 0.52; }, COL.windTone, 0.88 * life);
        polarRibbon(ctx, env, seg[i][0], seg[i][1], z, function () { return 0.07; }, COL.windRim, 0.90 * life);
        if (ai === 0 && seg[i][1] > 0.55) polarRibbon(ctx, env, Math.max(seg[i][0], 0.55), seg[i][1], function () { return 0.38; }, function () { return 0.48; }, COL.core, 0.92 * life);
      }
    }
    /* gust ticks + leaves + head star */
    var ng = low ? 2 : 5, j, a, rA, rB;
    for (j = 0; j < ng; j++) {
      a = a0 + (j + 0.6) * TAU / (ng + 1);
      rA = Math.min(R0 - 3, rO * 0.96); rB = Math.min(R0 - 3, rA + 9 + 5 * hash(aid + j, 31));
      linePx(ctx, Math.cos(a) * rA, Math.sin(a) * rA, Math.cos(a) * rB, Math.sin(a) * rB,
        j % 2 ? COL.ice : COL.windRim, 0.72 * life, 2);
    }
    for (j = 0; j < (low ? 2 : 6); j++) {
      a = s * (j / 6) * TAU + 0.2 + 0.5 * u * (1 + (j % 3));
      var rr = Math.min(R0 - 4, rO * (0.55 + 0.35 * hash(aid + j, 9)) + 5 * u);
      px(ctx, Math.cos(a) * rr, Math.sin(a) * rr, j % 3 === 0 ? 4 : 2, j % 4 === 0 ? COL.gold : COL.windRim,
        0.80 * (1 - smooth(0.70, 0.995, u)) * life);
    }
    var hk = 1 - smooth(0, 0.26, u);
    star4(ctx, 0, 0, Math.min(14, 6 + 7 * hk + R0 * 0.02), 0.2, 0.74 * (1 - smooth(0.56, 0.98, u)) * life, COL.ice);
    ctx.restore();
  }

  function drawWindHold(ctx, fx, u, low, R0, R, s, aid, ang) {
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.86 * smooth(0.86, 0.995, u)) * endFade;
    if (life <= 0.004) return;
    centerSnap(ctx, fx);
    var spin = s * (0.3 + u * 1.5 + hash(aid, 3));
    var arms = low ? 1 : 3, ai, i, seg, span = 2.6;
    var th = clamp(R0 * 0.085, 3, 9);
    for (ai = 0; ai < arms; ai++) {
      var env = (function (ai) {
        return {
          aBase: ang + ai * TAU / arms + spin, s: s, arc: span, R: R,
          outer: function (f) { return Math.min(R0 - 3, R * (0.36 + 0.54 * f + 0.05 * Math.sin(f * 6 + ai))); },
          thick: function (f) {
            var m = Math.pow(Math.sin(PI * clamp(f, 0.03, 0.97)), 0.6);
            return th * (0.40 + 0.60 * m) * (ai === 0 ? 1 : 0.75);
          }
        };
      })(ai);
      seg = arcSplit(0.04, 0.95, ai === 0 ? [0.40, 0.72] : [0.52], 0.012 + 0.03 * smooth(0.25, 0.9, u));
      for (i = 0; i < seg.length; i++) {
        polarRibbon(ctx, env, seg[i][0], seg[i][1], function () { return 0; }, function () { return 1; }, COL.windDeep, 0.78 * life);
        polarRibbon(ctx, env, seg[i][0] + 0.02, seg[i][1] - 0.02, function () { return 0.12; }, function () { return 0.78; }, COL.windBody, 0.82 * life);
        polarRibbon(ctx, env, seg[i][0] + 0.04, seg[i][1] - 0.04, function () { return 0.28; }, function () { return 0.50; }, COL.windRim, 0.80 * life);
        if (ai === 0) polarRibbon(ctx, env, Math.max(seg[i][0], 0.5), seg[i][1], function () { return 0.36; }, function () { return 0.46; }, COL.core, 0.72 * life);
      }
    }
    for (i = 0; i < (low ? 2 : 6); i++) {
      var q = (i + 0.5) / 6, f = 0.1 + 0.8 * q, a = ang + spin + s * f * 2.2;
      var rr = Math.min(R0 - 4, R * (0.45 + 0.45 * q));
      px(ctx, Math.cos(a) * rr, Math.sin(a) * rr, i % 2 ? 4 : 2, i % 3 === 0 ? COL.gold : COL.windRim,
        (0.62 + 0.16 * hash(aid + i, 17)) * life);
    }
    star4(ctx, 0, 0, Math.min(10, 5 + R0 * 0.03), ang + spin, 0.60 * life, COL.ice);
    ctx.restore();
  }

  /* ================================================================
   * 4. artoria.wish.area — small wish star marker (r27, 5s)
   * ================================================================ */
  function drawWish(ctx, fx, u, low) {
    var R0 = num(fx.radius, 27); if (!(R0 > 6)) R0 = 27;
    var R = Math.max(6, Math.floor(R0 * 0.94 / G) * G);
    var s = sweepSign(fx), aid = fx.actionId | 0;
    var endFade = 1 - smooth(0.985, 1, u);
    var life = (1 - 0.62 * smooth(0.88, 0.995, u)) * endFade;
    if (life <= 0.004) return;
    var step = Math.floor(u * 60);           // 5s x 12Hz
    var fl = 0.76 + 0.24 * hash(aid + step, 7);
    centerSnap(ctx, fx);
    var rot = s * (0.25 + 0.35 * u);
    /* broken halo: two arcs, not a full ring */
    var aBase = rot + 0.3 * hash(aid, 3);
    var arcs = [[0.06, 0.38], [0.55, 0.80]], i;
    for (i = 0; i < arcs.length; i++) {
      if (low && i > 0) break;
      var env = {
        aBase: aBase, s: s, arc: TAU, R: R,
        outer: function () { return R * 0.92; },
        thick: function () { return 3.5; }
      };
      polarRibbon(ctx, env, arcs[i][0] + 0.05 * u, arcs[i][1] + 0.05 * u,
        function () { return 0; }, function () { return 1; }, COL.deep, 0.72 * life);
      polarRibbon(ctx, env, arcs[i][0] + 0.06 * u, arcs[i][1] + 0.04 * u,
        function () { return 0.1; }, function () { return 0.55; }, (i === 0 ? COL.gold : COL.ice), 0.86 * life);
    }
    /* wish star: 4-point with white core + gold inner diamond */
    var sr = R * 0.48 * (0.92 + 0.08 * fl);
    var ang = 0.35 + rot * 0.5;
    star4(ctx, 0, 0, sr, ang, 0.80 * fl * life, COL.iceWhite);
    star4(ctx, 0, 0, sr * 0.45, ang + PI * 0.5, 0.9 * fl * life, COL.goldHi);
    /* three orbiting motes */
    for (i = 0; i < (low ? 1 : 3); i++) {
      var ma = rot + (i / 3) * TAU + 0.35 * i;
      var mr = R * 0.74;
      px(ctx, Math.cos(ma) * mr, Math.sin(ma) * mr, i === 0 ? 4 : 2, i % 2 ? COL.gold : COL.goldHi, 0.84 * fl * life);
    }
    /* tiny forward rays */
    for (i = 0; i < (low ? 1 : 2); i++) {
      var ra = rot + (i ? 0.7 : -0.7);
      linePx(ctx, Math.cos(ra) * R * 0.55, Math.sin(ra) * R * 0.55, Math.cos(ra) * R * 0.98, Math.sin(ra) * R * 0.98,
        i ? COL.ice : COL.goldHi, 0.55 * fl * life, 2);
    }
    ctx.restore();
  }

  /* ================================================================
   * 5. Registrations
   * ================================================================ */
  AFX.register({
    id: 'artoria.light.fan130', ownerDef: 'artoria', kinds: ['light'], shapes: ['fan'],
    match: { arcNear: 2.268928, arcTol: 0.0001 }, tier: 'basic', priority: 160,
    replaceStock: true, suppressGlow: true, suppressSwing: true,
    draw: function (ctx, fx, u, low) { return drawFan130(ctx, fx, u, low); }
  });
  AFX.register({
    id: 'artoria.light.fanTau', ownerDef: 'artoria', kinds: ['light'], shapes: ['fan'],
    match: { arcMin: 3.0 }, tier: 'skill', priority: 150,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawTau(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'artoria.light.beamNp', ownerDef: 'artoria', kinds: ['light'], shapes: ['line'],
    match: { widthMin: 180 }, tier: 'np', priority: 150,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawSaberLine(ctx, fx, u, low, 'np', LIGHT, false); return true; }
  });
  AFX.register({
    id: 'artoria.light.lineWide', ownerDef: 'artoria', kinds: ['light'], shapes: ['line'],
    match: { widthMin: 60, widthMax: 179.9 }, tier: 'skill', priority: 130,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawSaberLine(ctx, fx, u, low, 'wide', LIGHT, false); return true; }
  });
  AFX.register({
    id: 'artoria.light.lineThin', ownerDef: 'artoria', kinds: ['light'], shapes: ['line'],
    match: { widthMax: 59.9 }, tier: 'skill', priority: 120,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { return drawLightLine(ctx, fx, u, low); }
  });
  AFX.register({
    id: 'artoria.light.ring', ownerDef: 'artoria', kinds: ['light'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawLightRing(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'artoria.wind.fan', ownerDef: 'artoria', kinds: ['wind'], shapes: ['fan'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawWindFan(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'artoria.wind.line', ownerDef: 'artoria', kinds: ['wind'], shapes: ['line'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) {
      var w = num(fx.width, 115);
      drawSaberLine(ctx, fx, u, low, w >= 160 ? 'np' : (w >= 60 ? 'wide' : 'thin'), WIND, true);
      return true;
    }
  });
  AFX.register({
    id: 'artoria.wind.ring', ownerDef: 'artoria', kinds: ['wind'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 110,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawWindRing(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'artoria.wish.area', ownerDef: 'artoria', kinds: ['wish'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 140,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawWish(ctx, fx, u, low); return true; }
  });

  /* artoria.wish.area registered above (own field marker); no artoria route is left to stock. */
  root.AllFXHeroesArtoria = {
    palette: COL, routes: 10,
    leavesStock: [],
    params: { line: LC, windFan: { wMax: 0.215, inset: 0.16, body0: 0.10, gap: [0.012, 0.058] },
      lightRing: { arc: 3.5, thK: 0.15 }, tau: { wMax: 0.22, inset: 0.17, body0: 0.10, gap: [0.010, 0.060] } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
