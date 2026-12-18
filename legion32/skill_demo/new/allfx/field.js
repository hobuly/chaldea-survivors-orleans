/* AllFX field module v1 - ground-field decoration layer for the V32 candidate.
 *
 * Contract: AllFXField.draw(ctx, s, env) -> number of pieces drawn (0 when disabled).
 * env (all optional): {time, low, visible(o,r), camX, camY, vw, vh}
 * Pure render: no Math.random, no Date/performance.now, no writes to s/fx, no DOM.
 * ctx is already in world coordinates (art.js applied zoom + camera).
 *
 * Hook suggestion (lowest-risk, additive): call after Art30.decals(s,visible) and
 * before Art30.effects(s) in art.js render(); guarded by window.AllFXField so the
 * stock build is unchanged when this file is not loaded. The canonical opt-in is
 * a script tag after art30c.js / before art.js:
 *   <script src="allfx/field.js?v=32a"></script>
 * art.js reads it on the next frame; no index.html change is required for the fire
 * integration (fire does not depend on this module).
 *
 * Covered state (all read-only):
 *   m.areas[] brand/rune/bouquet/safe/temple/court/stage/dew/bell/bless/wish/wind
 *   m.rune (castoria), m.marks[] (alter ink), s.world.safeZone,
 *   s.world.flags[] (rescue pennants), m.flag / m.fixed (jeanne banner poles)
 * Stock Art30.decals stays untouched; this module adds only low-alpha ground
 * sigils, so no enemy warning, foot marker or retreat marker is covered.
 */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  var VERSION = 'allfx-field-1';

  var cfg = {
    enabled: true,
    areas: true,        // m.areas[] ring ticks (brand/rune/bouquet/safe/...)
    brand: true,        // jalter brand glyph
    rune: true,         // castoria ground rune outer ring
    bouquet: true,      // marie bouquet petal ring
    marks: true,        // alter ink marks outer notches
    flag: true,         // world.flags + jeanne banner foot sigils
    safe: true,         // world.safeZone inner ticks
    lowTicks: true      // low effect keeps boundary ticks, drops motes/extra petals
  };

  var PAL = {
    brand: '#f7607b', rune: '#89f2ea', bouquet: '#faa4c9', safe: '#9cf0d0',
    temple: '#bf768d', court: '#e1a56b', stage: '#fbbae6', dew: '#b1ddf2',
    bell: '#f9df95', bless: '#fae4a4', wish: '#fddaf2', wind: '#cef1dd'
  };
  var AREA_KINDS = { brand: 1, rune: 1, bouquet: 1, safe: 1, temple: 1, court: 1, stage: 1, dew: 1, bell: 1, bless: 1, wish: 1, wind: 1 };

  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function hexA(hex, alpha) { return hex + ('0' + Math.round(clamp(alpha, 0, 1) * 255).toString(16)).slice(-2); }

  function ring(ctx, x, y, rx, ry, color, width, dash, offset) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width;
    if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = offset || 0; }
    ctx.beginPath();
    if (Math.abs(rx - ry) < 0.01) ctx.arc(x, y, Math.max(0.1, rx), 0, TAU);
    else ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  function ticks(ctx, x, y, rx, ry, count, color, width, phase, low, len) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width;
    var n = low ? Math.max(4, count >> 1) : count;
    var l = len == null ? 4 : len;
    for (var i = 0; i < n; i++) {
      var a = phase + i * TAU / n;
      var cx = Math.cos(a), sy = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(x + cx * (rx - l), y + sy * (ry - l));
      ctx.lineTo(x + cx * rx, y + sy * ry);
      ctx.stroke();
    }
    ctx.restore();
  }
  function dot(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x - w * 0.5), Math.round(y - h * 0.5), w, h);
  }

  function drawArea(ctx, z, t, low, n) {
    if (!z || !AREA_KINDS[z.k] || !isNum(z.x + z.y + z.r)) return n;
    var r = clamp(+z.r || 20, 8, 520);
    var col = PAL[z.k] || '#fbe5b0';
    var life = isNum(z.end) ? clamp((z.end - t) / 0.6, 0, 1) : 1;
    var a = 0.55 * (0.35 + 0.65 * life);
    var phase = t * (0.25 + hash(z.x * 3.1, z.y * 1.7) * 0.2) + (z.x + z.y) * 0.013;
    if (z.k === 'brand') {
      // Dark crimson glyph: inner dashed ring + 8 falling spokes + 4 ash flecks.
      ring(ctx, z.x, z.y, r * 0.92, r * 0.92, hexA(col, a), 1.5, [5, 7], -t * 6);
      ticks(ctx, z.x, z.y, r * 0.82, r * 0.82, 8, hexA('#fad1a4', a * 0.9), 1.25, -phase, low, 6);
      ring(ctx, z.x, z.y, r * 0.34, r * 0.34, hexA('#f54364', a * 0.75), 1.25, null, 0);
      if (!low) for (var i = 0; i < 4; i++) {
        var q = (t * 0.5 + i * 0.27) % 1;
        dot(ctx, z.x + (hash(i, z.x | 0) - 0.5) * r * 0.6, z.y - r * 0.2 - q * r * 0.55, 2, 2, hexA('#f9c187', a * (1 - q)));
      }
      n++;
    } else if (z.k === 'bouquet') {
      // Petal ring around the stock lily; 7 petals, 4 in low.
      var petals = low ? 4 : 7;
      for (var p = 0; p < petals; p++) {
        var pa = phase + p * TAU / petals;
        var px = z.x + Math.cos(pa) * r * 0.72, py = z.y + Math.sin(pa) * r * 0.72 * 0.72;
        dot(ctx, px, py, 3, 2, hexA(p % 2 ? '#ffffff' : col, a * 0.9));
        if (!low) dot(ctx, px + Math.cos(pa + 1.2) * 3, py - 2, 2, 1, hexA(col, a * 0.65));
      }
      ring(ctx, z.x, z.y, r * 0.86, r * 0.86 * 0.72, hexA(col, a * 0.45), 1, [2, 8], -t * 4);
      n++;
    } else if (z.k === 'rune') {
      ticks(ctx, z.x, z.y, r, r, 10, hexA('#fdf9d5', a), 1.25, phase, low, 5);
      ring(ctx, z.x, z.y, r * 0.78, r * 0.78, hexA(col, a * 0.55), 1, [3, 6], t * 5);
      n++;
    } else {
      // Shared AllFX field signature for safe/temple/court/stage/dew/bell/bless/wish/wind:
      // a restrained outer tick ring, never a fill, so stock rings stay readable.
      ticks(ctx, z.x, z.y, r, r, 12, hexA(col, a * 0.8), 1.1, phase, low, 4);
      if (!low) ring(ctx, z.x, z.y, r - 1.5, r - 1.5, hexA(col, a * 0.28), 1, [1, 9], -t * 3);
      n++;
    }
    return n;
  }

  function drawRune(ctx, m, t, low, n) {
    var z = m.rune;
    if (!z || !isNum(z.x + z.y)) return n;
    var rot = Math.floor(t * 8) / 8 * 0.7;
    ring(ctx, z.x, z.y, 32, 22, '#89f2ea99', 1.1, [4, 6], -t * 5);
    ticks(ctx, z.x, z.y, 35, 24, 6, '#fdf9d5b0', 1, rot, low, 3);
    n++;
    return n;
  }

  function drawMarks(ctx, m, t, low, n) {
    if (!m.marks || !m.marks.length) return n;
    for (var i = 0; i < m.marks.length; i++) {
      var z = m.marks[i];
      if (z.used || !isNum(z.x + z.y)) continue;
      var rx = 17 + z.n * 3, ry = 11 + z.n * 2;
      var left = isNum(z.end) ? clamp((z.end - t) / Math.max(0.1, z.end - z.born), 0, 1) : 1;
      var a = 0.5 * left + 0.12;
      ticks(ctx, z.x, z.y, rx + 2, ry + 2, 12, hexA('#f76f89', a), 1, (z.x || 0) + t * 0.7, low, 3);
      if (!low) ring(ctx, z.x, z.y, rx + 5, ry + 5, hexA('#fadaa9', a * 0.55), 1, [2, 6], t * 4);
      n++;
    }
    return n;
  }

  function drawFlags(ctx, s, t, low, n) {
    var w = s.world;
    var flags = (w && w.flags) || [];
    for (var i = 0; i < flags.length; i++) {
      var f = flags[i];
      if (!f || !isNum(f.x + f.y)) continue;
      ring(ctx, f.x, f.y, 19, 6.5, '#f9df9588', 1.1, [3, 5], -t * 4);
      ticks(ctx, f.x, f.y, 23, 8, 8, '#f9df9566', 1, t * 0.5 + i, low, 3);
      n++;
    }
    for (var j = 0; j < s.party.length; j++) {
      var m = s.party[j];
      if (!m || m.defId !== 'jeanne') continue;
      var poles = [m.flag, m.fixed];
      for (var k = 0; k < poles.length; k++) {
        var v = poles[k];
        if (!v || !(v.end > t) || !isNum(v.x + v.y)) continue;
        var remain = clamp((v.end - t) / Math.max(0.1, v.end - v.at), 0, 1);
        ring(ctx, v.x, v.y, 26, 9, hexA('#f9df95', 0.35 + 0.45 * remain), 1.25, [4, 5], -t * 6);
        ticks(ctx, v.x, v.y, 30, 11, 8, hexA('#fefdf1', 0.3 + 0.5 * remain), 1, t * 0.6 + (v.angle || 0), low, 3);
        n++;
      }
    }
    return n;
  }

  function drawSafe(ctx, s, t, low, n) {
    var z = s.world && s.world.safeZone;
    if (!z || !(z.end > t) || !isNum(z.x + z.y)) return n;
    ticks(ctx, z.x, z.y, 90, 90, 16, '#9cf0d099', 1.25, t * 0.45, low, 5);
    if (!low) ring(ctx, z.x, z.y, 84, 84, '#acfbd255', 1, [3, 9], -t * 4);
    return n + 1;
  }

  function draw(ctx, s, env) {
    if (!ctx || !s || !cfg.enabled) return 0;
    var e = env || {};
    var t = isNum(e.time) ? e.time : (isNum(s.time) ? s.time : 0);
    var low = !!e.low;
    var vis = typeof e.visible === 'function' ? e.visible : null;
    if (!vis) {
      var cx = isNum(e.camX) ? e.camX : -1e9, cy = isNum(e.camY) ? e.camY : -1e9;
      var vw = isNum(e.vw) ? e.vw : 2e9, vh = isNum(e.vh) ? e.vh : 2e9;
      vis = function (o, r) {
        r = r || 60;
        return o && o.x > cx - r && o.x < cx + vw + r && o.y > cy - r && o.y < cy + vh + r;
      };
    }
    var n = 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    try {
      for (var i = 0; i < s.party.length; i++) {
        var m = s.party[i];
        if (!m) continue;
        if (cfg.areas && m.areas) {
          for (var a = 0; a < m.areas.length; a++) {
            var z = m.areas[a];
            if (!z || !(isNum(z.end) ? z.end > t : true) || !vis(z, z.r + 30)) continue;
            n = drawArea(ctx, z, t, low, n);
          }
        }
        if (cfg.rune && m.defId === 'castoria' && m.rune && vis(m.rune, 60)) n = drawRune(ctx, m, t, low, n);
        if (cfg.marks && m.defId === 'alter' && vis(m, 70)) n = drawMarks(ctx, m, t, low, n);
      }
      if (cfg.flag) n = drawFlags(ctx, s, t, low, n);
      if (cfg.safe) n = drawSafe(ctx, s, t, low, n);
    } finally {
      ctx.restore();
    }
    return n;
  }

  function configure(opts) {
    if (!opts) return api;
    for (var k in cfg) if (Object.prototype.hasOwnProperty.call(cfg, k) && opts[k] != null) cfg[k] = !!opts[k];
    return api;
  }
  function config() { return JSON.parse(JSON.stringify(cfg)); }

  var api = {
    version: VERSION,
    draw: draw,
    configure: configure,
    config: config,
    hooks: [
      'art.js render(): after Art30.decals(s,visible) and before Art30.effects(s); call AllFXField.draw(c,s,{time:t,low,visible})',
      'core.js (wave3): lanes.field gate if this module ever moves into AllFX routes; do not claim danger fx',
      'index.html: <script src="allfx/field.js?v=32a"></script> after art30c.js and before art.js (optional; fire does not depend on it)',
      'art30c.js: if field lane replaces stock decals later, remove duplicate stock branches per kind, never both'
    ]
  };
  root.AllFXField = root.AllFXField || api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
