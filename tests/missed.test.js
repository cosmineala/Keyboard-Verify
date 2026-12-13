// Scenarii pentru detecția apăsărilor lipsă (ritm). Rulează cu: npm test
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/engine.js');

// Apasă tasta la momentele date; întoarce lista de rezultate keydown.
function run(times, settings, code = 'KeyA') {
  const d = new E.Detector(settings);
  return times.map((t) => { const r = d.keyDown(code, t, false); d.keyUp(code, t + 60); return r; });
}
const missedAt = (res) => res.map((r, i) => (r.missed ? `${i}:${r.missed}` : null)).filter(Boolean);
// Generează momente: pornind de la 0, cu intervalele date.
const at = (intervals) => intervals.reduce((acc, d) => (acc.push(acc[acc.length - 1] + d), acc), [0]);

test('S1: 5 apăsări la 400 ms, apoi pauză 800 ms → 1 apăsare lipsă', () => {
  const res = run(at([400, 400, 400, 400, 800, 400, 400]));
  assert.deepEqual(missedAt(res), ['5:1']);
  assert.match(res[5].missedReason, /2× ritmul/);
});

test('S2: doar 4 apăsări (ritm nestabilit) apoi pauză dublă → nimic', () => {
  assert.deepEqual(missedAt(run(at([400, 400, 400, 800, 400]))), []);
});

test('S3: pauză mult mai lungă (utilizatorul s-a oprit) → nimic, ritmul se resetează', () => {
  // 400 ms ritm, apoi 1600 ms: pauza suplimentară 1200 > 1000
  const res = run(at([400, 400, 400, 400, 1600, 400, 800]));
  assert.deepEqual(missedAt(res), []); // după reset sunt prea puține apăsări pentru un ritm nou
});

test('S4: interval ambiguu (1.5× ritm) → nimic, ritm rupt', () => {
  assert.deepEqual(missedAt(run(at([400, 400, 400, 400, 600, 800]))), []);
});

test('S5: jitter uman ±10% nu produce alarme false', () => {
  const iv = [400, 430, 370, 410, 390, 440, 365, 420, 380, 415, 395, 435, 372];
  assert.deepEqual(missedAt(run(at(iv))), []);
});

test('S6: ritm de 800 ms, gol de 1600 → detectat (pauza suplimentară 800 ≤ 1000)', () => {
  assert.deepEqual(missedAt(run(at([800, 800, 800, 800, 1600]))), ['5:1']);
});

test('S7: ritm de 1200 ms, gol de 2400 → considerat oprire (1200 > 1000); detectat dacă mărim limita', () => {
  const iv = at([1200, 1200, 1200, 1200, 2400]);
  assert.deepEqual(missedAt(run(iv)), []);
  assert.deepEqual(missedAt(run(iv, { missedMaxGapMs: 1500 })), ['5:1']);
});

test('S8: ritmul continuă după un gol; mai multe goluri sunt detectate fiecare', () => {
  const res = run(at([300, 300, 300, 300, 600, 300, 300, 600, 300, 900]));
  assert.deepEqual(missedAt(res), ['5:1', '8:1', '10:2']);
});

test('S9: tempo care accelerează lent este urmărit (mediana se adaptează)', () => {
  const iv = [500, 490, 480, 470, 460, 450, 440, 430, 420, 410, 400, 800, 400];
  assert.deepEqual(missedAt(run(at(iv))), ['12:1']);
});

test('S10: chatter în mijlocul ritmului nu rupe ritmul și nu e numărat ca lipsă', () => {
  const d = new E.Detector();
  const out = [];
  const press = (t) => { const r = d.keyDown('KeyA', t, false); d.keyUp('KeyA', t + 60); out.push(r); };
  [0, 400, 800, 1200, 1600].forEach(press);
  out.push(d.keyDown('KeyA', 1665, false)); d.keyUp('KeyA', 1670); // bounce (chatter)
  [2000, 2400, 3200].forEach(press);
  assert.equal(out[5].verdict, 'chatter');
  assert.deepEqual(missedAt(out), ['8:1']);
});

test('S11: taste diferite au ritmuri independente', () => {
  const d = new E.Detector();
  const res = [];
  // A și B alternativ, fiecare la 800 ms, decalate cu 400 ms
  for (let i = 0; i < 6; i++) {
    res.push(['A', d.keyDown('KeyA', i * 800, false)]); d.keyUp('KeyA', i * 800 + 60);
    if (i !== 5) { res.push(['B', d.keyDown('KeyB', i * 800 + 400, false)]); d.keyUp('KeyB', i * 800 + 460); }
  }
  // lipsește B la 4400; următorul B la 5200
  res.push(['B', d.keyDown('KeyB', 5200, false)]);
  const flagged = res.filter(([, r]) => r.missed).map(([k]) => k);
  assert.deepEqual(flagged, ['B']);
});

test('S12: modul dezactivat → nimic', () => {
  assert.deepEqual(missedAt(run(at([400, 400, 400, 400, 800]), { missedEnabled: false })), []);
});

test('S13: pierderea focusului resetează ritmul', () => {
  const d = new E.Detector();
  [0, 400, 800, 1200, 1600].forEach((t) => { d.keyDown('KeyA', t, false); d.keyUp('KeyA', t + 60); });
  d.blur();
  assert.equal(d.keyDown('KeyA', 2400, false).missed, undefined);
});

test('statistica: apăsarea lipsă contează ca apăsare reală fără înregistrare', () => {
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
