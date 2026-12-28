# Mahjong Tracker

Live: https://hwang230.github.io/mahjong_tracker/

A lightweight, dependency-free 4-player Mahjong P&L tracker that runs directly in any modern phone or desktop browser.

## Open on Your Phone

1. Open https://hwang230.github.io/mahjong_tracker/ in Safari or Chrome.
2. Optional: tap **Share** → **Add to Home Screen** (iOS) or the browser menu → **Add to Home screen** (Android) for an app-like icon.

## How to Open Locally

- **Direct file:** Double-click `index.html` to open it in your browser.
- **Local server:**
  ```sh
  python3 -m http.server 8000
  ```
  Then open `http://localhost:8000`.

## Payout Rules

Let **T** be the TAI won (whole number from 1 to 99) and **V** be the money value of 1 TAI:

- **Win off a discard:** Winner receives `+T × V`. Discarder pays `−T × V`. The other two players pay `$0`.
- **Self-draw:** Each of the other three players pays `−T × V`. Winner receives `+3 × T × V`.
- **Draw:** No money changes hands (`$0` for all players), and the round still increments the round count.

Totals are tracked as integer TAI deltas and converted to currency only for display (rounded to cents).

## Language

Use the toggle button at the top-right (`繁中` / `EN`) to switch between English and Traditional Chinese (繁體中文) at any time. Your selection is saved in `mjt.lang`.

## Ending a Game & Local Storage

Hold the **END** button for 3 seconds (mouse, touch, or Space/Enter) to finish the current session and view the final rankings.

Data is stored in browser `localStorage`:
- `mjt.current`: Auto-saved in-progress game (resumed automatically on refresh).
- `mjt.history`: List of completed games, newest first.
- `mjt.lang`: Saved UI language (`en` or `zh-Hant`).

## Running Tests

```sh
npm test
```
