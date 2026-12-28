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

Let **BASE** be the base amount (底, `≥ $0`, defaults to `$0`), **V** be the value of 1 TAI (`> $0`), **T** be the additional TAI won (whole number from 0 to 99), and **N** be the dealer's (莊家) consecutive win streak (`0` to `99`):

- **Per-payment formula (TAI mode):** Each payer pays `BASE + (payment TAI × V)`.
- **Direct `$ Value` mode:** Switch to **$ Value** (金額) in the round sheet to enter a final dollar amount per payer directly (discarder pays that amount; on self-draw each of the 3 others pays that amount). Base and dealer bonus are not added, while dealer rotation and streak still update normally.
- **Dealer bonus:** Any payment involving the dealer (dealer wins or dealer pays) adds `1 + 2 × N` extra TAI (streak 0 = 1 TAI, streak 1 = 3 TAI, streak 2 = 5 TAI). Payments between two non-dealers receive no bonus.
- **Win off a discard:** Only the discarder pays the winner (`1` payment).
- **Self-draw:** Each of the other three players pays the winner (`3` payments, calculated individually so only the dealer's payment adds `1 + 2 × N` TAI when a non-dealer self-draws).
- **Draw:** No money changes hands (`$0` for all players), and the round still increments the round count.
- **Dealer rotation:** After a dealer win or a draw, the same player stays dealer and streak increases by 1. After a non-dealer win, the dealer rotates to the next seat (East, South, West, North) and streak resets to 0. Both dealer and streak can be manually overridden on the game screen at any time.

Totals are tracked as integer TAI and base units and converted to currency only for display (rounded to cents).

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
