/*
 * Keyboard profiles stored in localStorage.
 * Shape: { activeId, profiles: { [id]: { id, name, created, settings, keys: { [code]: keyStats } } } }
 */
(function (root) {
  'use strict';
  var KEY = 'keyboard-verify.v1';
  var E = root.GhostEngine;
  var t = function (k) { return root.I18n ? root.I18n.t(k) : k; };

  function uid() {
    return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function newProfile(name) {
    return {
      id: uid(),
      name: name || t('profile.default'),
      created: new Date().toISOString(),
      settings: Object.assign({}, E.DEFAULT_SETTINGS),
      keys: {}
    };
  }

  /**
   * Completes a profile's settings one by one: a missing setting (e.g. one added in a
   * newer version) or one with a wrong type / invalid value gets its default value;
   * all other saved settings are kept as they are. Unknown settings are dropped.
   */
  function normalizeSettings(saved) {
    var out = {};
    saved = saved && typeof saved === 'object' ? saved : {};
    Object.keys(E.DEFAULT_SETTINGS).forEach(function (k) {
      var def = E.DEFAULT_SETTINGS[k], v = saved[k];
      var valid = typeof v === typeof def && !(typeof v === 'number' && !isFinite(v));
      out[k] = valid ? v : def;
    });
    return out;
  }

  function defaultSettings() { return Object.assign({}, E.DEFAULT_SETTINGS); }

  function normalize(p) {
    p.settings = normalizeSettings(p.settings);
    p.keys = p.keys || {};
    Object.keys(p.keys).forEach(function (c) {
      p.keys[c] = Object.assign(E.emptyKeyStats(), p.keys[c]);
    });
    return p;
  }

  function load() {
    var db = null;
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
    if (!db || !db.profiles || !Object.keys(db.profiles).length) {
      var p = newProfile();
      db = { activeId: p.id, profiles: {} };
      db.profiles[p.id] = p;
    }
    Object.keys(db.profiles).forEach(function (id) { normalize(db.profiles[id]); });
    if (!db.profiles[db.activeId]) db.activeId = Object.keys(db.profiles)[0];
    return db;
  }

  var timer = null;
  function save(db, immediate) {
    clearTimeout(timer);
    var write = function () {
      try { localStorage.setItem(KEY, JSON.stringify(db)); }
      catch (e) { console.error('Saving failed', e); }
    };
    if (immediate) write(); else timer = setTimeout(write, 250);
  }

  function importProfile(db, data) {
    if (!data || typeof data !== 'object' || typeof data.keys !== 'object') {
      throw new Error(t('err.importFormat'));
    }
    var p = normalize(JSON.parse(JSON.stringify(data)));
    p.id = uid();
    p.name = (p.name || 'Profile') + t('profile.importSuffix');
    db.profiles[p.id] = p;
    db.activeId = p.id;
    return p;
  }

  root.ProfileStore = { load: load, save: save, newProfile: newProfile, importProfile: importProfile,
    normalizeSettings: normalizeSettings, defaultSettings: defaultSettings };
})(this);
