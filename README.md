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
