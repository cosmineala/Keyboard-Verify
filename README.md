# Keyboard Verify

A single web page for checking a keyboard for **ghosting, chatter and missed key presses**.
It shows a virtual keyboard (ANSI 104 / ISO 105), records every key press and automatically
flags suspicious registrations. No fixed order is required: just press keys one at a time,
slowly (≈0.5–1.5 s apart).

The UI is available in **English** (default) and **Romanian**; the choice is remembered per
browser.

## Why

Worn or dirty switches make keyboards misbehave in ways that are hard to pin down: a key
sometimes types twice (chatter), another key appears out of nowhere (phantom), or a press
simply doesn't register. These faults are intermittent, so a quick typing test rarely catches
them. Keyboard Verify records every press with millisecond timing and keeps per-key statistics
over time, so you can see exactly which switches are faulty, clean or replace them, and then
re-test each key until it turns green.

## Running

No build step and no server needed: open `index.html` in a browser (Chrome / Edge / Firefox).

Optionally, serve it with the included dependency-free static server:

```bash
node serve.js   # http://localhost:5173
```

Engine tests:

```bash
npm test
```

## How detection works (`js/engine.js`)

System auto-repeat (`event.repeat`) is ignored. A `keydown` is flagged as:

| Verdict | Rule | Default |
|---|---|---|
| **chatter** | same key, keydown less than X ms after its previous keydown | 70 ms |
| **chatter** | same key, keydown less than Y ms after its own keyup (release bounce) | 30 ms |
| **chatter** | a new keydown while the key is still held (missing keyup) | – |
| **phantom** | a *different* key, keydown less than Z ms after the previous keydown | 15 ms |

Since you press slowly, nothing a human does falls under these thresholds. The AltGr pair
(`ControlLeft` + `AltRight`, emitted together by Windows) is exempt from phantom detection.

### Missed presses (rhythm)

Press the same key **rhythmically**. After 5 presses whose intervals are all within ±20% of
their median, the rhythm is established (period P = median of the recent intervals, so it
follows gradual tempo changes). If the next interval d is ≈ k·P (k = 2..4, ±20%·P), the
k−1 presses in the gap were not registered → **missed**. If the extra pause over the rhythm
(d − P) is more than 1000 ms, the user is assumed to have stopped and the rhythm starts over.
Any other interval (e.g. 1.5·P) also resets it, without a verdict. Chatter/phantom presses do
not count toward the rhythm. A missed press counts as a real press without a registration, so
a key can show more `presses` than `registrations`. Scenarios: `tests/missed.test.js`.

All thresholds are configurable per profile.

## Statistics

- Each key keeps a history of up to 500 events. Statistics and color use only the **last N**
  (the window, 30 by default), so a key that was cleaned and pressed N more times turns green
  again.
- On a key: `real presses / registrations  suspicious`, plus the suspicious percentage.
- Color: green → yellow → red by percentage (fully red at the "red at" threshold, 20% by default).
- **Green border** = no suspicious events in the window; **✓** = the window is full and clean.
- The *Key details* panel follows the last pressed key: window vs. total counts, rhythm state,
  a color-coded history (50 cards per row) and a per-key reset.

## Profiles and storage

Each keyboard has its own profile (statistics + settings), stored in the browser's
`localStorage`. Create / rename / reset / delete, JSON export and import, and a
"restore default settings" button. When a newer version adds a setting, existing profiles get
its default value for that setting only. Nothing is sent to a server.

## Limitations

- Shortcuts reserved by the OS or browser (Win, Alt+Tab, Ctrl+W…) cannot be blocked.
- `Fn` is invisible to the browser. On Windows, `PrintScreen` only sends keyup (handled), and
  it usually opens the screenshot tool, which takes focus away from the page.
- Timestamps come from `event.timeStamp`; their resolution depends on the browser (≈0.1 ms or 1 ms).
