# Keyboard Verify

A web page for checking a keyboard's **ghosting / chatter**. It shows a virtual keyboard
(ANSI 104 / ISO 105), records every press and automatically flags suspicious
registrations. You don't have to follow any order: press keys one at a time, slowly
(≈0.5–1.5 s apart).

## How to run it

You don't need a server. Open `index.html` directly in a browser (Chrome/Edge/Firefox).

Optional, through the included minimal server (no dependencies):

```powershell
node serve.js   # http://localhost:5173
```

Engine tests:

```powershell
npm test
```

## How detection works (`js/engine.js`)

System auto-repeat (`event.repeat`) is ignored. A `keydown` is flagged as:

| Verdict | Rule | Default |
|---|---|---|
| **chatter** | the same key gets another keydown < X ms after its previous keydown | 70 ms |
| **chatter** | the same key gets a keydown < Y ms after its own keyup (release bounce) | 30 ms |
| **chatter** | a new keydown arrives while the key is still pressed (keyup missing) | – |
| **phantom** | a *different* key gets a keydown < Z ms after the previous keydown | 15 ms |

### Missed press (rhythm)

Press the same key **rhythmically**. After 5 presses whose intervals are all within ±20%
of their median, the rhythm is established (period P = median of the last intervals,
so it follows gradual changes in tempo). If the next interval d is ≈ k·P (k = 2..4,
±20%·P), the k−1 presses in the gap were not registered → **missed**. If the extra wait
over the rhythm (d − P) is > 1000 ms, the app assumes you stopped and the rhythm starts
over. Any other interval (e.g. 1.5·P) also restarts the rhythm, without a verdict. Chatter
and phantom presses do not count toward the rhythm. A missed press counts as a real press
with no registration, so on the key `presses` can be greater than `registrations`.
On/off and all parameters are in Settings. Scenarios: `tests/missed.test.js`.

Since you press slowly, nothing a human can do falls under these thresholds. The AltGr pair
(`ControlLeft` + `AltRight`, sent together by Windows) is excluded from phantom detection.
All thresholds can be set per profile.

## Statistics

- Each key keeps a history of its registrations (up to 500). Statistics and colour use only
  the **last N** (window, 30 by default), so once a key is cleaned and pressed N more times
  it turns green again.
- On a key: `real presses / registrations  suspicious`, plus the % of suspicious.
- Colour: green → yellow → red, by % (fully red at the "red at" threshold, 20% by default).
- **Green border** = 0 suspicious in the window; **✓** = the window is full and clean.
- Click a key: details (window vs. total), its history, and a reset for that key alone.

## Profiles

Each keyboard gets its own profile (statistics + settings), saved in `localStorage`.
Create / rename / reset / delete, plus JSON export and import.

## Limitations

- Combinations reserved by the OS or browser (Win, Alt+Tab, Ctrl+W…) can't be blocked.
- `Fn` is not visible to the browser. On Windows, `PrintScreen` sends only keyup (handled).
- Timestamps come from `event.timeStamp`; their resolution depends on the browser (≈0.1 ms or 1 ms).
