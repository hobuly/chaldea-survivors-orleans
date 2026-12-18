/* AllFX hero module - jeanne (贞德) - round 2, self-contained pure render.
 * Motif family: six-winged battle standard (pennon feathers + banner pole + blue-white star points).
 * N/R/SR/NP share: 2px grid, white-hot head cap, gold cloth body with deep umber fold valleys,
 * ivory/white core stripe, pale-blue guard lines, 4-point star heads, torn cloth tails and rising flecks.
 * No RNG, clock or state writes. All shapes stay inside fx radius/width; every alpha reaches 0 at u=1.
 */
(function (root) {
  'use strict';
  var AFX = root.AllFX;
  if (!AFX || typeof AFX.register !== 'function') throw new Error('jeanne.js: load AllFX core first');
  var TAU = Math.PI * 2, PI = Math.PI, G = 2;
  var C = {
    ink: '#452b10', deep: '#764c1c', body: '#c78f36', tone: '#f8d782', rim: '#fceec6',
    core: '#fefdf3', white: '#ffffff', blue: '#c5eafc', blueDeep: '#7ba8cd',
    blueWhite: '#ecf9fe', blueDim: '#98c8e5', accent2: '#f4ebb9',
    /* La Pucelle (NP) white-gold flame ramp: deep umber edge -> gold body -> white core. */
    flameDeep: '#9c5a1a', flameGold: '#ffc84f', flamePale: '#ffe9a6'
  };
  /* Cast-shared NP nameplate spec: EN / CN+cast / border gold / pale name / id / NP name. */
  var NP_SPEC = { en: 'LA PUCELLE', sub: "红莲圣女  ·  JEANNE D'ARC", gold: '#f6cf7d', pale: '#fff6dd', name: 'jeanne', np: 'La Pucelle' };
  var CFG = {
    grid: 2, reach: 0.94, fanHead0: 0.56, fanHeadEnd: 0.28, fanTailDelay: 0.22, fanTailPow: 2.05,
    fanTailMax: 0.68, fanFadeStart: 0.78, fanFadeK: 0.84, fanWidthFrac: 0.195,
    lineHead0: 0.31, lineHeadEnd: 0.26, lineFadeStart: 0.66, lineFadeK: 0.86,
    lightHead0: 0.28, lightHeadEnd: 0.24, bellHead0: 0.26, bellHeadEnd: 0.24,
    ringFadeStart: 0.68, ringFadeK: 0.88, fieldFadeStart: 0.82, fieldFadeK: 0.86
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isFiniteNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 2.2); }
  function hash(i, k) {
    var h = (Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function frac(v) { return v - Math.floor(v); }
  function snap(v) { return Math.round(v / G) * G; }
  function seedOf(fx) { return ((fx.actionId | 0) * 0.37 + (fx.seed | 0) * 0.73); }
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
    ctx.fillStyle = color;
    ctx.globalAlpha = clamp(alpha, 0, 1);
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
    ctx.strokeStyle = color;
    ctx.lineWidth = th || 2;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.stroke();
  }
  function fillRectSnap(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    ctx.fillStyle = color;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - w / 2, snap(y) - h / 2, w, h);
  }
  /* top-left 2px-grid pixel used by the NP flame particles and nameplate icon */
  function px(ctx, x, y, w, h, color, alpha) {
    if (alpha <= 0.004) return;
    ctx.fillStyle = color;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x), snap(y), w, h);
  }
  function poly(ctx, pts, fill, alpha) {
    if (alpha <= 0.004 || !pts.length) return;
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = snap(pts[i][0]), y = snap(pts[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  /* Four-point star with gold under-star, white core arms and 2px petals. */
  function star4(ctx, x, y, r, ang, alpha, low, gold) {
    if (alpha <= 0.004 || r <= 1) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    if (!low) {
      linePx(ctx, x - ca * (r + 2), y - sa * (r + 2), x + ca * (r + 2), y + sa * (r + 2), gold ? C.tone : C.blueDeep, alpha * 0.62, 4);
      linePx(ctx, x + sa * (r + 1), y - ca * (r + 1), x - sa * (r + 1), y + ca * (r + 1), gold ? C.deep : C.blue, alpha * 0.55, 4);
    }
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, C.rim, alpha * 0.96, 2);
    linePx(ctx, x + sa * r * 0.84, y - ca * r * 0.84, x - sa * r * 0.84, y + ca * r * 0.84, C.core, alpha * 0.94, 2);
    linePx(ctx, x - ca * r * 0.74, y - sa * r * 0.74, x + ca * r * 0.74, y + sa * r * 0.74, C.core, alpha, 2);
    linePx(ctx, x + sa * r * 0.58, y - ca * r * 0.58, x - sa * r * 0.58, y + ca * r * 0.58, C.core, alpha * 0.92, 2);
    if (!low && r >= 4) {
      var d = r * 0.60, dg = 0.7071, k, ux, uy, px, py;
      ctx.fillStyle = gold ? C.tone : C.blueWhite;
      ctx.globalAlpha = clamp(alpha * 0.86, 0, 1);
      for (k = 0; k < 4; k++) {
        ux = (k < 2 ? 1 : -1) * dg; uy = (k % 2 ? 1 : -1) * dg;
        px = x + (ca * ux - sa * uy) * d; py = y + (sa * ux + ca * uy) * d;
        ctx.fillRect(snap(px) - 1, snap(py) - 1, 2, 2);
      }
    }
    ctx.fillStyle = C.core;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillRect(snap(x) - 2, snap(y) - 2, 4, 4);
  }

  /* Raised diamond with two facet tones. */
  function crystal(ctx, x, y, rx, ry, ang, alpha, low, warm) {
    if (alpha <= 0.004) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    function P(lx, ly) { return [x + ca * lx - sa * ly, y + sa * lx + ca * ly]; }
    var top = P(0, -ry), right = P(rx, 0), bottom = P(0, ry), left = P(-rx, 0);
    poly(ctx, [top, right, bottom, left], C.ink, alpha * 0.92);
    if (!low) {
      poly(ctx, [P(0, -ry + 1.2), P(rx - 1.2, 0), P(0, 0.4), P(-rx + 1.2, 0)], warm ? C.tone : C.blue, alpha * 0.86);
      poly(ctx, [P(0, 0.4), P(rx - 1.2, 0), P(0, ry - 1.2), P(-rx + 1.2, 0)], warm ? C.body : C.blueDeep, alpha * 0.82);
      linePx(ctx, top[0], top[1], bottom[0], bottom[1], warm ? C.rim : C.blueWhite, alpha * 0.88, 2);
      ctx.fillStyle = C.core; ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillRect(snap(x) - 1, snap(y) - 1, 2, 2);
    } else {
      poly(ctx, [P(0, -ry + 1), P(rx - 1, 0), P(0, ry - 1), P(-rx + 1, 0)], warm ? C.rim : C.blueWhite, alpha * 0.9);
    }
  }

  /* ---------- generic polar helpers ---------- */
  function arcRun(ctx, r, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || Math.abs(a1 - a0) < 0.002) return;
    var n = Math.max(3, Math.min(110, Math.ceil(Math.abs(a1 - a0) * Math.max(4, r) / 4)));
    var i, a, x, y;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      a = a0 + (a1 - a0) * i / n;
      x = snap(Math.cos(a) * r); y = snap(Math.sin(a) * r);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color; ctx.lineWidth = th || 2; ctx.lineCap = 'butt'; ctx.stroke();
  }
  function ellipseRun(ctx, rx, ry, rot, a0, a1, color, alpha, th) {
    if (alpha <= 0.004 || Math.abs(a1 - a0) < 0.002) return;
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
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color; ctx.lineWidth = th || 2; ctx.lineCap = 'butt'; ctx.stroke();
  }
  function ellipsePoint(rx, ry, rot, a) {
    var cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [x * cr - y * sr, x * sr + y * cr];
  }

  function fillBand(ctx, geo, q0, q1, tLo, tHi, fill, alpha, shiftX, shiftY) {
    if (alpha <= 0.004 || q1 <= q0 + 0.0005) return;
    var n = Math.max(2, Math.min(84, Math.ceil(geo.n * (q1 - q0))));
    var i, q, a, pt;
    var sx = shiftX || 0, sy = shiftY || 0;
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      q = q0 + (q1 - q0) * i / n;
      a = typeof tLo === 'function' ? tLo(q) : tLo;
      pt = geo.pt(q, clamp(a, 0, 1));
      if (i === 0) ctx.moveTo(pt[0] + sx, pt[1] + sy); else ctx.lineTo(pt[0] + sx, pt[1] + sy);
    }
    for (i = n; i >= 0; i--) {
      q = q0 + (q1 - q0) * i / n;
      a = typeof tHi === 'function' ? tHi(q) : tHi;
      pt = geo.pt(q, clamp(a, 0, 1));
      ctx.lineTo(pt[0] + sx, pt[1] + sy);
    }
    ctx.closePath();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  /* Fan geometry: q = 0 tail .. 1 head, t = 0 outer rim .. 1 inner rim. */
  function fanGeo(o) {
    var Rdraw = o.Rdraw, Roff = o.Roff, wMax = o.wMax, tailInset = o.tailInset;
    var aBase = o.aBase, s = o.s, arc = o.arc, p0 = o.p0, p1 = o.p1;
    var disp = p1 - p0, bevel = o.bevel, ph = o.ph, wobAmp = o.wobAmp;
    function prof(q) {
      q = clamp(q, 0, 1);
      if (q < 0.80) return Math.pow(q / 0.80, 1.38);
      return 1 - 0.68 * Math.pow((q - 0.80) / 0.20, 1.45);
    }
    function pt(q, t) {
      q = clamp(q, 0, 1); t = clamp(t, 0, 1);
      var pf = prof(q);
      var a = aBase + s * arc * (p0 + disp * q) + s * bevel * (0.5 - t) * smooth(0.74, 1, q);
      var wob = wobAmp * Math.sin(q * 11 + ph + t * 3.2);
      var ro = Rdraw - Roff - tailInset * Math.pow(1 - q, 1.5) + wob;
      if (ro > Rdraw) ro = Rdraw;
      var th = 1.5 + (wMax - 1.5) * pf;
      var r = ro - th * t;
      return [snap(Math.cos(a) * r), snap(Math.sin(a) * r)];
    }
    return {
      pt: pt, arc: arc, aBase: aBase, s: s, p0: p0, p1: p1, Rdraw: Rdraw, Roff: Roff,
      n: Math.max(8, Math.min(86, Math.ceil(Math.abs(disp) * arc * Rdraw / 6)))
    };
  }

  function drawFanFeather(ctx, g, o, life, low, ph) {
    var q0 = o.q0 == null ? 0 : o.q0;
    var q1 = 1, body = o.body, edge = o.edge, coreStart = o.coreStart;
    var coreHalf = o.coreHalf, rail = o.rail, isMain = o.isMain, seams = o.seams;
    if (q1 <= q0 + 0.01) return;
    var edgeTh = isMain ? 0.052 : 0.065;
    fillBand(ctx, g, q0, q1, 0, 1, C.ink, 0.97 * life);
    fillBand(ctx, g, q0 + 0.012, q1, 0.08, 0.90, body, 0.97 * life);
    /* raised cloth highlight and deep fold valley */
    fillBand(ctx, g, q0 + 0.05, q1, function (q) { return 0.20 + 0.055 * Math.sin(q * 12 + ph); },
      function (q) { return 0.30 + 0.055 * Math.sin(q * 12 + ph); }, C.tone, 0.80 * life);
    fillBand(ctx, g, q0 + 0.02, q1, function (q) { return 0.55 + 0.055 * Math.sin(q * 10 + ph + 1.4); },
      function (q) { return 0.65 + 0.055 * Math.sin(q * 10 + ph + 1.4); }, C.deep, 0.66 * life);
    fillBand(ctx, g, q0 + 0.10, q1, function (q) { return 0.725 + 0.04 * Math.sin(q * 9 + ph + 2.2); },
      function (q) { return 0.775 + 0.04 * Math.sin(q * 9 + ph + 2.2); }, edge, 0.60 * life);
    fillBand(ctx, g, q0 + 0.02, q1, 0.90, 0.995, C.ink, 0.72 * life);
    /* gold outer rim with white-heavy leading half */
    fillBand(ctx, g, q0, q1, 0, edgeTh, edge, 0.96 * life);
    fillBand(ctx, g, Math.max(q0, 0.46), q1, 0, edgeTh * 0.36, C.core, 0.86 * life);
    /* pale-blue guard rail, broken into 3 stitched runs */
    if (rail && !low) {
      var runs = [[0.16, 0.37], [0.42, 0.63], [0.68, 0.93]];
      for (var ri = 0; ri < runs.length; ri++) {
        var r0 = Math.max(q0, runs[ri][0]), r1 = runs[ri][1];
        if (r1 > r0 + 0.01) fillBand(ctx, g, r0, r1, 0.805, 0.855, C.blue, 0.82 * life);
      }
    }
    if (rail && low) fillBand(ctx, g, Math.max(q0, 0.30), 0.92, 0.805, 0.855, C.blue, 0.66 * life);
    /* white-hot core: starts slim, widens toward the head */
    var cs = Math.max(q0, coreStart);
    if (cs < 0.98) {
      fillBand(ctx, g, cs, q1, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 1.8;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) - h;
      }, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 1.8;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) + h;
      }, C.blueWhite, 0.32 * life);
      fillBand(ctx, g, cs, q1, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q));
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) - h;
      }, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q));
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) + h;
      }, C.core, 0.98 * life);
      fillBand(ctx, g, cs, q1, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 0.50;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) - h;
      }, function (q) {
        var h = coreHalf * (0.12 + 0.88 * smooth(coreStart, 1, q)) * 0.50;
        return 0.44 + 0.03 * Math.sin(q * 13 + ph) + h;
      }, C.white, 0.98 * life);
    }
    /* white-gold head cap + bevelled cut */
    fillBand(ctx, g, Math.max(q0, 0.948), 1, 0.06, 0.88, C.core, 0.96 * life);
    fillBand(ctx, g, Math.max(q0, 0.975), 1, 0.14, 0.76, C.white, 0.96 * life);
    /* inner gilded edge */
    fillBand(ctx, g, Math.max(q0, 0.50), 1, 0.905, 0.972, C.tone, 0.78 * life);
    /* cloth seams / fold creases */
    if (seams && !low) {
      var qs = [0.265, 0.405, 0.545, 0.685, 0.815];
      for (var si = 0; si < qs.length; si++) {
        var sq = qs[si];
        if (sq < q0 + 0.05) continue;
        fillBand(ctx, g, sq - 0.005, sq + 0.005, 0.12 + 0.02 * (si % 2), 0.76, C.deep, 0.42 * life);
        fillBand(ctx, g, sq + 0.008, sq + 0.014, 0.16, 0.36, C.rim, 0.44 * life);
      }
    }
    /* 2px stitched teeth on the outer rim + inner hem */
    if (!low) {
      var step = Math.max(2, Math.round(g.n / 12)), ti, tq, tp;
      for (ti = 1; ti < g.n; ti += step) {
        tq = q0 + (q1 - q0) * ti / g.n;
        tp = g.pt(tq, 0.02);
        fillRectSnap(ctx, tp[0], tp[1], 2, 2, (ti % 3 === 0) ? C.blueWhite : C.core, 0.78 * life);
        if (ti % 2 === 0) {
          tp = g.pt(tq, 0.94);
          fillRectSnap(ctx, tp[0], tp[1], 2, 2, (ti % 4 === 0) ? C.blue : C.tone, 0.60 * life);
        }
      }
    }
  }

  /* Curved ribbon geometry for rings / feathers. */
  function arcGeo(o) {
    var rOut = o.rOut, rIn = o.rOut - o.width, a0 = o.a0, a1 = o.a1;
    var sgn = a1 >= a0 ? 1 : -1, span = Math.abs(a1 - a0);
    var bevel = Math.min(0.085, span * 0.11);
    function prof(q) {
      q = clamp(q, 0, 1);
      if (q < 0.82) return 0.13 + 0.87 * Math.pow(q / 0.82, 1.25);
      return 1 - 0.17 * Math.pow((q - 0.82) / 0.18, 1.5);
    }
    function pt(q, t) {
      q = clamp(q, 0, 1); t = clamp(t, 0, 1);
      var a = a0 + (a1 - a0) * q + sgn * bevel * (0.5 - t) * smooth(0.74, 1, q);
      var r = rOut - o.width * prof(q) * t;
      return [snap(Math.cos(a) * r), snap(Math.sin(a) * r)];
    }
    return { pt: pt, n: Math.max(8, Math.min(80, Math.ceil(span * rOut / 5))), sgn: sgn, a0: a0, a1: a1, rOut: rOut, width: o.width };
  }

  /* One cloth-feather arc; can start with 2 torn tail chips. */
  function drawArcFeather(ctx, o, life, low, ph) {
    var g = arcGeo(o);
    var qBody = o.breaks ? 0.075 : 0;
    var body = o.body || C.body, edge = o.edge || C.rim;
    if (o.breaks) {
      fillBand(ctx, g, 0, 0.022, 0.12, 0.86, C.ink, 0.86 * life);
      fillBand(ctx, g, 0, 0.022, 0.26, 0.74, edge, 0.82 * life);
      fillBand(ctx, g, 0.032, 0.052, 0.18, 0.80, C.ink, 0.84 * life);
      fillBand(ctx, g, 0.032, 0.052, 0.32, 0.68, C.blueWhite, 0.80 * life);
    }
    fillBand(ctx, g, qBody, 1, 0, 1, C.ink, 0.97 * life);
    fillBand(ctx, g, qBody + 0.01, 1, 0.07, 0.91, body, 0.97 * life);
    fillBand(ctx, g, Math.max(qBody, 0.14), 1, function (q) { return 0.20 + 0.055 * Math.sin(q * 14 + ph); },
      function (q) { return 0.31 + 0.055 * Math.sin(q * 14 + ph); }, C.tone, 0.82 * life);
    fillBand(ctx, g, Math.max(qBody, 0.05), 1, function (q) { return 0.56 + 0.05 * Math.sin(q * 11 + ph + 1.2); },
      function (q) { return 0.66 + 0.05 * Math.sin(q * 11 + ph + 1.2); }, C.deep, 0.64 * life);
    fillBand(ctx, g, Math.max(qBody, 0.32), 1, function (q) { return 0.67 + 0.045 * Math.sin(q * 13 + ph + 2.1); },
      function (q) { return 0.73 + 0.045 * Math.sin(q * 13 + ph + 2.1); }, edge, 0.62 * life);
    fillBand(ctx, g, qBody, 1, 0, 0.065, edge, 0.96 * life);
    fillBand(ctx, g, Math.max(qBody, 0.46), 1, 0, 0.024, C.core, 0.84 * life);
    fillBand(ctx, g, qBody, 1, 0.925, 1, C.ink, 0.72 * life);
    if (o.rail !== false && !low) {
      fillBand(ctx, g, Math.max(qBody, 0.18), 0.46, 0.80, 0.86, o.rail || C.blue, 0.80 * life);
      fillBand(ctx, g, Math.max(qBody, 0.57), 0.93, 0.80, 0.86, o.rail || C.blue, 0.74 * life);
    }
    /* white-hot core */
    var cs = Math.max(qBody, o.coreStart == null ? 0.38 : o.coreStart);
    fillBand(ctx, g, cs, 1, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 1.7;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) - h;
    }, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 1.7;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) + h;
    }, C.blueWhite, 0.30 * life);
    fillBand(ctx, g, cs, 1, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q));
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) - h;
    }, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q));
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) + h;
    }, C.core, 0.98 * life);
    fillBand(ctx, g, cs, 1, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 0.48;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) - h;
    }, function (q) {
      var h = (o.coreHalf || 0.12) * (0.14 + 0.86 * smooth(cs, 1, q)) * 0.48;
      return 0.43 + 0.025 * Math.sin(q * 12 + ph) + h;
    }, C.white, 0.98 * life);
    /* head cap */
    fillBand(ctx, g, 0.946, 1, 0.06, 0.89, C.core, 0.95 * life);
    fillBand(ctx, g, 0.974, 1, 0.14, 0.77, C.white, 0.95 * life);
    fillBand(ctx, g, Math.max(qBody, 0.52), 1, 0.905, 0.972, C.tone, 0.76 * life);
    /* seams and rim pixels */
    if (!low) {
      var qs = [0.25, 0.42, 0.59, 0.76, 0.88], si, sq;
      for (si = 0; si < qs.length; si++) {
        sq = qs[si];
        if (sq < qBody + 0.04) continue;
        fillBand(ctx, g, sq - 0.006, sq + 0.006, 0.13, 0.78, C.deep, 0.40 * life);
        fillBand(ctx, g, sq + 0.009, sq + 0.016, 0.17, 0.35, edge, 0.42 * life);
      }
      var step = Math.max(2, Math.round(g.n / 12)), ti, tq, tp;
      for (ti = 1; ti < g.n; ti += step) {
        tq = qBody + (1 - qBody) * ti / g.n;
        tp = g.pt(tq, 0.024);
        fillRectSnap(ctx, tp[0], tp[1], 2, 2, (ti % 3 === 0) ? C.blueWhite : C.core, 0.72 * life);
      }
    }
    /* leading star (white with gold underlay) */
    var hp = g.pt(1, 0.35);
    var hs = o.headStar == null ? 0.11 : o.headStar;
    if (hs > 0) star4(ctx, hp[0], hp[1], (low ? 4.6 : 5.8) + hs * g.width, Math.atan2(hp[1], hp[0]), 0.95 * life, low, true);
  }

  /* Radial feather / banner blade, drawn from inner to outer; used by wards & fields. */
  function radialFeather(ctx, ang, r0, r1, halfW, o, life, low, ph) {
    var n = 10, i, q, rr, hw, aL, aR, ptsL = [], ptsR = [];
    var body = o.body || C.body, edge = o.edge || C.rim;
    var profile = function (q) {
      if (q < 0.82) return Math.pow(q / 0.82, 0.62);
      return 1 - 0.88 * Math.pow((q - 0.82) / 0.18, 1.35);
    };
    for (i = 0; i <= n; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(1, halfW * profile(q) * (1 + 0.06 * Math.sin(q * 8 + ph)));
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      aR = ang + Math.asin(clamp(hw / rr, -0.95, 0.95));
      ptsL.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
      ptsR.push([snap(Math.cos(aR) * rr), snap(Math.sin(aR) * rr)]);
    }
    var all = ptsL.concat(ptsR.slice().reverse());
    poly(ctx, all, C.ink, 0.96 * life);
    /* inner body, offset slightly toward leading (upper) edge */
    var inL = [], inR = [];
    for (i = 1; i < n; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(0.5, halfW * profile(q) * 0.76);
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      aR = ang + Math.asin(clamp(hw / rr, -0.95, 0.95));
      inL.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
      inR.push([snap(Math.cos(aR) * rr), snap(Math.sin(aR) * rr)]);
    }
    if (inL.length) poly(ctx, inL.concat(inR.slice().reverse()), body, 0.97 * life);
    /* central gold-trimmed highlight */
    var hiL = [], hiR = [];
    for (i = 2; i <= n - 1; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(0.4, halfW * profile(q) * 0.25);
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      aR = ang + Math.asin(clamp(hw / rr, -0.95, 0.95));
      hiL.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
      hiR.push([snap(Math.cos(aR) * rr), snap(Math.sin(aR) * rr)]);
    }
    if (hiL.length) {
      poly(ctx, hiL.concat(hiR.slice().reverse()), o.hi || C.tone, 0.87 * life);
      if (!low) {
        strokePx(ctx, hiL, C.core, 0.78 * life, 2);
      }
    }
    /* bright leading edge + 2px serration */
    var edgePts = [];
    for (i = 1; i <= n; i++) {
      q = i / n; rr = r0 + (r1 - r0) * q;
      hw = Math.max(1, halfW * profile(q));
      aL = ang - Math.asin(clamp(hw / rr, -0.95, 0.95));
      edgePts.push([snap(Math.cos(aL) * rr), snap(Math.sin(aL) * rr)]);
    }
    strokePx(ctx, edgePts, edge, 0.92 * life, 2);
    strokePx(ctx, edgePts.slice(Math.floor(n * 0.5)), C.core, 0.80 * life, 2);
    /* feather barb ticks */
    if (!low) {
      for (i = 2; i < n - 1; i += 2) {
        q = i / n; rr = r0 + (r1 - r0) * q;
        hw = halfW * profile(q);
        linePx(ctx, Math.cos(ang) * rr - Math.sin(ang) * hw * 0.52, Math.sin(ang) * rr + Math.cos(ang) * hw * 0.52,
          Math.cos(ang) * rr, Math.sin(ang) * rr, i % 4 === 0 ? C.blueWhite : edge, 0.58 * life, 2);
      }
    }
    /* tip star */
    if (o.tipStar !== false) {
      var px = Math.cos(ang) * (r1 - 1), py = Math.sin(ang) * (r1 - 1);
      star4(ctx, px, py, (low ? 4.4 : 5.2) + (o.tipBoost || 0), ang + PI / 2, 0.94 * life, low, o.warm !== false);
    }
    /* trailing tatter */
    if (!low && o.tatter) {
      var tt = [Math.cos(ang + 0.3) * (r0 + (r1 - r0) * 0.35), Math.sin(ang + 0.3) * (r0 + (r1 - r0) * 0.35)];
      fillRectSnap(ctx, tt[0], tt[1], 2, 4, C.blueWhite, 0.80 * life);
    }
  }

  /* ---------- small bell glyph ---------- */
  function bellGlyph(ctx, x, y, s, alpha, low, warm) {
    if (alpha <= 0.004 || s <= 1) return;
    function P(lx, ly) { return [x + lx * s, y + ly * s]; }
    var top = P(0, -1.12), shL = P(-0.42, -0.92), midL = P(-0.58, -0.18), flL = P(-0.90, 0.72);
    var lipL = P(-1.0, 0.80), lipR = P(1.0, 0.80), flR = P(0.90, 0.72), midR = P(0.58, -0.18), shR = P(0.42, -0.92);
    var body = [top, shL, midL, flL, lipL, lipR, flR, midR, shR];
    poly(ctx, [P(-0.16, -1.16), P(0.16, -1.16), P(0.20, -0.96), P(-0.20, -0.96)], C.ink, alpha);
    poly(ctx, body, C.deep, alpha);
    poly(ctx, [P(0, -1.0), P(-0.34, -0.82), P(-0.49, -0.16), P(-0.78, 0.64), P(0, 0.64), P(0, -1.0)], warm ? C.tone : C.rim, alpha * 0.95);
    poly(ctx, [P(0, -1.0), P(0.34, -0.82), P(0.49, -0.16), P(0.78, 0.64), P(0, 0.64), P(0, -1.0)], C.body, alpha * 0.95);
    poly(ctx, [P(-0.86, 0.72), P(0.86, 0.72), P(0.98, 0.82), P(-0.98, 0.82)], C.rim, alpha * 0.96);
    linePx(ctx, x, y - 0.96 * s, x, y + 0.58 * s, C.ink, alpha * 0.52, 2);
    linePx(ctx, P(-0.22, -0.72)[0], P(-0.22, -0.72)[1], P(-0.40, 0.40)[0], P(-0.40, 0.40)[1], C.core, alpha * 0.82, 2);
    if (!low) linePx(ctx, P(0.28, -0.64)[0], P(0.28, -0.64)[1], P(0.48, 0.46)[0], P(0.48, 0.46)[1], C.deep, alpha * 0.72, 2);
    /* clapper star */
    star4(ctx, x, y + 0.90 * s, Math.max(2.4, s * 0.32), 0.0, alpha * 0.96, low, warm);
    /* top loop */
    arcRunLocal(ctx, x, y - 1.06 * s, s * 0.30, PI * 1.04, PI * 1.96, C.ink, alpha * 0.95, 3);
    arcRunLocal(ctx, x, y - 1.06 * s, s * 0.30, PI * 1.10, PI * 1.90, C.rim, alpha * 0.90, 1.6);
  }
  function arcRunLocal(ctx, cx, cy, r, a0, a1, color, alpha, th) {
    if (alpha <= 0.004) return;
    var n = 10, i, a;
    ctx.beginPath();
    for (i = 0; i <= n; i++) { a = a0 + (a1 - a0) * i / n; if (i === 0) ctx.moveTo(snap(cx + Math.cos(a) * r), snap(cy + Math.sin(a) * r)); else ctx.lineTo(snap(cx + Math.cos(a) * r), snap(cy + Math.sin(a) * r)); }
    ctx.globalAlpha = clamp(alpha, 0, 1); ctx.strokeStyle = color; ctx.lineWidth = th; ctx.lineCap = 'butt'; ctx.stroke();
  }

  /* ================================================================== */
  /* 1) sweep.fan - six-winged battle standard                           */
  /* ================================================================== */
  function sweepFan(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R0 = +fx.radius; if (!(R0 > 20)) R0 = 148;
    var arc = +fx.arc; if (!(arc > 0)) arc = PI;
    if (arc > PI + 0.001) arc = PI;
    var ang = +fx.angle; if (!isFinite(ang)) ang = 0;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var Rdraw = Math.floor(R0 * CFG.reach / G) * G;
    if (Rdraw < 24) return false;
    var s = sweepSign(fx), ph = seedOf(fx);
    var headT = CFG.fanHead0 + (1 - CFG.fanHead0) * easeOut(clamp(u / CFG.fanHeadEnd, 0, 1));
    var tailT = CFG.fanTailMax * Math.pow(clamp((u - CFG.fanTailDelay) / (1 - CFG.fanTailDelay), 0, 1), CFG.fanTailPow);
    if (tailT > headT - 0.045) tailT = headT - 0.045;
    var span = headT - tailT;
    var life = (1 - CFG.fanFadeK * smooth(CFG.fanFadeStart, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var aBase = ang - s * arc * 0.5;
    var Wmain = Rdraw * CFG.fanWidthFrac;
    var qBody = Math.min(0.35, 0.055 + 0.26 * smooth(0.38, 0.96, u));
    var peel = smooth(0.44, 0.95, u);
    var gMain = fanGeo({
      Rdraw: Rdraw, Roff: 0, wMax: Wmain, tailInset: Rdraw * 0.085, aBase: aBase, s: s, arc: arc,
      p0: tailT, p1: headT, bevel: Math.min(0.14, span * arc * 0.19), ph: ph, wobAmp: Rdraw * 0.006
    });

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* localized head glow (bounded) */
    if (!low) {
      var gp = gMain.pt(0.96, 0.36);
      var gr = Math.min(R0 - Math.sqrt(gp[0] * gp[0] + gp[1] * gp[1]) - 2, Rdraw * 0.20);
      if (gr > 5) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var grd = ctx.createRadialGradient(gp[0], gp[1], 0, gp[0], gp[1], gr);
        grd.addColorStop(0, 'rgba(250,225,160,0.22)'); grd.addColorStop(0.55, 'rgba(202,144,55,0.10)'); grd.addColorStop(1, 'rgba(146,98,39,0)');
        ctx.fillStyle = grd; ctx.globalAlpha = clamp(life, 0, 1);
        ctx.beginPath(); ctx.arc(gp[0], gp[1], gr, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    /* secondary wings behind the main blade: mid then inner */
    var innerP0 = tailT + span * 0.42, innerP1 = headT - Math.min(0.07, span * 0.16);
    if (innerP1 > innerP0 + 0.04) {
      var gIn = fanGeo({
        Rdraw: Rdraw, Roff: Rdraw * 0.258, wMax: Rdraw * 0.056, tailInset: Rdraw * 0.045, aBase: aBase, s: s, arc: arc,
        p0: innerP0, p1: innerP1, bevel: 0.035, ph: ph + 1.7, wobAmp: Rdraw * 0.004
      });
      drawFanFeather(ctx, gIn, { q0: 0, body: C.deep, edge: C.tone, coreStart: 0.50, coreHalf: 0.13, rail: false, seams: false, isMain: false }, life * 0.91, low, ph + 1.7);
      if (!low) {
        var hpI = gIn.pt(1, 0.34);
        star4(ctx, hpI[0], hpI[1], 5.0, Math.atan2(hpI[1], hpI[0]), 0.88 * life, true, false);
      }
    }
    var midP0 = tailT + span * 0.20, midP1 = headT - Math.min(0.030, span * 0.075);
    if (midP1 > midP0 + 0.04) {
      var gMid = fanGeo({
        Rdraw: Rdraw, Roff: Rdraw * 0.148, wMax: Rdraw * 0.084, tailInset: Rdraw * 0.072, aBase: aBase, s: s, arc: arc,
        p0: midP0, p1: midP1, bevel: 0.07, ph: ph + 0.8, wobAmp: Rdraw * 0.005
      });
      drawFanFeather(ctx, gMid, { q0: 0, body: C.body, edge: C.rim, coreStart: 0.38, coreHalf: 0.115, rail: true, seams: true, isMain: false }, life * 0.96, low, ph + 0.8);
      if (!low) {
        var hpM = gMid.pt(1, 0.34);
        star4(ctx, hpM[0], hpM[1], 6.0, Math.atan2(hpM[1], hpM[0]), 0.92 * life, false, true);
      }
    }

    /* torn tail chips of the main wing (gap + drift as the cloth tears) */
    var tx = -Math.sin(aBase + s * arc * tailT) * s, ty = Math.cos(aBase + s * arc * tailT) * s;
    var rx = Math.cos(aBase + s * arc * tailT), ry = Math.sin(aBase + s * arc * tailT);
    var chips = [
      [0.0, 0.19 * qBody, C.rim, 1.0, 2.0],
      [0.28 * qBody, 0.44 * qBody, C.tone, 1.6, 1.2],
      [0.54 * qBody, 0.70 * qBody, C.blueWhite, 2.2, 0.7]
    ];
    for (var ci = 0; ci < chips.length; ci++) {
      var ch = chips[ci], dr = (2 + 3 * ci) * peel, dt = -(6 + 4 * ci) * peel;
      var dx = tx * dt + rx * dr, dy = ty * dt + ry * dr;
      fillBand(ctx, gMain, ch[0], ch[1], 0.02, 1.0, C.ink, 0.90 * life, dx, dy);
      fillBand(ctx, gMain, ch[0] + 0.01, ch[1] - 0.006, 0.12, 0.86, ch[2], 0.86 * life, dx, dy);
      var cp = gMain.pt(ch[1], 0.26);
      fillRectSnap(ctx, cp[0] + dx, cp[1] + dy, 2, 2, ci === 1 ? C.core : C.blue, 0.86 * life);
    }

    /* main blade */
    drawFanFeather(ctx, gMain, { q0: qBody, body: C.body, edge: C.rim, coreStart: 0.30, coreHalf: 0.135, rail: true, seams: true, isMain: true }, life, low, ph);

    /* small heraldic stars and blue-white crystals riding the main blade */
    if (!low) {
      var rideStars = [[0.26, 0.32, 3.6, 0], [0.52, 0.34, 4.2, 1], [0.74, 0.32, 4.6, 0], [0.90, 0.34, 5.0, 1]];
      for (var rsi = 0; rsi < rideStars.length; rsi++) {
        var rsd = rideStars[rsi];
        if (rsd[0] < qBody + 0.05) continue;
        var rsp = gMain.pt(rsd[0], rsd[1]);
        star4(ctx, rsp[0], rsp[1], rsd[2], Math.atan2(rsp[1], rsp[0]) + 0.3, 0.86 * life, false, rsd[3] === 1);
      }
      var rideCrystals = [[0.40, 0.68, 5.8, 2.6, 1], [0.64, 0.70, 6.6, 2.8, 0], [0.82, 0.68, 7.4, 3.0, 1]];
      for (var rci = 0; rci < rideCrystals.length; rci++) {
        var rcd = rideCrystals[rci];
        if (rcd[0] < qBody + 0.08) continue;
        var rcp = gMain.pt(rcd[0], rcd[1]);
        crystal(ctx, rcp[0], rcp[1], rcd[2], rcd[3], Math.atan2(rcp[1], rcp[0]) + (rci % 2 ? 0.5 : -0.4), 0.82 * life, false, rcd[4] === 1);
      }
    }

    /* three gold-blue tassel threads hanging from the torn tail, trailing backwards */
    if (!low) {
      for (var tsi = 0; tsi < 3; tsi++) {
        var tsq = clamp(qBody * (0.30 + 0.28 * tsi), 0.02, 0.95);
        var tsp = gMain.pt(tsq, 0.16 + tsi * 0.25);
        var tsa = aBase + s * arc * (tailT + span * tsq);
        var tdx = s * Math.sin(tsa), tdy = -s * Math.cos(tsa);
        var tsl = (12 + 4 * tsi) * (R0 / 148) * (1 - 0.25 * u);
        var tr = Math.sqrt(tsp[0] * tsp[0] + tsp[1] * tsp[1]);
        var tex = tsp[0] + tdx * tsl, tey = tsp[1] + tdy * tsl;
        var ter = Math.sqrt(tex * tex + tey * tey);
        if (ter > R0 - 4) { tex *= (R0 - 4) / ter; tey *= (R0 - 4) / ter; }
        linePx(ctx, tsp[0], tsp[1], tex, tey, tsi % 2 ? C.blue : C.tone, 0.70 * life, 2);
        fillRectSnap(ctx, tex, tey, 2, 2, C.core, 0.80 * life);
      }
    }

    /* tangent speed lines hanging off the trailing edge */
    var anchors = [0.08, 0.21, 0.35, 0.49, 0.63], useI = low ? [0, 2] : [0, 1, 2, 3, 4];
    for (var li = 0; li < useI.length; li++) {
      var idx = useI[li], qp = qBody + (1 - qBody) * anchors[idx];
      if (qp < 0.04) qp = 0.04;
      var ap = aBase + s * arc * (tailT + span * qp);
      var rp = Rdraw - Wmain * 0.38;
      var ax = Math.cos(ap) * rp, ay = Math.sin(ap) * rp;
      var ttx = -Math.sin(ap) * s, tty = Math.cos(ap) * s;
      var len = clamp((36 - 4 * idx) * (R0 / 148), 18, 40) * (1 - 0.38 * u);
      var bx = ax - ttx * len, by = ay - tty * len;
      var br = Math.sqrt(bx * bx + by * by);
      if (br > R0 - 6) { var f = (R0 - 6) / br; bx *= f; by *= f; }
      var la = (0.88 - 0.07 * idx) * (1 - 0.28 * u) * (1 - smooth(0.88, 0.995, u));
      linePx(ctx, ax, ay, bx, by, idx % 2 ? C.blueWhite : C.rim, la * life, 2);
      fillRectSnap(ctx, bx - ttx * 2, by - tty * 2, 2, 2, C.core, la * 0.86 * life);
    }

    /* sequential shed flecks: feather tatters + blue-white specks */
    var nF = low ? 3 : 11;
    for (var fi = 0; fi < nF; fi++) {
      var t0 = 0.20 + (0.62 / nF) * fi + 0.05 * hash(fi, ph * 11 + 3);
      var k = (u - t0) / (0.98 - t0);
      if (k <= 0 || k >= 1) continue;
      var aF = ang + (hash(fi, 23 + (fx.actionId | 0)) - 0.5) * arc * 0.84;
      var rF = Rdraw * (0.58 + 0.28 * hash(fi, 29 + (fx.actionId | 0)));
      var out = 4 + 16 * k;
      rF = Math.min(R0 - 5, rF + out);
      var px = Math.cos(aF) * rF + Math.cos(ang) * 10 * k;
      var py = Math.sin(aF) * rF + Math.sin(ang) * 10 * k;
      var pr = Math.sqrt(px * px + py * py);
      if (pr > R0 - 4) { px *= (R0 - 4) / pr; py *= (R0 - 4) / pr; }
      var fa = (1 - Math.pow(k, 1.9)) * (1 - smooth(0.94, 0.995, u)) * 0.92;
      var col = fi % 4 === 0 ? C.blueWhite : (fi % 3 === 0 ? C.core : (fi % 2 ? C.tone : C.rim));
      ctx.fillStyle = col; ctx.globalAlpha = clamp(fa * life, 0, 1);
      if (fi % 4 === 3) ctx.fillRect(snap(px) - 1, snap(py) - 2, 2, 4); else ctx.fillRect(snap(px) - 1, snap(py) - 1, 2, 2);
      if (!low && fi % 3 === 0) fillRectSnap(ctx, px - Math.cos(ang) * 3, py - Math.sin(ang) * 3, 2, 2, C.blue, fa * 0.55 * life);
    }

    /* head star + short forward spokes */
    var hk = 1 - smooth(0, 0.22, u);
    var hp = gMain.pt(1, 0.34);
    var hr = Math.sqrt(hp[0] * hp[0] + hp[1] * hp[1]);
    var hrA = Math.atan2(hp[1], hp[0]);
    var starA = (0.70 + 0.30 * hk) * (1 - smooth(0.86, 0.997, u)) * life;
    var maxR = Math.max(2, R0 - 4 - hr);
    var stR = Math.min((low ? 6.6 : 8.6) + 3.5 * hk, maxR);
    if (starA > 0.006 && stR > 2) star4(ctx, hp[0], hp[1], stR, hrA + PI / 2, starA, low, true);
    else if (starA > 0.006) star4(ctx, hp[0], hp[1], 2, hrA + PI / 2, starA, low, true);
    var rays = low ? 2 : 5;
    for (var ri = 0; ri < rays; ri++) {
      var ra = hrA + (ri - (rays - 1) / 2) * 0.32;
      var r1 = Math.min(R0 - 3, hr + 11 + 5 * hk + (ri % 2) * 3);
      linePx(ctx, Math.cos(ra) * (hr + 4), Math.sin(ra) * (hr + 4), Math.cos(ra) * r1, Math.sin(ra) * r1, ri === 2 ? C.core : (ri % 2 ? C.blueWhite : C.rim), starA * 0.86, 2);
    }
    /* tiny gold-blue head chips */
    if (!low) {
      var chipsH = [[1.0, -0.55, C.tone], [1.08, -0.20, C.blueWhite], [1.02, 0.48, C.rim], [0.92, 0.76, C.blue]];
      for (var hci = 0; hci < chipsH.length; hci++) {
        var rr0 = Math.min(R0 - 4, hr + chipsH[hci][0] * 5);
        var aa0 = hrA + chipsH[hci][1] * 0.34;
        fillRectSnap(ctx, Math.cos(aa0) * rr0, Math.sin(aa0) * rr0, 2, hci === 0 ? 4 : 2, chipsH[hci][2], starA * 0.84);
      }
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 2/4/7) banner rays: sweep.line / light.line / bell.line             */
  /* ================================================================== */
  function drawBannerRay(ctx, fx, u, low, mode) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var x = +fx.x, y = +fx.y, x2 = +fx.x2, y2 = +fx.y2;
    if (!isFinite(x2) || !isFinite(y2)) { x2 = x + 240; y2 = y; }
    var L = Math.sqrt((x2 - x) * (x2 - x) + (y2 - y) * (y2 - y));
    if (!(L > 2)) return false;
    var W = +fx.width; if (!(W > 4)) W = (mode === 'light' ? 38 : (mode === 'bell' ? 62 : 160));
    var ang = Math.atan2(y2 - y, x2 - x), ph = seedOf(fx);
    var hw = W * 0.5;
    var head0 = mode === 'sweep' ? CFG.lineHead0 : (mode === 'light' ? CFG.lightHead0 : CFG.bellHead0);
    var headEnd = mode === 'sweep' ? CFG.lineHeadEnd : (mode === 'light' ? CFG.lightHeadEnd : CFG.bellHeadEnd);
    var fadeStart = mode === 'sweep' ? CFG.lineFadeStart : (mode === 'light' ? 0.64 : 0.62);
    var headF = head0 + (1 - head0) * easeOut(clamp(u / headEnd, 0, 1));
    var maxHead = Math.max(4, L - 10);
    var head = Math.max(4, Math.min(maxHead, L * headF));
    var life = (1 - CFG.lineFadeK * smooth(fadeStart, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var seed = (fx.actionId | 0) * 1.7 + (fx.seed | 0);
    var i, k;

    ctx.save(); resetState(ctx); ctx.translate(snap(x), snap(y)); ctx.rotate(ang);

    /* small bounded leading glow */
    if (!low) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var gg = Math.min(28, Math.max(8, hw * 0.48));
      var rg = ctx.createRadialGradient(head, 0, 0, head, 0, gg);
      rg.addColorStop(0, 'rgba(250,225,160,0.20)'); rg.addColorStop(0.55, 'rgba(202,144,55,0.08)'); rg.addColorStop(1, 'rgba(146,98,39,0)');
      ctx.fillStyle = rg; ctx.globalAlpha = clamp(life, 0, 1);
      ctx.beginPath(); ctx.ellipse(head, 0, gg, Math.min(gg, hw * 0.76 + 2), 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    /* The banner-arrow is composed of a central spear, inner veils and two torn flank feathers. */
    var defs;
    if (W >= 96 && !low) {
      defs = [
        { fr: -0.70, hf: 0.108, lag: 38, start: 0.30, tailFrag: 0.17, outer: true },
        { fr: -0.34, hf: 0.150, lag: 15, start: 0.11, tailFrag: 0.05, outer: false },
        { fr: 0, hf: 0.180, lag: 0, start: 0, tailFrag: 0, outer: false, center: true },
        { fr: 0.34, hf: 0.150, lag: 15, start: 0.13, tailFrag: 0.03, outer: false },
        { fr: 0.70, hf: 0.108, lag: 38, start: 0.33, tailFrag: 0.15, outer: true }
      ];
    } else {
      defs = [
        { fr: -0.58, hf: 0.200, lag: 12, start: low ? 0.16 : 0.22, tailFrag: low ? 0.05 : 0.13, outer: true },
        { fr: 0, hf: 0.240, lag: 0, start: 0, tailFrag: 0, outer: false, center: true },
        { fr: 0.58, hf: 0.200, lag: 12, start: low ? 0.18 : 0.24, tailFrag: low ? 0.05 : 0.12, outer: true }
      ];
    }

    function streamerGeom(d, idx) {
      var hi = Math.max(6, head - d.lag * Math.max(0.6, W / 160) * Math.min(1, head / 52));
      var amp = hw * (0.030 + 0.024 * hash(idx + 1, seed + 5));
      var freq = 0.025 + 0.009 * hash(idx + 2, seed + 9);
      var phase = ph * 0.7 + idx * 1.31;
      var fr = d.fr, halfMax = d.hf * hw;
      function center(q) {
        var spread = 0.64 + 0.39 * smooth(0, 0.46, q);
        return fr * hw * spread + amp * Math.sin(q * hi * freq + phase) * (0.28 + 0.72 * q);
      }
      function half(q) {
        var p = Math.pow(Math.sin(PI * clamp(q * 0.85 + 0.065, 0, 1)), 0.54);
        var tip = 1 - 0.95 * Math.pow(smooth(0.90, 1, q), 1.25);
        return Math.max(1.1, halfMax * (0.22 + 0.78 * p) * tip);
      }
      function pt(q, side, scale, shift) {
        return [snap(q * hi), snap(center(q) + side * half(q) * (scale == null ? 1 : scale) + (shift || 0))];
      }
      return { hi: hi, center: center, half: half, pt: pt, n: Math.max(6, Math.min(72, Math.ceil(hi / 7))) };
    }
    function ribbonRange(ctx, g, ws, fill, alpha, shift, qa, qb) {
      if (alpha <= 0.004 || qb <= qa + 0.003) return;
      var n = Math.max(2, Math.round(g.n * (qb - qa)));
      ctx.beginPath();
      for (var j = 0; j <= n; j++) {
        var q = qa + (qb - qa) * j / n, p = g.pt(q, -1, ws, shift);
        if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      for (var j2 = n; j2 >= 0; j2--) {
        var q2 = qa + (qb - qa) * j2 / n, p2 = g.pt(q2, 1, ws, shift);
        ctx.lineTo(p2[0], p2[1]);
      }
      ctx.closePath(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fillStyle = fill; ctx.fill();
    }
    function edgeRange(ctx, g, side, scale, shift, qa, qb, color, alpha, th) {
      if (alpha <= 0.004 || qb <= qa + 0.003) return;
      var pts = [], n = Math.max(2, Math.round(g.n * (qb - qa)));
      for (var j = 0; j <= n; j++) {
        var q = qa + (qb - qa) * j / n;
        pts.push(g.pt(q, side, scale, shift));
      }
      strokePx(ctx, pts, color, alpha, th);
    }

    var geoms = [];
    for (i = 0; i < defs.length; i++) geoms[i] = streamerGeom(defs[i], i);

    /* outer veins behind the center spear */
    var order = [];
    for (i = 0; i < defs.length; i++) order.push(i);
    order.sort(function (a, b) { return Math.abs(defs[b].fr) - Math.abs(defs[a].fr); });

    for (var oi = 0; oi < order.length; oi++) {
      i = order[oi];
      var d = defs[i], g = geoms[i], isC = !!d.center, isOuter = !!d.outer;
      var qa = d.start || 0;
      var bodyCol = isC ? C.body : (isOuter && mode === 'light' ? C.tone : C.body);
      var hiCol = isC ? C.tone : (isOuter ? C.rim : C.tone);

      /* torn tail fragment: each feather has its own short tail, leaving a real gap before the main vane */
      if (d.tailFrag) {
        var qbT = d.tailFrag;
        ribbonRange(ctx, g, 1.0, C.ink, 0.92 * life, 0, 0, qbT);
        ribbonRange(ctx, g, 0.74, bodyCol, 0.94 * life, 0, 0.004, qbT - 0.01);
        ribbonRange(ctx, g, 0.30, hiCol, 0.82 * life, -g.half(0.06) * 0.16, 0.01, qbT * 0.82);
        edgeRange(ctx, g, -1, 1, 0, 0.002, qbT * 0.80, C.tone, 0.82 * life, 2);
        edgeRange(ctx, g, 1, 1, 0, 0.002, qbT * 0.80, C.blue, 0.74 * life, 2);
        var tp0 = g.pt(0, 0, 0, 0), tp1 = g.pt(qbT * 0.82, -1, 0.9, 0);
        star4(ctx, tp1[0], tp1[1], low ? 2.4 : 3.2, 0.4, 0.82 * life, false, i % 2 === 0);
        if (!low) linePx(ctx, tp0[0], tp0[1], tp0[0] + 2, tp0[1] + (i % 2 ? 2 : -2), C.tone, 0.72 * life, 2);
      }

      /* main body: deep hull + colored cloth + one highlight stripe */
      ribbonRange(ctx, g, 1.0, C.ink, 0.96 * life, 0, qa, 1);
      ribbonRange(ctx, g, 0.76, bodyCol, 0.96 * life, 0, qa + 0.004, 1);
      ribbonRange(ctx, g, 0.32, hiCol, 0.84 * life, -g.half(0.45) * 0.18, qa + 0.02, 1);
      if (!isC && !isOuter) {
        ribbonRange(ctx, g, 0.16, C.tone, 0.62 * life, g.half(0.56) * 0.30, qa + 0.02, 0.97);
      }
      /* color edges: gold top, blue under-rail */
      edgeRange(ctx, g, -1, 1, 0, qa + 0.01, 1, isC ? C.rim : C.tone, 0.90 * life, 2);
      edgeRange(ctx, g, 1, 1, 0, qa + 0.01, 1, C.blue, 0.80 * life, 2);
      if (!low && (isC || isOuter)) {
        edgeRange(ctx, g, -1, 0.45, -g.half(0.3) * 0.1, 0.55, 1, C.core, 0.62 * life, 1);
      }

      /* white-hot core on the center spear */
      if (isC) {
        ribbonRange(ctx, g, 0.34, C.blueWhite, 0.34 * life, 0, 0.18, 1);
        ribbonRange(ctx, g, 0.27 + (W > 160 ? 0.02 : 0), C.core, 0.97 * life, 0, 0.20, 1);
        ribbonRange(ctx, g, 0.12, C.white, 0.96 * life, 0, 0.28, 0.985);
        /* center gold underline stitch */
        if (!low) {
          var midStitch = [];
          for (k = 0; k <= g.n; k++) {
            var qm = 0.08 + 0.86 * k / g.n;
            var pm = g.pt(qm, 0, 0, 0);
            midStitch.push([pm[0], pm[1] + Math.max(2, g.half(qm) * 0.36)]);
          }
          strokePx(ctx, midStitch, C.deep, 0.62 * life, 2);
        }
      }

      /* cross folds, cut as 2px oblique stitches — fewer on outer feathers */
      if (!low) {
        var folds = isC ? [0.16, 0.30, 0.44, 0.58, 0.72, 0.86] : (isOuter ? [0.34, 0.58, 0.82] : [0.22, 0.40, 0.58, 0.76]);
        for (k = 0; k < folds.length; k++) {
          var qf = folds[k];
          if (qf < qa + 0.04 || qf > 0.94) continue;
          var pa = g.pt(qf, -1, 0.86, 0), pb = g.pt(qf, 1, 0.86, 0);
          var shf = (k % 2 ? 1 : -1) * Math.min(6, g.hi * 0.040);
          linePx(ctx, pa[0] + shf, pa[1], pb[0] - shf, pb[1], k % 2 ? C.rim : C.deep, (k % 2 ? 0.58 : 0.50) * life, 2);
        }
      }

      /* gold-white star nodes on the streamers */
      if (!low) {
        var nNode = isC ? 4 : (isOuter ? 2 : 2);
        for (k = 0; k < nNode; k++) {
          var qn = isC ? 0.29 + k * 0.21 : (isOuter ? 0.50 + k * 0.28 : 0.42 + k * 0.34);
          if (qn > 0.94 || qn < qa + 0.05) continue;
          var pn = g.pt(qn, 0, 0, 0);
          var rn = Math.min(4.6, Math.max(2.6, g.half(qn) * (isC ? 0.36 : 0.42)));
          star4(ctx, pn[0], pn[1], rn, qn * 1.4 + i, 0.88 * life, false, (k + i) % 2 === 0);
        }
      }
    }

    /* an S-shaped pennon ribbon weaving across all streamers */
    if (!low) {
      var ampW = Math.min(hw * 0.52, 38);
      for (var sri = 0; sri < 2; sri++) {
        var wavePts = [];
        var q0w = 0.12 + sri * 0.10, q1w = 0.84 - sri * 0.06;
        var phW = ph * 0.7 + sri * 2.1;
        for (k = 0; k <= 26; k++) {
          var qw = q0w + (q1w - q0w) * k / 26;
          var xw = qw * head;
          var yw = Math.sin(qw * PI * (2.4 + sri * 0.5) + phW) * ampW * (0.30 + 0.70 * Math.sin(PI * qw));
          if (sri === 1) yw *= 0.72;
          yw = clamp(yw, -hw * 0.80, hw * 0.80);
          wavePts.push([snap(xw), snap(yw)]);
        }
        strokePx(ctx, wavePts, C.deep, 0.56 * life, 2.8);
        strokePx(ctx, wavePts, sri ? C.aqua : C.tone, 0.78 * life, 1.4);
        var wEnd = wavePts[wavePts.length - 1];
        star4(ctx, wEnd[0], wEnd[1], 3.2, 0.3 + sri, 0.82 * life, false, sri === 0);
      }
    }

    /* flared flag feathers around the tip: deep hull, gold body, white core */
    var tipx = Math.min(L - 3, head + 1);
    var hh = Math.min(hw * 0.86, Math.max(10, W * 0.28));
    var finL = Math.min(38, Math.max(14, hw * 0.48));
    var fins = [
      [1.0, C.ink, 1.22, 0], [0.78, C.tone, 0.96, 0], [0.44, C.core, 0.66, 0],
      [1.0, C.ink, 1.22, 1], [0.78, C.body, 0.96, 1], [0.42, C.blueWhite, 0.64, 1]
    ];
    for (k = 0; k < fins.length; k++) {
      var sideF = fins[k][3] ? 1 : -1, fillF = fins[k][1], scF = fins[k][2];
      var backF = fins[k][0];
      var fpts = [
        [tipx, 0],
        [tipx - finL * 0.34, sideF * hh * scF],
        [tipx - finL * backF - (k % 2 ? 3 : 0), sideF * hh * scF * 0.78],
        [tipx - finL * backF * 0.56, sideF * hh * scF * 0.32],
        [tipx - finL * 0.28, sideF * hh * scF * 0.08]
      ];
      poly(ctx, fpts, fillF, (k < 3 ? 0.93 : 0.90) * life);
    }
    /* tiny gold tassels hanging from the fins */
    if (!low) {
      for (k = 0; k < 4; k++) {
        var sideT = k % 2 ? 1 : -1, baseT = tipx - finL * (0.62 + 0.10 * k);
        linePx(ctx, baseT, sideT * hh * 0.72, baseT - 8 - k * 2, sideT * (hh * 0.86 + 6), k % 2 ? C.tone : C.blueWhite, 0.74 * life, 2);
        fillRectSnap(ctx, baseT - 8 - k * 2, sideT * (hh * 0.86 + 6), 2, 2, C.core, 0.84 * life);
      }
    }

    /* speed lines trailing outward, 18-40px, 2px grid */
    var sAnchors = [0.18, 0.32, 0.46, 0.60, 0.74];
    for (k = 0; k < (low ? 2 : 5); k++) {
      var qA = sAnchors[k], sideS = k % 2 ? 1 : -1;
      var sx = head * qA, sy = sideS * (hw * 0.66 + 3 + k * 2);
      sy = clamp(sy, -hw * 0.98, hw * 0.98);
      var ln = clamp((40 - 4 * k) * Math.max(0.65, W / 160), 18, 42) * (1 - 0.36 * u);
      var ex = Math.max(2, sx - ln), ey = sy + sideS * 3 * Math.sin(k + ph);
      ey = clamp(ey, -hw * 0.99, hw * 0.99);
      linePx(ctx, sx, sy, ex, ey, k % 2 ? C.blueWhite : C.tone, (0.80 - 0.06 * k) * (1 - 0.28 * u) * life, 2);
      fillRectSnap(ctx, ex, ey, 2, 2, C.core, 0.78 * life);
    }

    /* tail tassels behind the flag root (inside the true strip) */
    if (!low) {
      for (k = 0; k < 4; k++) {
        var ty = (k - 1.5) * hw * 0.30;
        var tl = 16 + 8 * (k % 2);
        linePx(ctx, 3, ty, 3 + tl, ty + 3 * Math.sin(k * 2 + ph), k % 2 ? C.tone : C.blue, 0.66 * life, 2);
        fillRectSnap(ctx, 3 + tl, ty + 3 * Math.sin(k * 2 + ph), 2, 2, C.core, 0.80 * life);
      }
    }

    /* cloth / star flecks, including 2x4 tatter bits */
    var nF = low ? 3 : 12;
    for (k = 0; k < nF; k++) {
      var t0 = 0.14 + (0.70 / nF) * k + 0.04 * hash(k, seed + 19);
      var kk = (u - t0) / (0.96 - t0);
      if (kk <= 0 || kk >= 1) continue;
      var fy = (hash(k, seed + 31) - 0.5) * hw * 1.72 + 3 * Math.sin(kk * 5 + k);
      fy = clamp(fy, -hw + 2, hw - 2);
      var fxx = Math.min(L - 3, head + 4 + kk * (18 + 30 * hash(k, seed + 37)));
      var fa = (1 - Math.pow(kk, 2.0)) * (1 - smooth(0.93, 0.995, u)) * 0.92;
      var fc = k % 4 === 0 ? C.blueWhite : (k % 3 === 0 ? C.core : (k % 2 ? C.tone : C.rim));
      ctx.fillStyle = fc; ctx.globalAlpha = clamp(fa * life, 0, 1);
      if (k % 4 === 2) ctx.fillRect(snap(fxx) - 1, snap(fy) - 2, 2, 4); else ctx.fillRect(snap(fxx) - 1, snap(fy) - 1, 2, 2);
      if (!low && k % 3 === 0) fillRectSnap(ctx, fxx - 4, fy, 2, 2, C.body, fa * 0.5 * life);
    }

    /* bell motif at the tip for bell rays, otherwise the white-gold head star */
    if (mode === 'bell') {
      var bs = clamp(W * 0.22, 8, 17);
      bellGlyph(ctx, head - bs * 1.0, 0, bs * 0.72, life * 0.96, low, true);
      for (k = 0; k < 2; k++) {
        var sideB = k ? 1 : -1, waveB = [];
        for (var wb = 0; wb <= 12; wb++) {
          var qb = wb / 12;
          waveB.push([snap(head - 18 - qb * Math.min(64, L * 0.20)), snap(sideB * Math.sin(qb * PI) * Math.max(8, hw * 0.34))]);
        }
        strokePx(ctx, waveB, k ? C.blue : C.tone, 0.74 * life, 2);
      }
      star4(ctx, head - 5, 0, low ? 5.4 : 7.0, 0, 0.94 * life, low, true);
    } else {
      var hk = 1 - smooth(0, 0.22, u);
      var hs = (low ? 6.2 : 8.0) + 3.4 * hk;
      var starA = (0.70 + 0.30 * hk) * (1 - smooth(0.86, 0.997, u)) * life;
      if (starA > 0.006) {
        star4(ctx, Math.min(L - 5, head - 1), 0, Math.min(hs, Math.max(2, L - head - 2)), 0.0, starA, low, true);
        if (!low) {
          star4(ctx, Math.min(L - 5, head - hw * 0.32), -hw * 0.62, Math.min(4.6, Math.max(2.4, hw * 0.30)), 0.3, starA * 0.82, false, false);
          star4(ctx, Math.min(L - 5, head - hw * 0.40), hw * 0.60, Math.min(4.2, Math.max(2.2, hw * 0.26)), -0.2, starA * 0.78, false, true);
        }
        var rays = low ? 2 : 5;
        for (k = 0; k < rays; k++) {
          var ra = -0.70 + k * (1.40 / Math.max(1, rays - 1));
          var rlen = Math.min(Math.max(8, L - head - 2), (16 + 7 * (1 - smooth(0, 0.25, u))) * Math.max(0.75, W / 160));
          linePx(ctx, Math.min(L - 4, head), 0, Math.min(L - 2, head + Math.cos(ra) * rlen), Math.sin(ra) * rlen, k % 2 ? C.blueWhite : C.tone, starA * 0.84, 2);
        }
      }
    }

    ctx.restore();
    return true;
  }
  function sweepLine(ctx, fx, u, low, state, env) { return drawBannerRay(ctx, fx, u, low, 'sweep'); }
  function lightLine(ctx, fx, u, low, state, env) { return drawBannerRay(ctx, fx, u, low, 'light'); }
  function bellLine(ctx, fx, u, low, state, env) { return drawBannerRay(ctx, fx, u, low, 'bell'); }

  /* ================================================================== */
  /* 3) sweep.ring - four cloth feathers orbiting outward                */
  /* ================================================================== */
  function sweepRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 12)) R = 166;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.70 + 0.18 * easeOut(clamp(u / 0.42, 0, 1)));
    var life = (1 - CFG.ringFadeK * smooth(CFG.ringFadeStart, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;
    var arms = low ? 3 : 4;
    var rot = ph + dir * (0.25 + u * 0.95);
    var gap = 0.44;
    var width = Math.max(8, rr * 0.145);
    var i, a0, a1;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* broken inner orbit + central banner cross */
    var innerR = rr * 0.52;
    for (i = 0; i < 3; i++) {
      a0 = -rot * 0.8 + i * TAU / 3 + 0.18;
      a1 = a0 + TAU / 3 - 0.68;
      arcRun(ctx, innerR, a0, a1, C.blue, 0.56 * life, 1.6);
      if (!low) arcRun(ctx, innerR, a0 + 0.12, a1 - 0.16, C.core, 0.42 * life, 1);
    }
    linePx(ctx, 0, -innerR * 0.62, 0, innerR * 0.62, C.ink, 0.9 * life, 5);
    linePx(ctx, 0, -innerR * 0.62, 0, innerR * 0.62, C.rim, 0.96 * life, 2);
    linePx(ctx, -innerR * 0.46, -innerR * 0.12, innerR * 0.46, -innerR * 0.12, C.ink, 0.9 * life, 5);
    linePx(ctx, -innerR * 0.46, -innerR * 0.12, innerR * 0.46, -innerR * 0.12, C.rim, 0.96 * life, 2);
    star4(ctx, 0, 0, Math.max(5, innerR * 0.22), 0.3, 0.96 * life, low, true);

    for (i = 0; i < arms; i++) {
      a0 = rot + i * TAU / arms + gap * 0.52;
      a1 = rot + (i + 1) * TAU / arms - gap * 0.52;
      var rOut = rr + (i % 2 ? 3 : 0);
      var o = {
        rOut: Math.min(R * 0.86, rOut), width: width * (i % 2 ? 0.86 : 1), a0: a0, a1: a1,
        body: i % 2 ? C.tone : C.body, edge: C.rim, rail: C.blue, coreStart: 0.30, coreHalf: 0.11,
        breaks: !low, headStar: 0.13
      };
      drawArcFeather(ctx, o, life, low, ph + i * 0.8);
      /* short tangent wake from each leading tip */
      var hp = [Math.cos(a1) * o.rOut, Math.sin(a1) * o.rOut];
      var tx = -Math.sin(a1) * dir, ty = Math.cos(a1) * dir;
      linePx(ctx, hp[0] - tx * 4, hp[1] - ty * 4, hp[0] - tx * 20, hp[1] - ty * 20, C.blueWhite, (low ? 0.55 : 0.78) * life, 2);
      fillRectSnap(ctx, hp[0] - tx * 24, hp[1] - ty * 24, 2, 2, C.tone, 0.78 * life);
    }

    /* chipped cloth flecks all around, trailing the orbit */
    var nF = low ? 3 : 10;
    for (i = 0; i < nF; i++) {
      var t0 = 0.05 + 0.075 * i;
      var k = (u - t0) / (0.96 - t0);
      if (k <= 0 || k >= 1) continue;
      var a = ph + i * TAU / nF + dir * 0.45 + hash(i, ph * 5) * 0.28;
      var d = Math.min(R - 3, rr + 4 + 11 * k);
      var fa = (1 - k) * 0.92 * life;
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim);
      ctx.globalAlpha = clamp(fa, 0, 1);
      if (i % 5 === 0) ctx.fillRect(snap(Math.cos(a) * d) - 1, snap(Math.sin(a) * d) - 2, 2, 4);
      else ctx.fillRect(snap(Math.cos(a) * d) - 1, snap(Math.sin(a) * d) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 5) light.ring - six-petal pennant halo                              */
  /* ================================================================== */
  function lightRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 12)) R = 74;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.68 + 0.18 * easeOut(clamp(u / 0.42, 0, 1)));
    var life = (1 - CFG.ringFadeK * smooth(0.62, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;
    var petals = low ? 3 : 6;
    var rot = ph + dir * (0.1 + u * 0.75);
    var start = -dir * 0.2;
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* two broken astral arcs behind the petals (not closed circles) */
    for (i = 0; i < 2; i++) {
      var aA = rot + i * PI + 0.22;
      arcRun(ctx, rr * 0.94, aA, aA + PI * 0.72, C.blue, (i ? 0.42 : 0.62) * life, 1.4);
      arcRun(ctx, rr * 0.94, aA + 0.2, aA + PI * 0.66, C.core, 0.38 * life, 1);
    }

    /* six radial feather pennants, each with its own sweep delay */
    for (i = 0; i < petals; i++) {
      var a = rot + start + i * TAU / petals;
      var rStart = rr * 0.26, rEnd = Math.min(R * 0.88, rr * (0.78 + 0.08 * (i % 2)));
      if (rEnd - rStart < 6) continue;
      radialFeather(ctx, a, rStart, rEnd, Math.max(3.2, R * 0.095), {
        body: i % 2 ? C.body : C.tone, hi: i % 2 ? C.rim : C.tone, edge: C.rim,
        tipStar: i % 3 === 0, tatter: true, warm: i % 2 === 0, tipBoost: i === 0 ? 1.2 : 0
      }, life * (0.84 + 0.16 * (i === 0 ? 1 : 0)), low, ph + i * 0.9);
      /* blue-white guard wisp along one flank */
      if (!low) {
        var w1 = Math.cos(a - 0.24) * rEnd * 0.38, w2 = Math.sin(a - 0.24) * rEnd * 0.38;
        var w3 = Math.cos(a - 0.17) * rEnd * 0.84, w4 = Math.sin(a - 0.17) * rEnd * 0.84;
        linePx(ctx, w1, w2, w3, w4, C.blueWhite, 0.58 * life, 2);
      }
    }

    /* central cross-star, small and bright */
    var cs = Math.max(6, R * 0.20);
    linePx(ctx, 0, -cs, 0, cs, C.ink, 0.92 * life, 5);
    linePx(ctx, 0, -cs, 0, cs, C.rim, 0.95 * life, 2);
    linePx(ctx, -cs * 0.58, -cs * 0.14, cs * 0.58, -cs * 0.14, C.ink, 0.92 * life, 5);
    linePx(ctx, -cs * 0.58, -cs * 0.14, cs * 0.58, -cs * 0.14, C.rim, 0.95 * life, 2);
    star4(ctx, 0, 0, Math.max(4.2, cs * 0.44), rot * 0.6, 0.96 * life, low, true);

    /* rising gold and blue flecks */
    var nF = low ? 2 : 8;
    for (i = 0; i < nF; i++) {
      var t0 = 0.06 + 0.08 * i;
      var kk = (u - t0) / (0.95 - t0);
      if (kk <= 0 || kk >= 1) continue;
      var aa = ph + i * 2.39996, dd = rr * (0.34 + 0.48 * hash(i, ph * 7 + 2));
      var fx0 = Math.cos(aa) * dd, fy0 = Math.sin(aa) * dd - (8 + 4 * (i % 3)) * kk;
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim);
      ctx.globalAlpha = clamp(Math.sin(PI * kk) * 0.86 * life, 0, 1);
      ctx.fillRect(snap(fx0) - 1, snap(fy0) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 6) bell.ring - asymmetric chime cloth arcs + bell glyph             */
  /* ================================================================== */
  function bellRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 92;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.62 + 0.24 * easeOut(clamp(u / 0.44, 0, 1)));
    var life = (1 - CFG.ringFadeK * smooth(0.58, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* main toll wave: one asymmetric ribbon, open at the lower-left */
    var a0 = -2.34 + ph * 0.1, span = 3.66;
    drawArcFeather(ctx, {
      rOut: Math.min(R * 0.86, rr), width: Math.max(7, R * 0.095), a0: a0, a1: a0 + span,
      body: C.body, edge: C.rim, rail: C.blue, coreStart: 0.28, coreHalf: 0.11, breaks: !low, headStar: 0.13
    }, life, low, ph);
    /* second and third echoes, shorter and counter-set */
    if (!low) {
      drawArcFeather(ctx, {
        rOut: Math.min(R * 0.72, rr * 0.78), width: Math.max(5, R * 0.055), a0: a0 + span + 0.52, a1: a0 + span + 0.52 + 1.55,
        body: C.tone, edge: C.rim, rail: C.blue, coreStart: 0.38, coreHalf: 0.10, breaks: false, headStar: 0.10
      }, life * 0.88, true, ph + 1.1);
      drawArcFeather(ctx, {
        rOut: Math.min(R * 0.54, rr * 0.56), width: Math.max(4, R * 0.04), a0: a0 - 1.28, a1: a0 - 0.18,
        body: C.blueDim, edge: C.blueWhite, rail: C.blue, coreStart: 0.34, coreHalf: 0.10, breaks: false, headStar: 0.09
      }, life * 0.82, true, ph + 2.3);
    }
    /* a few radiating pennant spikes from the wave head */
    for (var i = 0; i < (low ? 3 : 6); i++) {
      var aa = a0 + span + 0.16 + i * 0.26;
      var r1 = Math.min(R - 3, rr + 8 + (i % 2 ? 6 : 11));
      linePx(ctx, Math.cos(aa) * (rr - 2), Math.sin(aa) * (rr - 2), Math.cos(aa) * r1, Math.sin(aa) * r1, i % 2 ? C.rim : C.tone, 0.76 * life, 2);
      fillRectSnap(ctx, Math.cos(aa) * r1, Math.sin(aa) * r1, 2, 2, i % 3 === 0 ? C.blueWhite : C.core, 0.86 * life);
    }

    /* central bell with white clapper star */
    var bs = Math.max(9, Math.min(30, R * 0.26));
    bellGlyph(ctx, 0, -bs * 0.08, bs, life, low, true);

    /* falling chime flecks */
    var nF = low ? 2 : 9;
    for (i = 0; i < nF; i++) {
      var t0 = 0.06 + 0.08 * i, k = (u - t0) / (0.95 - t0);
      if (k <= 0 || k >= 1) continue;
      var aF = ph + i * TAU / nF + dir * 0.4 * k;
      var dF = Math.min(R - 3, rr * 0.72 + 8 * k + 4 * hash(i, ph * 3));
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim);
      ctx.globalAlpha = clamp((1 - k) * 0.88 * life, 0, 1);
      ctx.fillRect(snap(Math.cos(aF) * dF) - 1, snap(Math.sin(aF) * dF) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 8) flag.ring - small pennant spark at the banner foot              */
  /* ================================================================== */
  function flagRing(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 36;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var rr = R * (0.68 + 0.22 * easeOut(clamp(u / 0.34, 0, 1)));
    var life = (1 - CFG.fieldFadeK * smooth(0.70, 0.98, u)) * endFade(u);
    if (life <= 0.003) return true;
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));
    /* 2-3 small cloth feathers peeled around the flag foot */
    var arms = low ? 2 : 3;
    var rot = ph + dir * (0.2 + u * 0.9);
    for (i = 0; i < arms; i++) {
      var a0 = rot + i * TAU / arms + 0.22, a1 = a0 + TAU / arms - 0.66;
      drawArcFeather(ctx, {
        rOut: Math.min(R - 3, rr), width: Math.max(4, R * 0.20), a0: a0, a1: a1,
        body: i % 2 ? C.tone : C.body, edge: C.rim, rail: C.blue, coreStart: 0.32, coreHalf: 0.11, breaks: false, headStar: 0.10
      }, life * 0.94, low, ph + i * 0.9);
    }
    /* tiny banner pole with swallow-tail pennant */
    var poleH = R * 0.56, pw = R * 0.34;
    linePx(ctx, -R * 0.16, -poleH, -R * 0.16, poleH * 0.58, C.deep, 0.9 * life, 4);
    linePx(ctx, -R * 0.16, -poleH, -R * 0.16, poleH * 0.58, C.rim, 0.96 * life, 2);
    var p0 = [-R * 0.16, -poleH], p1 = [R * 0.12, -poleH + R * 0.16], p2 = [-R * 0.16, -poleH + R * 0.38];
    poly(ctx, [p0, [p0[0] + pw, p0[1] + R * 0.12], [p0[0] + pw * 0.84, p0[1] + R * 0.26], [p0[0] + pw * 0.58, p0[1] + R * 0.26], p1, p2, p0], C.ink, 0.92 * life);
    poly(ctx, [[p0[0] + 2, p0[1] + 2], [p0[0] + pw - 3, p0[1] + R * 0.14], [p0[0] + pw * 0.58, p0[1] + R * 0.25], [p0[0] + 2, p0[1] + R * 0.36]], C.tone, 0.9 * life);
    star4(ctx, -R * 0.16, -poleH, Math.max(3.6, R * 0.17), 0.2, 0.95 * life, low, true);
    /* gold-blue chips around */
    for (i = 0; i < (low ? 2 : 7); i++) {
      var t0 = 0.03 + 0.1 * i, k = (u - t0) / (0.95 - t0);
      if (k <= 0 || k >= 1) continue;
      var aa = ph + i * 2.39996 + dir * 0.25, dd = Math.min(R - 2, rr * 0.55 + 6 * k + 2 * hash(i, ph + 3));
      fillRectSnap(ctx, Math.cos(aa) * dd, Math.sin(aa) * dd - 3 * k, 2, 2, i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.rim), (1 - k) * 0.9 * life);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 9) safe.area - sanctuary field of inward-leaning banner feathers     */
  /* ================================================================== */
  function safeArea(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 138;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var life = (1 - CFG.fieldFadeK * smooth(CFG.fieldFadeStart, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.66 + 0.34 * smooth(0, 0.12, u);
    var rr = R * (0.84 + 0.09 * easeOut(clamp(u / 0.22, 0, 1)));
    var rot = ph * 0.4 + dir * (0.15 + u * 0.48);
    var big = R >= 100;
    var i, a;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* faint ground halo, strictly below readable lines */
    ctx.globalAlpha = clamp(0.055 * life * appear, 0, 1);
    ctx.fillStyle = C.tone;
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();

    /* outer ring split into 12 gapped arcs with gold ends */
    var segs = low ? 6 : 12;
    for (i = 0; i < segs; i++) {
      var a0 = rot + i * TAU / segs + 0.075, a1 = rot + (i + 1) * TAU / segs - 0.075;
      arcRun(ctx, rr, a0, a1, C.deep, 0.84 * life * appear, 4);
      arcRun(ctx, rr, a0, a1, i % 2 ? C.tone : C.blue, 0.84 * life * appear, 2);
      if (!low) arcRun(ctx, rr - 2, a0 + 0.05, a1 - 0.05, C.core, 0.52 * life * appear, 1);
      var ep = [Math.cos(a0) * rr, Math.sin(a0) * rr];
      star4(ctx, ep[0], ep[1], low ? 2.4 : 3.0 + (i % 3 === 0 ? 0.8 : 0), a0, 0.82 * life * appear, low, i % 2 === 0);
    }

    /* inward-leaning pennants: 8 markers (4 tall, 4 short) */
    var markers = low ? 4 : 8;
    for (i = 0; i < markers; i++) {
      a = rot + PI / 8 + i * TAU / markers;
      var long = (i % 2 === 0);
      var rO = Math.min(R - 4, rr * (long ? 0.92 : 0.80));
      var rI = R * (long ? 0.46 : 0.60);
      radialFeather(ctx, a + PI, rI, rO, R * (long ? 0.060 : 0.040), {
        body: long ? C.body : C.tone, hi: long ? C.tone : C.rim, edge: C.rim,
        tipStar: long, tatter: !low, warm: long, tipBoost: long ? 0.5 : 0
      }, life * appear, low, ph + i * 0.9);
    }

    /* inner tilted orbit + 2 partial arcs */
    ellipseRun(ctx, rr * 0.52, rr * 0.25, rot * 0.8, -0.44, 2.35, C.deep, 0.54 * life * appear, 3);
    ellipseRun(ctx, rr * 0.52, rr * 0.25, rot * 0.8, -0.36, 2.22, C.blue, 0.62 * life * appear, 1.6);
    ellipseRun(ctx, rr * 0.52, rr * 0.25, rot * 0.8, 2.75, 4.08, C.tone, 0.60 * life * appear, 1.4);
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ae = rot + i * TAU / 4 + 0.5;
      var ep2 = ellipsePoint(rr * 0.52, rr * 0.25, rot * 0.8, ae);
      star4(ctx, ep2[0], ep2[1], low ? 2.6 : 3.6, ae + 0.2, 0.82 * life * appear, low, i % 2 === 0);
    }

    /* center: cross-and-standard crest */
    var cs = Math.max(8, R * 0.13);
    linePx(ctx, 0, -cs, 0, cs, C.ink, 0.92 * life * appear, 6);
    linePx(ctx, 0, -cs, 0, cs, C.rim, 0.96 * life * appear, 2);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.ink, 0.92 * life * appear, 6);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.rim, 0.96 * life * appear, 2);
    star4(ctx, 0, 0, Math.max(4.2, cs * 0.40), rot * 0.6, 0.96 * life * appear, low, true);
    if (!low) crystal(ctx, 0, -cs * 0.72, 3.2, 5.6, 0, 0.84 * life * appear, false, false);

    /* blessing flecks rising */
    var nF = low ? 2 : (big ? 10 : 7);
    for (i = 0; i < nF; i++) {
      var t0 = i / nF, kk = (u + t0) % 1;
      a = ph + i * 2.39996;
      var dd = rr * (0.28 + 0.58 * hash(i, ph * 9 + 1));
      var xx2 = Math.cos(a) * dd, yy2 = Math.sin(a) * dd - 7 * ((i % 3) + 1) * kk - 2;
      ctx.fillStyle = i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.blueWhite);
      ctx.globalAlpha = clamp(Math.sin(PI * kk) * 0.80 * life * (0.65 + 0.35 * appear), 0, 1);
      ctx.fillRect(snap(xx2) - 1, snap(yy2) - 1, 2, 2);
      if (!low && i % 2 === 0) ctx.fillRect(snap(xx2) - 1, snap(yy2) - 3, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* La Pucelle NP shared pieces: cast-shared plate + white-gold flash   */
  /* ================================================================== */
  /* ================================================================== */
  /* Cast-shared NP nameplate + bounded screen-centre release flash.      */
  /* Same geometry / type stack as artoria/alter/castoria/jalter/kiyohime */
  /* /elizabeth: 1024-space top-centre, Georgia EN + Microsoft YaHei sub. */
  /* ================================================================== */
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
    ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]); ctx.globalAlpha = clamp(alpha, 0, 1);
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

  /* Bounded screen-centre release flash (canvas space): no full-screen wash, low tier keeps ~half. */
  function centerFlash(ctx, alpha, k, low, spec) {
    if (alpha <= 0.004) return;
    var cw = (ctx.canvas && +ctx.canvas.width) || 1024, ch = (ctx.canvas && +ctx.canvas.height) || 576;
    var cx = cw * 0.5, cy = ch * 0.5;
    var W = Math.min(cw * (0.30 + 0.24 * k), cw * 0.62), H = Math.min(ch * (0.16 + 0.16 * k), ch * 0.44);
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = spec.pale || '#fff';
    ctx.globalAlpha = clamp(alpha * (low ? 0.30 : 0.62), 0, 1);
    ctx.fillRect(snap(cx - W * 0.5), snap(cy - H * 0.5), Math.round(W / 2) * 2, Math.round(H / 2) * 2);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = clamp(alpha * (low ? 0.22 : 0.50), 0, 1);
    var w2 = W * 0.42, h2 = H * 0.34;
    ctx.fillRect(snap(cx - w2 * 0.5), snap(cy - h2 * 0.5), Math.round(w2 / 2) * 2, Math.round(h2 / 2) * 2);
    var sw = Math.min(cw * 0.86, cw * (0.5 + 0.3 * k)), sh = Math.max(4, Math.round((low ? 6 : 10) * (1 - 0.4 * k) / 2) * 2);
    ctx.globalAlpha = clamp(alpha * (low ? 0.20 : 0.46), 0, 1);
    ctx.fillStyle = spec.gold || '#fff';
    ctx.fillRect(snap(cx - sw * 0.5), snap(cy - sh * 0.5), Math.round(sw / 2) * 2, sh);
    ctx.restore();
  }

  /* Bounded white-gold release flash: normal = radial core + 8-point star; low = flat core. */
  function npFlash(ctx, x, y, R, k, low, mid, outer) {
    if (k <= 0.01) return;
    k = clamp(k, 0, 1);
    var rr = R * (0.50 + 0.60 * k), st = rr * (low ? 0.72 : 0.96), i, aa, ca, sa;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (!low) {
      var gr = ctx.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.24, mid); gr.addColorStop(0.60, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.globalAlpha = clamp(k * 0.92, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * 0.44, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = outer; ctx.globalAlpha = clamp(k * 0.22, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.80, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * (low ? 0.62 : 0.94), 0, 1);
    ctx.beginPath();
    ctx.moveTo(x, y - st); ctx.lineTo(x + st * 0.09, y - st * 0.09); ctx.lineTo(x + st, y); ctx.lineTo(x + st * 0.09, y + st * 0.09);
    ctx.lineTo(x, y + st); ctx.lineTo(x - st * 0.09, y + st * 0.09); ctx.lineTo(x - st, y); ctx.lineTo(x - st * 0.09, y - st * 0.09);
    ctx.closePath(); ctx.fill();
    if (!low) {
      for (i = 0; i < 4; i++) {
        aa = i * TAU / 4 + PI / 4; ca = Math.cos(aa); sa = Math.sin(aa);
        linePx(ctx, x + ca * st * 0.18, y + sa * st * 0.18, x + ca * st * 0.72, y + sa * st * 0.72, i % 2 ? mid : '#ffffff', k * 0.70, 2);
      }
    }
    ctx.restore();
  }

  /* White-gold flame lobe: deep-umber hull -> gold body -> pale belly -> white core. */
  function flameTongue(ctx, bx, by, dir, len, wid, bend, a, low) {
    if (a <= 0.012 || len < 5 || wid < 2) return;
    var dx = Math.cos(dir), dy = Math.sin(dir), nx = -dy, ny = dx, i, t, hw, q, px0, py0;
    var seg = 7;
    function prof(t) { return 2.2 * Math.pow(t, 0.46) * Math.pow(1 - t, 0.86); }
    function layer(t0, t1, wf, col, al) {
      var L = [], R = [];
      for (i = 0; i <= seg; i++) {
        t = t0 + (t1 - t0) * i / seg;
        hw = wid * wf * prof(t);
        px0 = bx + dx * len * t + nx * bend * len * t * t;
        py0 = by + dy * len * t + ny * bend * len * t * t;
        L.push(snap(px0 + nx * hw), snap(py0 + ny * hw));
        R.push(snap(px0 - nx * hw), snap(py0 - ny * hw));
      }
      ctx.beginPath();
      ctx.moveTo(L[0], L[1]);
      for (q = 2; q < L.length; q += 2) ctx.lineTo(L[q], L[q + 1]);
      for (q = R.length - 2; q >= 0; q -= 2) ctx.lineTo(R[q], R[q + 1]);
      ctx.closePath();
      ctx.fillStyle = col; ctx.globalAlpha = clamp(al, 0, 1); ctx.fill();
    }
    layer(0, 1, 1.08, C.flameDeep, 0.82 * a);
    layer(0.03, 0.99, 0.84, C.flameGold, 0.96 * a);
    if (!low) layer(0.10, 0.90, 0.50, C.flamePale, 0.92 * a);
    layer(0.18, 0.72, 0.24, '#ffffff', 0.97 * a);
    if (!low) {
      px0 = bx + dx * len * 0.985 + nx * bend * len * 0.985; py0 = by + dy * len * 0.985 + ny * bend * len * 0.985;
      px(ctx, px0 - 1, py0 - 1, 2, 2, C.white, 0.9 * a);
    }
  }

  /* La Pucelle holy banner: ink pole, white-gold spear finial, unfurling cloth with
   * cross emblem, flame-burnt top edge and swallow-tail ribbons. */
  function pucelleBanner(ctx, ox, oy, R, u, a, low, dir, aid) {
    if (a <= 0.012) return;
    var x0 = ox + 14, footY = oy + R * 0.58, topY = oy - R * 1.04;
    var i, s, n, bx, edge, drop, yT, yB, yy;
    linePx(ctx, x0, footY, x0, topY, C.ink, 0.94 * a, 8);
    linePx(ctx, x0, footY, x0, topY, C.deep, 0.96 * a, 5);
    linePx(ctx, x0 - 1, footY, x0 - 1, topY, C.flamePale, 0.90 * a, 2);
    linePx(ctx, x0 - R * 0.16, footY - R * 0.02, x0 + R * 0.16, footY - R * 0.02, C.ink, 0.9 * a, 6);
    linePx(ctx, x0 - R * 0.16, footY - R * 0.02, x0 + R * 0.16, footY - R * 0.02, C.flameGold, 0.95 * a, 2);
    /* spear finial: white-gold flame diamond + cross star */
    poly(ctx, [[x0, topY - R * 0.22], [x0 + R * 0.075, topY - R * 0.07], [x0, topY + R * 0.02], [x0 - R * 0.075, topY - R * 0.07]], C.ink, 0.96 * a);
    poly(ctx, [[x0, topY - R * 0.18], [x0 + R * 0.05, topY - R * 0.07], [x0, topY], [x0 - R * 0.05, topY - R * 0.07]], C.flameGold, 0.97 * a);
    linePx(ctx, x0, topY - R * 0.16, x0, topY - R * 0.01, C.white, 0.96 * a, 2);
    star4(ctx, x0, topY - R * 0.06, low ? 4.4 : 6.0, 0.2, 0.96 * a, low, true);
    /* cloth unfurl (0.02 -> 0.15) */
    var uf = easeOut(clamp((u - 0.015) / 0.13, 0, 1));
    if (uf < 0.04) return;
    var len = R * 0.92 * uf, hgt = R * 0.52, top = topY + R * 0.10;
    var flut = 1 - 0.55 * smooth(0.70, 0.94, u);
    n = low ? 5 : 8;
    var ptsT = [], ptsB = [];
    for (i = 0; i <= n; i++) {
      s = i / n;
      bx = x0 + dir * len * s * 0.96;
      edge = Math.sin(s * 5.2 - u * 9.5 + (aid & 3) * 0.4) * R * 0.05 * s * flut;
      drop = R * 0.05 * Math.sin(s * 3.3 + 0.7 + u * 3.1) * s * flut + s * s * R * 0.10;
      yT = top + edge + s * R * 0.03;
      yy = hgt * (1 - 0.34 * Math.pow(s, 2.4));
      yB = yT + yy * (0.94 + 0.06 * Math.sin(s * 4.0 + 1.2)) + drop;
      ptsT.push([bx, yT]); ptsB.push([bx, yB]);
    }
    var hull = [], inner = [], bodyPts = [];
    for (i = 0; i <= n; i++) { hull.push([ptsT[i][0], ptsT[i][1] - 4]); bodyPts.push([ptsT[i][0], ptsT[i][1] - 1]); }
    for (i = n; i >= 0; i--) { hull.push([ptsB[i][0], ptsB[i][1] + 4]); bodyPts.push([ptsB[i][0], ptsB[i][1] + 1]); }
    poly(ctx, hull, C.ink, 0.94 * a);
    poly(ctx, bodyPts, C.flameGold, 0.95 * a);
    /* white-hot band across the upper cloth */
    for (i = 1; i <= n; i++) inner.push([ptsT[i][0], ptsT[i][1] + (ptsB[i][1] - ptsT[i][1]) * 0.16]);
    for (i = n; i >= 1; i--) inner.push([ptsT[i][0], ptsT[i][1] + (ptsB[i][1] - ptsT[i][1]) * 0.42]);
    poly(ctx, inner, C.flamePale, 0.62 * a);
    /* NP polish: clean 2px rim light along both cloth edges + white-hot hoist line */
    var edgeTop = [], edgeBot = [];
    for (i = 1; i <= n; i++) {
      edgeTop.push([ptsT[i][0], ptsT[i][1] + 4]);
      edgeBot.push([ptsB[i][0], ptsB[i][1] - 4]);
    }
    strokePx(ctx, edgeTop, C.flamePale, 0.74 * a, 2);
    if (!low) strokePx(ctx, edgeBot, C.white, 0.62 * a, 2);
    linePx(ctx, x0 + dir * 4, top + 6, x0 + dir * 4, top + hgt * 0.70, C.white, 0.62 * a, 2);
    /* fold lines */
    if (!low) {
      for (i = 1; i < n; i += 2) {
        linePx(ctx, ptsT[i][0], ptsT[i][1] + 4, ptsB[i][0], ptsB[i][1] - 4, C.deep, 0.42 * a, 2);
      }
    }
    /* white-gold cross near the hoist */
    var ei = Math.max(1, Math.round(n * 0.36));
    var ex = ptsT[ei][0], ey = (ptsT[ei][1] + ptsB[ei][1]) * 0.5, eh = (ptsB[ei][1] - ptsT[ei][1]);
    linePx(ctx, ex, ey - eh * 0.30, ex, ey + eh * 0.30, C.ink, 0.9 * a, 6);
    linePx(ctx, ex, ey - eh * 0.30, ex, ey + eh * 0.30, C.white, 0.96 * a, 2);
    if (!low) {
      linePx(ctx, ex - eh * 0.22, ey - eh * 0.06, ex + eh * 0.22, ey - eh * 0.06, C.ink, 0.9 * a, 6);
      linePx(ctx, ex - eh * 0.22, ey - eh * 0.06, ex + eh * 0.22, ey - eh * 0.06, C.white, 0.96 * a, 2);
    }
    /* swallow-tail ribbons off the fly */
    var tB = ptsB[n];
    for (i = 0; i < (low ? 1 : 2); i++) {
      linePx(ctx, tB[0] - 2, tB[1] - 4 - i * 6, tB[0] + dir * R * (0.14 + 0.05 * i), tB[1] + R * (0.05 + 0.06 * i) + 3 * Math.sin(u * 8 + i), i ? C.flamePale : C.rim, 0.86 * a, 2);
    }
    /* burning fringe along the top edge */
    if (!low) {
      for (i = 1; i < n; i += 2) {
        var tT = ptsT[i];
        flameTongue(ctx, tT[0], tT[1] - 1, -PI / 2 + dir * 0.45 + 0.16 * Math.sin(u * 6 + i), R * (0.14 + 0.05 * hash(i, aid + 33)), R * 0.035, dir * 0.25, 0.92 * a, low);
      }
    }
  }

  /* ================================================================== */
  /* 10-NP) ward.ring @ R >= 130 — La Pucelle five-stage NP              */
  /* 1 charge sigil -> 2 white-gold flash + ground shock ring -> 3 holy  */
  /* banner + white-gold flame pillar + six-wing fan -> 4 ground fire     */
  /* ring, dust, embers -> 5 afterglow + nameplate.                       */
  /* Pure render: deterministic hash(i, aid), no state writes, ctx save.  */
  /* ================================================================== */
  function laPucelleWard(ctx, fx, u, low) {
    if (u >= 0.9995) return true;
    var R = clamp(+fx.radius || 145, 130, 190);
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var aid = fx.actionId | 0, ph = seedOf(fx), dir = sweepSign(fx), endA = endFade(u);
    var chargeA = (0.55 + 0.45 * smooth(0, 0.04, u)) * (1 - smooth(0.15, 0.34, u));
    var surge = easeOut(clamp((u - 0.03) / 0.19, 0, 1));
    var nPil = low ? 3 : 6;   /* main/residual flame-column count shared by main + afterglow */
    var mainA = surge * (1 - smooth(0.66, 0.92, u));
    var flashK = Math.max(0, 1 - Math.abs(u - 0.115) / 0.085);
    var shockK = smooth(0.07, 0.135, u) * (1 - smooth(0.28, 0.44, u));
    var agl = smooth(0.66, 0.78, u) * (1 - smooth(0.94, 1, u)) * endA;
    var i, a, a0, a1, k, t, x, y, rr, ang, len, wid, side, tier;
    if (chargeA + mainA + flashK + shockK + agl < 0.008) return true;
    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* ---------- 1) charge: ground sigil condensing inward + foretoken ---------- */
    if (chargeA > 0.01) {
      var gr = R * (1.02 - 0.15 * smooth(0, 0.24, u));
      var rotC = ph * 0.5 + dir * u * 1.5;
      var segC = low ? 4 : 8;
      for (i = 0; i < segC; i++) {
        a0 = rotC + i * TAU / segC + 0.12; a1 = a0 + TAU / segC - 0.28;
        arcRun(ctx, gr, a0, a1, C.ink, 0.84 * chargeA, 6);
        arcRun(ctx, gr, a0, a1, i % 2 ? C.flameGold : C.tone, 0.95 * chargeA, 2.4);
        if (!low) arcRun(ctx, gr - 3, a0 + 0.06, a1 - 0.08, C.white, 0.55 * chargeA, 1);
        star4(ctx, Math.cos(a1) * gr, Math.sin(a1) * gr, low ? 3 : 4.4, a1, 0.9 * chargeA, low, true);
      }
      arcRun(ctx, gr * 0.62, -rotC * 1.4 + 0.4, -rotC * 1.4 + 4.6, C.tone, 0.72 * chargeA, 2);
      if (!low) arcRun(ctx, gr * 0.62 - 2, -rotC * 1.4 + 0.8, -rotC * 1.4 + 4.2, C.white, 0.5 * chargeA, 1);
      var nTick = low ? 4 : 8;
      for (i = 0; i < nTick; i++) {
        a = rotC + i * TAU / nTick;
        linePx(ctx, Math.cos(a) * gr * 1.28, Math.sin(a) * gr * 1.28, Math.cos(a) * gr * 1.08, Math.sin(a) * gr * 1.08, i % 2 ? C.flamePale : C.flameGold, 0.9 * chargeA, 2);
        px(ctx, Math.cos(a) * gr * 1.26 - 2, Math.sin(a) * gr * 1.26 - 2, 4, 4, C.white, 0.86 * chargeA);
      }
      var cs = R * 0.14;
      linePx(ctx, 0, -cs * 1.25, 0, cs * 0.8, C.ink, 0.9 * chargeA, 6);
      linePx(ctx, 0, -cs * 1.25, 0, cs * 0.8, C.flamePale, 0.96 * chargeA, 2);
      if (!low) {
        linePx(ctx, -cs * 0.72, -cs * 0.34, cs * 0.72, -cs * 0.34, C.ink, 0.9 * chargeA, 6);
        linePx(ctx, -cs * 0.72, -cs * 0.34, cs * 0.72, -cs * 0.34, C.white, 0.96 * chargeA, 2);
      }
      star4(ctx, 0, -cs * 0.3, Math.max(4, R * 0.045), 0.3, 0.95 * chargeA, low, true);
      flameTongue(ctx, 0, -cs * 0.9, -PI / 2 + 0.10 * Math.sin(u * 8 + ph), R * (0.30 + 0.34 * surge), R * 0.075, 0.18, chargeA * 0.9, low);
      /* NP polish: 2px rim arc + converging motes with tails (charge pulls inward) */
      if (!low) arcRun(ctx, gr + 3, rotC + 0.20, rotC + 1.55, C.rim, 0.6 * chargeA, 2);
      for (i = 0; i < (low ? 2 : 6); i++) {
        k = frac(u * 1.25 + hash(i, aid + 101));
        a = rotC + i * TAU / (low ? 2 : 6) + 0.25 * Math.sin(ph + i * 1.3);
        var pd = gr * (1.86 - 1.02 * k);
        linePx(ctx, Math.cos(a) * pd * 1.16, Math.sin(a) * pd * 0.72 * 1.16, Math.cos(a) * pd, Math.sin(a) * pd * 0.72,
          i % 2 ? C.flamePale : C.blueWhite, chargeA * Math.sin(PI * clamp(k, 0.04, 0.96)) * 0.78, 2);
        px(ctx, Math.cos(a) * pd - 1, Math.sin(a) * pd * 0.72 - 1, 2, 2, i % 3 === 0 ? C.white : C.rim,
          chargeA * Math.sin(PI * clamp(k, 0.04, 0.96)) * 0.92);
      }
    }

    /* ---------- 2) release shock ring, flattened to the ground plane ---------- */
    if (shockK > 0.01) {
      rr = R * (0.66 + 0.72 * easeOut(clamp((u - 0.07) / 0.34, 0, 1)));
      ctx.save();
      ctx.strokeStyle = C.ink; ctx.globalAlpha = clamp(0.72 * shockK, 0, 1); ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, R * 0.10, rr, rr * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = C.flameGold; ctx.globalAlpha = clamp(0.92 * shockK, 0, 1); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, R * 0.10, rr, rr * 0.62, 0, 0, TAU); ctx.stroke();
      if (!low) {
        ctx.strokeStyle = C.white; ctx.globalAlpha = clamp(0.62 * shockK, 0, 1); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, R * 0.10, rr * 0.985, rr * 0.62 * 0.985, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    /* 2b) NP polish: 2px echo ellipse peels off the shock and settles into the anchored ring */
    var echoK = smooth(0.18, 0.34, u) * (1 - smooth(0.56, 0.78, u));
    if (echoK > 0.01) {
      var echoR = R * (0.86 + 0.06 * surge) * (1 + 0.34 * smooth(0.18, 0.78, u));
      ctx.save();
      ctx.strokeStyle = C.ink; ctx.globalAlpha = clamp(0.34 * echoK, 0, 1); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, R * 0.12, echoR, echoR * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = C.flamePale; ctx.globalAlpha = clamp(0.58 * echoK, 0, 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, R * 0.12, echoR, echoR * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    /* ---------- 3) main body: flame ring (rear half), pillar, wing fan, flash, banner ---------- */
    if (mainA > 0.01) {
      var ringRR = R * (0.86 + 0.06 * surge);
      var gcy = R * 0.12;
      /* ground fire ring: flattened white-gold ellipse anchoring the ring flames */
      ctx.save();
      ctx.strokeStyle = C.ink; ctx.globalAlpha = clamp(0.50 * mainA, 0, 1); ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, gcy, ringRR, ringRR * 0.62, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = C.flameGold; ctx.globalAlpha = clamp(0.85 * mainA, 0, 1); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, gcy, ringRR, ringRR * 0.62, 0, 0, TAU); ctx.stroke();
      if (!low) {
        ctx.strokeStyle = C.white; ctx.globalAlpha = clamp(0.48 * mainA, 0, 1); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, gcy, ringRR * 0.97, ringRR * 0.62 * 0.97, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
      var nRing = low ? 4 : 8, iR;
      for (iR = 0; iR < nRing; iR++) {
        a = iR * TAU / nRing + 0.15 + 0.05 * Math.sin(ph + iR * 1.7);
        if (Math.sin(a) > 0.02) continue;
        len = R * (0.50 + 0.16 * hash(iR, aid + 7)) * surge * (0.45 + 0.55 * mainA);
        wid = R * (0.075 + 0.026 * hash(iR, aid + 9));
        flameTongue(ctx, Math.cos(a) * ringRR, gcy + Math.sin(a) * ringRR * 0.62, -PI / 2 + 0.16 * Math.sin(u * 5 + iR * 1.7 + ph), len, wid, 0.28 * Math.sin(iR * 2.1 + u * 3.6), mainA, low);
      }
      for (iR = 0; iR < (low ? 2 : 4); iR++) {
        a = 0.6 + iR * TAU / (low ? 2 : 4) + 0.06 * Math.sin(ph + iR * 2.1);
        if (Math.sin(a) > 0.02) continue;
        flameTongue(ctx, Math.cos(a) * ringRR * 0.5, gcy + Math.sin(a) * ringRR * 0.5 * 0.62, -PI / 2 + 0.2 * Math.sin(u * 4.4 + iR), R * 0.48 * surge * (0.4 + 0.6 * mainA), R * 0.07, -0.24 * Math.sin(iR * 1.9 + u * 3.1), mainA, low);
      }
      /* central flame column behind the banner */
      var nPil = low ? 3 : 6;
      var lateM = smooth(0.72, 0.95, u);   /* late taper shared with the afterglow hand-off */
      for (i = 0; i < nPil; i++) {
        var fpx = (i - (nPil - 1) / 2) * R * 0.16 + R * 0.05;
        var pLen = R * (i === (nPil - 1) / 2 ? 1.30 : (0.98 + 0.26 * hash(i, aid + 13))) * (0.50 + 0.50 * surge) * (0.30 + 0.70 * mainA) * (1 - 0.42 * lateM);
        var pWid = R * (0.125 + 0.04 * hash(i, aid + 15)) * (1 - 0.28 * lateM);
        var lean = (i - (nPil - 1) / 2) * 0.055 + 0.10 * Math.sin(u * 5.2 + i * 1.3 + (aid & 7) * 0.2);
        flameTongue(ctx, fpx, R * 0.34, -PI / 2 + lean, pLen, pWid, 0.22 * Math.sin(u * 4.6 + i * 1.9), mainA, low);
      }
      /* NP polish: 2px spark leaders lifting off the central flame column, tails trailing down */
      var pLead = low ? 2 : 6;
      for (i = 0; i < pLead; i++) {
        k = frac(u * 1.5 + hash(i, aid + 111));
        var lpx = R * 0.05 + (i - (pLead - 1) / 2) * R * 0.085 + 4 * Math.sin(k * 5 + i);
        var lpy = R * 0.26 - R * (1.02 + 0.18 * hash(i, aid + 113)) * (0.50 + 0.50 * surge) - k * R * 0.36;
        linePx(ctx, lpx, lpy + 9, lpx, lpy, i % 2 ? C.flamePale : C.white, mainA * Math.sin(PI * clamp(k, 0.04, 0.96)) * 0.74, 2);
        px(ctx, lpx - 1, lpy - 2, 2, 2, i % 3 === 0 ? C.white : C.flameGold, mainA * Math.sin(PI * clamp(k, 0.04, 0.96)));
      }
      /* six-wing fan behind the banner */
      var wingN = low ? 2 : 6;
      for (i = 0; i < wingN; i++) {
        side = i % 2 ? 1 : -1;
        tier = Math.floor(i / 2);
        ang = -PI / 2 + side * (0.42 + tier * 0.26 + 0.05 * Math.sin(u * 4.4 + i));
        radialFeather(ctx, ang, R * 0.20, R * (0.90 - tier * 0.07) * (0.86 + 0.14 * surge), R * (0.075 - tier * 0.012), {
          body: tier === 0 ? C.body : C.tone, hi: tier === 0 ? C.rim : C.tone, edge: C.rim,
          tipStar: !low && tier < 2, tatter: !low, warm: true, tipBoost: tier === 0 ? 0.8 : 0.2
        }, mainA, low, ph + 3 + i);
        /* NP polish: 2px white-hot spine on the two lead wings (kept in low) */
        if (tier === 0) linePx(ctx, Math.cos(ang) * R * 0.26, Math.sin(ang) * R * 0.26,
          Math.cos(ang) * R * 0.80 * (0.86 + 0.14 * surge), Math.sin(ang) * R * 0.80 * (0.86 + 0.14 * surge), C.white, mainA * 0.55, 2);
      }
      /* release flash, drawn over the flames/wings but under the banner so the crest stays readable */
      if (flashK > 0.01) npFlash(ctx, 0, -R * 0.32, R * 1.75, flashK, low, C.flamePale, C.flameGold);
      if (flashK > 0.004) centerFlash(ctx, flashK, clamp((u - 0.04) / 0.30, 0, 1), low, NP_SPEC);
      pucelleBanner(ctx, 0, 0, R, u, mainA, low, dir, aid);
      /* NP polish: 2px sparks lifting off the spear finial, fine tails */
      for (i = 0; i < (low ? 2 : 5); i++) {
        k = frac(u * 1.35 + hash(i, aid + 117));
        var fsx = 14 + (hash(i, aid + 119) - 0.5) * R * 0.14 + (i - 2) * 3;
        var fsy = -R * 1.30 - k * R * 0.30;
        linePx(ctx, fsx, fsy + 8, fsx, fsy, i % 2 ? C.flamePale : C.white, mainA * Math.sin(PI * clamp(k, 0.05, 0.95)) * 0.7, 2);
        px(ctx, fsx - 1, fsy - 2, 2, 2, i % 3 === 0 ? C.white : C.flameGold, mainA * Math.sin(PI * clamp(k, 0.05, 0.95)));
      }
    }

    /* ---------- 4) environment: front ring flames, rising embers, dust, feather chips ---------- */
    if (mainA > 0.01) {
      var nFront = low ? 4 : 8;
      for (i = 0; i < nFront; i++) {
        a = i * TAU / nFront + 0.15 + 0.05 * Math.sin(ph + i * 1.7);
        if (Math.sin(a) <= 0.02) continue;
        len = R * (0.44 + 0.14 * hash(i, aid + 47)) * surge * (0.45 + 0.55 * mainA);
        flameTongue(ctx, Math.cos(a) * ringRR, gcy + Math.sin(a) * ringRR * 0.62, -PI / 2 + 0.2 * Math.sin(u * 5 + i * 1.9), len, R * 0.075, 0.26 * Math.sin(i * 2.3 + u * 3.4), mainA, low);
      }
      /* dust puffs at the ground ring (2px stepped, blown outward) */
      var nDust = low ? 4 : 12;
      for (i = 0; i < nDust; i++) {
        k = frac((u - 0.10) * 1.9 + hash(i, aid + 51));
        a = hash(i, aid + 53) * TAU;
        var dd = R * (0.62 + 0.62 * k);
        x = Math.cos(a) * dd; y = Math.sin(a) * dd * 0.62 + R * 0.10 - k * R * 0.10;
        px(ctx, x, y, 2 + (i % 2) * 2, 2, i % 2 ? C.rim : C.blueDim, mainA * (1 - k) * 0.55);
      }
      /* heat sparks rising from the flame ring, plus 2px feather chips */
      var nEmb = low ? 4 : 16;
      for (i = 0; i < nEmb; i++) {
        k = frac((u - 0.08) * 1.25 + hash(i, aid + 61));
        a = hash(i, aid + 63) * TAU;
        dd = R * (0.32 + 0.62 * hash(i, aid + 65));
        x = Math.cos(a) * dd + 6 * Math.sin(k * 6 + i);
        y = Math.sin(a) * dd * 0.7 - k * R * 0.95 + R * 0.1;
        var eCol = i % 4 === 0 ? C.white : (i % 3 === 0 ? C.flamePale : (i % 2 ? C.flameGold : C.tone));
        px(ctx, x, y, 2, i % 5 === 0 ? 4 : 2, eCol, Math.sin(PI * clamp(k, 0.04, 0.96)) * (0.55 + 0.40 * mainA));
        if (!low && i % 3 === 0) px(ctx, x - 2, y + 3, 2, 2, C.flameGold, (1 - k) * 0.55 * mainA);
        /* NP polish: 2px fine ember tail (normal only) */
        if (!low && i % 2 === 0) linePx(ctx, x, y + 4, x, y + 9, i % 4 === 0 ? C.flamePale : C.flameGold, mainA * (1 - k) * 0.5, 2);
      }
    }

    /* ---------- 5) afterglow: residual flame wisps, ember column, ring ghosts, cross ---------- */
    if (agl > 0.01) {
      var agS = 1 - 0.25 * smooth(0.80, 1, u);
      /* NP polish: residual column keeps the exact main pillar bases, only shorter/narrower —
       * reads as the main six flames contracting while their alpha hands off to the afterglow */
      for (i = 0; i < (low ? 2 : 5); i++) {
        var ax = (i - (nPil - 1) / 2) * R * 0.16 + R * 0.05;
        var alen = R * (0.85 + 0.22 * hash(i, aid + 71)) * agS;
        flameTongue(ctx, ax, R * 0.34, -PI / 2 + 0.12 * Math.sin(u * 5.6 + i * 1.4 + ph), alen, R * 0.075, 0.24 * Math.sin(u * 4.2 + i * 1.7), agl * 0.82, low);
      }
      var agRing = R * (0.86 + 0.06 * surge) * (1 - 0.08 * smooth(0.66, 1, u));
      for (i = 0; i < (low ? 2 : 6); i++) {
        a = ph + i * TAU / 6 + 0.2;
        arcRun(ctx, agRing * (0.985 + 0.035 * Math.sin(u * 5 + i)), a, a + 0.74, i % 2 ? C.flameGold : C.tone, 0.72 * agl, 2);
        if (!low) arcRun(ctx, agRing * 0.985 + 2, a + 0.08, a + 0.66, C.white, 0.5 * agl, 2);
      }
      var nAg = low ? 4 : 18;
      for (i = 0; i < nAg; i++) {
        k = frac((u - 0.62) * 1.05 + hash(i, aid + 81));
        a = hash(i, aid + 83) * TAU;
        dd = R * (0.16 + 0.80 * hash(i, aid + 85));
        y = -k * R * 1.35 + R * 0.25 + Math.sin(a) * dd * 0.35;
        x = Math.cos(a) * dd + 5 * Math.sin(k * 7 + i);
        px(ctx, x, y, 2, i % 4 === 0 ? 4 : 2, i % 3 === 0 ? C.white : (i % 2 ? C.flameGold : C.flamePale), Math.sin(PI * clamp(k, 0.05, 0.95)) * agl * 0.85);
        if (!low && i % 2 === 0) linePx(ctx, x, y + 4, x, y + 9, i % 3 === 0 ? C.white : C.flameGold, agl * (1 - k) * 0.45, 2);
      }
      /* residual cross star and a needle halo */
      star4(ctx, 0, -R * 0.1, (low ? 8 : 14) * (0.7 + 0.3 * agS), u * 0.6, 0.90 * agl, low, true);
      linePx(ctx, 0, -R * 1.02 * agS, 0, R * 0.55 * agS, C.flamePale, 0.55 * agl, 2);
    }

    /* ---------- 5b) readable nameplate above the caster-side anchor ---------- */
    drawNpPlate(ctx, NP_SPEC, smooth(0.01, 0.06, u) * (1 - smooth(0.93, 1, u)), low);

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 10) ward.ring - banner sanctuary / NP peak                           */
  /*     R >= 130 = La Pucelle NP (five-stage); small wards stay as-is.   */
  /* ================================================================== */
  function ward(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 10)) R = 59;
    if (R >= 130) return laPucelleWard(ctx, fx, u, low);
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var big = R >= 110;
    var life = (1 - 0.84 * smooth(big ? 0.76 : 0.70, 0.99, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.64 + 0.36 * smooth(0, 0.12, u);
    var reveal = 0.60 + 0.40 * easeOut(clamp(u / 0.22, 0, 1));
    var rot = ph * 0.5 + dir * (0.12 + u * 0.50);
    var i, a;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* outer boundary: 12 (low 6) gapped arcs, alternating blue and gold */
    var nArc = low ? 6 : (big ? 12 : 8);
    var outerR = R * 0.935;
    for (i = 0; i < nArc; i++) {
      var a0 = rot + i * TAU / nArc + 0.06, a1 = rot + (i + 1) * TAU / nArc - 0.06;
      arcRun(ctx, outerR, a0, a1, C.ink, 0.88 * life * appear, 5);
      arcRun(ctx, outerR, a0, a1, i % 2 ? C.blue : C.tone, 0.90 * life * appear, 2);
      if (!low) arcRun(ctx, outerR - 2, a0 + 0.05, a1 - 0.08, C.core, 0.50 * life * appear, 1);
      var aEnd = rot + (i + 1) * TAU / nArc - 0.06;
      star4(ctx, Math.cos(aEnd) * outerR, Math.sin(aEnd) * outerR, low ? 2.8 : 3.6 + (big ? 0.8 : 0), aEnd, 0.86 * life * appear, low, i % 2 === 0);
      if (big && !low) {
        var aMid = (a0 + a1) * 0.5;
        crystal(ctx, Math.cos(aMid) * outerR, Math.sin(aMid) * outerR, 3.2, 6.2, aMid, 0.74 * life * appear, false, i % 3 === 0);
      }
    }

    /* two tilted star orbits (no concentric ring stack) */
    var orbA = { rx: R * 0.70, ry: R * 0.30, rot: rot * 0.7 + 0.35, a0: -0.5, a1: 2.70 };
    var orbB = { rx: R * 0.58, ry: R * 0.28, rot: -rot * 0.55 - 0.60, a0: 2.65, a1: 5.75 };
    ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, orbA.a0, orbA.a1, C.ink, 0.72 * life * appear, 4);
    ellipseRun(ctx, orbA.rx, orbA.ry, orbA.rot, orbA.a0, orbA.a1, C.blue, 0.76 * life * appear, 1.6);
    ellipseRun(ctx, orbB.rx, orbB.ry, orbB.rot, orbB.a0, orbB.a1, C.ink, 0.66 * life * appear, 3);
    ellipseRun(ctx, orbB.rx, orbB.ry, orbB.rot, orbB.a0, orbB.a1, C.tone, 0.72 * life * appear, 1.4);
    for (i = 0; i < (low ? 2 : 5); i++) {
      var ae = -0.35 + i * 0.69;
      var pA = ellipsePoint(orbA.rx, orbA.ry, orbA.rot, ae);
      if (i % 2 === 0) star4(ctx, pA[0], pA[1], low ? 2.8 : 3.7, ae, 0.82 * life * appear, low, i % 4 === 0);
      else crystal(ctx, pA[0], pA[1], 2.6, 4.8, ae + orbA.rot, 0.78 * life * appear, low, false);
    }
    for (i = 0; i < (low ? 2 : 4); i++) {
      var ae2 = 2.95 + i * 0.70;
      var pB = ellipsePoint(orbB.rx, orbB.ry, orbB.rot, ae2);
      if (i % 2 === 0) star4(ctx, pB[0], pB[1], low ? 2.6 : 3.3, ae2, 0.82 * life * appear, low, true);
      else crystal(ctx, pB[0], pB[1], 2.4, 4.4, ae2, 0.74 * life * appear, low, false);
    }

    /* diagonal short blue-white wing feathers, behind the cardinal blades */
    var diagN = low ? 2 : 4;
    for (i = 0; i < diagN; i++) {
      a = rot + PI / 4 + i * TAU / 4;
      var rOdiag = R * 0.84 * reveal;
      radialFeather(ctx, a, R * 0.43, rOdiag, R * 0.052, {
        body: C.blueDim, hi: C.blueWhite, edge: C.blueWhite, tipStar: !low, tatter: big, warm: false, tipBoost: big ? 0.3 : 0
      }, life * appear, low, ph + 1.1 + i);
    }

    /* cardinal banner blades */
    var cardN = low ? 2 : 4;
    for (i = 0; i < cardN; i++) {
      a = rot + i * TAU / 4;
      var rOcard = R * 0.93 * reveal;
      radialFeather(ctx, a, R * 0.19, rOcard, R * (big ? 0.088 : 0.105), {
        body: C.body, hi: C.tone, edge: C.rim, tipStar: true, tatter: true, warm: true, tipBoost: big ? 1.6 : 0.8
      }, life * appear, low, ph + 2.0 + i);
      /* blue guard line along one flank of the blade */
      if (!low) {
        var ag = a - 0.10;
        linePx(ctx, Math.cos(ag) * R * 0.30, Math.sin(ag) * R * 0.30, Math.cos(ag) * R * 0.78 * reveal, Math.sin(ag) * R * 0.78 * reveal, C.blue, 0.74 * life * appear, 2);
      }
    }
    /* four small inner pennants between cardinal blades */
    if (!low) {
      for (i = 0; i < 4; i++) {
        a = rot + PI / 4 + i * TAU / 4 + 0.2;
        var r1i = R * 0.43;
        radialFeather(ctx, a, R * 0.16, r1i, R * 0.032, {
          body: C.tone, hi: C.rim, edge: C.rim, tipStar: false, tatter: false, warm: true
        }, life * appear * 0.88, true, ph + 3.1 + i);
      }
    }

    /* center crest: white-gold cross with flared tips + blue diamond heart */
    var cs = Math.max(7, R * 0.16);
    function crestArm(angle, len, halfW) {
      var ca = Math.cos(angle), sa = Math.sin(angle);
      var nx = -sa, ny = ca;
      var pA = [ca * len * 0.82, sa * len * 0.82], pB = [ca * len * 1.12, sa * len * 1.12];
      var pts = [
        [nx * halfW * 0.50, ny * halfW * 0.50],
        [ca * len * 0.76 + nx * halfW, sa * len * 0.76 + ny * halfW],
        [ca * len * 1.06 + nx * halfW * 0.34, sa * len * 1.06 + ny * halfW * 0.34],
        [ca * len * 1.24, sa * len * 1.24],
        [ca * len * 1.06 - nx * halfW * 0.34, sa * len * 1.06 - ny * halfW * 0.34],
        [ca * len * 0.76 - nx * halfW, sa * len * 0.76 - ny * halfW],
        [-nx * halfW * 0.50, -ny * halfW * 0.50]
      ];
      poly(ctx, pts, C.ink, 0.94 * life * appear);
      var ptsIn = pts.map(function (p, idx2) { return [p[0] * 0.82, p[1] * 0.82]; });
      poly(ctx, ptsIn, C.tone, 0.94 * life * appear);
      linePx(ctx, ca * len * 0.26, sa * len * 0.26, ca * len * 1.04, sa * len * 1.04, C.core, 0.90 * life * appear, 2);
    }
    for (i = 0; i < 4; i++) crestArm(rot * 0.5 + i * TAU / 4, cs, cs * 0.25);
    if (!low) {
      for (i = 0; i < 4; i++) {
        a = rot * 0.5 + PI / 4 + i * TAU / 4;
        linePx(ctx, Math.cos(a) * cs * 0.35, Math.sin(a) * cs * 0.35, Math.cos(a) * cs * 0.70, Math.sin(a) * cs * 0.70, C.blue, 0.82 * life * appear, 2);
        crystal(ctx, Math.cos(a) * cs * 0.70, Math.sin(a) * cs * 0.70, 2.6, 4.8, a, 0.82 * life * appear, false, false);
      }
    }
    crystal(ctx, 0, 0, cs * 0.42, cs * 0.58, 0, 0.96 * life * appear, low, false);
    star4(ctx, 0, 0, Math.max(4.6, cs * 0.46), rot * 0.6, 0.97 * life * appear, low, true);
    if (big && !low) star4(ctx, 0, 0, Math.max(3.2, cs * 0.28), rot * 0.6 + PI / 4, 0.84 * life * appear, true, false);

    /* orbiting gold/blue motes and vertical feather chips */
    var nF = low ? 3 : (big ? 14 : 8);
    for (i = 0; i < nF; i++) {
      var t0 = 0.03 + 0.075 * i;
      var kk = (u - t0) / (0.97 - t0);
      if (kk <= 0 || kk >= 1) continue;
      var aa = ph + i * 2.39996 + dir * 0.3 * kk;
      var dd = R * (0.34 + 0.52 * hash(i, ph * 5 + 4)) + (big ? 3 : 1) * kk;
      var px = Math.cos(aa) * dd, py = Math.sin(aa) * dd - 5 * kk;
      ctx.fillStyle = i % 4 === 0 ? C.blueWhite : (i % 3 === 0 ? C.core : (i % 2 ? C.tone : C.rim));
      ctx.globalAlpha = clamp((1 - kk) * 0.90 * life * appear, 0, 1);
      if (i % 6 === 0) ctx.fillRect(snap(px) - 1, snap(py) - 2, 2, 4); else ctx.fillRect(snap(px) - 1, snap(py) - 1, 2, 2);
    }

    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* 11) bless.area - compact blessing feather-knot                      */
  /* ================================================================== */
  function blessArea(ctx, fx, u, low, state, env) {
    if (!ctx || !fx) return false;
    u = clamp(+u || 0, 0, 1); low = !!low;
    var R = +fx.radius; if (!(R > 8)) R = 32;
    var ox = +fx.x, oy = +fx.y; if (!isFinite(ox)) ox = 0; if (!isFinite(oy)) oy = 0;
    var ph = seedOf(fx), dir = sweepSign(fx);
    var life = (1 - CFG.fieldFadeK * smooth(0.72, 1, u)) * endFade(u);
    if (life <= 0.003) return true;
    var appear = 0.70 + 0.30 * smooth(0, 0.12, u);
    var rr = R * (0.70 + 0.25 * easeOut(clamp(u / 0.30, 0, 1)));
    var rot = ph + dir * (0.15 + u * 0.75);
    var i;

    ctx.save(); resetState(ctx); ctx.translate(snap(ox), snap(oy));

    /* two broken arcs, never a closed stock ring */
    var arcN = low ? 2 : 3;
    for (i = 0; i < arcN; i++) {
      var a0 = rot + i * TAU / arcN + 0.16, a1 = a0 + TAU / arcN - 0.50;
      arcRun(ctx, rr, a0, a1, C.ink, 0.78 * life * appear, 4);
      arcRun(ctx, rr, a0, a1, i % 2 ? C.tone : C.blue, 0.84 * life * appear, 2);
    }
    /* four tiny pennant petals */
    for (i = 0; i < (low ? 2 : 4); i++) {
      var a = rot + PI / 4 + i * TAU / 4;
      radialFeather(ctx, a, rr * 0.28, rr * 0.90, R * 0.115, {
        body: i % 2 ? C.tone : C.body, hi: i % 2 ? C.rim : C.tone, edge: C.rim,
        tipStar: i === 0, tatter: true, warm: true, tipBoost: 0.3
      }, life * appear, low, ph + i * 0.7);
    }
    /* center cross + star */
    var cs = Math.max(5, R * 0.32);
    linePx(ctx, 0, -cs, 0, cs, C.ink, 0.92 * life * appear, 5);
    linePx(ctx, 0, -cs, 0, cs, C.rim, 0.96 * life * appear, 2);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.ink, 0.92 * life * appear, 5);
    linePx(ctx, -cs * 0.62, -cs * 0.14, cs * 0.62, -cs * 0.14, C.rim, 0.96 * life * appear, 2);
    star4(ctx, 0, 0, Math.max(3.4, cs * 0.40), rot, 0.95 * life * appear, low, true);

    for (i = 0; i < (low ? 1 : 6); i++) {
      var t0 = i / (low ? 1 : 6);
      var kk = (u * 1.15 + t0) % 1;
      var aa = ph + i * 2.39996, dd = rr * (0.30 + 0.52 * hash(i, ph * 3 + 2));
      var yy2 = Math.sin(aa) * dd - (8 + 4 * (i % 3)) * kk;
      ctx.fillStyle = i % 3 === 0 ? C.blueWhite : (i % 2 ? C.tone : C.core);
      ctx.globalAlpha = clamp(Math.sin(PI * kk) * 0.84 * life * appear, 0, 1);
      ctx.fillRect(snap(Math.cos(aa) * dd) - 1, snap(yy2) - 1, 2, 2);
    }
    ctx.restore();
    return true;
  }

  /* ================================================================== */
  /* exports + registration                                             */
  /* ================================================================== */
  var draw = {
    sweepFan: sweepFan, sweepLine: sweepLine, sweepRing: sweepRing,
    lightLine: lightLine, lightRing: lightRing,
    bellRing: bellRing, bellLine: bellLine,
    flagRing: flagRing, safeArea: safeArea, ward: ward, blessArea: blessArea
  };
  var routeIds = [
    'jeanne.sweep.fan', 'jeanne.sweep.line', 'jeanne.sweep.ring',
    'jeanne.light.line', 'jeanne.light.ring', 'jeanne.bell.ring', 'jeanne.bell.line',
    'jeanne.flag.ring', 'jeanne.safe.area', 'jeanne.ward.ring', 'jeanne.bless.area'
  ];

  AFX.register({
    id: 'jeanne.sweep.fan', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['fan'], match: {},
    tier: 'basic', priority: 260, replaceStock: true, suppressGlow: true, suppressSwing: true, draw: sweepFan
  });
  AFX.register({
    id: 'jeanne.sweep.line', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['line'], match: {},
    tier: 'basic', priority: 255, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: sweepLine
  });
  AFX.register({
    id: 'jeanne.sweep.ring', ownerDef: 'jeanne', kinds: ['sweep'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 250, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: sweepRing
  });
  AFX.register({
    id: 'jeanne.light.line', ownerDef: 'jeanne', kinds: ['light'], shapes: ['line'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: lightLine
  });
  AFX.register({
    id: 'jeanne.light.ring', ownerDef: 'jeanne', kinds: ['light'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: lightRing
  });
  AFX.register({
    id: 'jeanne.bell.ring', ownerDef: 'jeanne', kinds: ['bell'], shapes: ['ring'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: bellRing
  });
  AFX.register({
    id: 'jeanne.bell.line', ownerDef: 'jeanne', kinds: ['bell'], shapes: ['line'], match: {},
    tier: 'skill', priority: 245, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: bellLine
  });
  AFX.register({
    id: 'jeanne.flag.ring', ownerDef: 'jeanne', kinds: ['flag'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: flagRing
  });
  AFX.register({
    id: 'jeanne.safe.area', ownerDef: 'jeanne', kinds: ['safe'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: safeArea
  });
  AFX.register({
    id: 'jeanne.ward.ring', ownerDef: 'jeanne', kinds: ['ward'], shapes: ['ring', 'circle'], match: {},
    tier: 'np', priority: 265, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: ward
  });
  AFX.register({
    id: 'jeanne.bless.area', ownerDef: 'jeanne', kinds: ['bless'], shapes: ['ring'], match: {},
    tier: 'field', priority: 240, replaceStock: true, suppressGlow: false, suppressSwing: false, draw: blessArea
  });

  root.AllFXHeroes = root.AllFXHeroes || {};
  root.AllFXHeroes.jeanne = { draw: draw, routeIds: routeIds, COL: C, CFG: CFG };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AllFXHeroes.jeanne;
})(typeof window !== 'undefined' ? window : globalThis);
