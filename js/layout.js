/*
 * Layout de tastatură full-size (104 ANSI / 105 ISO), pe coduri fizice (KeyboardEvent.code).
 * Unități: 1u = lățimea unei taste standard. Fiecare tastă: {code, label, x, y, w, h}.
 */
(function (root) {
  'use strict';

  // Rând = listă de [code, label, w] sau numere (spațiu liber în u). h opțional ca al 4-lea element.
  function buildRow(y, x0, items) {
    var out = [], x = x0;
    items.forEach(function (it) {
      if (typeof it === 'number') { x += it; return; }
      out.push({ code: it[0], label: it[1], x: x, y: y, w: it[2] || 1, h: it[3] || 1 });
      x += it[2] || 1;
    });
    return out;
  }

  function build(kind) {
    var iso = kind === 'iso';
    var keys = [];
    var R0 = 0, R1 = 1.5, R2 = 2.5, R3 = 3.5, R4 = 4.5, R5 = 5.5;
    var NAV = 15.25, NUM = 18.5;

    // Rândul funcțional
    keys = keys.concat(buildRow(R0, 0, [
      ['Escape', 'Esc'], 1,
      ['F1', 'F1'], ['F2', 'F2'], ['F3', 'F3'], ['F4', 'F4'], 0.5,
      ['F5', 'F5'], ['F6', 'F6'], ['F7', 'F7'], ['F8', 'F8'], 0.5,
      ['F9', 'F9'], ['F10', 'F10'], ['F11', 'F11'], ['F12', 'F12']
    ]));
    keys = keys.concat(buildRow(R0, NAV, [
      ['PrintScreen', 'PrtSc'], ['ScrollLock', 'ScrLk'], ['Pause', 'Pause']
    ]));

    // Bloc principal
    keys = keys.concat(buildRow(R1, 0, [
      ['Backquote', '`'], ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'],
      ['Digit5', '5'], ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'],
      ['Digit0', '0'], ['Minus', '-'], ['Equal', '='], ['Backspace', 'Backspace', 2]
    ]));
    var row2 = [
      ['Tab', 'Tab', 1.5], ['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'],
      ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P'],
      ['BracketLeft', '['], ['BracketRight', ']']
    ];
    row2.push(iso ? 0.25 : ['Backslash', '\\', 1.5]);
    if (iso) row2.push(['Enter', 'Enter', 1.25, 2]);
    keys = keys.concat(buildRow(R2, 0, row2));

    var row3 = [
      ['CapsLock', 'Caps', 1.75], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'],
      ['KeyG', 'G'], ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'],
      ['Semicolon', ';'], ['Quote', "'"]
    ];
    row3.push(iso ? ['Backslash', '#'] : ['Enter', 'Enter', 2.25]);
    keys = keys.concat(buildRow(R3, 0, row3));

    var row4 = iso
      ? [['ShiftLeft', 'Shift', 1.25], ['IntlBackslash', '\\']]
      : [['ShiftLeft', 'Shift', 2.25]];
    row4 = row4.concat([
      ['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'],
      ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.'], ['Slash', '/'],
      ['ShiftRight', 'Shift', 2.75]
    ]);
    keys = keys.concat(buildRow(R4, 0, row4));

    keys = keys.concat(buildRow(R5, 0, [
      ['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', 'Win', 1.25], ['AltLeft', 'Alt', 1.25],
      ['Space', 'Space', 6.25],
      ['AltRight', 'Alt Gr', 1.25], ['MetaRight', 'Win', 1.25], ['ContextMenu', 'Menu', 1.25],
      ['ControlRight', 'Ctrl', 1.25]
    ]));

    // Bloc navigare + săgeți
    keys = keys.concat(buildRow(R1, NAV, [['Insert', 'Ins'], ['Home', 'Home'], ['PageUp', 'PgUp']]));
    keys = keys.concat(buildRow(R2, NAV, [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']]));
    keys = keys.concat(buildRow(R4, NAV, [1, ['ArrowUp', '↑']]));
    keys = keys.concat(buildRow(R5, NAV, [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']]));

    // Numpad
    keys = keys.concat(buildRow(R1, NUM, [
      ['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '-']
    ]));
    keys = keys.concat(buildRow(R2, NUM, [
      ['Numpad7', '7'], ['Numpad8', '8'], ['Numpad9', '9'], ['NumpadAdd', '+', 1, 2]
    ]));
    keys = keys.concat(buildRow(R3, NUM, [['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6']]));
    keys = keys.concat(buildRow(R4, NUM, [
      ['Numpad1', '1'], ['Numpad2', '2'], ['Numpad3', '3'], ['NumpadEnter', 'Enter', 1, 2]
    ]));
    keys = keys.concat(buildRow(R5, NUM, [['Numpad0', '0', 2], ['NumpadDecimal', '.']]));

    return { keys: keys, width: 22.5, height: 6.5 };
  }

  root.KeyboardLayout = { build: build };
})(this);
