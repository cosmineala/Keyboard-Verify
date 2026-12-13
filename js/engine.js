/*
 * Motor de detecție pentru ghosting / chatter.
 *
 * Ipoteza de lucru: utilizatorul apasă tastele RAR (o dată la ~0.5–1.5 s),
 * deci orice înregistrare care vine mult mai repede decât poate un om
 * este suspectă. Detectăm două tipuri:
 *
 *  1. CHATTER (dublă înregistrare / "bounce") – aceeași tastă produce un nou
 *     keydown prea repede:
 *       a) Δ keydown→keydown pe aceeași tastă < chatterMs   (bounce la apăsare)
 *       b) Δ keyup→keydown pe aceeași tastă   < releaseGapMs (bounce la eliberare)
 *       c) keydown nou (fără repeat) cât tasta e încă "jos" (keyup lipsă)
 *
 *  2. PHANTOM (tastă fantomă) – o ALTĂ tastă produce keydown la mai puțin de
 *     phantomMs după keydown-ul precedent. Când apeși câte o tastă pe rând,
 *     două taste diferite în câteva ms nu sunt plauzibile. Marcăm tasta care
 *     a venit a doua. Perechea AltGr (ControlLeft + AltRight) e exceptată.
 *
 * Auto-repeat-ul sistemului (event.repeat === true) este ignorat complet.
 *
 * Fișierul nu depinde de DOM; e folosit și de testele Node (tests/engine.test.js).
 */
(function (root) {
  'use strict';

  var DEFAULT_SETTINGS = {
    windowSize: 30,      // câte înregistrări recente intră în statistică
    chatterMs: 70,       // prag keydown→keydown aceeași tastă
    releaseGapMs: 30,    // prag keyup→keydown aceeași tastă
    phantomEnabled: true,
    phantomMs: 15,       // prag keydown→keydown între taste diferite
    redAtPct: 20,        // procentul la care culoarea ajunge la roșu complet
    layout: 'ansi'
  };

  // Perechi de coduri emise simultan legitim (AltGr pe Windows = Ctrl + AltRight).
  var SIMULTANEOUS_PAIRS = [['ControlLeft', 'AltRight']];

  function isLegitPair(a, b) {
    for (var i = 0; i < SIMULTANEOUS_PAIRS.length; i++) {
      var p = SIMULTANEOUS_PAIRS[i];
      if ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)) return true;
    }
    return false;
  }

  function Detector(settings) {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, settings || {});
    this.reset();
  }

  Detector.prototype.setSettings = function (s) {
    this.settings = Object.assign({}, this.settings, s);
  };

  Detector.prototype.reset = function () {
    this.lastDown = {};   // code -> timestamp ultimul keydown (non-repeat)
    this.lastUp = {};     // code -> timestamp ultimul keyup
    this.isDown = {};     // code -> timestamp keydown curent (cât e apăsată)
    this.prevAny = null;  // {code, t} ultimul keydown (orice tastă)
  };

  /**
   * Procesează un keydown.
   * @returns {object} { verdict: 'ok'|'chatter'|'phantom'|'repeat', reason, dtSame, dtUp, dtAny, prevCode }
   */
  Detector.prototype.keyDown = function (code, t, repeat) {
    var s = this.settings;
    if (repeat) return { verdict: 'repeat', reason: 'auto-repeat sistem' };

    var res = {
      verdict: 'ok',
      reason: '',
      dtSame: this.lastDown[code] != null ? t - this.lastDown[code] : null,
      dtUp: this.lastUp[code] != null ? t - this.lastUp[code] : null,
      dtAny: this.prevAny ? t - this.prevAny.t : null,
      prevCode: this.prevAny ? this.prevAny.code : null
    };

    if (this.isDown[code] != null) {
      res.verdict = 'chatter';
      res.reason = 'keydown nou fără keyup (tasta era încă apăsată)';
    } else if (res.dtSame != null && res.dtSame < s.chatterMs) {
      res.verdict = 'chatter';
      res.reason = 'Δ apăsare→apăsare ' + fmt(res.dtSame) + ' ms < ' + s.chatterMs + ' ms';
    } else if (res.dtUp != null && res.dtUp < s.releaseGapMs) {
      res.verdict = 'chatter';
      res.reason = 'Δ eliberare→apăsare ' + fmt(res.dtUp) + ' ms < ' + s.releaseGapMs + ' ms';
    } else if (s.phantomEnabled && res.dtAny != null && res.prevCode !== code &&
               res.dtAny < s.phantomMs && !isLegitPair(code, res.prevCode)) {
      res.verdict = 'phantom';
      res.reason = 'la ' + fmt(res.dtAny) + ' ms după ' + res.prevCode + ' (< ' + s.phantomMs + ' ms)';
    }

    this.lastDown[code] = t;
    this.isDown[code] = t;
    this.prevAny = { code: code, t: t };
    return res;
  };

  /**
   * Procesează un keyup.
   * @returns {object} { holdMs, orphan } – orphan = keyup fără keydown cunoscut
   */
  Detector.prototype.keyUp = function (code, t) {
    var down = this.isDown[code];
    delete this.isDown[code];
    this.lastUp[code] = t;
    return { holdMs: down != null ? t - down : null, orphan: down == null };
  };

  /** La pierderea focusului keyup-urile se pierd: uităm ce era "jos". */
  Detector.prototype.blur = function () {
    this.isDown = {};
  };

  function fmt(ms) {
    return ms < 10 ? ms.toFixed(2) : ms < 100 ? ms.toFixed(1) : Math.round(ms).toString();
  }

  // ---------- Statistică per tastă ----------

  var HIST_CAP = 500; // păstrăm maxim atâtea înregistrări per tastă (fereastra poate fi mărită ulterior)

  function emptyKeyStats() {
    return { reg: 0, chatter: 0, phantom: 0, hist: '' }; // hist: șir de 'o' (ok) / 'c' (chatter) / 'p' (phantom)
  }

  function recordVerdict(ks, verdict) {
    var ch = verdict === 'chatter' ? 'c' : verdict === 'phantom' ? 'p' : 'o';
    ks.reg++;
    if (ch === 'c') ks.chatter++;
    if (ch === 'p') ks.phantom++;
    ks.hist += ch;
    if (ks.hist.length > HIST_CAP) ks.hist = ks.hist.slice(-HIST_CAP);
    return ks;
  }

  /** Statistica pe ultimele `windowSize` înregistrări. */
  function windowStats(ks, windowSize) {
    var h = ks ? ks.hist.slice(-windowSize) : '';
    var chatter = 0, phantom = 0;
    for (var i = 0; i < h.length; i++) {
      if (h[i] === 'c') chatter++;
      else if (h[i] === 'p') phantom++;
    }
    var ghost = chatter + phantom;
    return {
      reg: h.length,              // înregistrări în fereastră
      presses: h.length - ghost,  // apăsări reale estimate
      ghost: ghost,
      chatter: chatter,
      phantom: phantom,
      pct: h.length ? (ghost / h.length) * 100 : 0,
      full: h.length >= windowSize,
      hist: h
    };
  }

  /** Culoare verde → galben → roșu (hue 120 → 60 → 0) în funcție de procent. */
  function ghostHue(pct, redAtPct) {
    var x = Math.max(0, Math.min(1, pct / (redAtPct || 20)));
    return Math.round(120 * (1 - x));
  }

  var api = {
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    Detector: Detector,
    emptyKeyStats: emptyKeyStats,
    recordVerdict: recordVerdict,
    windowStats: windowStats,
    ghostHue: ghostHue,
    HIST_CAP: HIST_CAP
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GhostEngine = api;
})(this);
