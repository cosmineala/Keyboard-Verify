// Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/engine.js');

function press(d, code, t, hold = 80) {
  const r = d.keyDown(code, t, false);
  d.keyUp(code, t + hold);
  return r.verdict;
}

test('slow presses on different keys are OK', () => {
  const d = new E.Detector();
  assert.equal(press(d, 'KeyA', 0), 'ok');
  assert.equal(press(d, 'KeyB', 700), 'ok');
  assert.equal(press(d, 'KeyA', 1500), 'ok');
});

test('bounce on press: the same key twice within a few ms = chatter', () => {
  const d = new E.Detector();
  assert.equal(d.keyDown('KeyA', 1000, false).verdict, 'ok');
  d.keyUp('KeyA', 1002);
  const r = d.keyDown('KeyA', 1004, false);
  assert.equal(r.verdict, 'chatter');
  assert.equal(r.reason.key, 'chatterDown');
});

test('bounce on release: very fast keyup→keydown after a long press = chatter', () => {
  const d = new E.Detector();
  assert.equal(d.keyDown('KeyA', 0, false).verdict, 'ok');
  d.keyUp('KeyA', 300);
  const r = d.keyDown('KeyA', 305, false);
  assert.equal(r.verdict, 'chatter');
  assert.equal(r.reason.key, 'chatterUp');
  assert.equal(r.reason.params.dt, 5);
});

test('double keydown without keyup = chatter', () => {
  const d = new E.Detector();
  d.keyDown('KeyA', 0, false);
  const r = d.keyDown('KeyA', 200, false);
  assert.equal(r.verdict, 'chatter');
  assert.equal(r.reason.key, 'noKeyup');
});

test('auto-repeat is ignored', () => {
  const d = new E.Detector();
  d.keyDown('KeyA', 0, false);
  assert.equal(d.keyDown('KeyA', 30, true).verdict, 'repeat');
  d.keyUp('KeyA', 600);
  assert.equal(d.keyDown('KeyA', 1500, false).verdict, 'ok');
});

test('a different key within phantomMs = phantom; above the threshold = ok', () => {
  const d = new E.Detector({ phantomMs: 15 });
  d.keyDown('KeyA', 0, false);
  const r = d.keyDown('KeyS', 4, false);
  assert.equal(r.verdict, 'phantom');
  assert.equal(r.reason.params.prev, 'KeyA');
  const d2 = new E.Detector({ phantomMs: 15 });
  d2.keyDown('KeyA', 0, false);
  assert.equal(d2.keyDown('KeyS', 40, false).verdict, 'ok');
});

test('phantom detection disabled', () => {
  const d = new E.Detector({ phantomEnabled: false });
  d.keyDown('KeyA', 0, false);
  assert.equal(d.keyDown('KeyS', 2, false).verdict, 'ok');
});

test('AltGr (ControlLeft + AltRight together) is not a phantom', () => {
  const d = new E.Detector();
  d.keyDown('ControlLeft', 0, false);
  assert.equal(d.keyDown('AltRight', 0, false).verdict, 'ok');
});

test('the window statistics "forget" old ghosting', () => {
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

test('color: 0% green, half yellow, above the threshold red', () => {
  assert.equal(E.ghostHue(0, 20), 120);
  assert.equal(E.ghostHue(10, 20), 60);
  assert.equal(E.ghostHue(50, 20), 0);
});
