/* AllFX hero module — medusa (美杜莎) · 蛇鳞 / 锁链 / 魔眼 / 石化晶片（r2 像素分层返工）
 * Motif family: 竖瞳魔眼、蛇鳞纹长蛇、逐节锁链、紫白石化晶片、带金辔链的白蓝天马。
 * Palette: deep #1d0f30 / body #7139a8 / tone #bb79ea / rim #ddb8fb / core #fff6ff / white #ffffff
 *          scaleDark #452473 / scaleHi #eed0fd / chain #43335f / chainHi #e6dcf9 / gold #e4c887
 *          pegasus #69ace2 / pegasusLo #3976ae / pegasusDeep #1e446b / pegasusTone #daf3fd
 *          blood #a93662 / bloodHi #f9899f (temple accent only)
 * Contract: pure renderer. Reads fx only (stock chain hook functions keep the old optional state/target lookup).
 *           No Math.random/Date/performance.now, no state writes, no DOM.
 * Chain note: medusa.chain.* stay replaceStock:false and AllFX.claim still pins them to stock chains(s); no double draw.
 */
(function (root) {
  'use strict';
  var AllFX = root.AllFX;
  if (!AllFX || typeof AllFX.register !== 'function') return;

  var TAU = Math.PI * 2, PI = Math.PI, G = 2;
  var COL = {
    deep: '#1d0f30', deep2: '#150a26', body: '#7139a8', body2: '#51297c', tone: '#bb79ea',
    rim: '#ddb8fb', light: '#f3e1fd', core: '#fff6ff', white: '#ffffff', accent: '#d9c4fc',
    scaleDark: '#452473', scaleHi: '#eed0fd', chain: '#43335f', chainLo: '#9486ae', chainHi: '#e6dcf9',
    gold: '#e4c887', goldHi: '#fcefc8', peg: '#69ace2', pegLo: '#3976ae', pegDeep: '#1e446b',
    pegTone: '#daf3fd', blood: '#a93662', bloodHi: '#f9899f'
  };
  /* Cast-shared NP nameplate spec: EN / CN+cast / border gold / pale name / id / NP name. */
  var NP_SPEC = { en: 'BELLEROPHON', sub: '骑英之缰绳  ·  MEDUSA', gold: '#c7a1ff', pale: '#f4ecff', name: 'medusa', np: 'Bellerophon' };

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
  function num(v, d) { v = +v; return isFinite(v) ? v : d; }
  function geometry(fx) {
    var ox = num(fx.x, 0), oy = num(fx.y, 0);
    var x2 = num(fx.x2, ox), y2 = num(fx.y2, oy);
    var dx = x2 - ox, dy = y2 - oy, L = Math.sqrt(dx * dx + dy * dy);
    var ang = L > 1e-6 ? Math.atan2(dy, dx) : num(fx.angle, 0);
    if (!(L > 4)) L = 40;
    return { ox: ox, oy: oy, L: L, ang: ang, aid: fx.actionId | 0, dur: Math.max(0.05, num(fx.end, 0) - num(fx.start, 0)) };
  }
  function endFade(u) { return 1 - smooth(0.985, 1, u); }

  /* ---------- drawing primitives ---------- */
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
    ctx.beginPath(); ctx.arc(x, y, r, a0, a1, a1 < a0); ctx.stroke();
  }
  function star4(ctx, x, y, r, col, a, ang, lowq) {
    if (a <= 0.004 || r < 1.6) return;
    var ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, COL.deep2, a * 0.95, 4);
    linePx(ctx, x + sa * r * 0.78, y - ca * r * 0.78, x - sa * r * 0.78, y + ca * r * 0.78, COL.deep2, a * 0.95, 4);
    linePx(ctx, x - ca * r, y - sa * r, x + ca * r, y + sa * r, col, a, 2);
    linePx(ctx, x + sa * r * 0.78, y - ca * r * 0.78, x - sa * r * 0.78, y + ca * r * 0.78, col, a, 2);
    if (!lowq) {
      var d = r * 0.60, dg = 0.7071;
      ctx.fillStyle = COL.chainHi; ctx.globalAlpha = clamp(a * 0.9, 0, 1);
      for (var k = 0; k < 4; k++) {
        var ux = (k < 2 ? 1 : -1) * dg, uy = (k % 2 ? 1 : -1) * dg;
        ctx.fillRect(snap(x + (ca * ux - sa * uy) * d) - 1, snap(y + (sa * ux + ca * uy) * d) - 1, 2, 2);
      }
    }
    px(ctx, x - 2, y - 2, 4, 4, COL.core, a);
    px(ctx, x - 2, y - 2, 2, 2, COL.white, a);
  }
  function diamond(ctx, x, y, w, h, col, a, edge) {
    if (a <= 0.004) return;
    if (edge) poly(ctx, [x, y - h / 2 - 2, x + w / 2 + 2, y, x, y + h / 2 + 2, x - w / 2 - 2, y], edge, a, null, 0);
    poly(ctx, [x, y - h / 2, x + w / 2, y, x, y + h / 2, x - w / 2, y], col, a, null, 0);
  }

  /* ---------- crystal shard: deep edge, violet body, white top-left facet ---------- */
  function crystal(ctx, x, y, len, wid, ang, col, a, lowq) {
    if (a <= 0.004 || len < 2) return;
    ctx.save();
    ctx.translate(snap(x), snap(y));
    ctx.rotate(ang || 0);
    var hl = len * 0.5, hw = wid * 0.5;
    poly(ctx, [hl + 2, 0, 0, -hw - 2, -hl - 2, 0, 0, hw + 2], COL.deep2, a, null, 0);
    poly(ctx, [hl, 0, 0, -hw, -hl, 0, 0, hw], col, a, null, 0);
    poly(ctx, [hl * 0.86, 0, 0, -hw + 1, -hl * 0.12, 0, 0, -1], COL.light, a * 0.85, null, 0);
    poly(ctx, [hl * 0.86, 0, 0, 0, -hl * 0.12, 0, 0, hw - 1], COL.body2, a * 0.72, null, 0);
    if (!lowq) {
      px(ctx, -len * 0.16, -wid * 0.24, 2, 2, COL.white, a * 0.95);
      px(ctx, len * 0.20, 0, 3, 2, COL.core, a * 0.9);
      px(ctx, -len * 0.30, wid * 0.10, 2, 2, COL.rim, a * 0.85);
    }
    ctx.restore();
  }

  /* ---------- serpent scale diamond ---------- */
  function scale(ctx, x, y, s, ang, a, lowq, hi) {
    if (a <= 0.004 || s < 2) return;
    ctx.save();
    ctx.translate(snap(x), snap(y));
    ctx.rotate(ang || 0);
    var p = [s, 0, 0, -s * 0.62, -s, 0, 0, s * 0.62];
    poly(ctx, [s + 2, 0, 0, -s * 0.62 - 2, -s - 2, 0, 0, s * 0.62 + 2], COL.deep2, a, null, 0);
    poly(ctx, p, hi ? COL.tone : COL.body, a, null, 0);
    px(ctx, -s * 0.3, -s * 0.34, Math.max(2, s * 0.44), 2, hi ? COL.core : COL.rim, a * 0.9);
    if (!lowq) px(ctx, -s * 0.1, s * 0.12, 2, 2, COL.scaleDark, a * 0.8);
    ctx.restore();
  }

  /* ---------- one chain link; alternates flat/edge-on via ang ---------- */
  function link(ctx, x, y, ang, s, a, lowq, hi) {
    if (a <= 0.004 || s < 2) return;
    ctx.save();
    ctx.translate(snap(x), snap(y));
    ctx.rotate(ang || 0);
    ctx.globalAlpha = clamp(a, 0, 1);
    ctx.strokeStyle = COL.deep2; ctx.lineWidth = Math.max(4, s * 0.72);
    ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.56, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = hi ? COL.chainHi : COL.chainLo; ctx.lineWidth = Math.max(2, s * 0.34);
    ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.56, 0, 0, TAU); ctx.stroke();
    if (!lowq) {
      px(ctx, -s * 0.72, -s * 0.36, 2, 2, COL.white, a * 0.95);
      px(ctx, s * 0.32, s * 0.18, 2, 2, COL.rim, a * 0.75);
    }
    ctx.restore();
  }

  /* ---------- chain arc with force travelling to the head hook ---------- */
  function chainArc(ctx, R, a0, a1, n, s, a, lowq, headStar) {
    if (a <= 0.004 || n < 1) return;
    var sign = a1 >= a0 ? 1 : -1, span = Math.abs(a1 - a0), i, an, x, y, lit;
    for (i = 0; i < n; i++) {
      an = a0 + sign * span * (i + 0.5) / n;
      x = Math.cos(an) * R; y = Math.sin(an) * R;
      lit = i === n - 1 || i === n - 2;
      link(ctx, x, y, an + PI / 2 + (i % 2 ? 0.52 : -0.52), s * (lit ? 1.14 : 0.96), a, lowq, lit);
      if (!lowq) px(ctx, x - 1, y - s * 0.9, 2, 2, lit ? COL.white : COL.chainHi, a * 0.8);
    }
    if (headStar) {
      var ae = a1;
      star4(ctx, Math.cos(ae) * R, Math.sin(ae) * R, Math.max(5, s * 1.5), COL.rim, a, ae, lowq);
    }
  }

  /* ---------- lone serpent scale arc ---------- */
  function scaleArc(ctx, R, a0, a1, n, s, a, lowq, hi) {
    if (a <= 0.004 || n < 1) return;
    var sign = a1 >= a0 ? 1 : -1, span = Math.abs(a1 - a0), i, an;
    for (i = 0; i < n; i++) {
      an = a0 + sign * span * (i + 0.5) / n;
      scale(ctx, Math.cos(an) * R, Math.sin(an) * R, s * (0.88 + 0.24 * hash(i, 71)), an, a, lowq, hi && i % 3 !== 1);
    }
  }

  /* ---------- asymmetric almond eye (not concentric rings) ---------- */
  function eye(ctx, cx, cy, rx, ry, ang, open, a, lowq, phase, opt) {
    if (a <= 0.004 || rx < 3) return;
    opt = opt || {};
    var op = 0.36 + 0.64 * clamp(open, 0, 1);
    var ryy = Math.max(2, ry * op);
    var i, t, n = 8;
    function lens(rx2, ry2) {
      var pts = [], x, y, s;
      for (i = 0; i <= n; i++) {
        t = i / n; s = Math.pow(Math.max(0, Math.sin(PI * t)), 0.76);
        pts.push(-rx2 + 2 * rx2 * t, -ry2 * s);
      }
      for (i = n; i >= 0; i--) {
        t = i / n; s = Math.pow(Math.max(0, Math.sin(PI * t)), 0.76);
        pts.push(-rx2 + 2 * rx2 * t, ry2 * s);
      }
      return pts;
    }
    ctx.save();
    ctx.translate(snap(cx), snap(cy));
    ctx.rotate(ang || 0);
    /* dark socket + lens */
    fillPts(ctx, lens(rx + 4, ryy + 4), COL.deep2, a);
    fillPts(ctx, lens(rx, ryy), COL.deep, a);
    fillPts(ctx, lens(rx * 0.94, ryy * 0.82), COL.light, a * 0.96);
    /* iris: vertical oval, shifted toward the head (+) side */
    var ix = rx * 0.12, irx = rx * 0.34, iry = ryy * 0.88;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = COL.deep2;
    ctx.beginPath(); ctx.ellipse(ix, 0, irx + 2, iry + 2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = opt.iris || COL.tone;
    ctx.beginPath(); ctx.ellipse(ix, 0, irx, iry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = opt.irisHi || COL.rim;
    ctx.beginPath(); ctx.ellipse(ix, 0, Math.max(1.5, irx * 0.62), Math.max(1.5, iry * 0.72), 0, 0, TAU); ctx.fill();
    /* vertical slit pupil; width breathes deterministically with phase */
    var sw = Math.max(2, Math.round((irx * (0.22 + 0.06 * Math.sin(phase))) / 2) * 2);
    if (!lowq) {
      px(ctx, ix - sw - 2, -iry * 0.64, sw * 2 + 4, iry * 1.28, COL.deep2, a);
    }
    px(ctx, ix - sw, -iry * 0.72, sw * 2, iry * 1.44, COL.deep2, a);
    px(ctx, ix - sw, -iry * 0.15, sw * 2, iry * 0.45, (opt.iris || COL.tone), a * 0.8);
    /* highlights and lower eye-wall rim */
    px(ctx, ix - irx * 0.6, -iry * 0.55, 2, 3, COL.white, a);
    px(ctx, ix + irx * 0.22, iry * 0.30, 2, 2, COL.goldHi, a * 0.9);
    arcStroke(ctx, 0, 0, rx * 0.95, 0.25, PI - 0.25, 1.6, COL.deep2, a * 0.55);
    /* heavy brow on the +x/head side; teeth-like scale spikes at the canthus */
    linePx(ctx, -rx * 0.70, -ryy * 0.80, rx * 0.92, -ryy * 0.30, COL.deep2, a, 4);
    linePx(ctx, -rx * 0.55, -ryy * 0.86, rx * 0.84, -ryy * 0.40, COL.rim, a * 0.95, 2);
    linePx(ctx, -rx * 0.35, -ryy * 0.96, rx * 0.60, -ryy * 0.65, COL.core, a * 0.9, 2);
    /* brow spike at head side (strong end) */
    poly(ctx, [rx * 0.78, -ryy * 0.42, rx * 1.16, -ryy * 0.92, rx * 1.02, -ryy * 0.20], COL.deep2, a, null, 0);
    poly(ctx, [rx * 0.82, -ryy * 0.46, rx * 1.08, -ryy * 0.80, rx * 0.98, -ryy * 0.28], COL.rim, a, null, 0);
    /* lashes above the leading half */
    if (!lowq) {
      for (i = 0; i < 3; i++) {
        var la = -2.25 + i * 0.23;
        var lx0 = Math.cos(la) * rx * 0.66, ly0 = Math.sin(la) * ryy * 1.0;
        linePx(ctx, lx0, ly0, lx0 + rx * 0.10, ly0 - ryy * 0.28, COL.deep2, a * 0.9, 2);
        linePx(ctx, lx0, ly0, lx0 + rx * 0.14, ly0 - ryy * 0.18, COL.rim, a * 0.85, 2);
      }
      /* tail side scales, broken and small */
      scale(ctx, -rx * 1.02, -ryy * 0.10, Math.max(3, rx * 0.11), 0.4, a * 0.9, false, false);
      scale(ctx, -rx * 1.12, ryy * 0.06, Math.max(2, rx * 0.09), -0.3, a * 0.75, false, false);
    }
    if (opt.blood && !lowq) {
      /* small blood-red temple tear at the rear corner */
      px(ctx, -rx * 0.86, ryy * 0.45, 2, 4, COL.blood, a * 0.95);
      px(ctx, -rx * 0.86, ryy * 0.45, 2, 2, COL.bloodHi, a);
    }
    ctx.restore();
  }

  /* ---------- viper head: wedge skull, bright slit eye, fangs, forked tongue ---------- */
  function snakeHead(ctx, x, y, ang, s, a, lowq, tongueCol) {
    if (a <= 0.004 || s < 3) return;
    ctx.save();
    ctx.translate(snap(x), snap(y));
    ctx.rotate(ang || 0);
    var body = [-s * 0.82, -s * 0.40, -s * 0.24, -s * 0.64, s * 0.38, -s * 0.52,
      s * 0.94, -s * 0.20, s * 1.14, 0, s * 0.90, s * 0.22, s * 0.36, s * 0.54,
      -s * 0.26, s * 0.62, -s * 0.82, s * 0.40, -s * 0.64, 0];
    poly(ctx, body, COL.tone, a, COL.deep2, 4);
    /* top ridge highlight + lower jaw shade */
    poly(ctx, [-s * 0.30, -s * 0.52, s * 0.34, -s * 0.43, s * 0.82, -s * 0.18, s * 0.40, -s * 0.20, -s * 0.20, -s * 0.30], COL.rim, a * 0.9, null, 0);
    poly(ctx, [-s * 0.50, s * 0.22, s * 0.26, s * 0.34, s * 0.80, s * 0.18, s * 0.34, s * 0.44, -s * 0.28, s * 0.50], COL.body2, a * 0.8, null, 0);
    /* white fangs */
    px(ctx, s * 0.70, s * 0.10, 2, Math.max(3, s * 0.25), COL.white, a);
    px(ctx, s * 0.88, s * 0.05, 2, Math.max(2, s * 0.18), COL.white, a * 0.9);
    /* eye: white bead + dark slit + bright glint */
    px(ctx, s * 0.34, -s * 0.30, Math.max(4, s * 0.20), Math.max(4, s * 0.20), COL.deep2, a);
    px(ctx, s * 0.36, -s * 0.28, Math.max(2, s * 0.10), Math.max(3, s * 0.15), COL.white, a);
    px(ctx, s * 0.40, -s * 0.28, 2, Math.max(2, s * 0.11), COL.deep2, a);
    px(ctx, s * 0.98, -s * 0.08, 2, 2, COL.bloodHi, a);
    /* nostril, head scales, brow crest */
    px(ctx, s * 0.92, -s * 0.11, 2, 2, COL.deep2, a);
    scale(ctx, -s * 0.28, -s * 0.34, Math.max(2, s * 0.11), -0.3, a * 0.9, lowq, false);
    scale(ctx, -s * 0.48, 0, Math.max(2, s * 0.12), 0.2, a * 0.9, lowq, true);
    poly(ctx, [-s * 0.72, -s * 0.36, -s * 0.94, -s * 0.72, -s * 0.50, -s * 0.50], COL.deep2, a, null, 0);
    poly(ctx, [-s * 0.68, -s * 0.40, -s * 0.84, -s * 0.62, -s * 0.54, -s * 0.48], COL.rim, a, null, 0);
    /* forked tongue (kept short so the head stays inside the fx radius) */
    var tc = tongueCol || COL.bloodHi;
    linePx(ctx, s * 1.10, 0, s * 1.32, -s * 0.05, COL.deep2, a * 0.9, 4);
    linePx(ctx, s * 1.10, 0, s * 1.32, -s * 0.05, tc, a, 2);
    linePx(ctx, s * 1.30, -s * 0.05, s * 1.46, -s * 0.17, tc, a, 2);
    linePx(ctx, s * 1.30, -s * 0.05, s * 1.45, s * 0.09, tc, a, 2);
    if (!lowq) star4(ctx, s * 0.04, -s * 0.58, Math.max(4, s * 0.26), COL.rim, a * 0.9, 0.2, true);
    ctx.restore();
  }

  /* ---------- scaled snake body with tapered ribbon + chevrons + head ---------- */
  function snakeBody(ctx, pts, w0, w1, bulge, a, lowq, seed, headSize, tongueCol) {
    var n = pts.length;
    if (n < 2 || a <= 0.004) return;
    var i, t, p, prev, next, dx, dy, len, nx, ny, w, left = [], right = [], polyPts = [];
    function at(it) { return it <= 0 ? pts[0] : it >= n - 1 ? pts[n - 1] : pts[Math.floor(it)]; }
    for (i = 0; i < n; i++) {
      prev = pts[Math.max(0, i - 1)]; next = pts[Math.min(n - 1, i + 1)];
      dx = next[0] - prev[0]; dy = next[1] - prev[1]; len = Math.sqrt(dx * dx + dy * dy) || 1;
      nx = -dy / len; ny = dx / len;
      t = i / (n - 1);
      w = w0 + (w1 - w0) * t + bulge * Math.sin(PI * t);
      var hw = Math.max(2, Math.round(w / G) * G) * 0.5;
      left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
      right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
    }
    /* outline */
    for (i = 0; i < n; i++) { p = left[i]; polyPts.push(p[0], p[1]); }
    for (i = n - 1; i >= 0; i--) { p = right[i]; polyPts.push(p[0], p[1]); }
    /* dark hull expanded by 3px */
    var hull = [], cx = 0, cy = 0;
    for (i = 0; i < n; i++) { cx += pts[i][0]; cy += pts[i][1]; }
    cx /= n; cy /= n;
    var hullPts = [];
    for (i = 0; i < n; i++) {
      dx = left[i][0] - pts[i][0]; dy = left[i][1] - pts[i][1]; len = Math.sqrt(dx * dx + dy * dy) || 1;
      hullPts.push(left[i][0] + dx / len * 3, left[i][1] + dy / len * 3);
    }
    for (i = n - 1; i >= 0; i--) {
      dx = right[i][0] - pts[i][0]; dy = right[i][1] - pts[i][1]; len = Math.sqrt(dx * dx + dy * dy) || 1;
      hullPts.push(right[i][0] + dx / len * 3, right[i][1] + dy / len * 3);
    }
    fillPts(ctx, hullPts, COL.deep2, a);
    fillPts(ctx, polyPts, COL.tone, a);
    /* back highlight + belly shade strokes build a third tone ridge */
    for (i = 0; i < n - 1; i++) {
      var t0 = i / (n - 1), t1 = (i + 1) / (n - 1);
      var wa = w0 + (w1 - w0) * t0 + bulge * Math.sin(PI * t0);
      var wb = w0 + (w1 - w0) * t1 + bulge * Math.sin(PI * t1);
      var mid0 = [(left[i][0] + pts[i][0]) * 0.5, (left[i][1] + pts[i][1]) * 0.5];
      var mid1 = [(right[i + 1][0] + pts[i + 1][0]) * 0.5, (right[i + 1][1] + pts[i + 1][1]) * 0.5];
      linePx(ctx, mid0[0], mid0[1], pts[i + 1][0] * 0.96 + mid0[0] * 0.04, pts[i + 1][1] * 0.96 + mid0[1] * 0.04, COL.body2, a * 0.72, 2);
      linePx(ctx, pts[i][0], pts[i][1], left[i + 1][0], left[i + 1][1], COL.rim, (wa + wb) > 8 ? a * 0.55 : 0, 2);
    }
    /* chevron scales: deterministic spacing, skipping the tail tip */
    if (!lowq) {
      var step = 11, acc = 0;
      for (i = 1; i < n; i++) {
        dx = pts[i][0] - pts[i - 1][0]; dy = pts[i][1] - pts[i - 1][1]; len = Math.sqrt(dx * dx + dy * dy) || 1;
        acc += len;
        if (acc >= step) {
          acc = 0;
          var ta = i / (n - 1), angT = Math.atan2(dy, dx);
          scale(ctx, pts[i][0], pts[i][1] - 1, Math.max(3, (w0 + (w1 - w0) * ta + bulge * Math.sin(PI * ta)) * 0.25), angT + 0.35, a * 0.95, false, i % 3 === 0);
        }
      }
    } else {
      for (i = 2; i < n - 2; i += 3) scale(ctx, pts[i][0], pts[i][1], 3, 0.3, a * 0.85, true, false);
    }
    /* head at the last point */
    prev = pts[n - 2]; p = pts[n - 1];
    snakeHead(ctx, p[0], p[1], Math.atan2(p[1] - prev[1], p[0] - prev[0]), headSize, a, lowq, tongueCol);
  }

  /* ---------- pointed pixel feather ---------- */
  function feather(ctx, cx, cy, len, wid, ang, curve, body, hi, edge, a, lowq, seed) {
    if (a <= 0.004 || len < 3) return;
    ctx.save();
    ctx.translate(snap(cx), snap(cy));
    ctx.rotate(ang);
    var steps = Math.max(4, Math.min(11, Math.ceil(len / 7)));
    function half(t, f) {
      var hw = wid * 0.5 * f * Math.pow(Math.max(0, 1 - t), 0.42) * (0.84 + 0.16 * Math.sin(PI * Math.min(1, t * 1.1)));
      return hw > 0 ? Math.max(2, Math.round(hw / G) * G) : 0;
    }
    function hull(l, f, ys) {
      var top = [], bot = [], i, t, hw, x, y, p = [];
      for (i = 0; i <= steps; i++) {
        t = i / steps; hw = half(t, f); x = l * t; y = curve * l * t * (0.4 + 0.6 * t) + ys;
        top.push([snap(x), snap(y - hw)]); bot.push([snap(x), snap(y + hw)]);
      }
      for (i = 0; i <= steps; i++) p.push(top[i][0], top[i][1]);
      for (i = steps; i >= 0; i--) p.push(bot[i][0], bot[i][1]);
      return p;
    }
    fillPts(ctx, hull(len + 2, 1, 0), COL.deep2, a);
    fillPts(ctx, hull(len, 0.86, 0), body, a);
    fillPts(ctx, hull(len * 0.94, 0.42, wid * 0.22), COL.pegLo, a * 0.82);
    fillPts(ctx, hull(len * 0.9, 0.30, -wid * 0.16), hi, a * 0.9);
    if (!lowq) {
      for (var i = 1; i < steps - 1; i++) {
        var t = i / steps, hw = half(t, 0.86), x = len * t, y = curve * len * t * (0.4 + 0.6 * t);
        if (i % 2 === 0) px(ctx, x, y - hw - 1, 3, 2, edge, a * 0.92);
      }
      var nt = 0.34 + 0.2 * hash(seed, 31);
      px(ctx, len * nt, curve * len * nt * (0.4 + 0.6 * nt) + half(nt, 0.86) - 2, 4, 3, COL.deep2, a * 0.9);
      px(ctx, len * 0.92, curve * len * 0.92 * (1.0) - 1, 2, 2, COL.white, a * 0.9);
    }
    ctx.restore();
  }

  /* ---------- septagonal broken outer arc / crescent with head taper ---------- */
  function crescentArc(ctx, R, a0, a1, w, col, colHi, a, lowq) {
    if (a <= 0.004 || Math.abs(a1 - a0) < 0.05) return;
    var sign = a1 >= a0 ? 1 : -1, span = Math.abs(a1 - a0);
    var headStart = a0 + sign * span * (lowq ? 0.18 : 0.40);
    arcStroke(ctx, 0, 0, R, headStart, a1, w + 5, COL.deep2, a * 0.95);
    arcStroke(ctx, 0, 0, R, headStart, a1, w, col, a * 0.95);
    arcStroke(ctx, 0, 0, R, headStart + sign * span * 0.2, a1, Math.max(2, w * 0.42), colHi, a);
    /* tail: three broken dashes, thin */
    for (var d = 0; d < (lowq ? 1 : 3); d++) {
      var t0 = a0 + sign * span * (0.02 + d * 0.10), t1 = t0 + sign * span * 0.055;
      arcStroke(ctx, 0, 0, R, t0, t1, 4, COL.deep2, a * 0.9);
      arcStroke(ctx, 0, 0, R, t0, t1, 2, col, a * 0.85);
    }
    star4(ctx, Math.cos(a1) * R, Math.sin(a1) * R, Math.max(5, w * 0.9), COL.rim, a, a1 + 0.4, lowq);
  }

  /* ======================================================================
   * medusa.gaze.circle — status brand on target (r 14-44, 0.28s)
   * slit-pupil eye + scale arc + 2-3 link collar + crystal chips; no concentric ring.
   * ==================================================================== */
  function drawGazeCircle(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 22), 14, 44);
    var ef = endFade(u), life = (1 - 0.58 * smooth(0.50, 1, u)) * ef;
    if (life <= 0.004) return;
    var e = easeOut(clamp(u / 0.34, 0, 1), 2.0);
    var yc = -snap(r * 0.40);
    var eyeR = r * (0.82 + 0.18 * e), i, ang;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    /* broken scale arcs behind the eye, opened toward the head side */
    var a0 = aid * 0.43 - 0.35;
    scaleArc(ctx, r * 0.90, a0 - 1.7, a0 - 0.35, low ? 3 : 5, Math.max(3, r * 0.12), life * 0.88, low, true);
    scaleArc(ctx, r * 0.78, a0 + 1.85, a0 + 2.55, low ? 2 : 3, Math.max(2, r * 0.10), life * 0.75, low, false);
    /* head-mark: two small horn scales on the +x side */
    scale(ctx, Math.cos(a0 + 0.1) * r * 0.50, yc - r * 0.42, Math.max(3, r * 0.12), a0 + 0.4, life, low, true);
    /* short chain collar below the eye, 2 links low / 3 normal */
    chainArc(ctx, r * 0.70, a0 + 0.32 + PI * 0.5, a0 + 0.32 + PI * 0.5 + 1.25, low ? 2 : 3, Math.max(3, r * 0.13), life * 0.92, low, true);
    /* main eye, rotated slightly per action; white slit = white-hot centre */
    eye(ctx, 0, yc, eyeR * 0.62, eyeR * 0.35, a0 * 0.16, 0.62 + 0.38 * e, life, low, aid * 0.7 + u * 3.0, {});
    /* petrified chips: 2 normal / 4 tiny, deterministic fade, no particle wall */
    for (i = 0; i < (low ? 2 : 4); i++) {
      var k = clamp(u * 1.10 + hash(i, aid + 21) * 0.3, 0, 1);
      ang = a0 + i * TAU / 4 + hash(i, aid + 23) * 0.35;
      var d = r * (0.50 + 0.26 * k);
      crystal(ctx, Math.cos(ang) * d, yc + Math.sin(ang) * d * 0.80 + k * k * 5,
        Math.min((i % 2 ? 7 : 5) + 4 * hash(i, aid + 27), r * 0.20), 3 + 2 * hash(i, aid + 29),
        ang + 0.6, i % 3 === 0 ? COL.core : (i % 2 ? COL.tone : COL.rim), life * (0.95 - 0.35 * k), low);
    }
    /* 2px scale specks (deterministic, 3 normal / 1 low) */
    for (i = 0; i < (low ? 1 : 3); i++) {
      var kk = frac(u * 1.2 + hash(i, aid + 11));
      ang = aid * 0.5 + i * 2.1;
      px(ctx, Math.cos(ang) * r * (0.7 + 0.25 * kk), yc + Math.sin(ang) * r * (0.7 + 0.25 * kk) - kk * 4, 2, 2, i % 2 ? COL.rim : COL.scaleHi, life * (1 - kk) * 0.9);
    }
    var hk = 1 - smooth(0, 0.34, u);
    star4(ctx, -eyeR * 0.08, yc, 4 + 3 * hk, COL.rim, life * (0.55 + 0.45 * hk), 0.2, low);
    ctx.restore();
  }

  /* ======================================================================
   * medusa.gaze.ring — petrifying burst (r 86, 0.28s)
   * two spiral serpents (head-heavy at +x), central eye, partial chain arc on the rear side,
   * forward crystal shards. No full ring, no symmetric particle wall.
   * ==================================================================== */
  function drawGazeRing(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 86), 28, 170);
    var ef = endFade(u), life = (1 - 0.94 * Math.pow(u, 2.0)) * ef;
    if (life <= 0.004) return;
    var R = r * (0.52 + 0.48 * easeOut(clamp(u / 0.40, 0, 1), 2.1));
    var ang0 = -0.72 + ((aid % 5) - 2) * 0.30;
    var dir = (aid & 1) ? 1 : -1;
    var i, t, pts, rad, aa, k;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';

    /* rear chain arc (opposite the head side): explicit links, not a ring */
    chainArc(ctx, R * 0.76, ang0 + PI - 1.05, ang0 + PI + 0.72, low ? 3 : 6, clamp(R * 0.085, 5, 9), life * 0.92, low, true);
    scaleArc(ctx, R * 0.90, ang0 - 1.25, ang0 - 0.10, low ? 3 : 6, clamp(R * 0.07, 4, 6), life * 0.85, low, true);

    /* serpent A: long spiral, head lands forward at ang0 + 0.55, largest at the head */
    pts = [];
    for (i = 0; i <= 22; i++) {
      t = i / 22;
      aa = ang0 + dir * (0.55 + (1 - t) * TAU * 0.86);
      rad = R * (0.20 + 0.52 * t);
      pts.push([Math.cos(aa) * rad, Math.sin(aa) * rad]);
    }
    snakeBody(ctx, pts, 4.2, 8.4, 5.0, life, low, aid + 3, clamp(R * 0.18, 10, 18), COL.bloodHi);
    /* serpent B: shorter inner spiral on the opposite side, smaller head */
    pts = [];
    for (i = 0; i <= 14; i++) {
      t = i / 14;
      aa = ang0 - dir * (2.30 - t * 2.0);
      rad = R * (0.15 + 0.36 * t);
      pts.push([Math.cos(aa) * rad, Math.sin(aa) * rad]);
    }
    snakeBody(ctx, pts, 3.2, 5.8, 3.2, life * 0.92, low, aid + 7, clamp(R * 0.11, 8, 13), COL.bloodHi);

    /* forward crescent arc, tail dashed rearward */
    crescentArc(ctx, R * 0.91, ang0 + 0.45, ang0 - 0.95 + TAU * (dir > 0 ? 0 : 0), 5, COL.tone, COL.rim, life * 0.85, low);

    /* central evil eye (focal, strong brow on +x) */
    eye(ctx, 0, 0, R * 0.30, R * 0.165, ang0 * 0.34, 0.62 + 0.38 * clamp(u / 0.3, 0, 1), life, low, aid + u * 4, { blood: true });

    /* petrified crystal shards thrown forward with gravity (not a white particle column) */
    for (i = 0; i < (low ? 3 : 7); i++) {
      k = clamp(u * 1.08 + hash(i, aid + 21) * 0.28, 0, 1);
      aa = ang0 + (hash(i, aid + 23) - 0.5) * 1.45 + (i % 2 ? 0.12 : -0.08);
      rad = R * (0.34 + 0.36 * k);
      crystal(ctx, Math.cos(aa) * rad, Math.sin(aa) * rad + k * k * 8,
        Math.min((i % 3 === 0 ? 16 : 11) + 7 * hash(i, aid + 27), R * 0.22), 5 + 3 * hash(i, aid + 29),
        aa + 0.35 * (i % 2 ? 1 : -1), i % 4 === 0 ? COL.core : (i % 3 === 0 ? COL.rim : COL.tone),
        life * (1 - 0.45 * k), low);
    }
    /* two tiny scale glints */
    for (i = 0; i < (low ? 1 : 4); i++) {
      k = frac(u * 1.3 + hash(i, aid + 31));
      aa = ang0 + (i - 1.5) * 0.42;
      px(ctx, Math.cos(aa) * R * (0.6 + 0.25 * k), Math.sin(aa) * R * (0.6 + 0.25 * k) - k * 5, 2, 2, i % 2 ? COL.rim : COL.goldHi, life * (1 - k) * 0.9);
    }
    var hk = 1 - smooth(0, 0.30, u);
    star4(ctx, 0, 0, 8 + 7 * hk, COL.rim, life * (0.55 + 0.45 * hk), ang0, low);
    ctx.restore();
  }

  /* ======================================================================
   * medusa.pegasus.line — 骑英之缰绳 / 天马显现 (width 83/100, 2.3s/4.2s)
   * ==================================================================== */
  function drawPegasus(ctx, u, low, a, aid, S, np) {
    ctx.save();
    ctx.scale(S, S);
    var i, j, t, pts;
    /* tail: 3 S ribbons */
    for (i = 0; i < (low ? 2 : 3); i++) {
      pts = [-32, -12 + i * 3];
      for (j = 1; j <= 9; j++) {
        t = j / 9;
        pts.push(-32 - t * (58 + i * 18), -12 + i * 3 + 17 * Math.sin(t * 4.6 + i * 1.2 - u * 12) * (0.3 + 0.7 * t) - t * 10);
      }
      strokePath(ctx, pts, 7, COL.pegDeep, a * 0.95);
      strokePath(ctx, pts, i === 0 ? 4 : 2.6, i === 0 ? COL.white : (i === 1 ? COL.pegTone : COL.peg), a);
      if (!low) px(ctx, pts[pts.length - 2] - 1, pts[pts.length - 1] - 1, 4, 2, COL.goldHi, a);
    }
    /* far wing: layered feathers pointing up-left */
    for (i = 0; i < (low ? 2 : 4); i++) {
      feather(ctx, -2, -25, 58 + i * 7, 13 - i, -2.42 + i * 0.13, -0.10 + i * 0.03,
        COL.peg, COL.pegTone, COL.pegTone, a * 0.92, low, aid + i * 3 + 1);
    }
    poly(ctx, [-8, -22, -15, -34, -21, -38, -17, -26, -7, -17], COL.peg, a * 0.82, COL.deep2, 3);
    /* far legs (blue under-layer) */
    poly(ctx, [16, 0, 24, 0, 36, 9, 47, 21, 44, 27, 37, 23, 27, 13, 14, 4], COL.peg, a * 0.88, COL.pegDeep, 4);
    poly(ctx, [-30, 0, -22, -2, -36, 8, -31, 19, -36, 27, -43, 23, -42, 13, -37, 5, -31, -2], COL.peg, a * 0.88, COL.pegDeep, 4);
    px(ctx, 39, 25, 6, 2, COL.gold, a); px(ctx, -38, 25, 6, 2, COL.gold, a);
    /* barrel: white pixel body, blue belly shade, white back rim, small dapples */
    var body = [-35, -10, -32, -23, -19, -31, -2, -33, 15, -29, 27, -20, 31, -9, 25, 2, 8, 7, -12, 6, -28, 4, -35, -2];
    poly(ctx, body, COL.pegTone, a, COL.pegDeep, 5);
    poly(ctx, [-33, -8, -29, 2, -12, 5, 8, 5, 25, 0, 31, -9, 24, -4, 8, 0, -12, 0, -28, -4], COL.peg, a * 0.65, null, 0);
    poly(ctx, [-28, 1, -12, 5, 8, 5, 24, 0, 29, -6, 22, -2, 8, 2, -12, 2], COL.pegLo, a * 0.78, null, 0);
    strokePath(ctx, [-32, -23, -19, -31, -2, -33, 15, -29, 27, -20], 3.2, COL.white, a);
    if (!low) {
      px(ctx, -20, -19, 3, 2, COL.pegTone, a); px(ctx, -8, -24, 2, 2, COL.white, a);
      px(ctx, 5, -20, 3, 2, COL.pegTone, a); px(ctx, 16, -15, 2, 2, COL.peg, a * 0.8);
      scale(ctx, -2, -17, 4, 0.3, a * 0.8, false, false);
    }
    /* saddle cloth with gold border + Medusa gem (violet) */
    poly(ctx, [-14, -24, 2, -27, 9, -17, 4, -9, -12, -10, -18, -17], COL.body, a, COL.deep2, 4);
    poly(ctx, [-12, -21, 0, -24, 5, -17, 2, -12, -11, -13, -14, -17], COL.body2, a, null, 0);
    strokePath(ctx, [-13, -22, 1, -25, 7, -17], 2, COL.gold, a);
    diamond(ctx, -5, -17, 6, 9, COL.goldHi, a, COL.deep2);
    px(ctx, -6, -18, 2, 2, COL.tone, a);
    /* near legs */
    poly(ctx, [22, -4, 30, -4, 43, 6, 52, 19, 49, 26, 42, 23, 32, 12, 19, 4], COL.pegTone, a, COL.pegDeep, 4);
    poly(ctx, [-15, 1, -7, -1, 0, 9, 2, 21, -3, 29, -10, 27, -7, 16, -12, 6, -19, 1], COL.pegTone, a, COL.pegDeep, 4);
    poly(ctx, [34, 9, 42, 17, 48, 21, 46, 24, 40, 21, 33, 13], COL.peg, a * 0.6, null, 0);
    strokePath(ctx, [23, -3, 31, -1, 42, 8], 2, COL.white, a);
    px(ctx, 48, 25, 6, 3, COL.gold, a); px(ctx, -9, 27, 6, 3, COL.gold, a);
    px(ctx, 49, 24, 2, 2, COL.goldHi, a); px(ctx, -8, 26, 2, 2, COL.goldHi, a);
    /* neck + head */
    var neck = [8, -28, 16, -40, 26, -51, 37, -57, 47, -55, 55, -48, 59, -40, 59, -33, 55, -29, 49, -32, 43, -33, 35, -28, 27, -18, 16, -8];
    poly(ctx, neck, COL.pegTone, a, COL.pegDeep, 5);
    poly(ctx, [26, -24, 35, -28, 43, -29, 51, -30, 59, -34, 56, -24, 48, -22, 37, -22, 24, -16, 17, -10, 10, -15, 16, -22], COL.peg, a * 0.68, null, 0);
    strokePath(ctx, [16, -40, 26, -51, 37, -57, 47, -55, 55, -48], 3, COL.white, a);
    /* scale chevrons along neck */
    if (!low) {
      scale(ctx, 29, -45, 4, -1.0, a * 0.8, false, false);
      scale(ctx, 35, -38, 4, -1.0, a * 0.8, false, false);
      scale(ctx, 42, -31, 4, -0.9, a * 0.75, false, true);
    }
    /* ears */
    poly(ctx, [26, -54, 29, -65, 35, -55], COL.pegTone, a, COL.pegDeep, 4);
    poly(ctx, [35, -55, 38, -63, 42, -53], COL.pegTone, a, COL.pegDeep, 4);
    px(ctx, 29, -61, 2, 4, COL.peg, a); px(ctx, 38, -59, 2, 3, COL.peg, a);
    /* eye, nostril, mouth */
    px(ctx, 44, -50, 6, 6, COL.pegDeep, a);
    px(ctx, 45, -49, 4, 4, COL.white, a);
    px(ctx, 47, -49, 2, 3, COL.deep2, a);
    px(ctx, 48, -49, 2, 2, COL.goldHi, a * 0.95);
    px(ctx, 57, -36, 3, 3, COL.pegDeep, a);
    linePx(ctx, 54, -31, 60, -30, COL.deep2, a * 0.9, 2);
    /* forehead gold gem + star core */
    diamond(ctx, 47, -54, 6, 9, COL.tone, a, COL.deep2);
    px(ctx, 46, -55, 2, 2, COL.core, a);
    var hk = 1 - smooth(0, 0.24, u);
    star4(ctx, 57, -51, 7 + 4 * hk, COL.white, a * (0.58 + 0.42 * hk), 0, low);
    /* gold bridle with explicit chain links */
    linePx(ctx, 38, -55, 47, -42, COL.gold, a, 2);
    linePx(ctx, 47, -42, 57, -35, COL.gold, a, 2);
    linePx(ctx, 51, -34, 59, -39, COL.goldHi, a, 2);
    px(ctx, 45, -43, 2, 2, COL.goldHi, a);
    for (i = 0; i < (low ? 3 : 5); i++) {
      var ct = i / 4.2;
      var cxr = 55 - ct * 26, cyr = -35 + ct * 14 + Math.sin(ct * 5 + u * 5) * 1.5;
      link(ctx, cxr, cyr, 0.5 + ct * 0.8, 3.4, a * 0.92, low, i % 2 === 0);
    }
    /* near wing: 5 long feathers + covert ridge + scale shoulder */
    for (i = 0; i < (low ? 3 : 5); i++) {
      feather(ctx, 0, -27, 92 - i * 7, 15 - i * 0.8, -2.28 + i * 0.125, -0.19 + i * 0.035,
        COL.peg, COL.pegTone, COL.white, a * (0.94 - i * 0.02), low, aid + i * 7 + 4);
    }
    poly(ctx, [4, -27, -4, -42, -20, -49, -26, -38, -16, -28, -2, -21], COL.peg, a * 0.92, COL.pegDeep, 4);
    poly(ctx, [0, -33, -9, -45, -21, -48, -15, -38, -5, -29], COL.pegTone, a * 0.85, null, 0);
    strokePath(ctx, [2, -29, -8, -43, -22, -48], 2.2, COL.white, a);
    if (!low) {
      scale(ctx, -8, -34, 4, -0.5, a * 0.9, false, true);
      scale(ctx, -16, -39, 4, -0.5, a * 0.9, false, false);
      crystal(ctx, -27, -38, 9, 4, -0.8, COL.tone, a * 0.9, false);
    }
    /* NP polish: crisp 2px rim-light running the back, nose bridge, wing leading edge and foreleg */
    if (np) {
      strokePath(ctx, [-33, -25, -19, -33, -2, -35, 15, -31, 27, -22], 2, COL.rim, a * 0.86);
      strokePath(ctx, [46, -56, 55, -50, 59, -42], 2, COL.white, a * 0.9);
      strokePath(ctx, [2, -29, -14, -55, -32, -82], 2, COL.white, a * 0.8);
      strokePath(ctx, [29, -4, 41, 7, 49, 19], 2, COL.white, a * 0.68);
      linePx(ctx, 20, -22, 34, -28, COL.core, a * 0.82, 2);
      linePx(ctx, 12, -22, 24, -25, COL.white, a * 0.7, 2);
      /* leading bridle motes: 2px heads, short tapered tails ahead of the bit */
      for (var li = 0; li < (low ? 2 : 4); li++) {
        var lk = frac(u * 1.6 + hash(li, aid + 131));
        var lx = 61 + lk * (16 + 6 * hash(li, aid + 133));
        var ly = -35 + (hash(li, aid + 137) - 0.5) * 14 - lk * 3;
        linePx(ctx, lx - 8, ly + 1, lx, ly, li % 2 ? COL.goldHi : COL.white, a * (1 - lk * 0.7) * 0.85, 2);
        px(ctx, lx, ly, 2, 2, li % 2 ? COL.white : COL.core, a * (1 - lk * 0.6));
      }
    }
    /* mane: 5 S ribbons + gold tips */
    for (i = 0; i < (low ? 3 : 5); i++) {
      var mx = 35 - i * 3.8, my = -57 + i * 2.3;
      var len = 55 + i * 16;
      pts = [mx, my];
      for (j = 1; j <= 10; j++) {
        t = j / 10;
        pts.push(mx - t * len, my + (i - 2) * 2.2 + 12 * Math.sin(t * 5.4 + i * 1.23 - u * 14) * (0.25 + 0.75 * t) - t * 8);
      }
      strokePath(ctx, pts, i < 2 ? 7 : 5.5, COL.pegDeep, a * 0.92);
      strokePath(ctx, pts, i < 2 ? 4 : 2.6, i % 3 === 0 ? COL.white : (i % 3 === 1 ? COL.pegTone : COL.peg), a);
      if (!low && i < 3) px(ctx, pts[pts.length - 2] - 1, pts[pts.length - 1] - 2, 4, 2, COL.goldHi, a);
    }
    strokePath(ctx, [35, -56, 26, -63, 18, -61, 10, -55], 5, COL.pegDeep, a * 0.9);
    strokePath(ctx, [35, -56, 26, -63, 18, -61, 10, -55], 2.2, COL.pegTone, a);
    /* hoof sparks */
    for (i = 0; i < (low ? 2 : 5); i++) {
      t = frac(u * 1.8 + hash(i, aid + 41));
      px(ctx, 50 - t * 44 - i * 4, 28 + t * 8 + (i % 2) * 3, 2, 2, i % 2 ? COL.core : COL.white, a * (0.9 - 0.6 * t));
    }
    ctx.restore();
  }

  /* ======================================================================
   * Bellerophon NP shared pieces: cast-shared plate + bounded white flash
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

  function npFlash(ctx, x, y, R, k, low, mid, outer) {
    if (k <= 0.01) return;
    k = clamp(k, 0, 1);
    var rr = R * (0.50 + 0.60 * k), st = rr * (low ? 0.72 : 0.96), i, aa, ca, sa;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (!low) {
      var gr = ctx.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.22, mid); gr.addColorStop(0.58, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.globalAlpha = clamp(k * 0.94, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * 0.42, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = outer; ctx.globalAlpha = clamp(k * 0.20, 0, 1);
      ctx.beginPath(); ctx.arc(x, y, rr * 0.80, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(k * (low ? 0.60 : 0.92), 0, 1);
    ctx.beginPath();
    ctx.moveTo(x, y - st); ctx.lineTo(x + st * 0.09, y - st * 0.09); ctx.lineTo(x + st, y); ctx.lineTo(x + st * 0.09, y + st * 0.09);
    ctx.lineTo(x, y + st); ctx.lineTo(x - st * 0.09, y + st * 0.09); ctx.lineTo(x - st, y); ctx.lineTo(x - st * 0.09, y - st * 0.09);
    ctx.closePath(); ctx.fill();
    if (!low) {
      for (i = 0; i < 4; i++) {
        aa = i * TAU / 4 + PI / 4; ca = Math.cos(aa); sa = Math.sin(aa);
        linePx(ctx, x + ca * st * 0.18, y + sa * st * 0.18, x + ca * st * 0.72, y + sa * st * 0.72, i % 2 ? mid : '#ffffff', k * 0.72, 2);
      }
    }
    ctx.restore();
  }

  /* ======================================================================
   * medusa.bellerophon.line — five-stage NP corridor (width >= 96)
   * charge sigil -> white flash -> pegasus + wind tunnel -> lock/dust -> tail afterglow
   * ==================================================================== */
  function drawBellerophonLine(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 100), 96, 136), hw = w / 2;
    var S = clamp(w / 100, 0.94, 1.12) * 0.94;
    var life = (0.55 + 0.45 * smooth(0, 0.045, u)) * (1 - 0.88 * smooth(0.70, 1, u)) * endFade(u);
    if (life <= 0.004) return;
    var prog = easeOut(clamp((u - 0.01) / 0.56, 0, 1), 2.25);
    var hx = 52 * S + Math.max(20, L - 128 * S) * prog;
    if (hx > L - 58 * S) hx = L - 58 * S;
    var rear = Math.max(0, hx - Math.min(L, 230 * S + 110));
    var i, q, k, t, x, y, off, amp, pts, aa, rad, nS, a0, a1;
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';

    /* 1) charge: caster-side locking sigil + converging arcs (short, readable at u=.05) */
    var chg = 1 - smooth(0.02, 0.30, u);
    var sigA = smooth(0, 0.05, u) * (0.35 + 0.65 * chg) * life;
    if (sigA > 0.01) {
      var sr = 54 * S * (0.82 + 0.18 * easeOut(clamp(u / 0.28, 0, 1), 2));
      var r0 = -0.45 + u * 0.55 + (aid & 3) * 0.12;
      for (q = 0; q < (low ? 2 : 4); q++) {
        a0 = r0 + q * TAU / (low ? 2 : 4) + 0.14; a1 = r0 + (q + 1) * TAU / (low ? 2 : 4) - 0.14;
        if (q % 2 === 0) arcStroke(ctx, 0, 0, sr, a0, a1, 5, COL.deep2, sigA * 0.86);
        arcStroke(ctx, 0, 0, sr, a0, a1, q % 2 ? 2 : 3, q % 2 ? COL.tone : COL.goldHi, sigA * 0.92);
      }
      if (!low) arcStroke(ctx, 0, 0, sr * 0.72, r0 + 0.8, r0 + 3.6, 2, COL.rim, sigA * 0.55);
      for (q = 0; q < (low ? 2 : 4); q++) {
        aa = r0 + q * TAU / (low ? 2 : 4);
        linePx(ctx, Math.cos(aa) * sr * 1.16, Math.sin(aa) * sr * 1.16, Math.cos(aa) * sr * 1.48, Math.sin(aa) * sr * 1.48, COL.goldHi, sigA, 2);
      }
      link(ctx, Math.cos(r0 + 0.78) * sr * 1.02, Math.sin(r0 + 0.78) * sr * 1.02, r0 + 0.78, clamp(sr * 0.12, 4, 7), sigA, low, true);
      if (!low) link(ctx, Math.cos(r0 + 3.92) * sr * 1.02, Math.sin(r0 + 3.92) * sr * 1.02, r0 + 3.92, clamp(sr * 0.12, 4, 7), sigA * 0.88, low, false);
      star4(ctx, 0, 0, 8 + 7 * chg, COL.rim, sigA * 0.86, 0.2, low);
    }
    /* 1b) NP polish: 2px rim arc + converging motes with fine tails pull the lock inward */
    if (sigA > 0.01) {
      var rimR = 54 * S * (0.82 + 0.18 * easeOut(clamp(u / 0.28, 0, 1), 2));
      arcStroke(ctx, 0, 0, rimR, r0 + 0.14, r0 + 1.36, 2, COL.rim, sigA * 0.72);
      if (!low) arcStroke(ctx, 0, 0, rimR, r0 + PI + 0.1, r0 + PI + 1.2, 2, COL.core, sigA * 0.52);
      for (q = 0; q < (low ? 2 : 6); q++) {
        k = frac(u * 1.35 + hash(q, aid + 141));
        aa = r0 + q * TAU / (low ? 2 : 6) + 0.2 * Math.sin(u * 9 + q);
        rad = rimR * (1.78 - 0.90 * k);
        strokePath(ctx, [Math.cos(aa) * rad * 1.14, Math.sin(aa) * rad * 1.14, Math.cos(aa) * rad, Math.sin(aa) * rad], 2, q % 2 ? COL.pegTone : COL.rim, sigA * Math.sin(PI * clamp(k, 0.05, 0.95)) * 0.8);
        px(ctx, Math.cos(aa) * rad - 1, Math.sin(aa) * rad - 1, 2, 2, q % 3 === 0 ? COL.white : COL.goldHi, sigA * Math.sin(PI * clamp(k, 0.05, 0.95)));
      }
    }

    /* 2) wind tunnel: long S ribbons behind the mount, 1 lane low / 3 normal */
    var routeX0 = Math.max(0, hx - Math.min(L * 0.82, 300 * S + 60));
    var routeX1 = Math.max(routeX0 + 8, hx - 18 * S);
    var routeSpan = routeX1 - routeX0;
    const mask=trailRamp(ctx,routeX0,Math.min(90,(routeSpan)*.38));
    function wakeStroke(c,p,w,col,a){strokePath(c,p,w,mask(col),a)}
    var ampBase = hw * (low ? 0.46 : 0.58);
    nS = low ? 10 : 14;
    for (q = 0; q < (low ? 1 : 3); q++) {
      off = q === 0 ? -hw * 0.66 : (q === 1 ? hw * 0.66 : 0);
      amp = ampBase * (q === 2 ? 0.42 : 0.68);
      var phase = u * 15 + aid * 0.31 + q * 1.55;
      var laneT0 = q === 2 ? 0.06 : 0.10;
      pts = [];
      for (i = 0; i <= nS; i++) {
        t = laneT0 + (1 - laneT0) * i / nS; x = routeX0 + routeSpan * t;
        y = off * (0.35 + 0.65 * t) + Math.sin(t * 6.2 - phase) * amp * (0.22 + 0.78 * t);
        pts.push(x, y);
      }
      wakeStroke(ctx, pts, q === 2 ? 10 : 8, COL.deep2, life * 0.62);
      wakeStroke(ctx, pts, q === 2 ? 3.4 : 3, q === 2 ? COL.pegTone : (q === 0 ? COL.tone : COL.peg), life * (q === 2 ? 0.96 : 0.85));
      /* NP polish: 2px rim-light riding the upper edge of every wind lane */
      var hi = [];
      for (i = 0; i < pts.length; i += 4) hi.push(pts[i], pts[i + 1] - (q === 2 ? 2.6 : 2.2));
      wakeStroke(ctx, hi, 2, q === 2 ? COL.white : COL.rim, life * (q === 2 ? 0.72 : 0.55));
      /* NP polish: 2px tail filament feeding the full ribbon from its origin (tapered tail) */
      var tail = [];
      for (i = 0; i <= 4; i++) {
        t = laneT0 * i / 4; x = routeX0 + routeSpan * t;
        tail.push(x, off * (0.35 + 0.65 * t) + Math.sin(t * 6.2 - phase) * amp * (0.22 + 0.78 * t));
      }
      wakeStroke(ctx, tail, 2, q === 2 ? COL.white : (q === 0 ? COL.tone : COL.peg), life * 0.65);
      /* NP polish: white-hot core, headward 58% of the centre lane (44% of the single low lane) */
      var cpts = [], c0 = (q === 2 || low) ? 0.42 : 0.60;
      for (i = 0; i <= 8; i++) {
        t = c0 + (0.995 - c0) * i / 8; x = routeX0 + routeSpan * t;
        cpts.push(x, off * (0.35 + 0.65 * t) + Math.sin(t * 6.2 - phase) * amp * (0.22 + 0.78 * t));
      }
      strokePath(ctx, cpts, 2, COL.white, life * (q === 2 ? 0.98 : 0.82));
      if (q === 2 && !low) px(ctx, cpts[cpts.length - 2] - 4, cpts[cpts.length - 1] - 1, 6, 2, COL.core, life);
      if (!low) {
        px(ctx, pts[0] - 2, pts[1] - 3, 4, 2, mask(q === 2 ? COL.white : COL.pegTone), life * 0.85);
        px(ctx, pts[pts.length - 4] - 1, pts[pts.length - 3] - 3, 3, 2, COL.goldHi, life);
      }
    }

    /* 3) speed lines + hoof dust below the wake */
    for (i = 0; i < (low ? 1 : 4); i++) {
      k = frac(u * 1.25 + hash(i, aid + 51));
      x = routeX0 + (routeX1 - routeX0) * k;
      off = (i % 2 ? 1 : -1) * hw * (0.42 + 0.10 * (i % 3));
      var ll = Math.min(48 * S, routeX1 - x);
      linePx(ctx, x, off, x + ll, off + (i % 2 ? 2 : -2), i % 2 ? COL.pegTone : COL.white, life * 0.62 * (1 - k * 0.4), 2);
    }
    for (i = 0; i < (low ? 2 : 5); i++) {
      k = frac(u * 0.95 + hash(i, aid + 57));
      x = routeX0 + (routeX1 - routeX0) * k;
      px(ctx, x, hw * 0.74 + (hash(i, aid + 59) - 0.5) * 16 + k * 6, 3 + (i % 2) * 2, 2, i % 2 ? COL.rim : COL.pegTone, life * (1 - k * 0.7));
    }

    /* 4) bridle chain trailing from the bit, snapping outward as the mount accelerates */
    var nc = low ? 2 : 5;
    for (i = 0; i < nc; i++) {
      t = (i + 0.5) / nc;
      x = hx - 52 * S - t * 88 * S;
      y = 9 * S + Math.sin(t * 5.5 - u * 12 + aid * 0.3) * 11 * S;
      link(ctx, Math.max(rear, x), y, 0.3 + t * 0.9 + Math.sin(u * 9 + i) * 0.15, clamp(4.2 + i * 0.35, 4, 6) * S, life * (0.88 - t * 0.25), low, i % 2 === 0);
    }

    /* 5) release flash at the caster point, aligned with the impact ring peak (t~0.25s) */
    var fl = Math.max(0, 1 - Math.abs(u - 0.06) / 0.06);
    if (fl > 0.01) npFlash(ctx, 0, 0, 92 * S, fl, low, COL.light, COL.tone);

    /* 6) target lock reticle ahead, read as lock-on before and through impact */
    var tk = smooth(0.02, 0.28, u) * (1 - smooth(0.86, 1, u));
    if (tk > 0.01) {
      var tx = L - 34 * S, tr = 44 * S * (0.88 + 0.12 * easeOut(clamp(u / 0.4, 0, 1), 2));
      ctx.save(); ctx.translate(snap(tx), 0); ctx.rotate(-0.24 + u * 0.45);
      for (q = 0; q < 4; q++) {
        aa = q * TAU / 4 + 0.12;
        arcStroke(ctx, 0, 0, tr, aa, aa + 0.92, 4, COL.deep2, life * tk * 0.8);
        arcStroke(ctx, 0, 0, tr, aa, aa + 0.92, 2, q % 2 ? COL.tone : COL.goldHi, life * tk);
        linePx(ctx, Math.cos(aa + 1.05) * tr * 0.94, Math.sin(aa + 1.05) * tr * 0.94, Math.cos(aa + 1.05) * tr * 1.22, Math.sin(aa + 1.05) * tr * 1.22, COL.white, life * tk * 0.9, 2);
      }
      if (!low) for (q = 0; q < 3; q++) { aa = 0.4 + q * TAU / 3; px(ctx, Math.cos(aa) * tr - 1, Math.sin(aa) * tr - 1, 2, 2, COL.rim, life * tk * 0.9); }
      star4(ctx, 0, 0, 7, COL.rim, life * tk * 0.85, 0.25, low);
      for (q = 0; q < 2; q++) arcStroke(ctx, 0, 0, tr * 0.52, q * PI + 0.35 + u * 0.6, q * PI + 1.45 + u * 0.6, 2, COL.rim, life * tk * 0.62);
      ctx.restore();
    }

    /* 7) shed feathers / crystal chips behind the horse (in-effect afterglow) */
    for (i = 0; i < (low ? 3 : 10); i++) {
      k = frac(u * 1.1 + hash(i, aid + 71));
      x = hx - 30 * S - k * (190 * S + 40 * hash(i, aid + 73));
      y = (hash(i, aid + 75) - 0.5) * w * 1.1 * (0.3 + 0.7 * k) + 6 * k;
      if (low || i % 3 === 0) px(ctx, x, y, 2 + (i % 2) * 2, 2, i % 2 ? COL.white : COL.pegTone, life * (1 - k * 0.7));
      else feather(ctx, x, y, 12 + 7 * hash(i, aid + 77), 5, 0.2 + i * 1.31, 0.22, i % 2 ? COL.peg : COL.tone, COL.pegTone, COL.white, life * (1 - k * 0.65) * 0.9, true, aid + i);
    }

    /* 8) main form: the big side-on white-blue Pegasus with gold bridle */
    ctx.save();
    ctx.translate(snap(hx), snap(0));
    drawPegasus(ctx, u, low, life * 1.04, aid, S, true);
    ctx.restore();
    if (!low) star4(ctx, hx + 56 * S, -40 * S, 8 + 4 * (1 - smooth(0, 0.2, u)), COL.white, life * 0.9, 0.1, low);
    /* 8b) NP polish: leader motes racing ahead of the nose, 2px heads + tapered tails; 2px needle */
    for (i = 0; i < (low ? 2 : 7); i++) {
      k = frac(u * 1.55 + hash(i, aid + 151));
      x = Math.min(L - 6, hx + (70 + k * (38 + 24 * hash(i, aid + 153))) * S);
      y = -40 * S + (hash(i, aid + 155) - 0.5) * w * 0.62 - k * 6;
      var ltail = (8 + 10 * hash(i, aid + 157)) * S;
      strokePath(ctx, [x - ltail, y + 1, x, y], 2, i % 3 === 0 ? COL.white : (i % 2 ? COL.pegTone : COL.goldHi), life * Math.sin(PI * clamp(k, 0.06, 0.94)) * 0.9);
      px(ctx, x - 1, y - 1, 2, 2, i % 3 === 0 ? COL.core : COL.white, life * Math.sin(PI * clamp(k, 0.06, 0.94)));
    }
    strokePath(ctx, [hx + 62 * S, -40 * S, Math.min(L - 4, hx + 118 * S), -40 * S], 2, COL.white, life * (0.34 + 0.3 * (1 - smooth(0, 0.3, u))));

    /* 9) afterglow: the wind tunnel sheds into 2px wake filaments anchored on its tail lanes
     * (filaments grow out of the tail while the thick ribbons fade, so no new block pops in) */
    var ag = smooth(0.56, 0.84, u) * (1 - smooth(0.94, 1, u));
    if (ag > 0.01) {
      var peel = smooth(0.56, 0.94, u);
      for (q = 0; q < (low ? 1 : 3); q++) {
        var agOff = q === 0 ? -hw * 0.66 : (q === 1 ? hw * 0.66 : 0);
        var agAmp = ampBase * (q === 2 ? 0.42 : 0.68);
        var agPh = u * 15 + aid * 0.31 + q * 1.55;
        var agT = 0.10 + 0.12 * q;
        var agX = routeX0 + routeSpan * agT;
        var agY = agOff * (0.35 + 0.65 * agT) + Math.sin(agT * 6.2 - agPh) * agAmp * (0.22 + 0.78 * agT);
        var agLen = (46 + 26 * q) * peel;
        var agY2 = agY - agLen * (0.34 + 0.24 * q) + Math.sin(u * 5.2 + q * 1.7 + aid * 0.2) * agLen * 0.18;
        strokePath(ctx, [agX, agY, agX - agLen, agY2], 2, q === 1 ? COL.white : (q === 0 ? COL.pegTone : COL.rim), life * ag * (0.62 - q * 0.08));
        px(ctx, agX - agLen - 1, agY2 - 1, 2, 2, q === 1 ? COL.core : COL.white, life * ag * 0.78);
      }
    }
    ctx.restore();

    /* 10) screen-space plate is drawn by drawPegasusRing (cast-shared drawNpPlate) */
  }

  function drawPegasusLine(ctx, fx, u, low) {
    if ((+fx.width || 0) >= 96) { drawBellerophonLine(ctx, fx, u, low); return; }
    if (u >= 0.9995) return;
    var g = geometry(fx), L = g.L, aid = g.aid;
    var w = clamp(num(fx.width, 100), 20, 200), hw = w / 2;
    var hb = clamp(hw * 0.55, 8, 36);
    var S = clamp(w / 100, 0.55, 1.2) * 0.78;
    var ef = endFade(u), life = (1 - 0.86 * smooth(0.70, 1, u)) * ef;
    if (life <= 0.004) return;
    ctx.save();
    ctx.translate(snap(g.ox), snap(g.oy));
    ctx.rotate(g.ang);
    ctx.globalCompositeOperation = 'source-over';
    var prog = easeOut(clamp(u / 0.22, 0, 1), 2.3);
    var runSpan = Math.max(24, L - 112 * S);
    var hx = 48 * S + runSpan * (0.5 + 0.5 * prog);
    if (hx > L - 62 * S) hx = L - 62 * S;
    var bandEnd = Math.max(hb, hx - 22 * S);
    var n = 18, i, q, t, x, wave, pts, coreTail;
    const mask=trailRamp(ctx,bandEnd*.025,Math.min(60,(bandEnd)*.38));
    function wakeStroke(c,p,w,col,a){strokePath(c,p,w,mask(col),a)}
    /* wake: three segmented, tapered S mane strands (gaps at every seam, tail thin) */
    for (q = 0; q < 3; q++) {
      var segs = low ? 3 : 5;
      for (var sg = 0; sg < segs; sg++) {
        var tA = 0.025 + (sg / segs) * 0.90, tB = tA + (0.88 / segs);
        if (sg === segs - 1) tB = 0.985;
        pts = [];
        for (i = 0; i <= 7; i++) {
          t = tA + (tB - tA) * i / 7; x = bandEnd * t;
          wave = Math.sin(x * 0.046 - u * 13 + aid * 0.6 + q * 0.92 + sg * 0.7) * hb * 0.40 * (0.28 + 0.72 * t)
            + (q - 1) * hb * (0.16 + 0.62 * t) + Math.sin(sg * 1.7 + q) * 2;
          pts.push(x, wave);
        }
        var ww = (q === 1 ? 5.2 : 4.2) * (0.70 + 0.40 * (1 - tA));
        wakeStroke(ctx, pts, ww + 4, COL.deep2, 0.92 * life);
        wakeStroke(ctx, pts, ww, q === 0 ? COL.tone : (q === 1 ? COL.pegTone : COL.white), life * (q === 1 ? 0.96 : 0.9));
        if (q === 1 && !low) strokePath(ctx, pts.slice(4), 2, COL.rim, life * 0.9);
        /* feather tuft at the headward end of every segment */
        if (!low) px(ctx, pts[pts.length - 2] - 1, pts[pts.length - 1] - 3, 3, 2, q === 1 ? COL.white : COL.pegTone, life * 0.9);
        if (!low && sg === segs - 1) px(ctx, pts[pts.length - 2] - 3, pts[pts.length - 1] - 2, 4, 2, COL.goldHi, life);
      }
    }
    /* scale chevrons along the lower wake edge */
    if (!low) {
      for (i = 0; i < 8; i++) {
        t = 0.12 + i * 0.105; x = bandEnd * t * 0.94 + 8;
        wave = Math.sin(x * 0.046 - u * 13 + aid * 0.6 + 1.84) * hb * 0.40 * (0.28 + 0.72 * t) + hb * (0.16 + 0.62 * t);
        scale(ctx, x, wave, clamp(3 + hb * 0.05, 3, 5), 0.45, life * 0.82, false, i % 3 === 1);
      }
    }
    /* bridle chain trailing behind the bit (4-6 links normal, 2 low), over the wake */
    var bchain = low ? 2 : 6;
    for (i = 0; i < bchain; i++) {
      t = 0.14 + i * 0.105;
      x = bandEnd * t; wave = Math.sin(x * 0.022 - u * 10 + aid * 0.6) * hb * 0.22 * t + hb * (0.28 + 0.34 * t);
      link(ctx, x, wave + 1, 0.35 + 0.2 * Math.sin(i * 1.2 + u * 6), clamp(4 + hb * 0.09, 4, 7), life * 0.9, low, i % 2 === 0);
    }
    /* white-hot mane core, headward 34% only */
    coreTail = Math.max(0, bandEnd - Math.min(bandEnd, 0.34 * bandEnd + 90));
    linePx(ctx, coreTail, 0, bandEnd - 6, 0, COL.white, life * 0.92, 2);
    linePx(ctx, Math.max(coreTail, bandEnd - 110), 0, bandEnd - 24, 0, COL.core, life, 4);
    /* paired speed lines inside the width */
    for (i = 0; i < (low ? 1 : 4); i++) {
      t = frac(u * 0.9 + hash(i, aid + 51));
      x = bandEnd * t;
      var off = Math.min(hw - 4, hb * (1.22 + (i % 2) * 0.28));
      var ll = 34 + 22 * hash(i, aid + 53);
      linePx(ctx, x, -off, Math.min(bandEnd, x + ll), -off - 2, COL.pegTone, life * 0.75 * (1 - t * 0.4), 2);
      linePx(ctx, x + 18, off, Math.min(bandEnd, x + 18 + ll), off + 2, COL.white, life * 0.6 * (1 - t * 0.4), 2);
    }
    /* 2px chips / small crystals trailing, 12 normal / 4 low */
    for (i = 0; i < (low ? 4 : 12); i++) {
      var ph = hash(i, aid + 61), k = frac(u * (0.55 + 0.4 * ph) + ph);
      var cx = bandEnd - k * bandEnd * 0.92 - hash(i, aid + 63) * 8;
      if (cx < 0) continue;
      var wy = Math.sin(cx * 0.022 - u * 10 + aid * 0.6) * hb * 0.20 * (cx / Math.max(1, bandEnd));
      var cy = wy + (hash(i, aid + 67) - 0.5) * Math.min(w * 0.74, hb * 2.2) + k * 8;
      if (low || i % 3 === 0) px(ctx, cx, cy, 2, 2, i % 4 === 0 ? COL.core : (i % 4 === 1 ? COL.white : (i % 4 === 2 ? COL.pegTone : COL.tone)), life * (1 - k * 0.75) * 0.95);
      else crystal(ctx, cx, cy, 5 + 3 * hash(i, aid + 69), 3, 0.8 + i, i % 2 ? COL.pegTone : COL.tone, life * (1 - k * 0.75) * 0.9, true);
    }
    /* leading flash, then the horse */
    var hk = 1 - smooth(0, 0.10, u);
    if (hk > 0.01) star4(ctx, hx + 55 * S, -42 * S, (10 + 7 * hk) * S, COL.white, life * (0.4 + 0.6 * hk), 0, low);
    ctx.save();
    ctx.translate(snap(hx), snap(0));
    drawPegasus(ctx, u, low, life, aid, S);
    ctx.restore();
    ctx.restore();
  }

  /* ======================================================================
   * medusa.pegasus.ring — Bellerophon impact: lock sigil + white-blue wing fan
   * No second mount here; the corridor line owns the Pegasus, this ring is the hit.
   * ==================================================================== */
  function drawPegasusRing(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 160), 100, 260);
    var life = (0.55 + 0.45 * smooth(0, 0.05, u)) * (1 - 0.92 * smooth(0.50, 1, u)) * endFade(u);
    if (life <= 0.004) return;
    var grow = easeOut(clamp(u / 0.30, 0, 1), 2.1);
    var R = r * (0.72 + 0.28 * grow);
    var rot = -0.50 + ((aid % 4) - 1.5) * 0.20 + u * 0.42;
    var i, q, aa, rad, k, a0, a1, ang, ang2;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';

    /* 1) release flash, drawn under the main forms so the wings stay readable */
    var fl = Math.max(0, 1 - Math.abs(u - 0.14) / 0.15);
    if (fl > 0.01) npFlash(ctx, 0, 0, R * 1.85, fl, low, COL.pegTone, COL.tone);

    /* 2) lock-on sigil: broken outer ring, inner ring, chain arc, cardinal crosshair */
    var la = life * (0.55 + 0.45 * (1 - smooth(0.10, 0.40, u)));
    for (q = 0; q < (low ? 2 : 4); q++) {
      a0 = rot + q * TAU / (low ? 2 : 4) + 0.16; a1 = rot + (q + 1) * TAU / (low ? 2 : 4) - 0.16;
      arcStroke(ctx, 0, 0, R * 0.96, a0, a1, 8, COL.deep2, la * 0.84);
      arcStroke(ctx, 0, 0, R * 0.96, a0, a1, q % 2 ? 3 : 4, q % 2 ? COL.tone : COL.goldHi, la);
      if (!low) arcStroke(ctx, 0, 0, R * 0.96 - 3, a0 + 0.08, a1 - 0.10, 2, COL.white, la * 0.55);
    }
    /* 2b) NP polish: echo ring peels off the lock sigil, expands with a 2px white rim and
     * carries the eye from the release into the afterglow (alpha starts at 0 -> no pop) */
    var echoK = smooth(0.26, 0.52, u) * (1 - smooth(0.88, 1, u));
    if (echoK > 0.01) {
      var echoR = R * (1.02 + 0.28 * smooth(0.26, 0.96, u));
      for (q = 0; q < (low ? 2 : 4); q++) {
        var ea0 = rot + q * TAU / (low ? 2 : 4) + 0.22, ea1 = rot + (q + 1) * TAU / (low ? 2 : 4) - 0.22;
        arcStroke(ctx, 0, 0, echoR, ea0, ea1, 2, q % 2 ? COL.rim : COL.goldHi, life * echoK * 0.78);
      }
    }
    for (q = 0; q < (low ? 2 : 3); q++) {
      a0 = rot * -0.7 + q * TAU / (low ? 2 : 3) + 0.28; a1 = a0 + TAU / (low ? 2 : 3) - 0.62;
      arcStroke(ctx, 0, 0, R * 0.68, a0, a1, 5, COL.deep2, la * 0.66);
      arcStroke(ctx, 0, 0, R * 0.68, a0, a1, 2, COL.tone, la * 0.8);
    }
    chainArc(ctx, R * 0.80, rot + 1.40, rot + 2.72, low ? 2 : 5, clamp(R * 0.045, 4, 8), la * 0.94, low, true);
    for (q = 0; q < (low ? 2 : 4); q++) {
      aa = rot + PI / 4 + q * TAU / (low ? 2 : 4);
      linePx(ctx, Math.cos(aa) * R * 0.84, Math.sin(aa) * R * 0.84, Math.cos(aa) * R * 1.08, Math.sin(aa) * R * 1.08, COL.goldHi, la * 0.95, 2);
      diamond(ctx, Math.cos(aa) * R * 1.12, Math.sin(aa) * R * 1.12, 7, 12, COL.rim, la * 0.92, COL.deep2);
    }

    /* 3) wind crescents */
    crescentArc(ctx, R * 0.86, rot + 1.25, rot - 1.25, 6, COL.peg, COL.pegTone, life * 0.9, low);
    if (!low) crescentArc(ctx, R * 0.62, rot + 2.7, rot + 0.9, 4, COL.tone, COL.rim, life * 0.65, true);
    /* 2px white edge light on the crescent head + 2px inner lock arc */
    arcStroke(ctx, 0, 0, R * 0.86 + 2, rot - 0.58, rot + 0.58, 2, COL.white, life * 0.62);
    arcStroke(ctx, 0, 0, R * 0.50, rot + 0.4 + u * 0.5, rot + 2.2 + u * 0.5, 2, COL.rim, life * 0.55);

    /* 4) signature giant white-blue wing fan + small counter fan */
    for (i = 0; i < (low ? 3 : 7); i++) {
      ang = rot - 2.52 + i * (low ? 0.34 : 0.23);
      feather(ctx, -R * 0.04, R * 0.06, R * (0.86 - i * 0.045), Math.max(8, R * 0.135 - i * 1.2),
        ang, -0.18 + i * 0.03, i % 3 === 0 ? COL.pegTone : COL.peg, COL.white, COL.pegTone,
        life * (0.95 - i * 0.025), low, aid + i * 5 + 3);
    }
    for (i = 0; i < (low ? 1 : 3); i++) {
      ang2 = rot + 2.15 + i * 0.24;
      feather(ctx, R * 0.02, R * 0.04, R * (0.56 - i * 0.05), Math.max(7, R * 0.09),
        ang2, 0.16, COL.pegLo, COL.peg, COL.pegTone, life * 0.74, low, aid + i * 4 + 17);
    }
    /* 4b) NP polish: 2px white leading edge on the two lead feathers of the fan */
    for (i = 0; i < (low ? 1 : 2); i++) {
      var weAng = rot - 2.52 + i * 0.23;
      linePx(ctx, -R * 0.04 + Math.cos(weAng) * R * 0.22, R * 0.06 + Math.sin(weAng) * R * 0.22,
        -R * 0.04 + Math.cos(weAng) * R * (0.84 - i * 0.045), R * 0.06 + Math.sin(weAng) * R * (0.84 - i * 0.045),
        COL.white, life * (i === 0 ? 0.8 : 0.55), 2);
    }

    /* 5) petrified crystal shards + speed slashes */
    for (i = 0; i < (low ? 3 : 7); i++) {
      k = clamp(u * 1.05 + hash(i, aid + 37) * 0.30, 0, 1);
      aa = -0.1 + (hash(i, aid + 39) - 0.5) * 2.6;
      rad = R * (0.30 + 0.58 * k);
      crystal(ctx, Math.cos(aa) * rad, Math.sin(aa) * rad + k * k * 10,
        Math.min(20 + 8 * hash(i, aid + 41), R * 0.17), 5 + 4 * hash(i, aid + 43),
        aa + 0.5 * (i % 2 ? 1 : -1),
        i % 4 === 0 ? COL.white : (i % 4 === 1 ? COL.pegTone : (i % 4 === 2 ? COL.tone : COL.goldHi)),
        life * (1 - 0.55 * k), low);
      /* 2px trailing shard streak back toward the lock centre */
      var ckx = Math.cos(aa) * rad, cky = Math.sin(aa) * rad + k * k * 10, ckl = 10 + 8 * k;
      strokePath(ctx, [ckx - Math.cos(aa) * ckl, cky - Math.sin(aa) * ckl, ckx, cky], 2, i % 2 ? COL.rim : COL.pegTone, life * (1 - 0.55 * k) * 0.55);
    }
    for (i = 0; i < (low ? 1 : 4); i++) {
      k = frac(u * 1.15 + hash(i, aid + 49));
      aa = rot + 0.4 + i * 0.62;
      linePx(ctx, Math.cos(aa) * R * (0.38 + 0.30 * k), Math.sin(aa) * R * (0.38 + 0.30 * k),
        Math.cos(aa) * R * (0.72 + 0.30 * k), Math.sin(aa) * R * (0.72 + 0.30 * k),
        i % 2 ? COL.white : COL.pegTone, life * (1 - k * 0.5) * 0.8, 2);
    }

    /* 6) afterglow motes rising, then crisp core star */
    for (i = 0; i < (low ? 3 : 12); i++) {
      k = frac(u * 1.04 + hash(i, aid + 91));
      aa = hash(i, aid + 93) * TAU;
      rad = R * (0.42 + 0.56 * hash(i, aid + 95));
      px(ctx, Math.cos(aa) * rad - 1, Math.sin(aa) * rad - 5 - k * 16, 2, 2,
        i % 3 === 0 ? COL.goldHi : (i % 2 ? COL.rim : COL.pegTone), life * Math.sin(PI * clamp(k, 0.05, 0.95)) * 0.9);
      /* 2px fine tail under each rising mote */
      linePx(ctx, Math.cos(aa) * rad, Math.sin(aa) * rad - 2 - k * 16, Math.cos(aa) * rad, Math.sin(aa) * rad + 3 - k * 16,
        i % 2 ? COL.rim : COL.goldHi, life * Math.sin(PI * clamp(k, 0.05, 0.95)) * 0.45, 2);
    }
    var hk = 1 - smooth(0, 0.35, u);
    star4(ctx, 0, 0, 12 + 9 * hk, COL.rim, life * (0.55 + 0.45 * hk), rot * 0.5, low);
    star4(ctx, 0, 0, 6 + 5 * hk, COL.white, life * (0.65 + 0.35 * hk), rot * 0.5 + 0.78, low);
    px(ctx, -3, -3, 6, 6, COL.core, life);
    px(ctx, -2, -2, 3, 3, COL.white, life);
    ctx.restore();
    /* screen-space release flash + cast-shared nameplate (the ring's 0.28s lifetime covers the 0.25s line) */
    if (fl > 0.004) centerFlash(ctx, fl, clamp(u / 0.30, 0, 1), low, NP_SPEC);
    drawNpPlate(ctx, NP_SPEC, smooth(0.01, 0.06, u) * (1 - smooth(0.93, 1, u)), low);
  }

  /* ======================================================================
   * medusa.temple.area — 鲜血神殿 field (r 148, 8s)
   * coiled scaled serpent + central eye + broken scale/chain rim + crystal pylons, no full disc.
   * ==================================================================== */
  function drawTempleArea(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var R = clamp(num(fx.radius, 148), 60, 230);
    var dur = Math.max(0.2, num(fx.end, 0) - num(fx.start, 0));
    var t = u * Math.min(dur, 12);
    var a = (0.78 + 0.22 * smooth(0, 0.06, u)) * (1 - smooth(0.90, 1, u));
    if (a <= 0.004) return;
    var rb = aid * 0.23 + t * 0.07;
    var i, t0, aa, rad, x, y, pts, span, a0, a1;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';

    /* broken outer ring: three unequal arcs; the longest carries links, the next carries scales */
    var arcs = [
      { a0: rb + 0.10, span: 1.45, kind: 'chain' },
      { a0: rb + 2.05, span: 0.82, kind: 'scale' },
      { a0: rb + 3.55, span: 0.55, kind: 'crystal' }
    ];
    for (i = 0; i < arcs.length; i++) {
      a0 = arcs[i].a0; a1 = a0 + arcs[i].span;
      if (low && i === 2) continue;
      arcStroke(ctx, 0, 0, R * 0.94, a0, a1, 6, COL.deep2, a * 0.92);
      arcStroke(ctx, 0, 0, R * 0.94, a0, a1, 2, i === 0 ? COL.rim : (i === 1 ? COL.tone : COL.rim), a * 0.85);
      /* dashed tail on each arc */
      for (var d = 0; d < (low ? 1 : 3); d++) {
        arcStroke(ctx, 0, 0, R * 0.94, a0 - 0.20 - d * 0.13, a0 - 0.14 - d * 0.13, 4, COL.deep2, a * 0.85);
        arcStroke(ctx, 0, 0, R * 0.94, a0 - 0.20 - d * 0.13, a0 - 0.14 - d * 0.13, 2, COL.tone, a * 0.75);
      }
      if (arcs[i].kind === 'chain') chainArc(ctx, R * 0.88, a0 + 0.10, a1 - 0.06, low ? 4 : 8, clamp(R * 0.06, 6, 10), a * 0.94, low, true);
      if (arcs[i].kind === 'scale') scaleArc(ctx, R * 0.89, a0 + 0.08, a1 - 0.05, low ? 3 : 6, clamp(R * 0.04, 4, 6), a * 0.9, low, true);
      if (arcs[i].kind === 'crystal' && !low) {
        for (var q = 0; q < 3; q++) {
          var cang = a0 + arcs[i].span * (q + 0.5) / 3;
          px(ctx, Math.cos(cang) * R * 0.985 - 1, Math.sin(cang) * R * 0.985 - 2, 2, 4, COL.bloodHi, a * 0.85);
        }
      }
    }

    /* ritual triangle: three thin gap-broken sides; all vertices carry a crystal bead */
    var tri = [rb + 0.32, rb + 2.38, rb + 4.24];
    for (i = 0; i < 3; i++) {
      var v0 = tri[i], v1 = tri[(i + 1) % 3];
      var va = [Math.cos(v0) * R * 0.58, Math.sin(v0) * R * 0.58];
      var vb = [Math.cos(v1) * R * 0.58, Math.sin(v1) * R * 0.58];
      var mx = (va[0] + vb[0]) * 0.5, my = (va[1] + vb[1]) * 0.5;
      linePx(ctx, va[0], va[1], mx - (vb[0] - va[0]) * 0.12, my - (vb[1] - va[1]) * 0.12, COL.deep2, a * 0.9, 4);
      linePx(ctx, va[0], va[1], mx - (vb[0] - va[0]) * 0.12, my - (vb[1] - va[1]) * 0.12, COL.tone, a * 0.85, 2);
      linePx(ctx, mx + (vb[0] - va[0]) * 0.12, my + (vb[1] - va[1]) * 0.12, vb[0], vb[1], COL.deep2, a * 0.9, 4);
      linePx(ctx, mx + (vb[0] - va[0]) * 0.12, my + (vb[1] - va[1]) * 0.12, vb[0], vb[1], COL.tone, a * 0.85, 2);
      crystal(ctx, va[0], va[1], clamp(R * 0.09, 9, 16), clamp(R * 0.044, 5, 8), v0 + PI * 0.5, i === 1 ? COL.bloodHi : COL.rim, a * 0.95, low);
    }

    /* big coiled serpent spiralling out from the inner triangle, head at upper-right */
    pts = [];
    var dir = 1;
    for (i = 0; i <= 26; i++) {
      t0 = i / 26;
      aa = rb + 0.78 + dir * t0 * 4.55;
      rad = R * (0.46 + 0.31 * t0);
      pts.push([Math.cos(aa) * rad, Math.sin(aa) * rad]);
    }
    snakeBody(ctx, pts, 8, 12, 5, a * 0.98, low, aid + 5, clamp(R * 0.13, 12, 20), COL.bloodHi);

    /* inner scale arcs (two partial arcs around the eye) */
    scaleArc(ctx, R * 0.34, rb + 0.10, rb + 1.15, low ? 2 : 5, clamp(R * 0.035, 3, 5), a * 0.8, low, true);
    scaleArc(ctx, R * 0.34, rb + 3.30, rb + 4.05, low ? 2 : 4, clamp(R * 0.035, 3, 5), a * 0.75, low, false);

    /* crystal pylons around the rim (4 normal / 2 low) */
    if (!low) {
      for (i = 0; i < 4; i++) {
        aa = rb + 0.95 + i * TAU / 4;
        crystal(ctx, Math.cos(aa) * R * 0.79, Math.sin(aa) * R * 0.79,
          clamp(R * 0.14, 12, 22), clamp(R * 0.055, 6, 10), aa + 0.5,
          i % 2 ? COL.bloodHi : COL.tone, a * 0.9, false);
      }
    } else {
      for (i = 0; i < 2; i++) {
        aa = rb + 0.95 + i * PI;
        crystal(ctx, Math.cos(aa) * R * 0.79, Math.sin(aa) * R * 0.79, clamp(R * 0.14, 12, 18), 7, aa + 0.5, COL.tone, a * 0.9, true);
      }
    }

    /* three small guardian eyes on the rim (two low), plus the main central eye */
    var eyes = [
      [rb + 2.55, R * 0.72, R * 0.075, R * 0.045],
      [rb + 4.55, R * 0.72, R * 0.060, R * 0.036],
      [rb + 5.55, R * 0.54, R * 0.050, R * 0.030]
    ];
    for (i = 0; i < eyes.length; i++) {
      if (low && i === 2) continue;
      x = Math.cos(eyes[i][0]) * eyes[i][1]; y = Math.sin(eyes[i][0]) * eyes[i][1];
      eye(ctx, x, y, eyes[i][2], eyes[i][3], eyes[i][0] + PI * 0.5, 0.80, a * 0.92, low, t * 1.2 + i, { blood: true, iris: i === 0 ? COL.bloodHi : COL.tone, irisHi: COL.rim });
    }
    eye(ctx, 0, 0, R * 0.255, R * 0.14, rb * 0.25, 0.82, a, low, t + aid, { blood: true });
    star4(ctx, 0, 0, 8 + 3 * Math.sin(t * 2.4 + aid), COL.rim, a, rb, low);

    /* rising 2px scales / blood droplets, 12 normal / 4 low */
    for (i = 0; i < (low ? 4 : 12); i++) {
      var k = frac(t * 0.30 + hash(i, aid + 5));
      aa = hash(i, aid + 7) * TAU + k * 0.35;
      rad = R * (0.20 + 0.62 * k);
      x = Math.cos(aa) * rad; y = Math.sin(aa) * rad * 0.86 - k * 14;
      var sa = a * (0.30 + 0.65 * Math.sin(PI * clamp(k, 0, 1)));
      if (i % 4 === 0) px(ctx, x - 1, y - 1, 4, 2, COL.bloodHi, sa * 0.75);
      else if (i % 3 === 0) px(ctx, x - 1, y - 1, 3, 2, COL.scaleHi, sa);
      else px(ctx, x - 1, y - 1, 2, 2, i % 2 ? COL.tone : COL.rim, sa);
    }
    ctx.restore();
  }

  /* ======================================================================
   * Stock-owned chain renderers (registered replaceStock:false; NO pass() claim)
   * Kept for the existing chains() hook API; core.claim always leaves chain to art30c.js.
   * ==================================================================== */
  function drawChainLine(ctx, fx, u, low, state) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var x2 = num(fx.x2, ox), y2 = num(fx.y2, oy);
    if (state && state.enemies && fx.target != null) {
      for (var q = 0; q < state.enemies.length; q++) {
        var en = state.enemies[q];
        if (en && en.uid === fx.target) { x2 = num(en.x, x2); y2 = num(en.y, y2) - num(en.height, 0) - 26; break; }
      }
    }
    var dx = x2 - ox, dy = y2 - oy, full = Math.sqrt(dx * dx + dy * dy);
    if (full < 6) return;
    var thin = num(fx.width, 7) <= 4;
    var dur = Math.max(0.05, num(fx.end, 0) - num(fx.start, 0));
    var qh = (num(fx.hit, 0) > num(fx.start, 0)) ? clamp((num(fx.hit, 0) - num(fx.start, 0)) / dur, 0, 1) : 0;
    var release = Math.max(qh, 0.4);
    var k = thin ? 1 : (u < qh ? u / Math.max(1e-4, qh) : u <= release ? 1 : (1 - u) / Math.max(1e-4, 1 - release));
    k = clamp(k, 0, 1);
    if (k <= 0.001) return;
    var fade = thin ? 1 : (u > release ? clamp((1 - u) / Math.max(1e-4, 1 - release), 0, 1) : 1);
    if (fade <= 0.004) return;
    var ex = dx * k, ey = dy * k, ang = Math.atan2(dy, dx);
    var n = Math.max(2, Math.ceil(full / 9));
    var ext = !thin && u < qh;
    var hold = (!thin && u >= qh) ? clamp((u - qh) / Math.max(1e-4, 1 - qh), 0, 1) : 0;
    var sag = thin ? 9 + 4 * Math.sin(u * 8 + aid) : (ext ? 10 * (1 - k * 0.5) : (hold < 0.2 ? 0 : (hold - 0.2) / 0.8 * 16));
    var run = ext ? k : clamp((u - qh) / Math.max(1e-4, 0.4 - qh), 0, 1);
    var j, f, fxp, fyp, wave, lit, done, x, y;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    if (!thin) {
      strokePath(ctx, [0, 0, ex * 0.5, ey * 0.5 + sag * 1.3, ex, ey], 9, COL.chain, 0.42 * fade, 'round');
      strokePath(ctx, [0, 0, ex * 0.5, ey * 0.5 + sag * 1.3, ex, ey], 2, COL.tone, 0.5 * fade, 'round');
    } else {
      strokePath(ctx, [0, 0, ex * 0.5, ey * 0.5 + sag * 2, ex, ey], 6, COL.chain, 0.30 * fade, 'round');
    }
    for (j = 0; j < n; j++) {
      f = (j + 0.5) / n;
      fxp = ex * f; fyp = ey * f + sag * Math.sin(f * Math.PI);
      wave = Math.sin(f * 9 - u * 26) * 1.6 * (thin ? 1 : ext ? 1 : 0.35);
      lit = !thin && Math.abs(f - run) < 0.11;
      done = !thin && f < run;
      x = fxp; y = fyp + wave;
      ctx.save();
      ctx.translate(snap(x), snap(y));
      ctx.rotate(ang + (j % 2 ? 0.5 : -0.5) * 0.6);
      if (lit) ctx.scale(1.3, 1.3);
      var ry = j % 2 ? 1.9 : 3.1;
      ctx.globalAlpha = clamp(fade, 0, 1); ctx.strokeStyle = COL.chain; ctx.lineWidth = lit ? 5 : 4.2;
      ctx.beginPath(); ctx.ellipse(0, 0, 5.4, ry, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = lit ? COL.core : (done ? (j % 2 ? COL.rim : COL.accent) : (j % 2 ? COL.chainLo : COL.body));
      ctx.lineWidth = lit ? 2.6 : 2.1;
      ctx.stroke();
      if (lit) px(ctx, -1, -1, 2, 2, COL.white, fade);
      ctx.restore();
      px(ctx, x - 1, y - (thin ? 2 : 4), 2, 2, lit ? COL.core : COL.accent, fade * (lit ? 1 : 0.6));
    }
    if (!thin) {
      var pf = clamp(run, 0, 1);
      var ppx = ex * pf, ppy = ey * pf + sag * Math.sin(pf * Math.PI);
      for (j = 0; j < (low ? 2 : 4); j++) {
        f = clamp(pf - j * 0.05, 0, 1);
        px(ctx, ex * f - 2, ey * f + sag * Math.sin(f * Math.PI) - 2, j ? 3 : 4, j ? 3 : 4, j ? COL.rim : COL.core, fade);
      }
      px(ctx, ppx - 1, ppy - 1, 2, 2, COL.white, fade);
      if (hold < 0.07) linePx(ctx, 0, 0, ex, ey, COL.white, 0.9 * fade, 1);
    }
    for (j = 0; j < (low ? 3 : 8); j++) {
      f = frac(u * 1.2 + hash(j, aid + 71));
      x = ex * f - 4 + hash(j, aid + 73) * 8; y = ey * f + sag * Math.sin(f * Math.PI) + (hash(j, aid + 77) - 0.5) * 10;
      px(ctx, x, y, 2, 2, j % 2 ? COL.tone : COL.accent, fade * 0.85);
    }
    ctx.save();
    ctx.translate(snap(ex), snap(ey));
    ctx.rotate(ang);
    ctx.globalAlpha = clamp(fade, 0, 1);
    ctx.fillStyle = COL.deep; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-5, -7); ctx.lineTo(-1, 0); ctx.lineTo(-5, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COL.rim; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-3, -4.4); ctx.lineTo(0, 0); ctx.lineTo(-3, 4.4); ctx.closePath(); ctx.fill();
    px(ctx, 4, -2, 3, 4, COL.white, fade);
    px(ctx, 8, -1, 2, 2, COL.core, fade);
    ctx.restore();
    if (!thin) {
      var hk = 1 - smooth(0, 0.35, hold);
      star4(ctx, ex, ey, 7 + 4 * hk, COL.rim, fade * (0.45 + 0.55 * hk), ang, low);
    }
    ctx.restore();
  }

  function drawChainRing(ctx, fx, u, low) {
    if (u >= 0.9995) return;
    var ox = snap(num(fx.x, 0)), oy = snap(num(fx.y, 0)), aid = fx.actionId | 0;
    var r = clamp(num(fx.radius, 64), 10, 130);
    var ef = endFade(u), life = (1 - 0.94 * Math.pow(u, 2.3)) * ef;
    if (life <= 0.004) return;
    var R = r * (0.40 + 0.60 * easeOut(clamp(u / 0.42, 0, 1), 2.3));
    var n = clamp(Math.round(R / 8), 8, 22);
    var i, a, x, y, lit;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    circleStroke(ctx, 0, 0, R, 8, COL.deep, 0.9 * life);
    circleStroke(ctx, 0, 0, R, 2, COL.tone, 0.8 * life);
    arcStroke(ctx, 0, 0, R, -0.8 + aid * 0.3, 0.4 + aid * 0.3, 2, COL.core, life);
    for (i = 0; i < n; i++) {
      a = i * TAU / n + aid * 0.2 + u * 0.5;
      x = Math.cos(a) * R; y = Math.sin(a) * R * 0.92;
      lit = i % 5 === 0;
      ctx.save();
      ctx.translate(snap(x), snap(y));
      ctx.rotate(a + PI / 2 + (i % 2 ? 0.45 : -0.45));
      if (lit) ctx.scale(1.25, 1.25);
      ctx.globalAlpha = clamp(0.95 * life, 0, 1);
      ctx.strokeStyle = COL.chain; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 5.2, i % 2 ? 2.2 : 3.0, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = lit ? COL.core : (i % 2 ? COL.tone : COL.rim); ctx.lineWidth = lit ? 2.4 : 2;
      ctx.stroke();
      if (lit) px(ctx, -1, -1, 2, 2, COL.white, life);
      ctx.restore();
    }
    var hk = 1 - smooth(0, 0.3, u);
    star4(ctx, 0, 0, 6 + 5 * hk, COL.rim, life * (0.5 + 0.5 * hk), 0, low);
    px(ctx, -2, -2, 4, 4, COL.core, life);
    for (i = 0; i < (low ? 3 : 7); i++) {
      var k = clamp(u * 1.1 + hash(i, aid + 91) * 0.4, 0, 1);
      a = i * TAU / 7 + hash(i, aid + 93) * 0.5;
      px(ctx, Math.cos(a) * R * (0.6 + 0.5 * k) - 1, Math.sin(a) * R * (0.6 + 0.5 * k) - 1, 2, 2, i % 2 ? COL.tone : COL.accent, life * (1 - k * 0.7));
    }
    ctx.restore();
  }
  function circleStroke(ctx, x, y, r, w, col, a) {
    if (a <= 0.004) return;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, r), 0, TAU); ctx.stroke();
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
    id: 'medusa.chain.line', ownerDef: 'medusa', kinds: ['chain'], shapes: ['line'],
    match: {}, tier: 'basic', priority: 100,
    replaceStock: false, suppressGlow: false, suppressSwing: false,
    draw: lineRoute(drawChainLine)
  });
  AllFX.register({
    id: 'medusa.chain.ring', ownerDef: 'medusa', kinds: ['chain'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 100,
    replaceStock: false, suppressGlow: false, suppressSwing: false,
    draw: ringRoute(drawChainRing)
  });
  AllFX.register({
    id: 'medusa.gaze.circle', ownerDef: 'medusa', kinds: ['gaze'], shapes: ['circle'],
    match: {}, tier: 'status', priority: 130,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawGazeCircle)
  });
  AllFX.register({
    id: 'medusa.gaze.ring', ownerDef: 'medusa', kinds: ['gaze'], shapes: ['ring'],
    match: {}, tier: 'skill', priority: 120,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawGazeRing)
  });
  AllFX.register({
    id: 'medusa.pegasus.line', ownerDef: 'medusa', kinds: ['pegasus'], shapes: ['line'],
    match: {}, tier: 'np', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: lineRoute(drawPegasusLine)
  });
  AllFX.register({
    id: 'medusa.pegasus.ring', ownerDef: 'medusa', kinds: ['pegasus'], shapes: ['ring'],
    match: {}, tier: 'np', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawPegasusRing)
  });
  AllFX.register({
    id: 'medusa.temple.area', ownerDef: 'medusa', kinds: ['temple'], shapes: ['ring'],
    match: {}, tier: 'field', priority: 100,
    replaceStock: true, suppressGlow: true, suppressSwing: false,
    draw: ringRoute(drawTempleArea)
  });

  root.AllFXHeroes = root.AllFXHeroes || {};
  root.AllFXHeroes.medusa = {
    chain: drawChainLine, chainBurst: drawChainRing,
    gazeMark: drawGazeCircle, gazeBurst: drawGazeRing,
    pegasus: drawPegasusLine, pegasusBurst: drawPegasusRing,
    temple: drawTempleArea
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AllFXHeroes.medusa;
})(typeof window !== 'undefined' ? window : globalThis);
