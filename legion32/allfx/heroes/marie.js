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
  /* Guillotine Breaker prism ramps: glass white / cyan / rose / violet / gold. */
  var PR = {
    ice: '#effcff', pale: '#c5eeff', cyan: '#6ed4ff', sky: '#a8e9ff', pink: '#ff9dcc',
    rose: '#ffd1e8', violet: '#c5a2ff', gold: '#ffe3a1', white: '#ffffff',
    edge: '#463362', deep: '#2b183e', amber: '#ffb765'
  };
  /* Cast-shared NP nameplate spec: EN / CN+cast / border gold / pale name / id / NP name. */
  var NP_SPEC = { en: 'GUILLOTINE BREAKER', sub: '断头台破坏者  ·  MARIE ANTOINETTE', gold: '#ffc9e0', pale: '#fff3fb', name: 'marie', np: 'Guillotine Breaker' };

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
    const mask=trailRamp(ctx,tail,Math.min(70,(head-tail)*.38));
    function wakeStroke(c,p,w,col,a){strokePath(c,p,w,mask(col),a)}
    /* broken wavy mane tails (3 thin S ribbons, not a solid bar) */
    for (var lane = 0; lane < (low ? 2 : 3); lane++) {
      var off = (lane - 1) * (hw * 0.55 + 3);
      var pts = [];
      for (i = 0; i <= 10; i++) {
        t = i / 10; x = tail + (head - tail) * t;
        y = (off + Math.sin(x * 0.07 - u * 11 + lane * 1.3 + aid) * (2 + w * 0.20) * t) + lane * 0.4;
        pts.push(x, y);
      }
      wakeStroke(ctx, pts, 5, COL.deep2, life * 0.86);
      wakeStroke(ctx, pts, 2, lane === 1 ? COL.tone : COL.rose, life * (0.62 + lane * 0.1));
      if (lane === 1) strokePath(ctx, pts.slice(Math.max(0, pts.length - 8)), 2, COL.rim, life * 0.85);
    }
    /* main body: deep 4, tone 2, white headward core */
    var spine = [];
    for (i = 0; i <= 12; i++) {
      t = i / 12; x = tail + (head - tail) * t;
      spine.push(x, Math.sin(x * 0.075 - u * 12 + aid * 0.7) * hw * 0.35 * (0.3 + 0.7 * t));
    }
    wakeStroke(ctx, spine, 5, COL.deep, life * 0.95);
    wakeStroke(ctx, spine, 2.5, COL.tone, life * 0.95);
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
   * marie.horse.line — R/SR white horse run (width 54-78, 0.65-1.5s); NP tier is gated in drawHorseRun
   * horse silhouette + mane wake + petal road, no solid ribbon.
   * ==================================================================== */
  function drawHorseRun(ctx, fx, u, low, state) {
    if (u >= 0.9995) return;
    var rawW = num(fx.width, 65);
    /* NP crystal tier: the 3 NP horse events are spawned at +0.10 / +0.283 / +0.467s after the
     * leader's NP cast and each now runs 0.9s (V5 NP lifetime extension). Route by the spawn
     * offset and allow the full 1.48s tail, so the third horse does not switch renderers at
     * u=0.38 of its run; a later skill horse cast near the NP has a different offset and stays
     * on the skill tier. Width alone still cannot select the NP (skills share width 65). */
    var lead = state && state.party && state.party[0];
    var npAt = lead && lead.npAt != null && isFinite(lead.npAt) ? lead.npAt : NaN;
    var npOff = isFinite(npAt) && isFinite(fx.start) ? fx.start - npAt : NaN;
    var npCast = !!(lead && isFinite(npAt) && isFinite(state.time) && isFinite(npOff) &&
      npOff >= 0.06 && npOff <= 0.52 && state.time - npAt >= -0.05 && state.time - npAt <= 1.48);
    if (rawW >= 58 && rawW <= 72 && npCast) { drawCrystalHorseRun(ctx, fx, u, low); return; }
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
    const mask=trailRamp(ctx,tailX,Math.min(70,(headClose-tailX)*.38));
    function wakeStroke(c,p,w,col,a){strokePath(c,p,w,mask(col),a)}
    /* two slim S wake ribbons + one broken hairline; tail section fragments */
    for (ra = 0; ra < 3; ra++) {
      pts = [];
      for (i = 0; i <= n; i++) {
        t = i / n; x = tailX + (headClose - tailX) * t;
        wave = Math.sin(x * 0.044 - u * 16 + aid * 0.7 + ra * 0.85) * hb * 0.25 * t + (ra - 1) * hb * (0.20 + 0.72 * t);
        pts.push(x, wave);
      }
      wakeStroke(ctx, pts, ra === 1 ? 6 : 5, COL.deep2, 0.85 * life);
      wakeStroke(ctx, pts, ra === 1 ? 3 : 2, ra === 0 ? COL.tone : (ra === 1 ? COL.rim : COL.rose), life * (ra === 1 ? 0.96 : 0.82));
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
    const mask=trailRamp(ctx,tail,Math.min(70,(head-tail)*.38));
    function wakeStroke(c,p,w,col,a){strokePath(c,p,w,mask(col),a)}
    /* two wavy staff lines with a broken tail */
    for (var lane = 0; lane < 2; lane++) {
      var off = (lane === 0 ? -1 : 1) * Math.max(2, hw * 0.55);
      var pts = [];
      for (i = 0; i <= 10; i++) {
        t = i / 10; x = tail + (head - tail) * t;
        pts.push(x, off + Math.sin(x * 0.075 - u * 12 + aid * 0.6 + lane) * (hw * 0.25 + 2) * (0.3 + 0.7 * t));
      }
      wakeStroke(ctx, pts, 4, COL.deep2, life * 0.9);
      wakeStroke(ctx, pts, 2, lane === 0 ? COL.tone : COL.cream, life * 0.88);
    }
    /* central white-hot lance */
    var core = [];
    for (i = 0; i <= 10; i++) {
      t = i / 10; x = tail + (head - tail) * t;
      core.push(x, Math.sin(x * 0.075 - u * 12 + aid * 0.6) * hw * 0.25 * (0.3 + 0.7 * t));
    }
    wakeStroke(ctx, core, 4, COL.deep, life);
    wakeStroke(ctx, core, 2, COL.goldHi, life * 0.95);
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
    const mask=trailRamp(ctx,tail,Math.min(70,(head-tail)*.38));
    function wakeStroke(c,p,w,col,a){strokePath(c,p,w,mask(col),a)}
    /* three slim wavy staff ribbons, broken by a tail gap */
    var lanes = low ? [-0.42, 0.42] : [-0.62, 0, 0.62];
    for (j = 0; j < lanes.length; j++) {
      var off = lanes[j] * Math.max(5, hw * 0.72), pts = [];
      for (i = 0; i <= n; i++) {
        t = i / n; x = tail + (head - tail) * t;
        y = off + Math.sin(x * 0.055 - u * 11 + j * 1.4 + aid * 0.5) * (3 + 0.07 * hw) * (0.35 + 0.65 * t);
        pts.push(x, y);
      }
      wakeStroke(ctx, pts, 4, COL.deep2, life * 0.86);
      wakeStroke(ctx, pts, 2, j === 0 ? COL.tone : (j === 1 ? COL.cream : COL.rose), life * (j === 1 ? 0.75 : 0.95));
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
   * Guillotine Breaker NP shared pieces: cast-shared plate + bounded prism flash
   * ==================================================================== */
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

  /* Bounded prism release flash: normal = rainbow radial core + 8-point star; low = flat core. */
  function npFlash(ctx, x, y, R, k, low) {
    if (k <= 0.01) return;
    k = clamp(k, 0, 1);
    var rr = R * (0.50 + 0.60 * k), st = rr * (low ? 0.72 : 0.92), i, aa, ca, sa;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (!low) {
      var gr = ctx.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.15, 'rgba(255,209,232,0.92)');
      gr.addColorStop(0.29, 'rgba(255,227,161,0.88)');
      gr.addColorStop(0.43, 'rgba(168,233,255,0.84)');
      gr.addColorStop(0.57, 'rgba(197,162,255,0.78)');
      gr.addColorStop(0.76, 'rgba(255,157,204,0.34)');
      gr.addColorStop(1, 'rgba(43,24,62,0)');
      ctx.fillStyle = gr; ctx.globalAlpha = clamp(k * 0.92, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * 0.42, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.40, 0, TAU); ctx.fill();
      ctx.fillStyle = PR.sky; ctx.globalAlpha = clamp(k * 0.24, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.78, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * (low ? 0.60 : 0.92), 0, 1);
    ctx.beginPath();
    ctx.moveTo(x, y - st); ctx.lineTo(x + st * 0.07, y - st * 0.07); ctx.lineTo(x + st, y); ctx.lineTo(x + st * 0.07, y + st * 0.07);
    ctx.lineTo(x, y + st); ctx.lineTo(x - st * 0.07, y + st * 0.07); ctx.lineTo(x - st, y); ctx.lineTo(x - st * 0.07, y - st * 0.07);
    ctx.closePath(); ctx.fill();
    if (!low) {
      for (i = 0; i < 4; i++) {
        aa = i * TAU / 4 + PI / 4; ca = Math.cos(aa); sa = Math.sin(aa);
        linePx(ctx, x + ca * st * 0.16, y + sa * st * 0.16, x + ca * st * 0.74, y + sa * st * 0.74, i % 2 ? PR.rose : PR.cyan, k * 0.70, 2);
      }
    }
    ctx.restore();
  }

  /* Faceted glass shard: deep edge hull, ice/rose/cyan/violet facets, white edge + tip. */
  function glassShard(ctx, x, y, len, wid, ang, a, lowq, seed) {
    if (a <= 0.004 || len < 2) return;
    ctx.save();
    ctx.translate(snap(x), snap(y));
    ctx.rotate(ang);
    var tipX = len, midX = len * 0.30, back = -len * 0.30, w2 = wid * 0.5;
    fillPts(ctx, [back, -w2, midX, -w2, tipX, 0, midX, w2, back, w2], PR.edge, a);
    fillPts(ctx, [midX * 0.2, -w2 * 0.70, midX, -w2 * 0.70, tipX * 0.94, 0, midX, 0], seed % 3 === 0 ? PR.rose : PR.ice, a * 0.95);
    fillPts(ctx, [midX * 0.2, 0, midX, 0, tipX * 0.94, 0, midX, w2 * 0.70, midX * 0.2, w2 * 0.70], seed % 3 === 1 ? PR.violet : (seed % 3 === 2 ? PR.cyan : PR.gold), a * 0.88);
    if (!lowq) {
      linePx(ctx, midX * 0.2, -w2 * 0.70, tipX * 0.94, 0, PR.white, a, 2);
      px(ctx, tipX - 4, -1, 4, 2, PR.white, a);
    }
    ctx.restore();
  }

  /* ---------- NP crystal horse: glass body, prism facets, gold lily caparison, crown + spire ---------- */
  function drawGlassHorse(ctx, hx, hy, S, u, low, a, aid) {
    ctx.save();
    ctx.translate(snap(hx), snap(hy));
    ctx.scale(S, S);
    var i, j, t, pts, tailCols = [PR.rose, PR.gold, PR.cyan, PR.violet], maneCols = [PR.white, PR.rose, PR.cyan, PR.gold];
    /* prism tail: 4 crystal ribbons, white cores, gold tips */
    for (i = 0; i < (low ? 2 : 3); i++) {
      pts = [-28, -13 + i * 3];
      for (j = 1; j <= 9; j++) {
        t = j / 9;
        pts.push(-28 - t * (62 + i * 13), -13 + i * 3 + 12 * Math.sin(t * 4.6 + i * 1.35 - u * 13) * (0.28 + 0.72 * t) - t * 9);
      }
      strokePath(ctx, pts, 8, PR.edge, a * 0.9);
      strokePath(ctx, pts, i === 0 ? 5 : 4, tailCols[i], a);
      if (i === 0) strokePath(ctx, pts.slice(8), 2, PR.white, a);
      if (!low) px(ctx, pts[pts.length - 2] - 2, pts[pts.length - 1] - 2, 4, 3, PR.white, a);
      px(ctx, pts[pts.length - 2] - 2, pts[pts.length - 1] - 1, 2, 2, PR.gold, a * 0.9);
    }
    /* far legs: glass pale, gold hooves */
    poly(ctx, [12, 3, 18, 5, 20, 12, 18, 25, 13, 25, 12, 13, 8, 6], PR.pale, a * 0.9, PR.edge, 4);
    poly(ctx, [-29, 1, -22, -1, -31, 9, -28, 19, -32, 25, -38, 22, -37, 13, -34, 5, -30, 0], PR.pale, a * 0.9, PR.edge, 4);
    px(ctx, 13, 24, 6, 3, PR.gold, a); px(ctx, -37, 23, 7, 3, PR.gold, a);
    /* barrel: ice-white glass with prism facet triangles */
    poly(ctx, [-31, -8, -27, -20, -13, -26, 3, -27, 19, -22, 27, -14, 27, -6, 20, 1, 4, 4, -12, 4, -24, 2, -32, -2], PR.ice, a, PR.edge, 5);
    poly(ctx, [-26, -4, -8, -2, -16, 3, -30, 0], PR.cyan, a * 0.62, null, 0);
    poly(ctx, [-10, -21, 8, -25, 2, -8, -12, -10], PR.violet, a * 0.48, null, 0);
    poly(ctx, [10, -22, 24, -14, 18, -3, 4, -6, 2, -16], PR.rose, a * 0.56, null, 0);
    poly(ctx, [-24, 2, -11, 3, 5, 2, 19, -2, 26, -8, 20, 1, 4, 4, -12, 4, -24, 2], PR.pale, a * 0.85, null, 0);
    strokePath(ctx, [-27, -20, -13, -26, 3, -27, 19, -22], 3, PR.white, a);
    if (!low) {
      px(ctx, -15, -18, 4, 2, PR.white, a * 0.95);
      px(ctx, -3, -22, 2, 2, PR.gold, a * 0.9);
      px(ctx, 9, -19, 4, 2, PR.white, a * 0.95);
      px(ctx, -22, -10, 2, 2, PR.cyan, a * 0.85);
      px(ctx, 1, -12, 2, 2, PR.rose, a * 0.85);
    }
    /* caparison: rose glass cloth, gold border, white lily diamond */
    poly(ctx, [-8, -25, 8, -27, 13, -16, 7, -7, -8, -9, -14, -17], PR.pink, a, PR.edge, 4);
    poly(ctx, [-6, -22, 6, -24, 9, -17, 5, -12, -6, -13, -10, -17], PR.rose, a * 0.95, null, 0);
    strokePath(ctx, [-7, -23, 7, -25, 11, -16], 2, PR.gold, a);
    strokePath(ctx, [-6, -13, 5, -12, 9, -17], 2, PR.gold, a * 0.9);
    diamond(ctx, 0, -18, 7, 10, PR.ice, a, PR.edge);
    px(ctx, -1, -20, 2, 2, PR.white, a);
    px(ctx, -3, -19, 2, 2, PR.gold, a);
    /* near legs + glass facets + hooves */
    poly(ctx, [19, -3, 27, -2, 37, 6, 45, 16, 43, 23, 36, 22, 28, 13, 17, 5], PR.ice, a, PR.edge, 4);
    poly(ctx, [-15, 2, -8, 0, -1, 9, 0, 19, -4, 26, -11, 25, -8, 16, -13, 7, -19, 2], PR.ice, a, PR.edge, 4);
    poly(ctx, [30, 8, 37, 14, 43, 18, 42, 22, 36, 21, 29, 13], PR.cyan, a * 0.62, null, 0);
    poly(ctx, [45, 16, 43, 23, 36, 22, 38, 17], PR.violet, a * 0.55, null, 0);
    strokePath(ctx, [20, -2, 28, 0, 37, 7], 2, PR.white, a);
    px(ctx, 42, 22, 7, 3, PR.gold, a); px(ctx, -11, 25, 7, 3, PR.gold, a);
    px(ctx, 43, 21, 2, 2, PR.white, a); px(ctx, -10, 24, 2, 2, PR.white, a);
    /* NP polish: crisp 2px edge lights on back, neck crest and foreleg (bounded draw cost) */
    strokePath(ctx, [-29, -23, -14, -30, 2, -31, 18, -26], 2, PR.white, a * 0.82);
    strokePath(ctx, [12, -36, 20, -46, 28, -52, 37, -52, 46, -47], 2, PR.white, a * 0.74);
    strokePath(ctx, [21, -2, 30, 0, 38, 7, 45, 16], 2, PR.white, a * 0.7);
    /* neck + head (glass) with violet/rose facets */
    poly(ctx, [4, -22, 10, -34, 18, -44, 27, -50, 37, -50, 46, -45, 51, -38, 51, -32, 47, -28, 41, -31, 34, -31, 27, -27, 21, -17, 14, -8, 6, -10], PR.ice, a, PR.edge, 5);
    poly(ctx, [14, -34, 18, -44, 27, -50, 34, -50, 28, -40, 22, -30, 16, -24], PR.violet, a * 0.42, null, 0);
    poly(ctx, [25, -27, 34, -31, 41, -31, 47, -28, 51, -32, 49, -24, 41, -22, 32, -22, 22, -16, 16, -10, 8, -12, 15, -20], PR.rose, a * 0.85, null, 0);
    strokePath(ctx, [10, -34, 18, -44, 27, -50, 37, -50, 46, -45], 3, PR.white, a);
    diamond(ctx, 17, -19, 8, 12, PR.ice, a, PR.edge);
    px(ctx, 15, -20, 2, 2, PR.gold, a);
    /* ears */
    poly(ctx, [24, -49, 25, -61, 31, -51], PR.ice, a, PR.edge, 3);
    poly(ctx, [34, -51, 38, -61, 42, -49], PR.ice, a, PR.edge, 3);
    px(ctx, 26, -57, 2, 4, PR.pink, a); px(ctx, 37, -57, 2, 4, PR.pink, a);
    /* crystal spire (horn) on the forehead, gold collar, cyan/white facets */
    poly(ctx, [44, -48, 62, -82, 50, -50], PR.edge, a);
    poly(ctx, [45, -49, 60, -79, 53, -56], PR.cyan, a * 0.9);
    poly(ctx, [53, -56, 60, -79, 56, -52], PR.white, a * 0.92);
    linePx(ctx, 46, -50, 58, -74, PR.gold, a * 0.9, 2);
    if (!low) {
      px(ctx, 61, -82, 4, 4, PR.white, a);
      linePx(ctx, 54, -68, 66, -76, PR.rose, a * 0.7, 2);
      linePx(ctx, 50, -62, 60, -86, PR.cyan, a * 0.65, 2);
    }
    /* NP polish: 2px white edge down the sprouting horn */
    strokePath(ctx, [45, -49, 60, -79], 2, PR.white, a * 0.86);
    /* eye + nostril + gold bridle */
    px(ctx, 37, -43, 5, 5, PR.edge, a);
    px(ctx, 38, -42, 3, 3, PR.cyan, a);
    px(ctx, 39, -42, 2, 2, PR.white, a);
    px(ctx, 48, -33, 3, 3, PR.edge, a);
    linePx(ctx, 30, -51, 41, -37, PR.gold, a, 2);
    linePx(ctx, 41, -37, 50, -32, PR.gold, a, 2);
    linePx(ctx, 43, -29, 51, -35, PR.gold, a, 2);
    px(ctx, 37, -37, 2, 2, PR.gold, a);
    /* mane: 5 glass S ribbons cycling white/rose/cyan/gold/violet, white cores, gold tips */
    for (i = 0; i < (low ? 3 : 4); i++) {
      var mx = 33 - i * 4.2, my = -51 + i * 2.3;
      var len = 52 + i * 15;
      pts = [mx, my];
      for (j = 1; j <= 9; j++) {
        t = j / 9;
        pts.push(mx - t * len, my + (i - 2) * 2.0 + 10 * Math.sin(t * 5.5 + i * 1.17 - u * 15) * (0.25 + 0.75 * t) - t * 4);
      }
      strokePath(ctx, pts, i < 2 ? 7 : 6, PR.edge, a * 0.9);
      strokePath(ctx, pts, i < 2 ? 4 : 3, maneCols[i], a);
      if (!low && i < 3) {
        strokePath(ctx, pts.slice(8), 2, PR.white, a * 0.9);
        px(ctx, pts[pts.length - 2] - 1, pts[pts.length - 1] - 2, 4, 2, PR.gold, a);
        px(ctx, mx - len * 0.52, my + (i - 2) * 2.0 + 5 * Math.sin(2.9 + i * 1.17 - u * 15), 2, 2, PR.white, a * 0.85);
      }
    }
    /* forelock + floating gold lily crown above the brow */
    strokePath(ctx, [34, -50, 27, -56, 20, -54, 14, -49], 5, PR.edge, a * 0.9);
    strokePath(ctx, [34, -50, 27, -56, 20, -54, 14, -49], 2.5, PR.white, a);
    px(ctx, 19, -55, 2, 2, PR.white, a);
    var crX = 32, crY = -66 + 2 * Math.sin(u * 7 + aid);
    poly(ctx, [crX - 15, crY + 5, crX - 12, crY - 6, crX - 6, crY + 1, crX, crY - 11, crX + 6, crY + 1, crX + 12, crY - 6, crX + 15, crY + 5], PR.gold, a * 0.96, PR.edge, 2);
    poly(ctx, [crX - 2, crY - 1, crX, crY - 8, crX + 2, crY - 1, crX, crY + 3], PR.ice, a, PR.edge, 1);
    px(ctx, crX - 1, crY - 1, 2, 2, PR.white, a);
    if (!low) {
      var hk = 1 - smooth(0, 0.22, u);
      star4(ctx, 50, -49, 6 + 4 * hk, PR.white, a * (0.6 + 0.4 * hk), 0.2, false);
      linePx(ctx, 44, -44, 62, -58, PR.rose, a * 0.55, 2);
      linePx(ctx, 46, -38, 66, -40, PR.cyan, a * 0.5, 2);
    }
    /* hoof sparks */
    for (i = 0; i < (low ? 2 : 6); i++) {
      t = frac(u * 1.35 + hash(i, aid + 41));
      px(ctx, -18 - t * 42 - i * 4, 25 + t * 9 + (i % 2) * 3, 2, 2, i % 2 ? PR.gold : PR.white, a * (0.9 - 0.6 * t));
    }
    ctx.restore();
  }

  /* ======================================================================
   * marie.horse.line NP tier (raw width 58..72 AND leader.npAt within -0.05..0.80s) — crystal horse
   * prism wake, glass road, petals/shards, leading star, crown/spire horse.
   * ==================================================================== */
  function drawCrystalHorseRun(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 65), 40, 80), hw = w / 2;
    var Sb = clamp(Math.min(w / 65, L / 180), 0.72, 1.06);
    var S = Sb * 1.42;
    var life = (0.55 + 0.45 * smooth(0, 0.035, u)) * (1 - 0.62 * smooth(0.72, 1, u)) * endFade(u);
    if (life <= 0.004) return;
    var prog = easeOut(clamp(u / 0.42, 0, 1), 2.3);
    var hx = 48 * S + Math.max(8, L - 110 * S) * (0.10 + 0.90 * prog);
    if (hx > L - 64 * S) hx = Math.max(48 * S, L - 64 * S);
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';
    var tailX = Math.max(0, hx - (150 * S + 120));
    var i, j, t, k, x, y, wave, pts, lanes = low ? 2 : 3;
    var wakeCols = [PR.white, PR.rose, PR.cyan];
    var wakeSpan = hx - 26 * S - tailX;
    const mask=trailRamp(ctx,tailX,Math.min(70,(wakeSpan)*.38));
    function wakeStroke(c,p,w,col,a){strokePath(c,p,w,mask(col),a)}
    /* 1) prism wake: 3 S ribbons (low 2), deep edge + colored body + white core;
     * NP polish: 2px rim light on every lane, a 2px tail filament at the origin and a
     * continuous white-hot core over the headward half of each lane */
    for (i = 0; i < lanes; i++) {
      var wT0 = 0.10;
      pts = [];
      for (j = 0; j <= 13; j++) {
        t = wT0 + (1 - wT0) * j / 13; x = tailX + wakeSpan * t;
        wave = Math.sin(x * 0.045 - u * 15 + aid * 0.4 + i * 0.9) * hw * 0.32 * t + (i - (lanes - 1) / 2) * hw * (0.26 + 0.44 * t);
        pts.push(x, wave);
      }
      wakeStroke(ctx, pts, i === 0 ? 6 : 5, PR.edge, life * 0.68);
      wakeStroke(ctx, pts, i === 0 ? 3.2 : 2.4, wakeCols[i % 3], life * (0.95 - i * 0.06));
      if (i < 2) {
        var wHi = [];
        for (j = 0; j < pts.length; j += 4) wHi.push(pts[j], pts[j + 1] - 2.2);
        wakeStroke(ctx, wHi, 2, i === 0 ? PR.white : PR.rose, life * (i === 0 ? 0.74 : 0.55));
      }
      if (i === 0) {
        var wTail = [];
        for (j = 0; j <= 2; j++) {
          t = wT0 * j / 2; x = tailX + wakeSpan * t;
          wTail.push(x, Math.sin(x * 0.045 - u * 15 + aid * 0.4 + i * 0.9) * hw * 0.32 * t + (i - (lanes - 1) / 2) * hw * (0.26 + 0.44 * t));
        }
        wakeStroke(ctx, wTail, 2, PR.white, life * 0.6);
      }
      var wCore = [];
      for (j = 0; j <= 6; j++) {
        t = 0.48 + 0.51 * j / 6; x = tailX + wakeSpan * t;
        wCore.push(x, Math.sin(x * 0.045 - u * 15 + aid * 0.4 + i * 0.9) * hw * 0.32 * t + (i - (lanes - 1) / 2) * hw * (0.26 + 0.44 * t));
      }
      if (i < 2) strokePath(ctx, wCore, 2, PR.white, life * (i === 0 ? 0.96 : 0.6));
    }
    /* 2) skewed refraction beams behind the wake */
    if (!low) {
      for (i = 0; i < 2; i++) {
        var bx0 = tailX + (hx - tailX) * (0.16 + i * 0.20), by0 = -hw * (0.5 + i * 0.28) + 6;
        linePx(ctx, bx0, by0 + 10, bx0 + 70 * S, by0 - 8, i === 0 ? PR.cyan : (i === 1 ? PR.gold : PR.rose), life * 0.48, 2);
        linePx(ctx, bx0 + 18, by0 + 12, bx0 + 88 * S, by0 - 6, PR.white, life * 0.42, 2);
        /* leading glint + fine tail at the beam tip */
        px(ctx, bx0 + 68 * S, by0 - 9, 2, 2, PR.white, life * 0.82);
        linePx(ctx, bx0 + 72 * S, by0 - 9, bx0 + 82 * S, by0 - 11, i === 0 ? PR.cyan : PR.rose, life * 0.5, 2);
      }
    }
    /* 3) crystal road: glass spikes scattered under the line */
    var nSpk = low ? 2 : 5;
    for (i = 0; i < nSpk; i++) {
      k = frac(u * 0.9 + (i + 0.5) / nSpk);
      x = tailX + (hx - tailX) * k;
      glassShard(ctx, x, hw * 0.95, (10 + 8 * hash(i, aid + 11)) * S, 4, -0.35, life * (0.75 - 0.45 * k), low, i + aid);
    }
    /* 4) petals + shards trailing behind the hooves */
    for (i = 0; i < (low ? 2 : 9); i++) {
      k = frac(u * 1.15 + hash(i, aid + 21));
      x = hx - 30 * S - k * (170 * S + 50 * hash(i, aid + 23));
      y = (hash(i, aid + 25) - 0.5) * hw * 2.6 + Math.sin(k * 5 + i) * 6 - k * 5;
      if (low) px(ctx, x - 1, y, 2, 2, i % 2 ? PR.white : PR.rose, life * (1 - k * 0.72));
      else if (i % 3 === 0) glassShard(ctx, x, y, 9 + 5 * hash(i, aid + 27), 3.2, k * 2.2 + i, life * (1 - k * 0.7) * 0.9, false, i + aid + 3);
      else petal(ctx, x, y, 6 + 4 * hash(i, aid + 29), 3, k * 3 + i, 0.28, i % 2 ? PR.rose : COL.rose, COL.tone, PR.white, life * (1 - k * 0.7) * 0.95, true, i + aid);
      /* NP polish: 2px fine trail behind every third trailing petal / shard */
      if (i % 3 === 0) strokePath(ctx, [x + 5, y + 1, x + 13 + 6 * k, y + 2 + 2 * k], 2, i % 2 ? PR.rose : PR.white, life * (1 - k * 0.72) * 0.55);
    }
    /* 5) leading prism star + cross needles */
    var hk = 1 - smooth(0, 0.24, u);
    if (hk > 0.01) {
      var sx = hx + 62 * S, sy = -78 * S;
      star4(ctx, sx, sy, (9 + 5 * hk) * S, PR.white, life * (0.55 + 0.45 * hk), 0, low);
      if (!low) {
        linePx(ctx, sx - 16, sy, sx + 16, sy, PR.rose, life * 0.75 * hk, 2);
        linePx(ctx, sx, sy - 14, sx, sy + 14, PR.cyan, life * 0.75 * hk, 2);
      }
    }
    /* 5b) NP polish: leader motes racing ahead of the crystal spire, 2px heads + tapered tails */
    var hn = low ? 1 : 4;
    for (i = 0; i < hn; i++) {
      k = frac(u * 1.65 + hash(i, aid + 131));
      var ldx = Math.min(L - 6, hx + (64 + 6 * hash(i, aid + 133) + k * (46 + 18 * hash(i, aid + 135))) * S);
      var ldy = -80 * S + (hash(i, aid + 137) - 0.5) * 44 * S - k * 8;
      var ltl = (12 + 10 * hash(i, aid + 139)) * S;
      var lka = life * Math.sin(PI * clamp(k, 0.05, 0.95));
      strokePath(ctx, [ldx - ltl, ldy + 1, ldx, ldy], 2, i % 3 === 0 ? PR.white : (i % 2 ? PR.rose : PR.cyan), lka * 0.82);
      px(ctx, ldx - 1, ldy - 1, 2, 2, i % 3 === 0 ? PR.white : PR.gold, lka);
    }
    strokePath(ctx, [hx + 61 * S, -82 * S, Math.min(L - 4, hx + 104 * S), -98 * S], 2, PR.white, life * 0.42);
    /* 6) the crystal horse itself */
    drawGlassHorse(ctx, hx, 0, S, u, low, life, aid);
    ctx.restore();
    /* screen-space cast nameplate: with the ring + 3 staggered horses it stays up from t=0.01 to t~0.72s */
    drawNpPlate(ctx, NP_SPEC, smooth(0.02, 0.10, u) * (1 - smooth(0.88, 1, u)), low);
  }

  /* ---------- floating lily crown: gold band, 5/3 glass prongs, jewel lilies ---------- */
  function lilyCrown(ctx, cx, cy, w, h, a, low, u, aid) {
    if (a <= 0.012) return;
    var prongN = low ? 3 : 5, i, xs, x, bandY, hh, bw, liN;
    ctx.save();
    ctx.translate(snap(cx), snap(cy));
    /* band ellipse arc (top half): deep edge, gold body, white highlight */
    arcStroke(ctx, 0, h * 0.28, w * 0.50, PI, TAU, 15, PR.edge, a * 0.95);
    arcStroke(ctx, 0, h * 0.28, w * 0.50, PI, TAU, 10, PR.gold, a * 0.97);
    arcStroke(ctx, 0, h * 0.28, w * 0.50, PI * 1.06, TAU - PI * 0.06, 3, PR.white, a * 0.9);
    /* prongs */
    for (i = 0; i < prongN; i++) {
      xs = (i / (prongN - 1)) * 2 - 1;
      x = xs * w * 0.42;
      bandY = h * 0.28 - h * 0.30 * Math.sqrt(Math.max(0, 1 - xs * xs));
      hh = h * (0.98 - 0.32 * Math.abs(xs));
      bw = Math.max(4, w * 0.032);
      poly(ctx, [x - bw, bandY + 2, x - bw * 0.35, bandY - hh * 0.5, x, bandY - hh, x + bw * 0.35, bandY - hh * 0.5, x + bw, bandY + 2], PR.edge, a);
      poly(ctx, [x - bw + 2, bandY, x - 1, bandY - hh * 0.5, x, bandY - hh + 5, x + 1, bandY - hh * 0.5, x + bw - 2, bandY], PR.gold, a * 0.97);
      linePx(ctx, x, bandY - hh * 0.8, x, bandY - 2, PR.white, a * 0.85, 2);
      diamond(ctx, x, bandY - hh - 4, low ? 6 : 8, low ? 10 : 13, Math.abs(xs) < 0.01 ? PR.ice : PR.rose, a, PR.edge);
      px(ctx, x - 1, bandY - hh - 4, 2, 2, PR.white, a);
    }
    /* jewel lilies riding the band */
    liN = low ? 1 : 3;
    for (i = 0; i < liN; i++) {
      xs = liN === 1 ? 0 : (i / (liN - 1)) * 2 - 1;
      x = xs * w * 0.30;
      var ly = h * 0.28 - h * 0.30 * Math.sqrt(Math.max(0, 1 - xs * xs * 0.85)) + h * 0.10;
      lily(ctx, x, ly, w * (i === 1 && liN === 3 ? 0.115 : 0.080), 0.55 + 0.45 * smooth(0.08, 0.30, u), a * 0.96, low, aid + 31 + i, { start: i * 0.7 });
    }
    ctx.restore();
  }

  /* ---------- prism light fan: 7 (low 3) refracted beams radiating upward from behind the crown ---------- */
  function prismRays(ctx, cx, cy, R, u, a, low, aid) {
    if (a <= 0.012) return;
    var cols = [PR.rose, PR.gold, PR.cyan, PR.violet, PR.pink, PR.sky, PR.white];
    var n = low ? 3 : 7, i, ang, len, wid, ca, sa, nx, ny;
    ctx.save();
    ctx.translate(snap(cx), snap(cy));
    for (i = 0; i < n; i++) {
      ang = -PI * 0.92 + (i / (n - 1)) * PI * 0.84 + 0.02 * Math.sin(u * 5 + i);
      len = R * (0.56 + 0.16 * hash(i, aid + 3)) * (0.78 + 0.22 * Math.sin(PI * clamp(u, 0, 1)));
      wid = R * (0.034 + 0.016 * hash(i, aid + 5));
      ca = Math.cos(ang); sa = Math.sin(ang); nx = -sa; ny = ca;
      poly(ctx, [ca * R * 0.14, sa * R * 0.14, ca * len + nx * wid * 0.30 + 6, sa * len + ny * wid * 0.30 - 10, ca * len + nx * wid * 1.8 - 6, sa * len + ny * wid * 1.8 + 8], i % 2 ? cols[i % 7] : cols[(i + 2) % 7], 0.26 * a);
      poly(ctx, [ca * R * 0.14, sa * R * 0.14, ca * len + nx * wid * 1.8 - 6, sa * len + ny * wid * 1.8 + 8, ca * len + nx * wid * 2.9 - 14, sa * len + ny * wid * 2.9 + 18], i % 2 ? cols[(i + 1) % 7] : cols[(i + 3) % 7], 0.18 * a);
      linePx(ctx, ca * R * 0.20, sa * R * 0.20, ca * len + nx * wid * 0.6, sa * len + ny * wid * 0.6, PR.white, 0.40 * a, 2);
      /* NP polish: 2px rim light along the upper flank of alternate beams */
      if (i % 2 === 0) strokePath(ctx, [ca * R * 0.26 + nx * wid * 0.30, sa * R * 0.26 + ny * wid * 0.30,
        ca * len * 0.94 + nx * wid * 0.30 + 6, sa * len * 0.94 + ny * wid * 0.30 - 10], 2,
        cols[i % 7], 0.5 * a);
    }
    /* NP polish: leader motes climbing the fan, each with a 2px tail */
    var lm = low ? 2 : 4;
    for (i = 0; i < lm; i++) {
      var ms = frac(u * 1.35 + hash(i, aid + 151));
      var ma = -PI * 0.92 + (i / Math.max(1, lm - 1)) * PI * 0.84 + 0.02 * Math.sin(u * 5 + i);
      var ml = R * (0.62 + 0.14 * hash(i, aid + 153)) * (0.80 + 0.20 * Math.sin(PI * clamp(u, 0, 1)));
      var mx2 = Math.cos(ma) * ml * (0.35 + 0.65 * ms);
      var my2 = Math.sin(ma) * ml * (0.35 + 0.65 * ms) - 6;
      var mal = a * Math.sin(PI * clamp(ms, 0.05, 0.95));
      strokePath(ctx, [mx2, my2 + 12, mx2, my2], 2, i % 2 ? PR.white : PR.rose, mal * 0.7);
      px(ctx, mx2 - 1, my2 - 1, 2, 2, i % 3 === 0 ? PR.gold : PR.white, mal);
    }
    ctx.restore();
  }

  /* ======================================================================
   * marie.bloom.ringNp — Guillotine Breaker five-stage NP (r >= 450, 2.6s)
   * 1 charge: glass sigil + descending crystal guillotine
   * 2 release: prism flash + guillotine shatter + ground shock ring
   * 3 main: prism light fan, floating lily crown, giant lily-crown ring
   * 4 environment: shards, petal waves, dust, rising prism motes
   * 5 afterglow: crown ghost, residual beams/ring, embers + nameplate
   * Pure render: hash(i, aid), no state writes, ctx save/restore balanced.
   * ==================================================================== */
  function drawBloomNp(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 475), 450, 900);
    var endA = endFade(u);
    var chargeA = (0.55 + 0.45 * smooth(0, 0.04, u)) * (1 - smooth(0.14, 0.30, u));
    var surge = easeOut(clamp((u - 0.03) / 0.20, 0, 1), 2.2);
    var mainA = surge * (1 - smooth(0.66, 0.93, u));
    var life = smooth(0, 0.035, u) * (1 - 0.91 * smooth(0.56, 1, u)) * endA;
    var flashK = Math.max(0, 1 - Math.abs(u - 0.115) / 0.085);
    var shatterK = smooth(0.085, 0.13, u) * (1 - smooth(0.36, 0.52, u));
    var shockK = smooth(0.07, 0.135, u) * (1 - smooth(0.30, 0.46, u));
    var agl = smooth(0.66, 0.79, u) * (1 - smooth(0.94, 1, u)) * endA;
    if (chargeA + mainA + flashK + shatterK + agl + life < 0.008) return;
    var grow = easeOut(clamp(u / 0.34, 0, 1), 2.3);
    var rr = r * (0.30 + 0.70 * grow);
    var open = 0.52 + 0.48 * clamp(u / 0.24, 0, 1);
    var a0 = aid * 0.19 + 0.22;
    var i, ang, x, y, k, rad, nc;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';

    /* ---------- 1) charge: glass sigil + descending crystal guillotine blade ---------- */
    if (chargeA > 0.01) {
      var gr = 100 + 22 * (1 - chargeA);
      var rotC = aid * 0.13 + u * 1.6;
      var segC = low ? 3 : 6;
      for (i = 0; i < segC; i++) {
        var ca0 = rotC + i * TAU / segC + 0.14, ca1 = ca0 + TAU / segC - 0.34;
        arcStroke(ctx, 0, 0, gr, ca0, ca1, 6, PR.edge, 0.86 * chargeA);
        arcStroke(ctx, 0, 0, gr, ca0, ca1, 2.4, i % 2 ? PR.cyan : PR.rose, 0.95 * chargeA);
        star4(ctx, Math.cos(ca1) * gr, Math.sin(ca1) * gr, low ? 4 : 6, PR.white, 0.9 * chargeA, ca1, low);
      }
      if (!low) arcStroke(ctx, 0, 0, gr - 4, rotC + 0.5, rotC + 2.4, 2, PR.gold, 0.62 * chargeA);
      linePx(ctx, -gr * 0.62, 0, gr * 0.62, 0, PR.white, 0.7 * chargeA, 2);
      linePx(ctx, 0, -gr * 0.62, 0, gr * 0.62, PR.cyan, 0.7 * chargeA, 2);
      for (i = 0; i < (low ? 4 : 8); i++) {
        ang = rotC + i * TAU / (low ? 4 : 8);
        glassShard(ctx, Math.cos(ang) * gr * 1.34, Math.sin(ang) * gr * 1.34, 12, 5, ang + PI / 2, chargeA * 0.85, low, i + aid);
        linePx(ctx, Math.cos(ang) * gr * 1.14, Math.sin(ang) * gr * 1.14, Math.cos(ang) * gr * 1.03, Math.sin(ang) * gr * 1.03, PR.white, 0.75 * chargeA, 2);
      }
      /* NP polish: 2px rim arc + converging motes with tails (charge pulls inward) */
      for (i = 0; i < (low ? 2 : 4); i++) {
        var cra0 = rotC + i * TAU / (low ? 2 : 4) + 0.2, cra1 = cra0 + TAU / (low ? 2 : 4) * 0.55;
        arcStroke(ctx, 0, 0, gr + 3, cra0, cra1, 2, i % 2 ? PR.rose : PR.white, 0.55 * chargeA);
      }
      for (i = 0; i < (low ? 2 : 4); i++) {
        k = frac(u * 1.4 + hash(i, aid + 101));
        ang = rotC + i * TAU / (low ? 2 : 6) + 0.2 * Math.sin(u * 8 + i);
        rad = gr * (1.90 - 1.02 * k);
        strokePath(ctx, [Math.cos(ang) * rad * 1.16, Math.sin(ang) * rad * 1.16, Math.cos(ang) * rad, Math.sin(ang) * rad], 2,
          i % 2 ? PR.rose : PR.white, chargeA * Math.sin(PI * clamp(k, 0.05, 0.95)) * 0.72);
        px(ctx, Math.cos(ang) * rad - 1, Math.sin(ang) * rad - 1, 2, 2, i % 3 === 0 ? PR.gold : PR.white,
          chargeA * Math.sin(PI * clamp(k, 0.05, 0.95)));
      }
      /* crystal guillotine frame + rope + descending blade: alpha fades 0.105->0.148 into the
       * shatter (previously it popped off at a hard u<0.135 cutoff) */
      var frameA = chargeA * (1 - smooth(0.105, 0.148, u));
      if (frameA > 0.008) {
        chargeA = frameA;
        var gwc = 66, gtop = -214, gbot = 52;
        linePx(ctx, -gwc, gtop, -gwc, gbot, PR.edge, 0.86 * chargeA, 9);
        linePx(ctx, -gwc, gtop, -gwc, gbot, PR.pale, 0.90 * chargeA, 4);
        linePx(ctx, -gwc - 1, gtop, -gwc - 1, gbot, PR.white, 0.78 * chargeA, 2);
        linePx(ctx, gwc, gtop, gwc, gbot, PR.edge, 0.86 * chargeA, 9);
        linePx(ctx, gwc, gtop, gwc, gbot, PR.pale, 0.90 * chargeA, 4);
        linePx(ctx, gwc - 1, gtop, gwc - 1, gbot, PR.white, 0.78 * chargeA, 2);
        linePx(ctx, -gwc - 6, gtop, gwc + 6, gtop, PR.edge, 0.90 * chargeA, 10);
        linePx(ctx, -gwc - 6, gtop, gwc + 6, gtop, PR.gold, 0.95 * chargeA, 4);
        linePx(ctx, -gwc, gtop + 2, gwc, gtop + 2, PR.white, 0.62 * chargeA, 2);
        var dropK = easeOut(clamp(u / 0.095, 0, 1), 2.0);
        var bTop = gtop + 22 + 112 * dropK, bh = 118, bw = 38;
        linePx(ctx, -4, gtop, -4, bTop, PR.edge, 0.9 * chargeA, 6);
        linePx(ctx, -4, gtop, -4, bTop, PR.gold, 0.94 * chargeA, 2);
        linePx(ctx, 4, gtop, 4, bTop, PR.edge, 0.9 * chargeA, 6);
        linePx(ctx, 4, gtop, 4, bTop, PR.gold, 0.94 * chargeA, 2);
        /* blade: deep hull -> ice body -> pale left facet -> cyan right facet -> white/rose cutting edge */
        poly(ctx, [-bw, bTop, bw, bTop, bw + 4, bTop + bh * 0.72, 10, bTop + bh, -bw - 2, bTop + bh * 0.80], PR.edge, 0.96 * chargeA);
        poly(ctx, [-bw + 3, bTop + 2, bw - 3, bTop + 2, bw, bTop + bh * 0.70, 10, bTop + bh - 4, -bw + 1, bTop + bh * 0.80], PR.ice, 0.95 * chargeA);
        poly(ctx, [-bw + 3, bTop + 2, 8, bTop + 2, 10, bTop + bh - 4, -bw + 1, bTop + bh * 0.80], PR.pale, 0.75 * chargeA);
        poly(ctx, [-2, bTop + 2, bw - 3, bTop + 2, bw, bTop + bh * 0.70, 10, bTop + bh - 4], PR.cyan, 0.55 * chargeA);
        linePx(ctx, -bw, bTop, -bw + 1, bTop + bh * 0.80, PR.white, 0.85 * chargeA, 2);
        linePx(ctx, -bw - 2, bTop + bh * 0.80, 10, bTop + bh, PR.white, 0.96 * chargeA, 3);
        linePx(ctx, 10, bTop + bh, bw + 4, bTop + bh * 0.72, PR.rose, 0.95 * chargeA, 3);
        /* NP polish: 2px white-hot core running down the blade */
        linePx(ctx, 0, bTop + 8, 4, bTop + bh - 12, PR.white, 0.72 * chargeA, 2);
        star4(ctx, 0, bTop + 2, low ? 8 : 12, PR.white, 0.86 * chargeA, 0.2, low);
      }
    }

    /* ---------- 2) release: prism flash + guillotine shatter + ground shock ring ---------- */
    if (flashK > 0.01) npFlash(ctx, 0, -64, 262, flashK, low);
    if (flashK > 0.004) centerFlash(ctx, flashK, clamp((u - 0.04) / 0.30, 0, 1), low, NP_SPEC);
    if (shockK > 0.01) {
      var sr = 150 + 250 * easeOut(clamp((u - 0.07) / 0.36, 0, 1), 2.2);
      ctx.save();
      ctx.strokeStyle = PR.edge; ctx.globalAlpha = clamp(0.68 * shockK, 0, 1); ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, 62, sr, sr * 0.42, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = PR.white; ctx.globalAlpha = clamp(0.90 * shockK, 0, 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 62, sr, sr * 0.42, 0, 0, TAU); ctx.stroke();
      if (!low) {
        ctx.strokeStyle = PR.cyan; ctx.globalAlpha = clamp(0.55 * shockK, 0, 1); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 62, sr * 1.05, sr * 0.44, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    /* NP polish: 2px echo ellipse peels off the shock and settles toward the crown ring */
    var echoK = smooth(0.18, 0.34, u) * (1 - smooth(0.56, 0.78, u));
    if (echoK > 0.01) {
      var echoR = (150 + 250 * easeOut(clamp((u - 0.07) / 0.36, 0, 1), 2.2)) * (1 + 0.20 * smooth(0.18, 0.78, u));
      ctx.save();
      ctx.strokeStyle = PR.edge; ctx.globalAlpha = clamp(0.34 * echoK, 0, 1); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, 62, echoR, echoR * 0.42, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = PR.rose; ctx.globalAlpha = clamp(0.58 * echoK, 0, 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 62, echoR, echoR * 0.42, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (shatterK > 0.01) {
      for (i = 0; i < (low ? 5 : 14); i++) {
        k = clamp((u - 0.085) / 0.42, 0, 1);
        ang = -PI * 0.95 + (i / (low ? 5 : 14)) * PI * 0.90 + (hash(i, aid + 33) - 0.5) * 0.5;
        rad = 40 + (150 + 190 * hash(i, aid + 35)) * easeOut(k, 2.0) * (i % 3 === 0 ? 1.15 : 0.88);
        x = Math.cos(ang) * rad; y = -60 + Math.sin(ang) * rad * 0.78 + k * k * 26;
        glassShard(ctx, x, y, (12 + 12 * hash(i, aid + 37)) * (0.7 + 0.5 * k), 5 + 3 * hash(i, aid + 39), ang + k * (i % 2 ? 3.6 : -3.2) + (aid & 7) * 0.2, shatterK * (1 - 0.45 * k), low, i + aid);
      }
    }

    /* ---------- 3) main: prism light fan, giant lily-crown ring, floating crown ---------- */
    prismRays(ctx, 0, -60, r, u, mainA * 0.95, low, aid);

    /* annular crown: outer fringe petals, big lilies, mid lilies, centre stamen (existing helper) */
    if (life > 0.004) {
      flowerRing(ctx, rr, open, life, low, aid + 4, 'np');
      nc = low ? 2 : 3;
      for (i = 0; i < nc; i++) {
        ang = a0 + 0.92 + i * TAU / nc + 0.09 * Math.sin(u * 5 + i);
        var cxJ = Math.cos(ang) * rr * 0.80, cyJ = Math.sin(ang) * rr * 0.80;
        glassShard(ctx, cxJ, cyJ, Math.max(12, rr * 0.060), Math.max(5, rr * 0.025), ang + 0.5, life * (0.86 + 0.14 * hash(i, aid + 13)), low, i + aid + 9);
      }
      /* crown line: two long broken arcs (not a full circle), head stars on one side */
      garlandArc(ctx, rr * 0.955, a0 - 1.45, a0 - 0.25, life, low, PR.gold);
      garlandArc(ctx, rr * 0.955, a0 + 1.10, a0 + 2.30, life * 0.9, low, PR.rose);
      if (!low) garlandArc(ctx, rr * 0.57, a0 + 2.70, a0 + 3.75, life * 0.65, true, PR.sky);
      /* NP polish: 2px outer ring layer riding just inside the fringe, opens with rr */
      for (i = 0; i < (low ? 2 : 4); i++) {
        ang = a0 + i * TAU / (low ? 2 : 4) + 0.34 + u * 0.25;
        arcStroke(ctx, 0, 0, rr * 0.995, ang, ang + (low ? 0.9 : 0.72), 2, i % 2 ? PR.white : PR.rose, life * 0.55);
      }
      for (i = 0; i < (low ? 4 : 10); i++) {
        ang = a0 + i * TAU / 10 - 0.25;
        rad = rr * (i % 2 ? 0.61 : 0.76);
        star4(ctx, Math.cos(ang) * rad, Math.sin(ang) * rad, i < 3 ? 6 : 4, PR.gold, life * 0.8, ang, true);
      }
      /* shedding petal waves: four birth waves, 12 normal / 5 low */
      loosePetals(ctx, 0, 0, rr, low ? 5 : 12, u, aid + 15, low, { waves: true, r0: 0.26, travel: 0.70, gravity: 26, spin: 0.45 });
      /* white-hot centre rosette: gold pinwheels, spark ring, star, core */
      var cr = Math.max(9, rr * 0.125);
      for (i = 0; i < (low ? 2 : 4); i++) {
        ang = a0 + i * TAU / 4 + u * 0.9;
        linePx(ctx, Math.cos(ang) * cr * 0.35, Math.sin(ang) * cr * 0.35, Math.cos(ang) * cr, Math.sin(ang) * cr, PR.gold, life, 2);
        px(ctx, Math.cos(ang) * cr - 2, Math.sin(ang) * cr - 2, 4, 4, PR.white, life);
      }
    }
    if (mainA > 0.012) {
      var crownA = mainA * (0.86 + 0.14 * smooth(0.06, 0.22, u));
      lilyCrown(ctx, 0, -110, 196, 64, crownA, low, u, aid);
      /* crown halo arc + top star (only normal) */
      if (!low) {
        arcStroke(ctx, 0, -140, 104, -PI * 0.86, -PI * 0.14, 3, PR.white, 0.62 * crownA);
        star4(ctx, 0, -208, 6 + 4 * (1 - smooth(0, 0.2, u)), PR.white, 0.85 * crownA, 0.2, false);
      }
    }

    /* ---------- 4) environment: dust ring, rising prism motes, ground refraction arcs ---------- */
    if (mainA > 0.012) {
      var envOuter = Math.min(r * 0.62, 300);
      for (i = 0; i < (low ? 2 : 4); i++) {
        ang = a0 + 0.4 + i * TAU / (low ? 2 : 4);
        var ea0 = ang, ea1 = ang + (low ? 1.5 : 1.15);
        arcStroke(ctx, 0, 62, envOuter * (0.82 + 0.06 * i), ea0, ea1, 5, PR.edge, mainA * 0.5);
        arcStroke(ctx, 0, 62, envOuter * (0.82 + 0.06 * i), ea0 + 0.08, ea1 - 0.10, 2, i % 2 ? PR.cyan : PR.rose, mainA * 0.72);
      }
      /* dust puffs kicked outward */
      for (i = 0; i < (low ? 4 : 12); i++) {
        k = frac((u - 0.10) * 1.7 + hash(i, aid + 53));
        ang = hash(i, aid + 55) * TAU;
        var dd = 90 + 310 * k * (0.7 + 0.3 * hash(i, aid + 57));
        x = Math.cos(ang) * dd; y = 62 + Math.sin(ang) * dd * 0.42 - k * 18;
        px(ctx, x, y, 2 + (i % 2) * 2, 2, i % 2 ? PR.pale : PR.white, mainA * (1 - k) * 0.55);
      }
      /* rising prism motes + glass dust */
      for (i = 0; i < (low ? 4 : 18); i++) {
        k = frac((u - 0.07) * 1.15 + hash(i, aid + 61));
        ang = hash(i, aid + 63) * TAU;
        dd = 60 + 300 * hash(i, aid + 65);
        x = Math.cos(ang) * dd + 5 * Math.sin(k * 6 + i);
        y = 60 + Math.sin(ang) * dd * 0.45 - k * 290;
        var ec = i % 5 === 0 ? PR.white : (i % 4 === 0 ? PR.rose : (i % 3 === 0 ? PR.gold : (i % 2 ? PR.cyan : PR.sky)));
        px(ctx, x, y, 2, i % 5 === 0 ? 4 : 2, ec, Math.sin(PI * clamp(k, 0.04, 0.96)) * (0.55 + 0.40 * mainA));
        if (!low && i % 3 === 0) px(ctx, x - 2, y + 3, 2, 2, PR.gold, (1 - k) * 0.5 * mainA);
        /* NP polish: 2px fine trail under rising prism motes (normal only) */
        if (!low && i % 2 === 0) px(ctx, x, y + 4, 2, 6, i % 4 === 0 ? PR.white : PR.rose, mainA * (1 - k) * 0.45);
      }
    }

    /* ---------- 5) afterglow: crown ghost, residual prism beams, ring echoes, embers ---------- */
    if (agl > 0.012) {
      var agS = 1 - 0.25 * smooth(0.80, 1, u);
      for (i = 0; i < (low ? 2 : 5); i++) {
        /* residual beams reuse the main fan's 7 ray angles (shorter, fading) so the fan thins
         * instead of a second unrelated fan appearing */
        var aj = low ? (i === 0 ? 1 : 5) : (i + 1);
        ang = -PI * 0.92 + (aj / 6) * PI * 0.84 + 0.02 * Math.sin(u * 5 + aj);
        var alen = r * (0.50 + 0.12 * hash(i, aid + 71)) * agS;
        linePx(ctx, Math.cos(ang) * 46, -60 + Math.sin(ang) * 46, Math.cos(ang) * alen, -60 + Math.sin(ang) * alen, i % 2 ? PR.rose : PR.cyan, 0.42 * agl, 2);
        linePx(ctx, Math.cos(ang) * 70, -60 + Math.sin(ang) * 70, Math.cos(ang) * alen * 0.86, -60 + Math.sin(ang) * alen * 0.86, PR.white, 0.32 * agl, 2);
      }
      /* crown ghost re-drawn faint + residual halo (ring echoes contract from 0.56r to 0.30r) */
      lilyCrown(ctx, 0, -110 - 10 * smooth(0.66, 0.95, u), 196, 64, agl * 0.46, low, u, aid);
      var agRr = r * (0.56 - 0.26 * smooth(0.66, 0.97, u));
      arcStroke(ctx, 0, 50, agRr, a0 + 0.2, a0 + 1.3, 4, PR.edge, 0.42 * agl);
      arcStroke(ctx, 0, 50, agRr, a0 + 0.2, a0 + 1.3, 2, PR.rose, 0.70 * agl);
      arcStroke(ctx, 0, 50, agRr + 6, a0 + 2.2, a0 + 3.0, 2, PR.cyan, 0.62 * agl);
      arcStroke(ctx, 0, 0, agRr + 2, a0 + 0.5, a0 + 1.1, 2, PR.white, 0.5 * agl);
      /* rising embers */
      for (i = 0; i < (low ? 4 : 18); i++) {
        k = frac((u - 0.62) * 1.05 + hash(i, aid + 81));
        ang = hash(i, aid + 83) * TAU;
        dd = 40 + 330 * hash(i, aid + 85);
        y = 40 + Math.sin(ang) * dd * 0.30 - k * 300;
        x = Math.cos(ang) * dd + 5 * Math.sin(k * 7 + i);
        px(ctx, x, y, 2, i % 4 === 0 ? 4 : 2, i % 3 === 0 ? PR.white : (i % 2 ? PR.rose : PR.gold), Math.sin(PI * clamp(k, 0.05, 0.95)) * agl * 0.85);
        if (!low && i % 2 === 0) px(ctx, x, y + 4, 2, 6, i % 3 === 0 ? PR.white : PR.rose, agl * (1 - k) * 0.45);
      }
      /* residual centre star */
      star4(ctx, 0, 0, (low ? 8 : 14) * (0.7 + 0.3 * agS), PR.white, 0.86 * agl, u * 0.6, low);
    }

    /* ---------- 5b) readable nameplate above the crown anchor ---------- */
    drawNpPlate(ctx, NP_SPEC, smooth(0.01, 0.06, u) * (1 - smooth(0.90, 1, u)), low);

    ctx.restore();
  }

  /* ======================================================================
   * marie.bloom.line — SR lily road (width 140, 0.42s)
   * ==================================================================== */
  // Feather only the two trailing ribbons, including their outline.
  // Gradient is evaluated on the local attack axis, not in screen space.
  function bloomStem(ctx,pts,width,color,alpha) {
    const x=pts[0], span=pts[pts.length-2]-x;
    if(span<3)return;
    const ramp=ctx.createLinearGradient(x,0,x+Math.min(72,span*.38),0);
    ramp.addColorStop(0,color+'00');
    ramp.addColorStop(.24,color+'20');
    ramp.addColorStop(.65,color+'b3');
    ramp.addColorStop(1,color);
    strokePath(ctx,pts,width,ramp,alpha);
  }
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
      bloomStem(ctx, pts, 4, COL.deep2, life * 0.9);
      bloomStem(ctx, pts, 2, lane === 0 ? COL.tone : COL.cream, life * 0.92);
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
    return function (ctx, fx, u, low, state, env) { drawFn(ctx, fx, u, low, state); return true; };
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
