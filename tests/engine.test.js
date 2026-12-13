// Rulează cu: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/engine.js');

function press(d, code, t, hold = 80) {
  const r = d.keyDown(code, t, false);
  d.keyUp(code, t + hold);
  return r.verdict;
}

test('apăsări rare pe taste diferite sunt OK', () => {
  const d = new E.Detector();
  assert.equal(press(d, 'KeyA', 0), 'ok');
  assert.equal(press(d, 'KeyB', 700), 'ok');
  assert.equal(press(d, 'KeyA', 1500), 'ok');
});

test('bounce la apăsare: aceeași tastă de 2 ori în câteva ms = chatter', () => {
  const d = new E.Detector();
  assert.equal(d.keyDown('KeyA', 1000, false).verdict, 'ok');
  d.keyUp('KeyA', 1002);
  assert.equal(d.keyDown('KeyA', 1004, false).verdict, 'chatter');
});

test('bounce la eliberare: keyup→keydown foarte rapid după o apăsare lungă = chatter', () => {
  const d = new E.Detector();
  assert.equal(d.keyDown('KeyA', 0, false).verdict, 'ok');
  d.keyUp('KeyA', 300);
  const r = d.keyDown('KeyA', 305, false);
  assert.equal(r.verdict, 'chatter');
  assert.match(r.reason, /eliberare/);
});

test('keydown dublu fără keyup = chatter', () => {
  const d = new E.Detector();
  d.keyDown('KeyA', 0, false);
  assert.equal(d.keyDown('KeyA', 200, false).verdict, 'chatter');
});

test('auto-repeat este ignorat', () => {
  const d = new E.Detector();
  d.keyDown('KeyA', 0, false);
  assert.equal(d.keyDown('KeyA', 30, true).verdict, 'repeat');
  d.keyUp('KeyA', 600);
  assert.equal(d.keyDown('KeyA', 1500, false).verdict, 'ok');
});

test('tastă diferită la < phantomMs = phantom; peste prag = ok', () => {
  const d = new E.Detector({ phantomMs: 15 });
  d.keyDown('KeyA', 0, false);
  assert.equal(d.keyDown('KeyS', 4, false).verdict, 'phantom');
  const d2 = new E.Detector({ phantomMs: 15 });
  d2.keyDown('KeyA', 0, false);
  assert.equal(d2.keyDown('KeyS', 40, false).verdict, 'ok');
});

test('phantom dezactivat', () => {
  const d = new E.Detector({ phantomEnabled: false });
  d.keyDown('KeyA', 0, false);
  assert.equal(d.keyDown('KeyS', 2, false).verdict, 'ok');
});

test('AltGr (ControlLeft + AltRight simultan) nu e phantom', () => {
  const d = new E.Detector();
  d.keyDown('ControlLeft', 0, false);
  assert.equal(d.keyDown('AltRight', 0, false).verdict, 'ok');
});

test('statistica pe fereastră "uită" ghosting-ul vechi', () => {
  let ks = E.emptyKeyStats();
  for (let i = 0; i < 5; i++) E.recordVerdict(ks, 'chatter');
  for (let i = 0; i < 10; i++) E.recordVerdict(ks, 'ok');
  let w = E.windowStats(ks, 10);
  assert.equal(w.ghost, 0);
  assert.equal(w.full, true);
  w = E.windowStats(ks, 15);
  assert.equal(w.ghost, 5);
  assert.equal(w.presses, 10);
  assert.equal(Math.round(w.pct), 33);
  assert.equal(ks.reg, 15);
  assert.equal(ks.chatter, 5);
});

test('culoarea: 0% verde, jumătate galben, peste prag roșu', () => {
  assert.equal(E.ghostHue(0, 20), 120);
  assert.equal(E.ghostHue(10, 20), 60);
  assert.equal(E.ghostHue(50, 20), 0);
});
