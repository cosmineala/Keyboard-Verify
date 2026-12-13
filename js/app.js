(function () {
  'use strict';
  var E = window.GhostEngine, L = window.KeyboardLayout, S = window.ProfileStore, I18n = window.I18n;
  var t = I18n.t;

  var db = S.load();
  var profile = db.profiles[db.activeId];
  var detector = new E.Detector(profile.settings);
  var capturing = true;
  var selectedCode = null;
  var keyEls = {};          // code -> element
  var layoutCodes = {};     // code -> true (in the current layout)
  var labels = {};          // code -> label
  var logEntries = [];
  var LOG_CAP = 3000;

  var $ = function (id) { return document.getElementById(id); };
  var kbEl = $('keyboard'), otherEl = $('otherKeys'), otherWrap = $('otherWrap');

  // ---------------- Keyboard ----------------

  function makeKeyEl(code, label) {
    var el = document.createElement('div');
    el.className = 'key untested';
    el.dataset.code = code;
    el.innerHTML = '<div class="cap"><div class="lbl"></div><div class="nums"></div><div class="pct"></div></div>';
    el.querySelector('.lbl').textContent = label;
    el.title = code;
    el.addEventListener('click', function () { selectKey(code); });
    keyEls[code] = el;
    labels[code] = label;
    return el;
  }

  function buildKeyboard() {
    kbEl.innerHTML = ''; otherEl.innerHTML = ''; otherWrap.hidden = true;
    keyEls = {}; layoutCodes = {}; labels = {};
    var lay = L.build(profile.settings.layout);
    kbEl.dataset.w = lay.width; kbEl.dataset.h = lay.height;
    lay.keys.forEach(function (k) {
      var el = makeKeyEl(k.code, k.label);
      el.style.left = 'calc(var(--u) * ' + k.x + ')';
      el.style.top = 'calc(var(--u) * ' + k.y + ')';
      el.style.width = 'calc(var(--u) * ' + k.w + ')';
      el.style.height = 'calc(var(--u) * ' + k.h + ')';
      kbEl.appendChild(el);
      layoutCodes[k.code] = true;
    });
    Object.keys(profile.keys).forEach(ensureKeyEl);
    resize();
    renderAll();
  }

  function ensureKeyEl(code) {
    if (keyEls[code]) return keyEls[code];
    var el = makeKeyEl(code, code.replace(/^(Key|Digit)/, ''));
    otherEl.appendChild(el);
    otherWrap.hidden = false;
    return el;
  }

  function resize() {
    var w = parseFloat(kbEl.dataset.w), h = parseFloat(kbEl.dataset.h);
    var avail = kbEl.parentElement.clientWidth - 30;
    var u = Math.max(34, Math.min(66, Math.floor(avail / w)));
    document.documentElement.style.setProperty('--u', u + 'px');
    kbEl.style.width = (u * w) + 'px';
    kbEl.style.height = (u * h) + 'px';
  }
  window.addEventListener('resize', resize);

  function renderKey(code) {
    var el = keyEls[code];
    if (!el) return;
    var st = E.windowStats(profile.keys[code], profile.settings.windowSize);
    var tested = st.events > 0;
    el.classList.toggle('untested', !tested);
    el.classList.toggle('tested', tested);
    el.classList.toggle('clean', tested && st.ghost === 0);
    el.classList.toggle('ghosty', st.ghost > 0);
    el.classList.toggle('selected', code === selectedCode);
    el.style.setProperty('--hue', E.ghostHue(st.pct, profile.settings.redAtPct));
    var cap = el.firstChild;
    var badge = cap.querySelector('.badge');
    if (tested && st.ghost === 0 && st.full) {
      if (!badge) { badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = '✓'; cap.appendChild(badge); }
    } else if (badge) badge.remove();
    cap.children[1].innerHTML = tested
      ? '<span class="p">' + st.presses + '</span>/<span class="r">' + st.reg + '</span> <span class="g' +
        (st.ghost ? '' : ' zero') + '">' + st.ghost + '</span>'
      : '';
    cap.children[2].textContent = tested ? fmtPct(st.pct) + (st.full ? '' : ' · ' + st.events + '/' + profile.settings.windowSize) : '';
    var ks = profile.keys[code];
    el.title = code + (ks ? '\n' + t('key.title', { reg: ks.reg, chatter: ks.chatter, phantom: ks.phantom, missed: ks.missed || 0 }) : '');
  }

  function renderAll() {
    Object.keys(keyEls).forEach(renderKey);
    renderSummary();
    renderDetails();
    document.querySelectorAll('.js-legend-win').forEach(function (el) { el.textContent = profile.settings.windowSize; });
    $('legendRed').textContent = profile.settings.redAtPct + '%+';
  }

  function renderSummary() {
    var tested = 0, clean = 0, verified = 0, ghosty = 0, ev = 0, ghost = 0, totalReg = 0;
    Object.keys(profile.keys).forEach(function (c) {
      var st = E.windowStats(profile.keys[c], profile.settings.windowSize);
      if (!st.events) return;
      tested++; ev += st.events; ghost += st.ghost; totalReg += profile.keys[c].reg;
      if (st.ghost) ghosty++; else { clean++; if (st.full) verified++; }
    });
    var layoutTotal = Object.keys(layoutCodes).length;
    var stats = [
      [t('sum.tested'), tested + ' / ' + layoutTotal, ''],
      [t('sum.clean'), clean, 'ok'],
      [t('sum.verified'), verified, 'ok'],
      [t('sum.ghosty'), ghosty, ghosty ? 'bad' : ''],
      [t('sum.pct'), fmtPct(ev ? ghost / ev * 100 : 0) + ' (' + ghost + '/' + ev + ')', ghost ? 'bad' : ''],
      [t('sum.totalReg'), totalReg, ''],
      [t('sum.window'), t('sum.windowVal', { n: profile.settings.windowSize }), '']
    ];
    $('summary').innerHTML = stats.map(function (s) {
      return '<div class="stat ' + s[2] + '"><div class="v">' + s[1] + '</div><div class="l">' + esc(s[0]) + '</div></div>';
    }).join('');
  }

  // ---------------- Key details ----------------

  // The selection follows the last pressed key (or the key you click).
  function selectKey(code) {
    var prev = selectedCode;
    selectedCode = code;
    if (prev && prev !== code) renderKey(prev);
    renderKey(code);
    renderDetails();
  }

  function histLegend() {
    return '<div class="hist-legend small">' +
      '<span><i></i>' + t('hist.ok') + '</span><span><i class="c"></i>' + t('hist.c') + '</span>' +
      '<span><i class="p"></i>' + t('hist.p') + '</span><span><i class="m"></i>' + t('hist.m') + '</span>' +
      '<span><i class="empty"></i>' + t('hist.empty') + '</span></div>';
  }

  function renderDetails() {
    var box = $('details');
    if (!selectedCode) {
      box.innerHTML = '<h2>' + t('det.title') + '</h2><p class="muted">' + t('det.empty') + '</p>';
      return;
    }
    var code = selectedCode, ks = profile.keys[code] || E.emptyKeyStats();
    var N = profile.settings.windowSize, st = E.windowStats(ks, N);
    var missed = ks.missed || 0, totGhost = ks.chatter + ks.phantom + missed;
    var rh = detector.rhythmInfo(code);
    var need = Math.max(2, profile.settings.missedMinPresses);
    var rhText = !profile.settings.missedEnabled ? t('rh.disabled')
      : rh.established ? t('rh.established', { ms: Math.round(rh.periodMs), n: rh.presses })
      : rh.presses ? t('rh.forming', { n: Math.min(rh.presses, need), need: need })
      : t('rh.none');
    var dots = '';
    for (var i = 0; i < N; i++) {
      var ch = st.hist[i];
      dots += '<i class="' + (ch === undefined ? 'empty' : ch === 'o' ? '' : ch) + '"></i>';
    }
    var name = esc(labels[code] || code);
    box.innerHTML =
      '<div class="det-head"><h2>' + t('det.title') + '</h2><span class="det-code">' + name +
      ' <span class="muted small">' + esc(code) + '</span></span></div>' +
      '<table class="det-table"><tr><th></th><th>' + t('det.window', { n: N }) + '</th><th>' + t('det.total') + '</th></tr>' +
      row(t('det.presses'), st.presses, ks.reg - ks.chatter - ks.phantom + missed) +
      row(t('det.reg'), st.reg, ks.reg) +
      row(t('det.chatter'), st.chatter, ks.chatter) +
      row(t('det.phantom'), st.phantom, ks.phantom) +
      row(t('det.missed'), st.missed, missed) +
      row(t('det.pct'), fmtPct(st.pct), fmtPct(ks.reg + missed ? totGhost / (ks.reg + missed) * 100 : 0)) +
      '</table>' +
      '<div class="small rhythm">' + t('det.rhythm') + ' ' + rhText + '</div>' +
      '<div class="small muted">' + t('det.histNote') + '</div>' +
      histLegend() +
      '<div class="hist">' + dots + '</div>' +
      '<button id="btnResetKey" class="warn">' + t('btn.resetKey', { key: name }) + '</button>';
    $('btnResetKey').onclick = function () {
      delete profile.keys[code];
      S.save(db);
      renderKey(code); renderSummary(); renderDetails();
      addLog({ type: 'info', msg: 'info.keyReset', params: { code: code } });
    };
    function row(l, a, b) { return '<tr><td>' + l + '</td><td>' + a + '</td><td>' + b + '</td></tr>'; }
  }

  // ---------------- Event capture ----------------

  function isTextTarget(el) {
    return el && (el.tagName === 'INPUT' && el.type !== 'checkbox' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
  }

  function onKeyDown(e) {
    if (!capturing || isTextTarget(e.target)) return;
    e.preventDefault();
    handleDown(e.code || ('key:' + e.key), e.timeStamp, e.repeat, e.key);
  }

  function handleDown(code, ts, repeat, key) {
    var r = detector.keyDown(code, ts, repeat);
    if (r.verdict === 'repeat') return;
    var el = ensureKeyEl(code);
    el.classList.add('down');
    var ks = profile.keys[code] || (profile.keys[code] = E.emptyKeyStats());
    if (r.missed) {
      for (var i = 0; i < r.missed; i++) E.recordVerdict(ks, 'missed');
      addLog({ type: 'missed', code: code, key: key, info: r.missedInfo });
    }
    E.recordVerdict(ks, r.verdict);
    if (r.verdict !== 'ok' || r.missed) {
      el.classList.remove('flash-bad'); void el.offsetWidth; el.classList.add('flash-bad');
    }
    selectKey(code); renderSummary();
    S.save(db);
    addLog({ type: 'down', code: code, key: key, verdict: r.verdict, reason: r.reason,
             dtSame: r.dtSame, dtUp: r.dtUp, dtAny: r.dtAny });
  }

  function onKeyUp(e) {
    if (!capturing || isTextTarget(e.target)) return;
    e.preventDefault();
    var code = e.code || ('key:' + e.key);
    // On Windows, PrintScreen only sends keyup: treat it as a complete press.
    if (code === 'PrintScreen' && detector.isDown[code] == null) handleDown(code, e.timeStamp, false, e.key);
    var r = detector.keyUp(code, e.timeStamp);
    if (keyEls[code]) keyEls[code].classList.remove('down');
    addLog({ type: 'up', code: code, key: e.key, holdMs: r.holdMs });
  }

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', function () {
    if (!capturing) return;
    detector.blur();
    Object.keys(keyEls).forEach(function (c) { keyEls[c].classList.remove('down'); });
    addLog({ type: 'info', msg: 'info.blur' });
  });

  // Buttons must not keep focus (Space/Enter would activate them).
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) setTimeout(function () { b.blur(); }, 0);
  });

  function setCapturing(on) {
    capturing = on;
    $('status').className = 'pill ' + (on ? 'on' : 'off');
    $('status').textContent = t(on ? 'status.on' : 'status.off');
    $('btnPause').textContent = t(on ? 'btn.pause' : 'btn.resume');
  }
  $('btnPause').onclick = function () {
    setCapturing(!capturing);
    if (capturing) detector.blur();
  };

  // ---------------- Log ----------------

  function addLog(entry) {
    entry.wall = new Date();
    logEntries.push(entry);
    if (logEntries.length > LOG_CAP) {
      logEntries.splice(0, logEntries.length - LOG_CAP);
      renderLog();
      return;
    }
    if (passesFilter(entry)) {
      var body = $('logBody');
      body.insertBefore(logRow(entry), body.firstChild);
      while (body.children.length > 600) body.lastChild.remove();
    }
    updateLogCount();
  }

  function passesFilter(en) {
    if (en.type === 'info' || en.type === 'missed') return true;
    if ($('logOnlySusp').checked) return en.type === 'down' && en.verdict !== 'ok';
    if (en.type === 'up') return $('logShowUp').checked;
    return true;
  }

  function reasonText(reason) {
    if (!reason) return '';
    var p = Object.assign({}, reason.params);
    if (typeof p.dt === 'number') p.dt = E.fmtMs(p.dt);
    return t('r.' + reason.key, p);
  }

  function missedText(m) {
    return t(m.missed > 1 ? 'r.missedN' : 'r.missed1',
      { gap: E.fmtMs(m.gapMs), k: m.k, p: E.fmtMs(m.periodMs), n: m.missed });
  }

  function logRow(en) {
    var tr = document.createElement('tr');
    var time = pad(en.wall.getHours()) + ':' + pad(en.wall.getMinutes()) + ':' + pad(en.wall.getSeconds()) +
      '.' + String(en.wall.getMilliseconds()).padStart(3, '0');
    if (en.type === 'info') {
      tr.className = 'info';
      tr.innerHTML = '<td>' + time + '</td><td>ℹ</td><td colspan="7">' + esc(t(en.msg, en.params)) + '</td>';
      return tr;
    }
    var s = profile.settings;
    if (en.type === 'missed') {
      tr.className = 'missed';
      tr.innerHTML = '<td>' + time + '</td><td>∅</td><td>' + esc(en.code) + '</td><td>' + esc(keyName(en.key)) +
        '</td><td></td><td></td><td></td><td></td><td><span class="v-missed">' + esc(t('v.missed', { n: en.info.missed })) +
        '</span> <span class="muted">' + esc(missedText(en.info)) + '</span></td>';
      return tr;
    }
    if (en.type === 'up') {
      tr.className = 'up';
      tr.innerHTML = '<td>' + time + '</td><td>↑</td><td>' + esc(en.code) + '</td><td>' + esc(keyName(en.key)) +
        '</td><td></td><td></td><td></td><td class="num">' + ms(en.holdMs) + '</td><td></td>';
      return tr;
    }
    tr.className = en.verdict;
    var verdict = en.verdict === 'ok' ? '<span class="v-ok">OK</span>'
      : '<span class="v-' + en.verdict + '">' + en.verdict.toUpperCase() + '</span> <span class="muted">' + esc(reasonText(en.reason)) + '</span>';
    tr.innerHTML = '<td>' + time + '</td><td>↓</td><td>' + esc(en.code) + '</td><td>' + esc(keyName(en.key)) + '</td>' +
      '<td class="num' + (en.dtSame != null && en.dtSame < s.chatterMs ? ' hot' : '') + '">' + ms(en.dtSame) + '</td>' +
      '<td class="num' + (en.dtUp != null && en.dtUp < s.releaseGapMs ? ' hot' : '') + '">' + ms(en.dtUp) + '</td>' +
      '<td class="num' + (en.verdict === 'phantom' ? ' hot' : '') + '">' + ms(en.dtAny) + '</td>' +
      '<td></td><td>' + verdict + '</td>';
    return tr;
  }

  function renderLog() {
    var body = $('logBody'), frag = document.createDocumentFragment();
    var shown = 0;
    for (var i = logEntries.length - 1; i >= 0 && shown < 600; i--) {
      if (passesFilter(logEntries[i])) { frag.appendChild(logRow(logEntries[i])); shown++; }
    }
    body.innerHTML = '';
    body.appendChild(frag);
    updateLogCount();
  }

  function updateLogCount() {
    var susp = 0, downs = 0, missed = 0;
    logEntries.forEach(function (e) {
      if (e.type === 'down') { downs++; if (e.verdict !== 'ok') susp++; }
      else if (e.type === 'missed') missed += e.info.missed;
    });
    $('logCount').textContent = t('log.count', { downs: downs, susp: susp, missed: missed });
  }

  $('logOnlySusp').onchange = renderLog;
  $('logShowUp').onchange = renderLog;
  $('btnClearLog').onclick = function () { logEntries = []; renderLog(); };

  // ---------------- Profiles ----------------

  function renderProfiles() {
    var sel = $('profileSelect');
    sel.innerHTML = '';
    Object.keys(db.profiles).map(function (id) { return db.profiles[id]; })
      .sort(function (a, b) { return a.created < b.created ? -1 : 1; })
      .forEach(function (p) {
        var o = document.createElement('option');
        o.value = p.id; o.textContent = p.name;
        if (p.id === db.activeId) o.selected = true;
        sel.appendChild(o);
      });
  }

  function activate(id) {
    db.activeId = id;
    profile = db.profiles[id];
    detector = new E.Detector(profile.settings);
    selectedCode = null;
    S.save(db, true);
    renderProfiles();
    loadSettingsForm();
    buildKeyboard();
    addLog({ type: 'info', msg: 'info.profileActive', params: { name: profile.name } });
  }

  $('profileSelect').onchange = function (e) { e.target.blur(); activate(e.target.value); };

  $('btnNew').onclick = function () {
    var name = prompt(t('prompt.newName'), t('prompt.newDefault', { n: Object.keys(db.profiles).length + 1 }));
    if (!name) return;
    var p = S.newProfile(name.trim());
    p.settings = Object.assign({}, profile.settings); // inherit the current settings
    db.profiles[p.id] = p;
    activate(p.id);
  };

  $('btnRename').onclick = function () {
    var name = prompt(t('prompt.rename'), profile.name);
    if (!name) return;
    profile.name = name.trim();
    S.save(db, true);
    renderProfiles();
  };

  $('btnReset').onclick = function () {
    if (!confirm(t('confirm.reset', { name: profile.name }))) return;
    profile.keys = {};
    detector.reset();
    S.save(db, true);
    buildKeyboard();
    addLog({ type: 'info', msg: 'info.profileReset', params: { name: profile.name } });
  };

  $('btnDelete').onclick = function () {
    if (!confirm(t('confirm.delete', { name: profile.name }))) return;
    delete db.profiles[profile.id];
    var ids = Object.keys(db.profiles);
    if (!ids.length) { var p = S.newProfile(); db.profiles[p.id] = p; ids = [p.id]; }
    activate(ids[0]);
  };

  $('btnExport').onclick = function () {
    var blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'keyboard-verify-' + profile.name.replace(/[^\w\-]+/g, '_') + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };

  $('btnImport').onclick = function () { $('importFile').click(); };
  $('importFile').onchange = function (e) {
    var f = e.target.files[0];
    if (!f) return;
    f.text().then(function (txt) {
      var p = S.importProfile(db, JSON.parse(txt));
      activate(p.id);
    }).catch(function (err) { alert(t('alert.import', { msg: err.message })); });
    e.target.value = '';
  };

  // ---------------- Settings ----------------

  var settingFields = {
    setWindow: ['windowSize', 'int'],
    setChatter: ['chatterMs', 'num'],
    setRelease: ['releaseGapMs', 'num'],
    setPhantomOn: ['phantomEnabled', 'bool'],
    setPhantom: ['phantomMs', 'num'],
    setMissedOn: ['missedEnabled', 'bool'],
    setMissedMin: ['missedMinPresses', 'int'],
    setMissedTol: ['missedTolPct', 'num'],
    setMissedGap: ['missedMaxGapMs', 'num'],
    setRedAt: ['redAtPct', 'num'],
    setLayout: ['layout', 'str']
  };

  function loadSettingsForm() {
    Object.keys(settingFields).forEach(function (id) {
      var f = settingFields[id], el = $(id), v = profile.settings[f[0]];
      if (f[1] === 'bool') el.checked = !!v; else el.value = v;
    });
  }

  Object.keys(settingFields).forEach(function (id) {
    var f = settingFields[id], el = $(id);
    el.addEventListener('change', function () {
      var v;
      if (f[1] === 'bool') v = el.checked;
      else if (f[1] === 'str') v = el.value;
      else {
        v = f[1] === 'int' ? parseInt(el.value, 10) : parseFloat(el.value);
        var min = parseFloat(el.min), max = parseFloat(el.max);
        if (!isFinite(v)) { el.value = profile.settings[f[0]]; return; }
        v = Math.max(min, Math.min(max, v));
        el.value = v;
      }
      profile.settings[f[0]] = v;
      detector.setSettings(profile.settings);
      S.save(db, true);
      if (f[0] === 'layout') buildKeyboard(); else renderAll();
      if (el.tagName === 'SELECT') el.blur();
    });
    if (el.tagName === 'INPUT' && el.type === 'number') {
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter') el.blur(); });
    }
  });

  $('btnDefaults').onclick = function () {
    if (!confirm(t('confirm.defaults', { name: profile.name }))) return;
    var layoutChanged = profile.settings.layout !== S.defaultSettings().layout;
    profile.settings = S.defaultSettings();
    detector.setSettings(profile.settings);
    S.save(db, true);
    loadSettingsForm();
    if (layoutChanged) buildKeyboard(); else renderAll();
    addLog({ type: 'info', msg: 'info.defaults', params: { name: profile.name } });
  };

  // ---------------- Language ----------------

  (function initLang() {
    var sel = $('langSelect');
    I18n.languages.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l.code; o.textContent = l.name;
      sel.appendChild(o);
    });
    sel.value = I18n.getLang();
    sel.onchange = function () { I18n.setLang(sel.value); sel.blur(); };
    I18n.onChange(function () {
      setCapturing(capturing);
      renderAll();
      renderLog();
    });
  })();

  // ---------------- Utilities ----------------

  function fmtPct(p) { return (p === 0 ? '0' : p < 10 ? p.toFixed(1) : Math.round(p)) + '%'; }
  function ms(v) { return v == null ? '' : v < 10 ? v.toFixed(2) : v < 1000 ? v.toFixed(1) : Math.round(v); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function keyName(k) { return k === ' ' ? '␣' : k || ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // ---------------- Start ----------------
  I18n.apply();
  setCapturing(true);
  renderProfiles();
  loadSettingsForm();
  buildKeyboard();
  updateLogCount();
  window.addEventListener('beforeunload', function () { S.save(db, true); });

  // Exposed for debugging from the console.
  window.KV = { get profile() { return profile; }, detector: function () { return detector; } };
})();
