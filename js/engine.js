/*
 * Detection engine for keyboard ghosting / chatter / missed presses.
 *
 * Working assumption: the user presses keys SLOWLY (roughly every 0.5–1.5 s),
 * so any registration arriving much faster than a human can type is suspect.
 * Three kinds of problems are detected:
 *
 *  1. CHATTER (double registration / "bounce") – the same key produces a new
 *     keydown too soon:
 *       a) keydown→keydown on the same key < chatterMs    (bounce on press)
 *       b) keyup→keydown on the same key   < releaseGapMs (bounce on release)
 *       c) a new non-repeat keydown while the key is still down (missing keyup)
 *
 *  2. PHANTOM – a DIFFERENT key produces a keydown less than phantomMs after
 *     the previous keydown. When keys are pressed one at a time, two different
 *     keys within a few ms are not plausible. The second key is flagged.
 *     The AltGr pair (ControlLeft + AltRight) is exempt.
 *
 *  3. MISSED PRESS – the user presses the same key rhythmically. After at
 *     least `missedMinPresses` clean presses with similar intervals (all within
 *     ±missedTolPct% of their median) the rhythm is "established", with period
 *     P = median of the recent intervals. If the next interval d is ≈ k·P
 *     (k = 2..4, within ±tol·P), k−1 presses were not registered. If the extra
 *     pause (d − P) exceeds `missedMaxGapMs`, we assume the user stopped: the
 *     rhythm resets with no verdict. Any other interval that does not fit the
 *     rhythm (e.g. 1.5·P) also resets it. Chatter/phantom presses are ignored.
 *
 * System auto-repeat (event.repeat === true) is ignored entirely.
 *
 * Verdict reasons are returned as a key + parameters (not text), so the UI can
 * render them in any language.
 *
 * This file has no DOM dependency; it is also used by the Node tests.
 */
