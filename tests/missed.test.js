// Scenarios for missed-press (rhythm) detection. Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/engine.js');

// Presses the key at the given times; returns the list of keydown results.
function run(times, settings, code = 'KeyA') {
  const d = new E.Detector(settings);
  return times.map((t) => { const r = d.keyDown(code, t, false); d.keyUp(code, t + 60); return r; });
}
const missedAt = (res) => res.map((r, i) => (r.missed ? `${i}:${r.missed}` : null)).filter(Boolean);
// Builds timestamps starting at 0 with the given intervals.
const at = (intervals) => intervals.reduce((acc, d) => (acc.push(acc[acc.length - 1] + d), acc), [0]);

test('S1: 5 presses every 400 ms, then an 800 ms pause → 1 missed press', () => {
  const res = run(at([400, 400, 400, 400, 800, 400, 400]));
  assert.deepEqual(missedAt(res), ['5:1']);
  assert.equal(res[5].missedInfo.k, 2);
  assert.equal(res[5].missedInfo.periodMs, 400);
});

test('S2: only 4 presses (rhythm not established), then a double pause → nothing', () => {
  assert.deepEqual(missedAt(run(at([400, 400, 400, 800, 400]))), []);
});

test('S3: a much longer pause (the user stopped) → nothing, the rhythm resets', () => {
  // 400 ms rhythm, then 1600 ms: the extra pause of 1200 ms is > 1000 ms
  const res = run(at([400, 400, 400, 400, 1600, 400, 800]));
  assert.deepEqual(missedAt(res), []); // after the reset there are too few presses for a new rhythm
});

test('S4: ambiguous interval (1.5× the rhythm) → nothing, rhythm broken', () => {
  assert.deepEqual(missedAt(run(at([400, 400, 400, 400, 600, 800]))), []);
});

test('S5: human jitter of ±10% gives no false alarms', () => {
  const iv = [400, 430, 370, 410, 390, 440, 365, 420, 380, 415, 395, 435, 372];
  assert.deepEqual(missedAt(run(at(iv))), []);
});

test('S6: 800 ms rhythm, 1600 ms gap → detected (extra pause 800 ≤ 1000)', () => {
  assert.deepEqual(missedAt(run(at([800, 800, 800, 800, 1600]))), ['5:1']);
});

test('S7: 1200 ms rhythm, 2400 ms gap → treated as a stop (1200 > 1000); detected with a higher limit', () => {
  const iv = at([1200, 1200, 1200, 1200, 2400]);
  assert.deepEqual(missedAt(run(iv)), []);
  assert.deepEqual(missedAt(run(iv, { missedMaxGapMs: 1500 })), ['5:1']);
});

test('S8: the rhythm continues after a gap; several gaps are each detected', () => {
  const res = run(at([300, 300, 300, 300, 600, 300, 300, 600, 300, 900]));
  assert.deepEqual(missedAt(res), ['5:1', '8:1', '10:2']);
});

test('S9: a slowly accelerating tempo is followed (the median adapts)', () => {
  const iv = [500, 490, 480, 470, 460, 450, 440, 430, 420, 410, 400, 800, 400];
  assert.deepEqual(missedAt(run(at(iv))), ['12:1']);
});

test('S10: chatter in the middle of the rhythm neither breaks it nor counts as missed', () => {
  const d = new E.Detector();
  const out = [];
  const press = (t) => { const r = d.keyDown('KeyA', t, false); d.keyUp('KeyA', t + 60); out.push(r); };
  [0, 400, 800, 1200, 1600].forEach(press);
  out.push(d.keyDown('KeyA', 1665, false)); d.keyUp('KeyA', 1670); // bounce (chatter)
  [2000, 2400, 3200].forEach(press);
  assert.equal(out[5].verdict, 'chatter');
  assert.deepEqual(missedAt(out), ['8:1']);
});

test('S11: different keys have independent rhythms', () => {
  const d = new E.Detector();
  const res = [];
  // A and B alternating, each every 800 ms, offset by 400 ms
  for (let i = 0; i < 6; i++) {
    res.push(['A', d.keyDown('KeyA', i * 800, false)]); d.keyUp('KeyA', i * 800 + 60);
    if (i !== 5) { res.push(['B', d.keyDown('KeyB', i * 800 + 400, false)]); d.keyUp('KeyB', i * 800 + 460); }
  }
  // B is missing at 4400; the next B comes at 5200
  res.push(['B', d.keyDown('KeyB', 5200, false)]);
  const flagged = res.filter(([, r]) => r.missed).map(([k]) => k);
  assert.deepEqual(flagged, ['B']);
});

test('S12: mode disabled → nothing', () => {
  assert.deepEqual(missedAt(run(at([400, 400, 400, 400, 800]), { missedEnabled: false })), []);
});

test('S13: losing window focus resets the rhythm', () => {
  const d = new E.Detector();
  [0, 400, 800, 1200, 1600].forEach((t) => { d.keyDown('KeyA', t, false); d.keyUp('KeyA', t + 60); });
  d.blur();
  assert.equal(d.keyDown('KeyA', 2400, false).missed, undefined);
});

test('statistics: a missed press counts as a real press without a registration', () => {
  const ks = E.emptyKeyStats();
  ['ok', 'ok', 'ok', 'missed', 'ok'].forEach((v) => E.recordVerdict(ks, v));
  const w = E.windowStats(ks, 30);
  assert.equal(w.presses, 5);
  assert.equal(w.reg, 4);
  assert.equal(w.missed, 1);
  assert.equal(w.ghost, 1);
  assert.equal(w.pct, 20);
  assert.equal(ks.reg, 4);
  assert.equal(ks.missed, 1);
});
