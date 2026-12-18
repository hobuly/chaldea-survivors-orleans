/* AllFX core draft — pure routing/render registry for V32 all-FX candidate.
 * Contract: AllFX.draw(ctx, fx, u, low, state, env) -> boolean
 * Engine hook: AllFX.claim(ctx, fx, now, low, state, strike) -> boolean
 * No Math.random, no Date/performance.now, no writes to fx/state, no DOM, no fetch.
 * ctx is in world coordinates (art.js already applied zoom/camera); renderer saves/translates.
 */
(function (root) {
  'use strict';
  var STRIKE_SHAPES = { line: 1, beam: 1, band: 1, fan: 1, cone: 1 };
  var GENERIC = { heal: 1, echo: 1, repel: 1, ascend: 1, rescue: 1, guard: 1, crack: 1, steam: 1 };
  var ENEMY_DEFAULT_CAP = 0;

  var cfg = {
    enabled: true,
    caps: { heroNormal: 24, heroLow: 14, genericNormal: 8, genericLow: 4 },
    lanes: { enemy: false, generic: false, field: false },
    heroes: {},                // defId -> false disables that hero; absent = enabled
    suppressSwing: true,       // only attacks; NP swing stays stock unless route says np
    swingOnlyAttack: true
  };
  var routes = [];
  var stats = { frame: -1, claimed: 0, generic: 0, hero: 0, dropped: 0, byDef: {}, claimedIds: new Set() };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  /* Deterministic hash identical to baseline art30c.js:11. */
  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function shapeOf(fx) {
    if (fx && typeof fx.shape === 'string' && fx.shape) return fx.shape;
    var dx = (fx.x2 == null ? fx.x : fx.x2) - fx.x;
    var dy = (fx.y2 == null ? fx.y : fx.y2) - fx.y;
    return Math.hypot(dx, dy) > 1e-9 ? 'line' : 'circle';
  }
  function laneOfShape(shape) { return STRIKE_SHAPES[shape] ? 'strike' : 'effect'; }

  /* Read-only state lookup. Returns { lane, defId, enemy, enemyType, ownerFound, shape, strikeLane }. */
  function classify(fx, state) {
    var info = { lane: 'generic', defId: null, enemyType: null, ownerFound: false, shape: shapeOf(fx), strikeLane: false };
    if (!fx) return info;
    info.strikeLane = laneOfShape(info.shape) === 'strike';
    if (fx.danger === true || fx.foe === true || fx.boss === true) {
      info.lane = 'enemy';
      info.ownerFound = true;
    } else if (state && state.party && fx.owner != null) {
      for (var i = 0; i < state.party.length; i++) {
        var m = state.party[i];
        if (m && m.uid === fx.owner) { info.lane = 'hero'; info.defId = m.defId || null; info.ownerFound = true; break; }
      }
    }
    if (info.lane === 'generic' && state && state.enemies && fx.owner != null) {
      for (var j = 0; j < state.enemies.length; j++) {
        var e = state.enemies[j];
        if (e && e.uid === fx.owner) { info.lane = 'enemy'; info.enemyType = e.type || null; info.ownerFound = true; break; }
      }
    }
    if (info.lane === 'generic' && fx.owner == null && fx.kind && !GENERIC[fx.kind]) {
      /* ownerless unknown kinds still route generic; classifier only labels them */
      info.lane = 'generic';
    }
    return info;
  }

  function matchNum(fx, match, info) {
    if (!match) return true;
    var w = isNum(fx.width) ? fx.width : 8;
    var r = isNum(fx.radius) ? fx.radius : 20;
    var arc = isNum(fx.arc) ? fx.arc : 0;
    var dur = (isNum(fx.end) && isNum(fx.start)) ? fx.end - fx.start : 0;
    if (match.widthMin != null && !(w >= match.widthMin)) return false;
    if (match.widthMax != null && !(w <= match.widthMax)) return false;
    if (match.radiusMin != null && !(r >= match.radiusMin)) return false;
    if (match.radiusMax != null && !(r <= match.radiusMax)) return false;
    if (match.durMin != null && !(dur >= match.durMin)) return false;
    if (match.durMax != null && !(dur <= match.durMax)) return false;
    if (match.arcTau && !(arc >= 3.0)) return false;
    if (match.arcMin != null && !(arc >= match.arcMin)) return false;
    if (match.arcMax != null && !(arc <= match.arcMax)) return false;
    if (match.arcNear != null) {
      var tol = match.arcTol == null ? 1e-4 : match.arcTol;
      if (!(Math.abs(arc - match.arcNear) <= tol)) return false;
    }
    if (match.hitEqEnd && !(fx.hit === fx.end)) return false;
    if (match.hitLtEnd && !(fx.hit < fx.end)) return false;
    return true;
  }

  function routeMatches(route, fx, info, env) {
    if (!route || route.enabled === false) return false;
    if (route.lanes && route.lanes.indexOf(env.lane) < 0) return false;
    if (route.ownerDef && info.defId !== route.ownerDef) return false;
    if (route.ownerDefs && route.ownerDefs.indexOf(info.defId) < 0) return false;
    if (route.kinds && route.kinds.indexOf(fx.kind) < 0) return false;
    if (route.shapes && route.shapes.indexOf(info.shape) < 0) return false;
    if (route.shapesTau && route.shapesTau.indexOf(info.shape) < 0) return false;
    if (!matchNum(fx, route.match, info)) return false;
    if (typeof route.when === 'function' && !route.when(fx, info, env)) return false;
    return true;
  }

  function resolveRoute(fx, info, env) {
    for (var i = 0; i < routes.length; i++) if (routeMatches(routes[i], fx, info, env)) return routes[i];
    return null;
  }

  function heroAllowed(defId) { return cfg.heroes[defId] !== false; }

  /* Register one route. `match` mirrors drafts/allfx-routes.json.
   * def.draw(ctx, fx, u, low, state, env) must render the whole fx, including its first frame. */
  function register(def) {
    if (!def || typeof def.draw !== 'function') throw new Error('AllFX.register: draw required');
    if (!def.id) throw new Error('AllFX.register: id required');
    for (var i = 0; i < routes.length; i++) if (routes[i].id === def.id) throw new Error('AllFX.register: duplicate ' + def.id);
    var r = {
      id: def.id, ownerDef: def.ownerDef || null, ownerDefs: def.ownerDefs || null,
      kinds: def.kinds || null, shapes: def.shapes || null, match: def.match || null,
      lanes: def.lanes || null, tier: def.tier || 'skill', priority: def.priority == null ? 100 : def.priority,
      replaceStock: def.replaceStock !== false, suppressSwing: !!def.suppressSwing,
      suppressGlow: !!def.suppressGlow, draw: def.draw, when: def.when || null, enabled: def.enabled !== false
    };
    routes.push(r);
    routes.sort(function (a, b) { return b.priority - a.priority; });
    return r.id;
  }

  function beginFrame(now) {
    stats.frame = now;
    stats.claimed = 0; stats.generic = 0; stats.hero = 0; stats.dropped = 0;
    stats.byDef = {};
    stats.claimedIds.clear();
  }

  function makeEnv(fx, info, u, low, state, extra) {
    var env = {
      lane: info.strikeLane ? 'strike' : 'effect',
      shape: info.shape, defId: info.defId, enemyType: info.enemyType,
      tier: null, u: u, low: !!low
    };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) env[k] = extra[k];
    return env;
  }

  /* Pure draw: caller gives u. Returns true when a route claimed and drew.
   * One outer save/restore guards the ctx even if a renderer leaks state. */
  function draw(ctx, fx, u, low, state, env) {
    if (!ctx || !fx || !cfg.enabled) return false;
    var info = classify(fx, state);
    if (info.lane === 'enemy' && !cfg.lanes.enemy) return false;
    if (info.lane === 'hero' && !heroAllowed(info.defId)) return false;
    u = +u; if (!isNum(u)) u = 0; u = clamp(u, 0, 1);
    var e = env || {};
    var full = makeEnv(fx, info, u, low, state, e);
    var route = resolveRoute(fx, info, full);
    if (!route) return false;
    if (route.ownerDef || info.lane === 'hero') { if (!heroAllowed(info.defId)) return false; }
    if (!route.replaceStock) return false;
    if (e.route && route.id !== e.route) return false;
    full.route = route; full.tier = route.tier;
    ctx.save();
    try { route.draw(ctx, fx, u, !!low, state, full); }
    finally { ctx.restore(); }
    return true;
  }

  /* Engine hook for art30c.js pass(): called once per fx per lane before stock draws.
   * Returns true only when AllFX actually drew; otherwise stock must draw. */
  function claim(ctx, fx, now, low, state, strike) {
    if (!cfg.enabled) return false;
    if (!fx || fx.kind === 'chain' || fx.kind === 'residue') return false;      // stock chains(s) owns chain in v1
    if (fx.danger === true) return false;                                        // enemy lane v1: stock art.js effect()
    if (!isNum(fx.x + fx.y) || now < fx.start || fx.end <= now) return false;
    var info = classify(fx, state);
    if (info.strikeLane !== !!strike) return false;                              // other pass owns this lane
    var env = makeEnv(fx, info, 0, low, state, { now: now });
    if (env.lane !== (info.strikeLane ? 'strike' : 'effect')) return false;
    var route = resolveRoute(fx, info, env);
    if (!route || !route.replaceStock) return false;
    if (info.lane === 'hero' && !heroAllowed(info.defId)) return false;
    if (info.lane === 'enemy' && !cfg.lanes.enemy) return false;
    if (info.lane === 'generic' && !cfg.lanes.generic) return false;

    if (stats.frame !== now) beginFrame(now);
    var capped = (route.tier !== 'np' && route.tier !== 'field');
    if (info.lane === 'hero') {
      var cap = low ? cfg.caps.heroLow : cfg.caps.heroNormal;
      if (capped && stats.hero >= cap) { stats.dropped++; return false; }        // fallback stock draws it
    } else {
      var gcap = low ? cfg.caps.genericLow : cfg.caps.genericNormal;
      if (capped && stats.generic >= gcap) { stats.dropped++; return false; }
    }
    var den = Math.max(0.001, fx.end - fx.start);
    var u = clamp((now - fx.start) / den, 0, 1);
    env.now = now;
    var drew = draw(ctx, fx, u, low, state, { lane: env.lane, now: now, route: route.id });
    if (!drew) return false;
    if (info.lane === 'hero') { stats.hero++; stats.byDef[info.defId] = (stats.byDef[info.defId] || 0) + 1; }
    else stats.generic++;
    stats.claimed++;
    stats.claimedIds.add(fx.actionId);
    return true;
  }

  /* Suppress stock art30c swing() only while a matching AllFX basic fx is alive for this actor.
   * Mirrors saber32demo isActiveSwing32: require the fx to start at m.actionAt (same cast). */
  function suppressSwing(m, state, now) {
    if (!cfg.enabled || !cfg.suppressSwing || !m || !state || !state.fx) return false;
    if (cfg.swingOnlyAttack && m.actionKind !== 'attack') return false;
    if (!heroAllowed(m.defId)) return false;
    for (var i = 0; i < state.fx.length; i++) {
      var o = state.fx[i];
      if (!o || o.owner !== m.uid || o.start !== m.actionAt) continue;
      if (now < o.start || o.end <= now) continue;
      var info = classify(o, state);
      if (info.lane !== 'hero' || info.defId !== m.defId) continue;
      var env = makeEnv(o, info, 0, false, state, { now: now });
      var r = resolveRoute(o, info, env);
      if (r && r.replaceStock && r.suppressSwing) return true;
    }
    return false;
  }

  /* beamScan()/beams() in art30c skip these actionIds; embers() skips claimed tails. */
  function shouldSkipStockBeam(fx, state) {
    if (!cfg.enabled || !fx) return false;
    if (!((fx.kind === 'light' || fx.kind === 'black') && (fx.width || 0) >= 180)) return false;
    var info = classify(fx, state);
    if (info.lane === 'enemy' && !cfg.lanes.enemy) return false;
    var env = makeEnv(fx, info, 0, false, state, {});
    var r = resolveRoute(fx, info, env);
    return !!(r && r.replaceStock && routeMatches(r, fx, info, env));
  }
  function wasClaimed(actionId) { return stats.claimedIds.has(actionId); }
  function skipEmberTail(fx, state) { return shouldSkipStockBeam(fx, state); }

  function configure(opts) {
    if (!opts) return api;
    if (opts.enabled != null) cfg.enabled = !!opts.enabled;
    if (opts.caps) for (var k in opts.caps) if (Object.prototype.hasOwnProperty.call(cfg.caps, k)) cfg.caps[k] = opts.caps[k];
    if (opts.lanes) for (var l in opts.lanes) if (Object.prototype.hasOwnProperty.call(cfg.lanes, l)) cfg.lanes[l] = !!opts.lanes[l];
    if (opts.heroes) for (var h in opts.heroes) cfg.heroes[h] = !!opts.heroes[h];
    if (opts.suppressSwing != null) cfg.suppressSwing = !!opts.suppressSwing;
    if (opts.swingOnlyAttack != null) cfg.swingOnlyAttack = !!opts.swingOnlyAttack;
    return api;
  }
  function resetRoutes() { routes.length = 0; return api; }

  var api = {
    version: 'allfx-core-draft-1',
    register: register, draw: draw, claim: claim, classify: classify,
    shapeOf: shapeOf, laneOfShape: laneOfShape, hash: hash,
    suppressSwing: suppressSwing, shouldSkipStockBeam: shouldSkipStockBeam,
    skipEmberTail: skipEmberTail, wasClaimed: wasClaimed,
    beginFrame: beginFrame, configure: configure, resetRoutes: resetRoutes,
    stats: function () { return { frame: stats.frame, claimed: stats.claimed, hero: stats.hero, generic: stats.generic, dropped: stats.dropped, byDef: Object.assign({}, stats.byDef), claimedIds: Array.from(stats.claimedIds) }; },
    config: function () { return JSON.parse(JSON.stringify(cfg)); }
  };
  root.AllFX = root.AllFX || api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