(function (root) {
  'use strict';

  var DEFAULT_SETTINGS = {
    windowSize: 30,      // how many recent events feed the statistics
    chatterMs: 70,       // keydown→keydown threshold, same key
    releaseGapMs: 30,    // keyup→keydown threshold, same key
    phantomEnabled: true,
    phantomMs: 15,       // keydown→keydown threshold between different keys
    missedEnabled: true,
    missedMinPresses: 5, // rhythmic presses needed to establish a rhythm
    missedTolPct: 20,    // rhythm tolerance (± % of the period)
    missedMaxGapMs: 1000,// extra pause over the rhythm after which we assume the user stopped
    redAtPct: 20,        // percentage at which the key color becomes fully red
    layout: 'ansi'
  };

  // Code pairs legitimately emitted together (AltGr on Windows = Ctrl + AltRight).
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
    this.lastDown = {};   // code -> timestamp of the last (non-repeat) keydown
    this.lastUp = {};     // code -> timestamp of the last keyup
    this.isDown = {};     // code -> keydown timestamp while the key is held
    this.prevAny = null;  // {code, t} of the last keydown (any key)
    this.rhythm = {};     // code -> { last, intervals[] } for missed-press detection
  };

  var RHYTHM_KEEP = 8;    // how many intervals feed the median

  function median(a) {
    var s = a.slice().sort(function (x, y) { return x - y; });
    var m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function consistent(intervals, tol) {
    var med = median(intervals);
    for (var i = 0; i < intervals.length; i++) {
      if (Math.abs(intervals[i] - med) > tol * med) return false;
    }
    return true;
  }

  /**
   * Updates the key's rhythm with a clean press at time t.
   * @returns {object|null} { missed, periodMs, gapMs, k } when missed presses are detected
   */
  Detector.prototype.trackRhythm = function (code, t) {
    var s = this.settings;
    var r = this.rhythm[code] || (this.rhythm[code] = { last: null, intervals: [] });
    var tol = s.missedTolPct / 100;
    var need = Math.max(2, s.missedMinPresses) - 1; // intervals needed
    var out = null;

    if (r.last != null) {
      var d = t - r.last;
      var established = r.intervals.length >= need && consistent(r.intervals, tol);
      if (established) {
        var P = median(r.intervals);
        var k = Math.round(d / P);
        if (Math.abs(d - P) <= tol * P) {
          r.intervals.push(d);                         // on rhythm
        } else if (k >= 2 && k <= 4 && Math.abs(d - k * P) <= tol * P && d - P <= s.missedMaxGapMs) {
          out = { missed: k - 1, periodMs: P, gapMs: d, k: k };
          r.intervals.push(d / k);                     // rhythm continues
        } else {
          r.intervals = [d];                           // stopped / rhythm broken
        }
      } else {
        r.intervals.push(d);
        // keep only the consistent tail (the rhythm candidate)
        while (r.intervals.length > 1 && !consistent(r.intervals, tol)) r.intervals.shift();
      }
      if (r.intervals.length > RHYTHM_KEEP) r.intervals = r.intervals.slice(-RHYTHM_KEEP);
    }
    r.last = t;
    return out;
  };

  /** Rhythm state of a key (for the UI). */
  Detector.prototype.rhythmInfo = function (code) {
    var r = this.rhythm[code];
    if (!r || !r.intervals.length) return { established: false, presses: r && r.last != null ? 1 : 0 };
    var need = Math.max(2, this.settings.missedMinPresses) - 1;
    var est = r.intervals.length >= need && consistent(r.intervals, this.settings.missedTolPct / 100);
    return { established: est, periodMs: median(r.intervals), presses: r.intervals.length + 1, need: need + 1 };
  };

  /**
   * Processes a keydown.
   * @returns {object} { verdict: 'ok'|'chatter'|'phantom'|'repeat', reason: {key, params}|null,
   *                     dtSame, dtUp, dtAny, prevCode, missed?, missedInfo? }
   */
  Detector.prototype.keyDown = function (code, t, repeat) {
    var s = this.settings;
    if (repeat) return { verdict: 'repeat', reason: null };

    var res = {
      verdict: 'ok',
      reason: null,
      dtSame: this.lastDown[code] != null ? t - this.lastDown[code] : null,
      dtUp: this.lastUp[code] != null ? t - this.lastUp[code] : null,
      dtAny: this.prevAny ? t - this.prevAny.t : null,
      prevCode: this.prevAny ? this.prevAny.code : null
    };

    if (this.isDown[code] != null) {
      res.verdict = 'chatter';
      res.reason = { key: 'noKeyup', params: {} };
    } else if (res.dtSame != null && res.dtSame < s.chatterMs) {
      res.verdict = 'chatter';
      res.reason = { key: 'chatterDown', params: { dt: res.dtSame, thr: s.chatterMs } };
    } else if (res.dtUp != null && res.dtUp < s.releaseGapMs) {
      res.verdict = 'chatter';
      res.reason = { key: 'chatterUp', params: { dt: res.dtUp, thr: s.releaseGapMs } };
    } else if (s.phantomEnabled && res.dtAny != null && res.prevCode !== code &&
               res.dtAny < s.phantomMs && !isLegitPair(code, res.prevCode)) {
      res.verdict = 'phantom';
      res.reason = { key: 'phantom', params: { dt: res.dtAny, prev: res.prevCode, thr: s.phantomMs } };
    }

    if (res.verdict === 'ok' && s.missedEnabled) {
      var m = this.trackRhythm(code, t);
      if (m) {
        res.missed = m.missed;
        res.missedInfo = m;
      }
    }

    this.lastDown[code] = t;
    this.isDown[code] = t;
    this.prevAny = { code: code, t: t };
    return res;
  };

  /**
   * Processes a keyup.
   * @returns {object} { holdMs, orphan } – orphan = keyup without a known keydown
   */
  Detector.prototype.keyUp = function (code, t) {
    var down = this.isDown[code];
    delete this.isDown[code];
    this.lastUp[code] = t;
    return { holdMs: down != null ? t - down : null, orphan: down == null };
  };

  /** Keyups are lost when the window loses focus: forget what was held, reset rhythms. */
  Detector.prototype.blur = function () {
    this.isDown = {};
    this.rhythm = {};
  };

  /** Formats milliseconds with precision that depends on magnitude. */
  function fmtMs(ms) {
    return ms < 10 ? ms.toFixed(2) : ms < 100 ? ms.toFixed(1) : Math.round(ms).toString();
  }

  // ---------- Per-key statistics ----------

  var HIST_CAP = 500; // max events kept per key (so the window can be enlarged later)

  function emptyKeyStats() {
    // hist: string of events 'o' (ok) / 'c' (chatter) / 'p' (phantom) / 'm' (missed press)
    return { reg: 0, chatter: 0, phantom: 0, missed: 0, hist: '' };
  }

  function recordVerdict(ks, verdict) {
    var ch = verdict === 'chatter' ? 'c' : verdict === 'phantom' ? 'p' : verdict === 'missed' ? 'm' : 'o';
    if (ch === 'm') ks.missed = (ks.missed || 0) + 1; // a press with no registration
    else ks.reg++;
    if (ch === 'c') ks.chatter++;
    if (ch === 'p') ks.phantom++;
    ks.hist += ch;
    if (ks.hist.length > HIST_CAP) ks.hist = ks.hist.slice(-HIST_CAP);
    return ks;
  }

  /** Statistics over the last `windowSize` events. */
  function windowStats(ks, windowSize) {
    var h = ks ? ks.hist.slice(-windowSize) : '';
    var ok = 0, chatter = 0, phantom = 0, missed = 0;
    for (var i = 0; i < h.length; i++) {
      if (h[i] === 'c') chatter++;
      else if (h[i] === 'p') phantom++;
      else if (h[i] === 'm') missed++;
      else ok++;
    }
    var ghost = chatter + phantom + missed;
    return {
      events: h.length,           // events in the window (registrations + missed presses)
      reg: ok + chatter + phantom,// registrations in the window
      presses: ok + missed,       // estimated real presses
      ghost: ghost,               // problems (chatter + phantom + missed)
      chatter: chatter,
      phantom: phantom,
      missed: missed,
      pct: h.length ? (ghost / h.length) * 100 : 0,
      full: h.length >= windowSize,
      hist: h
    };
  }

  /** Green → yellow → red (hue 120 → 60 → 0) depending on the percentage. */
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
    fmtMs: fmtMs,
    HIST_CAP: HIST_CAP
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GhostEngine = api;
})(this);
