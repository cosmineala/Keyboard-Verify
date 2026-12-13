/*
 * Minimal i18n: English (default) and Romanian.
 * The chosen language is a per-user preference stored in localStorage
 * (independent of keyboard profiles).
 *
 * Static markup uses attributes:
 *   data-i18n="key"        → textContent
 *   data-i18n-html="key"   → innerHTML (trusted strings from this file only)
 *   data-i18n-title="key"  → title attribute
 */
(function (root) {
  'use strict';
  var STORAGE_KEY = 'keyboard-verify.lang';
  var DEFAULT_LANG = 'en';

  var dict = {
    en: {
      'doc.title': 'Keyboard Verify – ghosting / chatter detector',
      'app.subtitle': 'ghosting / chatter detector',
      'lang.label': 'Language',

      'profile.label': 'Keyboard profile',
      'btn.new': '+ New', 'btn.new.title': 'New profile',
      'btn.rename': 'Rename', 'btn.rename.title': 'Rename the profile',
      'btn.reset': 'Reset', 'btn.reset.title': 'Clear all statistics of the profile',
      'btn.delete': 'Delete', 'btn.delete.title': 'Delete the profile',
      'btn.export': 'Export', 'btn.export.title': 'Export the profile as JSON',
      'btn.import': 'Import', 'btn.import.title': 'Import a JSON profile',
      'status.on': '● Listening', 'status.off': '❚❚ Paused',
      'btn.pause': 'Pause', 'btn.resume': 'Resume',

      'other.title': 'Other detected keys (not in the layout)',

      'sum.tested': 'Keys tested', 'sum.clean': 'No ghosting', 'sum.verified': 'Fully verified ✓',
      'sum.ghosty': 'With ghosting', 'sum.pct': 'Ghosting in window', 'sum.totalReg': 'Total registrations',
      'sum.window': 'Window', 'sum.windowVal': 'last {n}',

      'key.title': 'Total: {reg} registrations, {chatter} chatter, {phantom} phantom, {missed} missed',

      'det.title': 'Key details',
      'det.empty': 'Press a key (or click it) – the details follow it automatically.',
      'det.window': 'Window ({n})', 'det.total': 'Total',
      'det.presses': 'Real presses', 'det.reg': 'Registrations', 'det.chatter': 'Chatter',
      'det.phantom': 'Phantom', 'det.missed': 'Missed presses', 'det.pct': 'Ghosting %',
      'det.rhythm': 'Rhythm:',
      'rh.disabled': 'missed-press detection is disabled',
      'rh.established': '<b class="ok-txt">established</b> – period {ms} ms ({n} presses in rhythm)',
      'rh.forming': 'forming: {n} / {need} presses with similar intervals',
      'rh.none': 'no rhythm yet',
      'det.histNote': 'Window history – one card = one event, from oldest (left) to newest:',
      'hist.ok': 'OK', 'hist.c': 'Chatter', 'hist.p': 'Phantom', 'hist.m': 'Missed', 'hist.empty': 'Free slot in window',
      'btn.resetKey': 'Reset key {key}',

      'set.title': 'Detection settings (per profile)',
      'set.window': 'Statistics window (last N events)',
      'set.chatter': 'Chatter: minimum press→press interval (ms)',
      'set.release': 'Chatter: minimum release→press pause (ms)',
      'set.phantomOn': 'Detect phantom keys',
      'set.phantom': 'Phantom: another key within (ms)',
      'set.missedOn': 'Detect missed presses (rhythm)',
      'set.missedMin': 'Missed: rhythmic presses to establish the rhythm',
      'set.missedTol': 'Missed: rhythm tolerance (± %)',
      'set.missedGap': 'Missed: max pause over the rhythm before “I stopped” (ms)',
      'set.redAt': 'Fully red at (% ghosting)',
      'set.layout': 'Layout',
      'btn.defaults': 'Restore default settings',
      'btn.defaults.title': 'Reset all settings of the current profile to their defaults',
      'set.saved': 'Saved automatically to the current profile.',
      'set.note': 'Thresholds apply to presses from now on; the window and colors are recalculated immediately.',

      'log.title': 'Event log', 'log.onlySusp': 'suspicious only', 'log.showUp': 'show keyup',
      'btn.clearLog': 'Clear log',
      'log.count': '{downs} presses this session, {susp} suspicious, {missed} missed',
      'th.time': 'Time', 'th.ev': 'Ev.', 'th.code': 'Code', 'th.key': 'key',
      'th.dtSame': 'Δ same (ms)', 'th.dtSame.title': 'Δ since the previous press of the same key',
      'th.dtUp': 'Δ release (ms)', 'th.dtUp.title': 'Δ since the previous release of the same key',
      'th.dtAny': 'Δ any (ms)', 'th.dtAny.title': 'Δ since any previous press',
      'th.hold': 'Held (ms)', 'th.hold.title': 'How long the key was held down',
      'th.verdict': 'Verdict',
      'v.missed': 'MISSED ×{n}',

      'r.noKeyup': 'new keydown without keyup (key was still down)',
      'r.chatterDown': 'Δ press→press {dt} ms < {thr} ms',
      'r.chatterUp': 'Δ release→press {dt} ms < {thr} ms',
      'r.phantom': '{dt} ms after {prev} (< {thr} ms)',
      'r.missed1': 'pause {gap} ms ≈ {k}× the {p} ms rhythm → 1 missed press',
      'r.missedN': 'pause {gap} ms ≈ {k}× the {p} ms rhythm → {n} missed presses',

      'info.keyReset': 'Key {code} was reset.',
      'info.blur': 'The window lost focus – keyups may be missing.',
      'info.profileActive': 'Active profile: {name}',
      'info.profileReset': 'Profile "{name}" was reset.',
      'info.defaults': 'Settings of profile "{name}" were restored to defaults.',

      'prompt.newName': 'Keyboard / profile name:',
      'prompt.newDefault': 'Keyboard {n}',
      'prompt.rename': 'New name:',
      'confirm.reset': 'Reset all statistics of profile "{name}"? Settings are kept.',
      'confirm.delete': 'Permanently delete profile "{name}"?',
      'confirm.defaults': 'Restore all settings of profile "{name}" to their defaults? Statistics are kept.',
      'alert.import': 'Import failed: {msg}',
      'err.importFormat': 'The file does not look like a Keyboard Verify profile.',
      'profile.default': 'My keyboard',
      'profile.importSuffix': ' (import)',

      'legend.title': 'Legend',
      'legend.p': '<b class="p">28</b> real presses (estimated) in the window',
      'legend.r': '<b class="r">28</b> total registrations in the window',
      'legend.g': '<b class="g">0</b> suspicious events (ghosting)',
      'legend.pct': '% = suspicious / events, over the last <b class="js-legend-win">30</b>',
      'legend.histTitle': 'Cards in “Window history” (Key details)',
      'legend.histText': 'Each card is one event of the key, ordered from oldest (left) to newest. ' +
        'There are as many cards as the statistics window (last N); gray ones fill up as you press.',
      'legend.h.ok': 'OK – press registered correctly',
      'legend.h.c': 'Chatter – the same key registered again too fast',
      'legend.h.p': 'Phantom – appeared a few ms after another key',
      'legend.h.m': 'Missed – a press in the rhythm that was not registered',
      'legend.h.empty': 'Free slot – the window is not full yet',
      'legend.rulesTitle': 'Rules',
      'legend.rule.green': '<b class="ok-txt">Green border</b> = 0 suspicious events in the window; <b>✓</b> = the window is full and clean.',
      'legend.rule.chatter': '<b>Chatter</b> = the same key registered again too fast (bounce).',
      'legend.rule.phantom': '<b>Phantom</b> = another key appears a few ms after the pressed key.',
      'legend.rule.missed': '<b>Missed</b> = you press the same key rhythmically (min. 5 presses) and a gap of exactly 2×, 3×… the rhythm appears: the press in the gap was not registered.',
      'legend.rule.repeat': 'Auto-repeat (holding a key down) is ignored.',

      'footer': 'Tips: press keys one at a time, slowly (≈0.5–1.5 s), in any order. Combinations reserved by the OS/browser ' +
        '(Win, Alt+Tab, Ctrl+W…) cannot be blocked – for Win/Ctrl use single presses. ' +
        'On Windows, PrintScreen only sends keyup; this is handled automatically. The Fn key is not visible to the browser. ' +
        'Data is stored locally in the browser (localStorage).'
    },

    ro: {
      'doc.title': 'Keyboard Verify – detector ghosting / chatter',
      'app.subtitle': 'detector ghosting / chatter',
      'lang.label': 'Limbă',

      'profile.label': 'Profil tastatură',
      'btn.new': '+ Nou', 'btn.new.title': 'Profil nou',
      'btn.rename': 'Redenumește', 'btn.rename.title': 'Redenumește profilul',
      'btn.reset': 'Resetează', 'btn.reset.title': 'Șterge toate statisticile profilului',
      'btn.delete': 'Șterge', 'btn.delete.title': 'Șterge profilul',
      'btn.export': 'Export', 'btn.export.title': 'Exportă profilul ca JSON',
      'btn.import': 'Import', 'btn.import.title': 'Importă un profil JSON',
      'status.on': '● Ascult', 'status.off': '❚❚ Pauză',
      'btn.pause': 'Pauză', 'btn.resume': 'Reia',

      'other.title': 'Alte taste detectate (nu sunt în layout)',

      'sum.tested': 'Taste testate', 'sum.clean': 'Fără ghosting', 'sum.verified': 'Verificate complet ✓',
      'sum.ghosty': 'Cu ghosting', 'sum.pct': 'Ghosting în fereastră', 'sum.totalReg': 'Înregistrări totale',
      'sum.window': 'Fereastră', 'sum.windowVal': 'ultimele {n}',

      'key.title': 'Total: {reg} înregistrări, {chatter} chatter, {phantom} phantom, {missed} lipsă',

      'det.title': 'Detalii tastă',
      'det.empty': 'Apasă o tastă (sau dă click pe ea) – detaliile o urmăresc automat.',
      'det.window': 'Fereastră ({n})', 'det.total': 'Total',
      'det.presses': 'Apăsări reale', 'det.reg': 'Înregistrări', 'det.chatter': 'Chatter',
      'det.phantom': 'Phantom', 'det.missed': 'Apăsări lipsă', 'det.pct': 'Ghosting %',
      'det.rhythm': 'Ritm:',
      'rh.disabled': 'detecția apăsărilor lipsă e dezactivată',
      'rh.established': '<b class="ok-txt">stabilit</b> – perioadă {ms} ms ({n} apăsări în ritm)',
      'rh.forming': 'se formează: {n} / {need} apăsări cu interval asemănător',
      'rh.none': 'niciun ritm încă',
      'det.histNote': 'Istoric fereastră – un cartonaș = un eveniment, de la cel mai vechi (stânga) la cel mai nou:',
      'hist.ok': 'OK', 'hist.c': 'Chatter', 'hist.p': 'Phantom', 'hist.m': 'Lipsă', 'hist.empty': 'Loc liber în fereastră',
      'btn.resetKey': 'Resetează tasta {key}',

      'set.title': 'Setări detecție (per profil)',
      'set.window': 'Fereastră statistică (ultimele N evenimente)',
      'set.chatter': 'Chatter: interval minim apăsare→apăsare (ms)',
      'set.release': 'Chatter: pauză minimă eliberare→apăsare (ms)',
      'set.phantomOn': 'Detectează taste fantomă (phantom)',
      'set.phantom': 'Phantom: altă tastă la mai puțin de (ms)',
      'set.missedOn': 'Detectează apăsări lipsă (ritm)',
      'set.missedMin': 'Lipsă: apăsări ritmice pentru a stabili ritmul',
      'set.missedTol': 'Lipsă: toleranță ritm (± %)',
      'set.missedGap': 'Lipsă: pauză maximă peste ritm, apoi „m-am oprit” (ms)',
      'set.redAt': 'Roșu complet la (% ghosting)',
      'set.layout': 'Layout',
      'btn.defaults': 'Restaurează setările implicite',
      'btn.defaults.title': 'Readuce toate setările profilului curent la valorile implicite',
      'set.saved': 'Salvate automat în profilul curent.',
      'set.note': 'Pragurile se aplică apăsărilor de acum înainte; fereastra și culorile se recalculează imediat.',

      'log.title': 'Log evenimente', 'log.onlySusp': 'doar suspecte', 'log.showUp': 'arată keyup',
      'btn.clearLog': 'Golește log',
      'log.count': '{downs} apăsări în sesiune, {susp} suspecte, {missed} lipsă',
      'th.time': 'Ora', 'th.ev': 'Ev.', 'th.code': 'Cod', 'th.key': 'key',
      'th.dtSame': 'Δ aceeași (ms)', 'th.dtSame.title': 'Δ față de apăsarea anterioară a aceleiași taste',
      'th.dtUp': 'Δ eliberare (ms)', 'th.dtUp.title': 'Δ față de eliberarea anterioară a aceleiași taste',
      'th.dtAny': 'Δ oricare (ms)', 'th.dtAny.title': 'Δ față de orice apăsare anterioară',
      'th.hold': 'Ținută (ms)', 'th.hold.title': 'Cât a stat tasta apăsată',
      'th.verdict': 'Verdict',
      'v.missed': 'LIPSĂ ×{n}',

      'r.noKeyup': 'keydown nou fără keyup (tasta era încă apăsată)',
      'r.chatterDown': 'Δ apăsare→apăsare {dt} ms < {thr} ms',
      'r.chatterUp': 'Δ eliberare→apăsare {dt} ms < {thr} ms',
      'r.phantom': 'la {dt} ms după {prev} (< {thr} ms)',
      'r.missed1': 'pauză {gap} ms ≈ {k}× ritmul de {p} ms → 1 apăsare lipsă',
      'r.missedN': 'pauză {gap} ms ≈ {k}× ritmul de {p} ms → {n} apăsări lipsă',

      'info.keyReset': 'Tasta {code} a fost resetată.',
      'info.blur': 'Fereastra a pierdut focusul – keyup-urile pot lipsi.',
      'info.profileActive': 'Profil activ: {name}',
      'info.profileReset': 'Profilul "{name}" a fost resetat.',
      'info.defaults': 'Setările profilului "{name}" au fost readuse la valorile implicite.',

      'prompt.newName': 'Numele tastaturii / profilului:',
      'prompt.newDefault': 'Tastatură {n}',
      'prompt.rename': 'Nume nou:',
      'confirm.reset': 'Resetezi toate statisticile profilului "{name}"? Setările rămân.',
      'confirm.delete': 'Ștergi definitiv profilul "{name}"?',
      'confirm.defaults': 'Readuci toate setările profilului "{name}" la valorile implicite? Statisticile rămân.',
      'alert.import': 'Import eșuat: {msg}',
      'err.importFormat': 'Fișierul nu pare un profil Keyboard Verify.',
      'profile.default': 'Tastatura mea',
      'profile.importSuffix': ' (import)',

      'legend.title': 'Legendă',
      'legend.p': '<b class="p">28</b> apăsări reale (estimate) în fereastră',
      'legend.r': '<b class="r">28</b> înregistrări totale în fereastră',
      'legend.g': '<b class="g">0</b> evenimente suspecte (ghosting)',
      'legend.pct': '% = suspecte / evenimente, pe ultimele <b class="js-legend-win">30</b>',
      'legend.histTitle': 'Cartonașele din „Istoric fereastră” (Detalii tastă)',
      'legend.histText': 'Fiecare cartonaș e un eveniment al tastei, în ordine de la cel mai vechi (stânga) la cel mai nou. ' +
        'Sunt atâtea cartonașe câte are fereastra statistică (ultimele N); cele gri se umplu pe măsură ce apeși.',
      'legend.h.ok': 'OK – apăsare înregistrată corect',
      'legend.h.c': 'Chatter – aceeași tastă înregistrată din nou prea repede',
      'legend.h.p': 'Phantom – apărută la câteva ms după altă tastă',
      'legend.h.m': 'Lipsă – apăsare din ritm care nu a fost înregistrată',
      'legend.h.empty': 'Loc liber – fereastra încă nu e plină',
      'legend.rulesTitle': 'Reguli',
      'legend.rule.green': '<b class="ok-txt">Margine verde</b> = 0 suspecte în fereastră; <b>✓</b> = fereastra e plină și curată.',
      'legend.rule.chatter': '<b>Chatter</b> = aceeași tastă înregistrată din nou prea repede (bounce).',
      'legend.rule.phantom': '<b>Phantom</b> = altă tastă apare la câteva ms după tasta apăsată.',
      'legend.rule.missed': '<b>Lipsă</b> = apeși aceeași tastă ritmic (min. 5 apăsări) și apare un gol de exact 2×, 3×… ritmul: apăsarea din gol nu a fost înregistrată.',
      'legend.rule.repeat': 'Auto-repeat-ul (ținut apăsat) este ignorat.',

      'footer': 'Sfaturi: apasă tastele pe rând, rar (≈0.5–1.5 s), în orice ordine. Combinațiile rezervate de sistem/browser ' +
        '(Win, Alt+Tab, Ctrl+W…) nu pot fi blocate – pentru Win/Ctrl folosește apăsări simple. ' +
        'Pe Windows, PrintScreen trimite doar keyup; e tratat automat. Tasta Fn nu este vizibilă pentru browser. ' +
        'Datele se salvează local în browser (localStorage).'
    }
  };

  function readLang() {
    var v = null;
    try { v = localStorage.getItem(STORAGE_KEY); } catch (e) { /* storage unavailable */ }
    return dict[v] ? v : DEFAULT_LANG;
  }

  var lang = readLang();
  var listeners = [];

  function t(key, params) {
    var s = (dict[lang] && dict[lang][key]) || dict[DEFAULT_LANG][key];
    if (s == null) return key;
    if (params) s = s.replace(/\{(\w+)\}/g, function (m, p) { return params[p] != null ? params[p] : m; });
    return s;
  }

  function apply(rootEl) {
    var scope = rootEl || document;
    scope.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    scope.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.dataset.i18nHtml); });
    scope.querySelectorAll('[data-i18n-title]').forEach(function (el) { el.title = t(el.dataset.i18nTitle); });
    document.documentElement.lang = lang;
    document.title = t('doc.title');
  }

  function setLang(l) {
    if (!dict[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem(STORAGE_KEY, l); } catch (e) { /* storage unavailable */ }
    apply();
    listeners.forEach(function (fn) { fn(l); });
  }

  root.I18n = {
    t: t,
    apply: apply,
    setLang: setLang,
    getLang: function () { return lang; },
    languages: [{ code: 'en', name: 'English' }, { code: 'ro', name: 'Română' }],
    onChange: function (fn) { listeners.push(fn); }
  };
})(this);
