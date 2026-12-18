/* AllFX boot switches. Loaded after core and modules, before app.js.
 * L0: ?allfx=0 or localStorage.orleans32_fx_mode='off' disables all routes.
 * Hero/lane opt-outs can be appended as ?allfx=artoria:off,jalter:off or via localStorage JSON.
 */
(function () {
  'use strict';
  if (!window.AllFX) return;
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  var disabled = false;
  try { disabled = localStorage.getItem('orleans32_fx_mode') === 'off'; } catch (e) {}
  if (q && q.get('allfx') === '0') disabled = true;
  if (disabled) {
    window.AllFX.configure({ enabled: false });
    if (window.AllFXAfterglow) window.AllFXAfterglow.configure({ enabled: false });
    window.ALLFX_DISABLED = true;
    return;
  }
  if (q) {
    var heroes = {};
    var v = q.get('allfx');
    if (v && v !== '1') {
      v.split(',').forEach(function (part) {
        var kv = part.split(':');
        if (kv[1] === 'off') heroes[kv[0]] = false;
      });
    }
    if (Object.keys(heroes).length) window.AllFX.configure({ heroes: heroes });
    if (q.get('allfxlow') === '1') window.ALLFX_FORCE_LOW = true;
  }
  // Direct open (no query string) is the full preview build; ?allfx=heroes keeps enemy/generic/field lanes off.
  if (!q || q.get('allfx') !== 'heroes') window.AllFX.configure({ lanes: { enemy: true, generic: true, field: true } });
  // Hero modules own their cast rings/areas; keep the additive field layer for marks/flags/safe only to avoid double-drawing.
  if (window.AllFXField && (!q || q.get('allfxfield') !== '1')) window.AllFXField.configure({ areas: false });
  // Dense battles: keep readable numbers but stop 28 simultaneous glyph trails burying hero VFX.
  if (window.AllFXFeedback) window.AllFXFeedback.configure({ triggerRange: 520, caps: { events: 32, numbersNormal: 14, numbersLow: 7, hitStarsNormal: 8, hitStarsLow: 4, heroIconsNormal: 4, heroIconsLow: 2, enemyIconsNormal: 10, enemyIconsLow: 5 } });
  window.ALLFX_DISABLED = false;
})();
