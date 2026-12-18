/* V32 AllFX hero module — artoria (蓝 Saber) — V4 FGO NP pass, pure render.
 * Contract: registers on global AllFX at load. Pure visual: reads fx only, never writes state/fx,
 * no Math.random / Date / performance.now, no DOM/network, ctx save/restore paired.
 * Route set:
 *   artoria.light.fan130  -> direct window.SaberDSH.draw(ctx, fx, u, low) (approved A3, untouched)
 *   artoria.light.npWindup -> Excalibur release telegraph: gold ground seal, charging sword, motes, plate
 *   artoria.light.beamNp  -> GOLD Excalibur NP: white-gold release, broad gold sheath, white core,
 *                            sword-point head, runes, ground dust, embers, broken tail + NP nameplate
 *   artoria.light.lineWide / lineThin -> skill light cut, gold NP residual path (w29 long life), thin rays
 *   artoria.light.ring    -> asymmetric impact arc burst (not concentric rings)
 *   artoria.wind.fan / wind.line / wind.ring -> wind-king braided blades / cyclone arms / wind hold
 *   artoria.wish.area     -> small wish star marker (r27, 5s)
 *   artoria.light.fanTau is intentionally NOT registered (handed back to stock, see report).
 * A3 melee fan and all non-NP energy colors stay untouched. NP nameplate: EXCALIBUR / 誓约胜利之剑.
 * NP main shape may exceed the hit width only for its release flash, nameplate and a few embers;
 * skill/basic layers stay inside their real geometry.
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
   * 0. EXCALIBUR NP KIT — gold release, five-beat arc, pure render.
   *    windup seal + charge sword -> release flash -> broad gold beam
   *    -> ground burst / embers -> rune rail afterglow. No blue in NP.
   * ================================================================ */
  var NP_GOLD = {
    ink: '#452407', deep: '#783d09', body: '#b97618', gold: '#eab238', bright: '#ffd45c',
    edge: '#ffe79c', halo: '#fff1b2', white: '#fffbe8', core: '#ffffff', accent: '#fff0b0'
  };
  /* SaberLine palette adapter for the 103px back-sweep emitted only by the NP. */
  var NP_LINE = {
    deep: NP_GOLD.deep, ink: NP_GOLD.ink, body: NP_GOLD.body, body2: NP_GOLD.gold,
    edge: NP_GOLD.edge, edgeHi: NP_GOLD.white, halo: NP_GOLD.halo, core: NP_GOLD.core,
    accent: NP_GOLD.gold, accentHi: NP_GOLD.bright
  };
  var NP_SPEC = {
    en: 'EXCALIBUR', sub: '誓约胜利之剑  ·  ARTORIA PENDRAGON',
    gold: '#ffd45f', pale: '#fff3bf', name: 'artoria', np: 'Excalibur'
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

  function runePx(ctx, fr, d, off, size, kind, color, alpha) {
    if (alpha <= 0.004) return;
    var cx = fr.ux * d + fr.nx * off, cy = fr.uy * d + fr.ny * off;
    var ax = fr.ux, ay = fr.uy, bx = fr.nx, by = fr.ny, p1, p2, p3, p4, i;
    function Q(pu, pv) { return [cx + ax * pu + bx * pv, cy + ay * pu + by * pv]; }
    if (kind === 0) {
      p1 = Q(size, 0); p2 = Q(0, size * 0.55); p3 = Q(-size, 0); p4 = Q(0, -size * 0.55);
      linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
      linePx(ctx, p3[0], p3[1], p4[0], p4[1], color, alpha, 2);
      linePx(ctx, p4[0], p4[1], p1[0], p1[1], color, alpha, 2);
    } else if (kind === 1) {
      for (i = 0; i < 2; i++) {
        p1 = Q(-size * 0.6 + i * size * 0.7, -size * 0.55); p2 = Q(-size * 0.1 + i * size * 0.7, 0);
        p3 = Q(-size * 0.6 + i * size * 0.7, size * 0.55);
        linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
        linePx(ctx, p2[0], p2[1], p3[0], p3[1], color, alpha, 2);
      }
    } else {
      p1 = Q(0, -size); p2 = Q(0, size); linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      p1 = Q(-size * 0.5, -size * 0.35); p2 = Q(size * 0.5, -size * 0.35); linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
      p1 = Q(-size * 0.42, size * 0.4); p2 = Q(size * 0.42, size * 0.42); linePx(ctx, p1[0], p1[1], p2[0], p2[1], color, alpha, 2);
    }
  }

  /* One plate style for the whole cast: 1024-space top-centre, fixed y, same type stack. */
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
    /* left seal diamond + tiny blade notch; right diamond mirrors it */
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
    /* hot centre pin marks top and bottom */
    fillDiamond(ctx, cx, y + 2, 4, 4, spec.gold, 0.96);
    fillDiamond(ctx, cx, y + h - 2, 3, 3, spec.gold, 0.90);
    ctx.restore();
  }

  /* Vertical sword, point planted at yTip, grip up. Shared by windup and NP afterimage. */
  function drawGoldSword(ctx, x, yTip, len, alpha, low, pal) {
    if (alpha <= 0.004 || !(len > 12)) return;
    var bw = clamp(len * 0.062, 4, 15), guardY = yTip - len * 0.70;
    var bladeLen = len * 0.70, gw = clamp(len * 0.185, 13, 40), gh = Math.max(4, len * 0.034);
    var gripW = clamp(len * 0.040, 3, 9), topY = guardY - len * 0.24;
    var shoulder = guardY, midY = yTip - bladeLen * 0.24;
    /* aura echo behind the blade (low: one echo, normal: two) */
    var echo = low ? 1 : 2, e, ew;
    for (e = 0; e < echo; e++) {
      ew = bw + 7 + e * 6;
      fillPoly(ctx, [[x - ew, shoulder - e * 3], [x - ew * 0.92, midY], [x, yTip + 8 + e * 4],
        [x + ew * 0.92, midY], [x + ew, shoulder - e * 3], [x + bw * 0.50, shoulder - 4],
        [x - bw * 0.50, shoulder - 4]], e === 0 ? pal.halo : pal.bright, (e ? 0.18 : 0.26) * alpha);
    }
    /* dark ink underpainting: keeps the sword legible on bright wheat / grass */
    fillPoly(ctx, [[x - bw - 2, shoulder - 2], [x - bw - 2, midY], [x, yTip + 4],
      [x + bw + 2, midY], [x + bw + 2, shoulder - 2], [x + bw + 2, shoulder + 2],
      [x - bw - 2, shoulder + 2]], pal.ink, 0.94 * alpha);
    /* blade gold field, white inner edge, hot ridge */
    fillPoly(ctx, [[x - bw, shoulder], [x - bw, midY], [x, yTip], [x + bw, midY], [x + bw, shoulder]],
      pal.gold, 0.98 * alpha);
    fillPoly(ctx, [[x - bw * 0.64, shoulder], [x - bw * 0.62, midY + 4], [x, yTip - 4],
      [x + bw * 0.62, midY + 4], [x + bw * 0.64, shoulder]], pal.white, 0.92 * alpha);
    linePx(ctx, x, shoulder + 2, x, yTip - 5, pal.core, 0.95 * alpha, 2);
    /* guard: flared wing bar, with dark underlay and gold crest */
    fillPoly(ctx, [[x - gw - 3, guardY], [x - gw * 0.66 - 2, guardY - gh - 3], [x + gw * 0.66 + 2, guardY - gh - 3],
      [x + gw + 3, guardY], [x + gw * 0.60 + 2, guardY + gh + 3], [x - gw * 0.60 - 2, guardY + gh + 3]], pal.ink, 0.92 * alpha);
    fillPoly(ctx, [[x - gw, guardY], [x - gw * 0.64, guardY - gh], [x, guardY - gh * 0.72],
      [x + gw * 0.64, guardY - gh], [x + gw, guardY], [x + gw * 0.60, guardY + gh * 0.82],
      [x, guardY + gh * 0.54], [x - gw * 0.60, guardY + gh * 0.82]], pal.gold, 0.98 * alpha);
    fillPoly(ctx, [[x - gw * 0.72, guardY], [x, guardY - gh * 0.34], [x + gw * 0.72, guardY],
      [x, guardY + gh * 0.36]], pal.halo, 0.95 * alpha);
    fillDiamond(ctx, x, guardY, Math.max(3.5, gw * 0.17), Math.max(4.5, gh * 1.2), pal.core, 0.98 * alpha);
    /* grip and pommel */
    fillPoly(ctx, [[x - gripW - 1, topY - 2], [x + gripW + 1, topY - 2], [x + gripW + 1, guardY - gh],
      [x - gripW - 1, guardY - gh]], pal.ink, 0.90 * alpha);
    fillPoly(ctx, [[x - gripW, topY], [x + gripW, topY], [x + gripW, guardY - gh], [x - gripW, guardY - gh]], pal.body, 0.95 * alpha);
    for (e = 0; e < 3; e++) {
      var gy = topY + (guardY - gh - topY) * (e + 0.5) / 3;
      linePx(ctx, x - gripW, gy, x + gripW, gy - 2, pal.halo, 0.82 * alpha, 2);
    }
    fillDiamond(ctx, x, topY - 1, gripW + 3, Math.max(5, len * 0.034), pal.gold, 0.96 * alpha);
    fillDiamond(ctx, x, topY - 1, Math.max(2, gripW), Math.max(2.5, len * 0.018), pal.core, 0.95 * alpha);
    /* rune diamonds riding the fuller (low keeps two, normal four) */
    var nr = low ? 1 : 4, ri;
    for (ri = 0; ri < nr; ri++) {
      var ry = shoulder - (shoulder - midY) * (0.16 + 0.17 * ri);
      fillDiamond(ctx, x + (ri % 2 ? bw * 0.42 : -bw * 0.42), ry, 2.6, 4.4, ri % 2 ? pal.white : pal.halo, 0.82 * alpha);
    }
    /* released shards around the guard (low drops these) */
    if (!low) {
      for (ri = 0; ri < 4; ri++) {
        var da = (ri < 2 ? -1 : 1) * (0.32 + 0.2 * (ri % 2));
        var dx = x + Math.sin(da) * (gw + 8 + 4 * ri), dy = guardY - 12 - 7 * ri;
        fillDiamond(ctx, dx, dy, 2.5, 5, ri % 2 ? pal.halo : pal.white, 0.78 * alpha);
      }
    }
  }

  /* Flattened ground seal: concentric broken bands, radial spokes, rune diamonds. */
  function drawGroundSeal(ctx, R, rot, alpha, low, pal, seed, spokeN) {
    if (alpha <= 0.004 || !(R > 8)) return;
    ctx.save();
    ctx.scale(1, 0.43);
    function band(rad, th, col, a, brk, gap) {
      var env = { aBase: rot, s: 1, arc: TAU, R: rad, outer: function () { return rad; }, thick: function () { return th; } };
      var segs = arcSplit(0, 1, brk, gap), i;
      for (i = 0; i < segs.length; i++) {
        polarRibbon(ctx, env, segs[i][0], segs[i][1], function () { return 0.10; }, function () { return 0.90; }, col, a);
      }
    }
    band(R, 8, pal.ink, 0.72 * alpha, [0.25, 0.5, 0.75], 0.018);
    band(R, 4.2, pal.gold, 0.94 * alpha, [0.25, 0.5, 0.75], 0.021);
    if (!low) band(R, 2, pal.halo, 0.82 * alpha, [0.34, 0.68], 0.028);
    band(R * 0.69, 3.2, pal.body, 0.74 * alpha, [0.2, 0.45, 0.7, 0.9], 0.020);
    var n = low ? Math.min(4, spokeN || 4) : (spokeN || 8), i;
    for (i = 0; i < n; i++) {
      var an = rot + 0.20 + i * TAU / n, r0 = R * 0.76, r1 = R * 0.89;
      linePx(ctx, Math.cos(an) * r0, Math.sin(an) * r0, Math.cos(an) * r1, Math.sin(an) * r1,
        i % 3 === 0 ? pal.halo : pal.gold, 0.70 * alpha, 2);
      fillDiamond(ctx, Math.cos(an + PI / n) * R * 0.50, Math.sin(an + PI / n) * R * 0.50, 5, 5,
        i % 2 ? pal.halo : pal.white, 0.80 * alpha);
    }
    /* faint fan of inner spokes toward the axis */
    if (!low) {
      for (i = 0; i < 6; i++) {
        var sn = rot + i * TAU / 6 + 0.1;
        linePx(ctx, Math.cos(sn) * R * 0.29, Math.sin(sn) * R * 0.29, Math.cos(sn) * R * 0.64, Math.sin(sn) * R * 0.64,
          pal.body, 0.38 * alpha, 2);
      }
    }
    ctx.restore();
    /* core compass: diamond under-stroke stays flattened */
    var pts = [], k;
    for (k = 0; k < 8; k++) {
      var a2 = rot + k * TAU / 8, rr = (k % 2 === 0 ? R * 0.33 : R * 0.14);
      pts.push([Math.cos(a2) * rr, Math.sin(a2) * rr * 0.43]);
    }
    fillPoly(ctx, pts, pal.halo, (low ? 0.22 : 0.30) * alpha);
  }

  /* 1) NP windup: the small width-6 light ray is the cast's telegraph fx.
   *    Draw the real seal, charge sword, converging motes and a wind pressure
   *    collar. Plate enters here and stays continuous into the beam frame. */
  function drawExcaliburWindup(ctx, fx, u, low) {
    var fr = lineFrame(fx), aid = fx.actionId | 0;
    var appear = smooth(0.0, 0.16, u), charge = smooth(0.14, 0.86, u), endFade = 1 - smooth(0.955, 1, u);
    var life = clamp(0.35 + 0.65 * appear, 0, 1) * endFade;
    if (life <= 0.004) return;
    var R = 50 + 16 * easeOut(clamp(u / 0.72, 0, 1));
    centerSnap(ctx, fx);
    /* ground seal and converging wind arcs */
    drawGroundSeal(ctx, R, 0.22 + u * 1.7, 0.96 * life, low, NP_GOLD, aid, 8);
    var rings = low ? 2 : 3, ri, q, rad, a0, a1;
    for (ri = 0; ri < rings; ri++) {
      q = clamp(u * 1.15 - ri * 0.13, 0, 1);
      if (q <= 0.02) continue;
      rad = R * (2.05 - 1.15 * easeOut(q));
      ctx.save(); ctx.scale(1, 0.43);
      for (var s2 = 0; s2 < 2; s2++) {
        a0 = 0.4 + ri * 1.3 + s2 * 2.4 + u * 1.2; a1 = a0 + 0.95 - 0.34 * q;
        var envG = { aBase: a0, s: 1, arc: 1.4, R: rad, outer: function () { return rad; }, thick: function () { return 5; } };
        polarRibbon(ctx, envG, 0.02, 0.98, function () { return 0.1; }, function () { return 0.9; }, s2 ? NP_GOLD.halo : NP_GOLD.bright, 0.55 * life * (1 - 0.42 * q));
      }
      ctx.restore();
    }
    /* central uplift: aura rays fanned up behind the hero */
    var rays = low ? 4 : 9, j, ra, rl;
    for (j = 0; j < rays; j++) {
      ra = -PI * 0.5 + (j - (rays - 1) / 2) * 0.19 + 0.035 * Math.sin(j * 2.1 + aid);
      rl = (34 + 46 * charge) * (0.55 + 0.45 * hash(aid + j, 91));
      linePx(ctx, Math.cos(ra) * 10, -44 + Math.sin(ra) * 10, Math.cos(ra) * (18 + rl), -44 + Math.sin(ra) * (18 + rl),
        j % 3 === 0 ? NP_GOLD.white : (j % 2 ? NP_GOLD.bright : NP_GOLD.halo), (0.30 + 0.28 * charge) * life, 2);
    }
    /* charge column: narrow gold-white shaft hugging the hero */
    var chW = (low ? 8 : 11) + 8 * charge, chH = 30 + 102 * charge;
    fillPoly(ctx, [[-chW - 5, 0], [-chW - 3, -chH + 8], [0, -chH - 8], [chW + 3, -chH + 8], [chW + 5, 0],
      [chW * 0.45, 6], [-chW * 0.45, 6]], NP_GOLD.deep, 0.56 * life);
    fillPoly(ctx, [[-chW, 0], [-chW * 0.78, -chH + 8], [0, -chH], [chW * 0.78, -chH + 8], [chW, 0]],
      NP_GOLD.bright, 0.76 * life);
    fillPoly(ctx, [[-chW * 0.36, 0], [-chW * 0.25, -chH + 16], [0, -chH + 5], [chW * 0.25, -chH + 16], [chW * 0.36, 0]],
      NP_GOLD.core, (0.72 + 0.2 * charge) * life);
    /* Excalibur grows beside the caster; always visible once charged */
    drawGoldSword(ctx, 36, 2, 66 + 92 * charge, (0.86 + 0.14 * charge) * life, low, NP_GOLD);
    /* charging motes streak inward */
    var nm = low ? 4 : 16, m, h1, h2, ph, aa, dd, mx, my, tail;
    for (m = 0; m < nm; m++) {
      h1 = hash(aid + m, 131); h2 = hash(aid + m, 139);
      ph = frac(u * (1.25 + 0.55 * h2) + h1);
      dd = 124 * (1 - 0.82 * ph) * (0.72 + 0.36 * h2);
      aa = h1 * TAU + 0.35 * Math.sin(u * 7 + m);
      mx = Math.cos(aa) * dd; my = Math.sin(aa) * dd * 0.43 - 8 - 24 * ph * h2;
      tail = 8 + 16 * h2;
      linePx(ctx, mx + Math.cos(aa) * tail, my + Math.sin(aa) * tail * 0.43, mx, my,
        m % 3 === 0 ? NP_GOLD.core : (m % 2 ? NP_GOLD.bright : NP_GOLD.halo), (0.40 + 0.42 * charge) * (0.25 + 0.75 * Math.sin(PI * ph)) * life, 2);
      px(ctx, mx, my, m < 2 ? 4 : 2, m % 4 === 0 ? NP_GOLD.white : NP_GOLD.gold, (0.62 + 0.28 * charge) * life);
    }
    /* narrow forward pressure blade down the aim line (geometry stays on-axis) */
    var fL = Math.min(fr.L, 300) * (0.16 + 0.22 * charge);
    fillPoly(ctx, [[0, -5], [fL * 0.70, -10 - 4 * charge], [fL, 0], [fL * 0.70, 10 + 4 * charge], [0, 5]],
      NP_GOLD.halo, 0.20 * life);
    linePx(ctx, 10, 0, fL, 0, NP_GOLD.core, 0.68 * life, 2);
    /* last-frames ring collapse into the beam origin */
    if (u > 0.70) {
      var kc = smooth(0.70, 1.0, u);
      var cr = R * (1.25 - 0.85 * kc);
      ctx.save(); ctx.scale(1, 0.43);
      var envC = { aBase: 0.1 + u * 2, s: 1, arc: TAU, R: cr, outer: function () { return cr; }, thick: function () { return 8; } };
      var segC = arcSplit(0, 1, [0.3, 0.62, 0.86], 0.024);
      for (j = 0; j < segC.length; j++) polarRibbon(ctx, envC, segC[j][0], segC[j][1], function () { return 0.2; }, function () { return 0.8; }, j % 2 ? NP_GOLD.halo : NP_GOLD.core, (0.55 + 0.35 * kc) * life);
      ctx.restore();
    }
    ctx.restore();
    /* nameplate is fully up before the release flash takes over */
    drawNpPlate(ctx, NP_SPEC, smooth(0.34, 0.52, u), low);
  }

  /* 2) Excalibur NP beam: white-gold release, fat gold sheath, white-hot core,
   *    sword-like spearhead, runes, ground burst, rising embers, broken tail. */
  function drawExcaliburNp(ctx, fx, u, low) {
    var fr = lineFrame(fx), L = fr.L, aid = fx.actionId | 0;
    var w = num(fx.width, 231); if (!(w > 80)) w = 231;
    var H = w * 0.5;
    var headT = 0.56 + 0.44 * easeOut(u / 0.22);
    var tailT = 0.20 * Math.pow(smooth(0.24, 0.88, u), 1.55);
    if (tailT > headT - 0.06) tailT = headT - 0.06;
    var spanT = headT - tailT;
    var endFade = 1 - smooth(0.984, 1, u);
    var life = (1 - 0.90 * smooth(0.62, 0.995, u)) * endFade;
    if (spanT <= 0.002 || life <= 0.004) { drawNpPlate(ctx, NP_SPEC, 1 - smooth(0.72, 0.90, u), low); return; }
    var gap = 0.010 + 0.052 * smooth(0.42, 0.96, u);
    var flash = 1 - smooth(0.12, 0.44, u);
    centerSnap(ctx, fx);
    function P(d, off) { return [fr.ux * d + fr.nx * off, fr.uy * d + fr.ny * off]; }
    function q2p(q) { return clamp((q - tailT) / spanT, 0, 1); }
    function qOf(p) { return tailT + spanT * clamp(p, 0, 1); }
    function shapeAt(p) {
      p = clamp(p, 0, 1);
      return (0.20 + 0.80 * smooth(0.00, 0.52, p)) * (1 - 0.62 * smooth(0.60, 1.00, p));
    }
    function centerOff(p) { return Math.sin(p * 5.0 + 0.8) * H * 0.045 * (0.25 + 0.75 * p); }
    function ribbonPiece(qa, qb, halfK, centerK, color, alpha, gn, seed, ampFn) {
      if (alpha <= 0.004 || qb <= qa + 0.0014) return;
      var n = Math.max(2, Math.min(76, Math.ceil((qb - qa) * L / 7)));
      var up = [], dn = [], i, q, p, d, off, half, o, x, y, amp, lt, tL, tR, cap;
      tL = 0.08 + 0.10 * hash(seed, 71); tR = 0.10 + 0.13 * hash(seed, 73);
      for (i = 0; i <= n; i++) {
        q = qa + (qb - qa) * i / n; p = q2p(q); d = q * L; lt = i / n;
        cap = 0.12 + 0.88 * smooth(0, tL, lt) * (1 - smooth(1 - tR, 1, lt));
        off = H * centerK + centerOff(p);
        amp = ampFn ? ampFn(p) : 1;
        half = Math.max(0.8, H * halfK * shapeAt(p) * (1 + 0.05 * Math.sin(p * 9.7 + seed * 0.4)) * amp * cap);
        x = fr.ux * d + fr.nx * off; y = fr.uy * d + fr.ny * off;
        o = gn ? (hash(seed + i, 13) - 0.5) * 3.2 : 0;
        up.push([snap(x + fr.nx * (half + o)), snap(y + fr.ny * (half + o))]);
        o = gn ? (hash(seed + i, 17) - 0.5) * 3.2 : 0;
        dn.push([snap(x - fr.nx * (half + o)), snap(y - fr.ny * (half + o))]);
      }
      fillPoly(ctx, up.concat(dn.reverse()), color, alpha);
    }
    function segs(q0, q1, breaks, mul) {
      return arcSplit(tailT + spanT * q0, tailT + spanT * q1, breaks, gap * spanT * 0.5 * (mul || 1));
    }

    /* --- late-stage ground dust / scorch halo at the origin --- */
    if (u > 0.36) {
      var gk = smooth(0.36, 1.3, u), gr = 44 + 92 * gk;
      drawGroundSeal(ctx, gr, 0.2 + u * 0.8, 0.20 * (1 - 1.0 * smooth(0.85, 1.0, u)), low, NP_GOLD, aid, 4);
    }

    /* --- release crescent slash centred on the aim axis --- */
    if (u < 0.46) {
      var slG = clamp(u / 0.46, 0, 1), slR = H * 0.66 + 62 * easeOut(slG), slEnv = {
        aBase: fr.ang - 1.30, s: 1, arc: 2.60, R: Math.min(slR, 190),
        outer: function () { return Math.min(slR, 190); },
        thick: function (f) { return clamp(H * 0.34, 14, 58) * (0.32 + 0.68 * Math.sin(PI * clamp(f, 0.02, 0.98))); }
      };
      var slS = arcSplit(0.02, 0.98, [0.32, 0.66], 0.028 + 0.04 * slG);
      for (var si = 0; si < slS.length; si++) {
        polarRibbon(ctx, slEnv, slS[si][0], slS[si][1], function () { return 0.0; }, function () { return 0.92; }, NP_GOLD.deep, 0.64 * (1 - 0.45 * slG) * life);
        polarRibbon(ctx, slEnv, slS[si][0] + 0.01, slS[si][1] - 0.01, function () { return 0.14; }, function () { return 0.72; }, NP_GOLD.bright, 0.88 * (1 - 0.45 * slG) * life);
        polarRibbon(ctx, slEnv, slS[si][0] + 0.02, slS[si][1] - 0.02, function () { return 0.30; }, function () { return 0.48; }, NP_GOLD.white, 0.90 * (1 - 0.35 * slG) * life);
      }
    }

    /* --- release flash / shock rings at the hero (screen-centre readable) --- */
    if (flash > 0.004) {
      var frx = 32 + 118 * easeOut(clamp(u / 0.34, 0, 1)), fry = 0.43;
      ctx.save(); ctx.scale(1, fry);
      var flashRings = low ? 1 : 2, fi;
      for (fi = 0; fi < flashRings; fi++) {
        var rr = frx * (1 - fi * 0.24), envF = { aBase: 0.25 + fi * 1.7 + u * 1.5, s: 1, arc: TAU, R: rr,
          outer: function () { return rr; }, thick: function () { return fi ? 3.5 : 7.0; } };
        var segF = arcSplit(0, 1, [0.28, 0.56, 0.82], 0.020 + 0.03 * smooth(0.1, 0.4, u));
        for (var fj = 0; fj < segF.length; fj++) {
          polarRibbon(ctx, envF, segF[fj][0], segF[fj][1], function () { return 0.1; }, function () { return 0.85; },
            fi ? NP_GOLD.white : NP_GOLD.bright, (fi ? 0.66 : 0.86) * flash * (low ? 0.72 : 1));
        }
      }
      ctx.restore();
      /* white-hot centre star, backed by gold cross blades */
      var cs = (low ? 20 : 28) + 24 * (1 - smooth(0.0, 0.30, u));
      var cr2 = cs * 1.7, cp = [[0, -cr2], [cs * 0.46, -cs * 0.46], [cr2, 0], [cs * 0.46, cs * 0.46],
        [0, cr2], [-cs * 0.46, cs * 0.46], [-cr2, 0], [-cs * 0.46, -cs * 0.46]];
      fillPoly(ctx, cp, NP_GOLD.gold, 0.58 * flash * (low ? 0.7 : 1));
      star4(ctx, 0, 0, clamp(cs * 1.15, 8, 44), 0.25, 0.92 * flash, NP_GOLD.white);
      fillPoly(ctx, [[0, -cs * 0.86], [cs * 0.44, 0], [0, cs * 0.86], [-cs * 0.44, 0]], NP_GOLD.core, 0.96 * flash);
      px(ctx, 0, 0, 8, NP_GOLD.core, 0.98 * flash);
    }
    /* radial light spokes from origin, normal: 12 / low: 6 */
    if (u < 0.52) {
      var ns = low ? 6 : 12, sj, sa, sl, sr0;
      for (sj = 0; sj < ns; sj++) {
        sa = sj * TAU / ns + 0.13 + 0.20 * Math.sin(sj * 1.7 + aid);
        sr0 = (low ? 26 : 30) + H * 0.28 * easeOut(clamp(u / 0.30, 0, 1));
        sl = (low ? 38 : 64) * (0.55 + 0.50 * hash(aid + sj, 211)) * (1 - 0.35 * smooth(0.14, 0.5, u));
        linePx(ctx, Math.cos(sa) * sr0, Math.sin(sa) * sr0 * 0.62, Math.cos(sa) * (sr0 + sl), Math.sin(sa) * (sr0 + sl) * 0.62,
          sj % 3 === 0 ? NP_GOLD.white : (sj % 2 ? NP_GOLD.bright : NP_GOLD.halo), (0.44 + 0.36 * flash) * life, 2);
      }
    }

    /* --- tail feathers: separate gold plumes peeled from the tail --- */
    var peelN = low ? 2 : 5, pi;
    for (pi = 0; pi < peelN; pi++) {
      var side = (pi % 2) ? 1 : -1, pa = 0.010 + 0.070 * pi, pb = Math.min(0.36, pa + 0.055 - 0.006 * (pi % 2));
      var pe = smooth(0.30, 0.94, u), colP = [NP_GOLD.edge, NP_GOLD.body, NP_GOLD.halo, NP_GOLD.gold, NP_GOLD.deep][pi % 5];
      ribbonPiece(qOf(pa + 0.03 * pe), qOf(pb + 0.02 * pe), 0.060 + 0.018 * (pi % 2), side * (0.78 + 0.18 * pe),
        colP, 0.80 * life * (1 - 0.25 * pe), 1, aid + pi * 47, null);
    }

    /* --- main gold sheath layers, split into torn segments --- */
    var segA = segs(0.00, 0.998, [0.28, 0.55, 0.79], 1.0), i, qa, qb, pc, cf;
    for (i = 0; i < segA.length; i++) {
      qa = segA[i][0]; qb = segA[i][1]; pc = q2p((qa + qb) / 2);
      cf = 1 - 0.34 * smooth(0.64, 0.97, u) * (1 - pc);
      ribbonPiece(qa, qb, 0.72, 0, NP_GOLD.deep, 0.84 * life * cf, 1, aid + 11, null);
      ribbonPiece(qa + spanT * 0.010, qb - spanT * 0.010, 0.63, 0, NP_GOLD.body, 0.95 * life * cf, 0, aid + 13, null);
      ribbonPiece(qa + spanT * 0.020, qb - spanT * 0.020, 0.50, 0, NP_GOLD.gold, 0.94 * life * cf, 0, aid + 17, null);
      ribbonPiece(qa + spanT * 0.034, qb - spanT * 0.034, 0.35, 0, NP_GOLD.bright, 0.90 * life * cf, 0, aid + 19, null);
    }
    /* flanking wing ribbons, outside the sheath but inside fx width */
    var wingS = segs(0.06, 0.98, [0.34, 0.62, 0.86], 1.5), wi;
    for (wi = 0; wi < wingS.length; wi++) {
      qa = wingS[wi][0]; qb = wingS[wi][1]; pc = q2p((qa + qb) / 2);
      for (var ws = -1; ws <= 1; ws += 2) {
        ribbonPiece(qa, qb, 0.070, ws * 0.80, ws < 0 ? NP_GOLD.edge : NP_GOLD.gold,
          0.72 * life * (0.72 + 0.28 * pc), 1, aid + 23 + (ws > 0 ? 3 : 0), null);
      }
    }
    /* white-hot core: continuous shard with a forced single break, then filament */
    var coreSeg = segs(0.04, 0.985, [0.32, 0.63, 0.88], 0.42), ci;
    for (ci = 0; ci < coreSeg.length; ci++) {
      ribbonPiece(coreSeg[ci][0], coreSeg[ci][1], 0.30, 0, NP_GOLD.halo, 0.78 * life, 0, aid + 31, null);
      ribbonPiece(coreSeg[ci][0] + spanT * 0.004, coreSeg[ci][1] - spanT * 0.004, 0.175, 0, NP_GOLD.white, 0.96 * life, 0, aid + 33, null);
      ribbonPiece(coreSeg[ci][0] + spanT * 0.010, coreSeg[ci][1] - spanT * 0.010, 0.085, 0, NP_GOLD.core, 0.98 * life, 0, aid + 35, null);
    }
    /* 2px white core hairline ties the shards without closing the breaks */
    linePx(ctx, fr.ux * qOf(0.24) * L, fr.uy * qOf(0.24) * L, fr.ux * (headT - spanT * 0.015) * L, fr.uy * (headT - spanT * 0.015) * L,
      NP_GOLD.core, 0.78 * life, 2);

    /* --- diagonal hatch, edge teeth, speed streaks (bounded, low keeps a few) --- */
    var nh = low ? 8 : 26, hi, p, q, d, off, len, o2, pt0, pt1, col, al;
    for (hi = 0; hi < nh; hi++) {
      p = 0.07 + 0.82 * hash(aid + hi, 311); q = qOf(p); d = q * L;
      off = (hash(aid + hi, 313) - 0.5) * H * 0.92;
      len = clamp(H * (0.12 + 0.14 * hash(aid + hi, 317)), 4, 26);
      o2 = clamp(off + (hash(aid + hi, 319) - 0.5) * H * 0.16, -H * 0.82, H * 0.82);
      pt0 = P(Math.max(0, d - len), off); pt1 = P(Math.min(L, d), o2);
      col = hi % 5 === 0 ? NP_GOLD.core : (hi % 2 ? NP_GOLD.white : NP_GOLD.bright);
      al = (0.30 + 0.30 * hash(aid + hi, 323)) * life;
      linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], col, al, 2);
    }
    var nt = low ? 4 : 18, ti;
    for (ti = 0; ti < nt; ti++) {
      p = 0.15 + 0.74 * hash(aid + ti, 331); q = qOf(p); d = q * L;
      var side2 = (ti % 2) ? 1 : -1;
      off = side2 * H * (0.72 * shapeAt(q2p(q)) + 0.02);
      len = clamp(H * 0.10, 4, 18) * (0.6 + 0.7 * hash(aid + ti, 337));
      pt0 = P(d, clamp(off, -H * 0.92, H * 0.92));
      pt1 = P(Math.max(0, d - len), clamp(off + side2 * len * 0.62, -H * 0.94, H * 0.94));
      linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], ti % 3 === 0 ? NP_GOLD.white : NP_GOLD.gold,
        (0.48 + 0.26 * hash(aid + ti, 347)) * life, 2);
    }
    var ns2 = low ? 3 : 9, si2;
    for (si2 = 0; si2 < ns2; si2++) {
      p = 0.10 + 0.76 * hash(aid + si2, 431); q = qOf(p); d = q * L;
      var sside = (si2 % 2) ? 1 : -1;
      len = clamp(H * (0.22 + 0.28 * hash(aid + si2, 439)), 10, 58) * (1 - 0.22 * u);
      off = sside * H * (0.54 + 0.20 * hash(aid + si2, 433));
      pt0 = P(d, clamp(off, -H * 0.86, H * 0.86)); pt1 = P(Math.max(0, d - len), clamp(off - sside * H * 0.10, -H * 0.88, H * 0.88));
      linePx(ctx, pt0[0], pt0[1], pt1[0], pt1[1], si2 % 3 === 0 ? NP_GOLD.core : (si2 % 2 ? NP_GOLD.bright : NP_GOLD.white),
        (0.54 - 0.04 * si2) * (1 - smooth(0.78, 0.995, u)) * life, 2);
    }

    /* --- rune row down the sheath (gold glyphs, not ice blue) --- */
    var ng = low ? 2 : 7, gi;
    for (gi = 0; gi < ng; gi++) {
      p = 0.14 + 0.68 * (gi + 0.5) / ng; q = qOf(p); d = q * L;
      off = ((gi % 2) ? 1 : -1) * H * (0.34 + 0.06 * hash(aid + gi, 809));
      runePx(ctx, fr, d, off, clamp(H * 0.085, 4, 13), gi % 3, gi % 3 === 0 ? NP_GOLD.core : NP_GOLD.halo, 0.84 * life);
    }

    /* --- sword-point spearhead at the beam front --- */
    var dTip = headT * L, hb = clamp(H * 0.36, 20, 62), dBase = Math.max(0, dTip - Math.max(58, H * 0.86));
    function spear(d0, d1, hw) {
      var a = d0 + (d1 - d0) * 0.16, b = d0 + (d1 - d0) * 0.54, c2 = d0 + (d1 - d0) * 0.78;
      return [P(d0, 0), P(a, hw * 0.52), P(b, hw), P(c2, hw * 0.54), P(d1, 0), P(c2, -hw * 0.54), P(b, -hw), P(a, -hw * 0.52)];
    }
    fillPoly(ctx, spear(dBase - 12, dTip + 8, hb * 1.12), NP_GOLD.deep, 0.78 * life);
    fillPoly(ctx, spear(dBase, dTip, hb), NP_GOLD.gold, 0.92 * life);
    fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.08, dTip, hb * 0.72), NP_GOLD.bright, 0.96 * life);
    fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.18, dTip, hb * 0.40), NP_GOLD.white, 0.98 * life);
    fillPoly(ctx, spear(dBase + (dTip - dBase) * 0.30, dTip, hb * 0.17), NP_GOLD.core, 0.99 * life);
    /* upper and lower blade wings */
    var wingLen = clamp(H * 0.62, 30, 96);
    var wb0 = P(dBase + 10, 0), wb1 = P(Math.min(L, dBase + wingLen), hb * 1.16);
    var wc0 = P(dBase + 10, 0), wc1 = P(Math.min(L, dBase + wingLen), -hb * 1.16);
    fillPoly(ctx, [wb0, P(dBase + wingLen * 0.62, hb * 0.36), wb1, P(dBase + wingLen * 0.52, hb * 0.96)], NP_GOLD.edge, 0.72 * life);
    fillPoly(ctx, [wc0, P(dBase + wingLen * 0.62, -hb * 0.36), wc1, P(dBase + wingLen * 0.52, -hb * 0.96)], NP_GOLD.edge, 0.72 * life);
    /* head star + fanned spikes */
    var hx = fr.ux * dTip, hy = fr.uy * dTip, hk = 1 - smooth(0, 0.22, u), sLife = 1 - smooth(0.84, 0.998, u);
    var starR = clamp(H * 0.115, 8, 22) + 6 * hk;
    star4(ctx, hx, hy, starR * 0.80, fr.ang, 0.76 * sLife * life, NP_GOLD.edge);
    star4(ctx, hx, hy, starR, fr.ang, (0.72 + 0.26 * hk) * sLife, NP_GOLD.white);
    var nsp = low ? 4 : 10, spi, fa, ssl;
    for (spi = 0; spi < nsp; spi++) {
      fa = fr.ang + (spi - (nsp - 1) / 2) * 0.17 + 0.04 * Math.sin(spi * 2.3 + aid);
      ssl = clamp(H * (0.34 + 0.32 * hash(aid + spi, 711)), 16, 92) * (1 - 0.20 * u);
      linePx(ctx, hx + Math.cos(fa) * 4, hy + Math.sin(fa) * 4, hx + Math.cos(fa) * ssl, hy + Math.sin(fa) * ssl,
        spi % 4 === 0 ? NP_GOLD.core : (spi % 2 ? NP_GOLD.bright : NP_GOLD.halo), 0.72 * sLife * (0.55 + 0.45 * life), 2);
    }

    /* dust chips and embers: 2px grid, all deterministic */
    var nc = low ? 12 : 44, chi, h1, h2, h3, pp, qq, dd2, oo, pt, sz, ca2;
    for (chi = 0; chi < nc; chi++) {
      h1 = hash(aid + chi, 401); h2 = hash(aid + chi, 409); h3 = hash(aid + chi, 419);
      pp = clamp(0.04 + 0.86 * h1 - 0.14 * smooth(0.1, 0.9, u) * (0.4 + 0.6 * h3), 0, 1);
      qq = qOf(pp); dd2 = qq * L;
      oo = clamp((h2 - 0.5) * H * 1.86 + (h2 < 0.5 ? -1 : 1) * 7 * smooth(0.4, 1, u) * h3, -H * 0.96, H * 0.96);
      pt = P(dd2, oo);
      sz = chi < 4 ? 4 : 2;
      ca2 = (0.86 - 0.42 * h3) * life * (1 - 0.50 * smooth(0.80, 0.995, u));
      px(ctx, pt[0], pt[1], sz, chi % 6 === 0 ? NP_GOLD.core : (chi % 3 === 0 ? NP_GOLD.white : (chi % 2 ? NP_GOLD.bright : NP_GOLD.gold)), ca2);
    }
    /* rising embers above the beam, stronger late for the aftermath beat */
    var ne = low ? 4 : 14, ei, eh, ea, ee, ed, er;
    for (ei = 0; ei < ne; ei++) {
      eh = hash(aid + ei, 601); ea = hash(aid + ei, 607);
      ee = smooth(0.30, 0.98, u) * (0.35 + 0.65 * eh);
      ed = (0.08 + 0.70 * ea) * L; er = (hash(aid + ei, 613) - 0.5) * H * 1.35;
      pt = P(ed, er);
      px(ctx, pt[0], pt[1] - 8 - 46 * ee, ei < 3 ? 4 : 2, ei % 3 === 0 ? NP_GOLD.white : (ei % 2 ? NP_GOLD.bright : NP_GOLD.gold),
        (0.78 - 0.34 * ee) * life * smooth(0.18, 0.42, u));
    }
    ctx.restore();
    drawNpPlate(ctx, NP_SPEC, 1 - smooth(0.70, 0.88, u), low);
  }

  /* ================================================================
   * 1. LIGHT / WIND LINE ENGINE (cuts, skill beams, residual ray)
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
      rail(qa, qb, Math.min(H * 0.92, 6), 0, NP_GOLD.deep, 0.86 * life);
      rail(qa + gap * 0.3, qb - gap * 0.3, Math.min(H * 0.55, 3.4), 0, NP_GOLD.gold, 0.92 * life);
      rail(qa + gap * 0.7, qb - gap * 0.7, 1, 0, NP_GOLD.bright, 0.88 * life);
    }
    /* detached tail slivers: the old trail splits into unequal feathers */
    var shN = low ? 1 : 4, peR = smooth(0.18, 0.92, u);
    for (i = 0; i < shN; i++) {
      var shA = 0.012 + 0.055 * i;
      var shB = Math.min(headT - 0.02, shA + 0.040 + 0.030 * hash(aid + i, 47));
      if (shB <= shA + 0.004) continue;
      rail(shA, shB, 1.2 + 0.8 * (i % 2), (i % 2 ? 1 : -1) * H * (0.34 + 0.24 * peR),
        i % 2 ? NP_GOLD.halo : NP_GOLD.body, (0.64 - 0.08 * i) * life * (1 - 0.30 * peR));
    }
    /* moving white core dashes */
    var nDash = low ? 4 : 13;
    for (i = 0; i < nDash; i++) {
      var p0 = frac(hash(aid + i, 51) + u * 0.55 * (0.6 + 0.5 * hash(aid + i, 53)));
      if (p0 > 0.92) continue;
      var q0 = p0 * headT, q1 = Math.min(headT, q0 + 0.035);
      if (q1 <= q0 + 0.004) continue;
      var a0 = P(q0 * L, 0), a1 = P(q1 * L, 0);
      linePx(ctx, a0[0], a0[1], a1[0], a1[1], NP_GOLD.core, 0.88 * life, 2);
    }
    /* rune diamonds riding the rail (two alternating colours) */
    var nDia = low ? 2 : 7;
    for (i = 0; i < nDia; i++) {
      var qd = ((i + 0.5) / nDia + 0.06 * u) * headT;
      if (qd > headT - 0.01) qd = headT - 0.02;
      var c0 = P(qd * L, 0), rr = 3 + (i % 2) * 2;
      var col = i % 3 === 0 ? NP_GOLD.core : (i % 2 ? NP_GOLD.halo : NP_GOLD.bright);
      fillPoly(ctx, [[c0[0] + fr.ux * rr, c0[1] + fr.uy * rr], [c0[0] + fr.nx * rr * 0.6, c0[1] + fr.ny * rr * 0.6],
        [c0[0] - fr.ux * rr, c0[1] - fr.uy * rr], [c0[0] - fr.nx * rr * 0.6, c0[1] - fr.ny * rr * 0.6]],
        col, 0.72 * life);
    }
    /* flanking streaks */
    var nS = low ? 1 : 4;
    for (i = 0; i < nS; i++) {
      var sp = 0.12 + 0.10 * i, e0 = P(sp * L, (i % 2 ? 1 : -1) * H * 0.62), e1 = P((sp + 0.42) * L, (i % 2 ? 1 : -1) * H * 0.50);
      linePx(ctx, e0[0], e0[1], e1[0], e1[1], i % 2 ? NP_GOLD.halo : NP_GOLD.bright, (0.34 - 0.03 * i) * life * (1 - smooth(0.6, 0.98, u)), 2);
    }
    /* dust trailing the head */
    var nC = low ? 2 : 6;
    for (i = 0; i < nC; i++) {
      var cp = clamp(frac(hash(aid + i, 61) + u * 0.4) * 0.85, 0, 0.9) * headT;
      var co = (hash(aid + i, 67) - 0.5) * H * 1.7, cpt = P(cp * L, co);
      px(ctx, cpt[0], cpt[1], i < 2 ? 4 : 2, i % 2 ? NP_GOLD.core : NP_GOLD.bright,
        0.70 * life * (1 - smooth(0.82, 0.995, u)));
    }
    var hx = fr.ux * headT * L, hy = fr.uy * headT * L;
    star4(ctx, hx, hy, (low ? 5 : 7) * (1.15 - 0.22 * u), fr.ang, 0.86 * life, NP_GOLD.halo);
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
    id: 'artoria.light.npWindup', ownerDef: 'artoria', kinds: ['light'], shapes: ['line'],
    match: { widthMax: 8, durMin: 0.34, durMax: 0.46, hitEqEnd: true }, tier: 'np', priority: 156,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    when: function (fx) { var w = num(fx.width, 0); return w >= 5 && w <= 7.5; },
    draw: function (ctx, fx, u, low) { drawExcaliburWindup(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'artoria.light.beamNp', ownerDef: 'artoria', kinds: ['light'], shapes: ['line'],
    match: { widthMin: 180 }, tier: 'np', priority: 150,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) { drawExcaliburNp(ctx, fx, u, low); return true; }
  });
  AFX.register({
    id: 'artoria.light.lineWide', ownerDef: 'artoria', kinds: ['light'], shapes: ['line'],
    match: { widthMin: 60, widthMax: 179.9 }, tier: 'skill', priority: 130,
    replaceStock: true, suppressGlow: false, suppressSwing: false,
    draw: function (ctx, fx, u, low) {
      var ww = num(fx.width, 0);
      /* 103-wide back-sweep is emitted only by Excalibur NP; ordinary skills stay blue. */
      drawSaberLine(ctx, fx, u, low, 'wide', (ww >= 100 && ww <= 106) ? NP_LINE : LIGHT, false);
      return true;
    }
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
    palette: COL, npPalette: NP_GOLD, routes: 11,
    leavesStock: [], np: { spec: NP_SPEC, stages: ['seal', 'flash', 'beam', 'dust', 'runeRail'], low: 'keeps seal, sword, flash, core, head, plate' },
    params: { line: LC, windFan: { wMax: 0.215, inset: 0.16, body0: 0.10, gap: [0.012, 0.058] },
      lightRing: { arc: 3.5, thK: 0.15 }, tau: { wMax: 0.22, inset: 0.17, body0: 0.10, gap: [0.010, 0.060] } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
