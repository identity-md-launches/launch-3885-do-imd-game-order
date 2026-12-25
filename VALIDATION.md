# Validation

The checks of the final build, by the author. They ran in Chromium 161 (headless) with Playwright, against `dist/` on a local server under a subfolder.

## Scope

One page with one flow: wait, pull, rest, pull again, end, next round. Checked in a real practice round of `arcade.js`, and with a stand-in for `window.GameSwap` that set each state. The scripts for this were scratch files and are not in the repository.

## Results

| Check | Result |
|---|---|
| `node build.mjs`, then `node build.mjs --check` | passed, 13 files, 304 KB, all paths relative |
| `tsc -p tsconfig.json` (TypeScript 7.1.2, strict, JSDoc) | passed, no errors |
| Playing the first build, 42 checks | passed. They were not all run again for the revision |
| Playing the revised build: 81 checks of the findings and the window sizes, 20 of whole practice rounds | passed |
| Design probe taste@1 at 320, 390 and 1440 wide | 16 of 16 |
| `engine.js`, `arcade.js`, `LICENSE` | not changed |

The checks of the revision cover:

- a ninth equal pull at the same timestamp, later ones across the seconds and up to the win, each with one sound; no sound for the same state again or when the rope only slips back. The states came from `engine.js`
- eight names in one update, all drawn, at 390x844; nine names side by side without overlap at 360x640, 568x320 and 390x400
- `?kind=boss`, `fires`, `boat`, `last`, `?size=2` and a mixed address: 60 seconds and 10 steps each time, other parameters stay; also inside a frame, with and without `sandbox`
- one `move()` while a press has no answer, buttons back after the answer or after four seconds, and the retry
- the page before the first state, the words for three pulls in play and after a win, the flag after a win on time
- 26 window sizes from 320x400 to 1440x900, each with and without the arcade: nothing cut off, the panel never over the buttons, the edge of the garden at the same height in every phase, the garden drawn
- four whole practice rounds to the end and to the next one, by touch, with the keyboard, at 568x320 and with reduced motion; no script error and no request to another host

The 42 checks of the first build cover:

- click, tap, Enter on a button and the arrow keys pull, also inside a frame that fills the window; Alt with an arrow does not
- buttons rest after a pull, a pull while resting does nothing, and the focus stays on the button
- no audio exists before the first input; the own pull and the pulls of others make a sound; no tone while muted
- a practice round played to its end, the wins, and the next round that comes by itself
- the words for: you won, you lost, too few pulls, a draw, watched only
- Swap and its text show only with the arcade; `swap()` and `move()` are called once; the amount in `pot` is not on the page
- no script error, no failed file, no request to another host
- everything is inside the window and nothing is cut off at 320x568, 360x640, 390x844, 600x960, 736x700, 768x1024, 667x375, 844x390, 1024x600, 1440x900 and 2560x1440

## Better Interface review

| Domain | State | Evidence |
|---|---|---|
| Accessibility | Checked | native buttons with names, one `h1`, focus ring seen on the soil at 320 and 1280, status region, reduced motion seen at 1024x600, targets of 44px or more |
| Layout | Checked | eleven window sizes, screenshots at 320, 360, 390, 667, 844, 1024, 1280 and 1440 |
| Writing | Checked | verbs on the buttons, sentence case, one word ("pull") for the move, no promise about swaps |
| Typography | Checked | six sizes, two weights in play and one for the banner, tabular numbers, wrapping seen at 320 to 1440 |
| Colors | Checked | pairs computed from the tokens, lowest text pair 6.1 (see `DESIGN.md`) |
| UI | Checked | ready, hover rule, pressed rule, focus, resting, muted and end states; no `transition: all` |

Findings of the revision, reported by a reviewer, each seen first in the old build:

| Severity | Where | Finding | Fix |
|---|---|---|---|
| High | `game.js:60`, `fresh()` | a ninth equal pull was not shown | `real` counts in the comparison, and `pulled()` reads the hidden moves from the rope with the rules of `engine.js` |
| High | `game.css:80` to `game.css:102` | low narrow frames had no garden, and the result covered the buttons | layouts for low windows of every width, and the result in the flow |
| High | `index.html:10` | `kind` and `size` in the address started other games | both are removed before `arcade.js` loads |
| High | `scenes.js:307`, `hang()` | a burst of moves showed three of eight names | one label for each move, in a free place |
| Medium | `game.js:72`, `settle()` | any update released a press without an answer | only a change of `yourMoves`, `ready`, `round` or `phase` does, or four seconds |
| Medium | `index.html:47` | the page looked ready before the first state | resting buttons, "Waiting for the arcade…", soil as background |
| Medium | `game.js` and `scenes.js`, `draw()` | the flag crossed the line after a win on time | the flag follows `left` and `right` |
| Medium | `game.js`, `todo()` and `endWords()` | the rule of three pulls left out "for your team" | one sentence, `RULE`, in play and in the result |
| Medium | `game.css:104` | the garden moved at every pull | `#todo` keeps its lines free. This was also so from 896 to 1024 and in low windows |

Findings of the first review that were fixed:

| Severity | Where | Finding | Fix |
|---|---|---|---|
| High | `scenes.js`, `sized()` in `garden()` | at 1440 the title stood on the dark red roof | the house and the tree shrink, so the sky behind the title stays free |
| High | `scenes.js`, `SEATS` and `sink` | the losers piled up on the puddle and hid each other | five seats in two rows, sunk to the chest |
| High | `game.css`, "Wide" layout | at 736 and 768 the bottom bar was too tight and its text was cut off | the wide layout starts at 56rem |
| Medium | `game.css`, "Low" layouts | at 667x375 the board wrapped and left 50px for the garden | smaller board, and 180px for the garden |
| Medium | `game.css`, 21rem rule | at 320 the board was wider than its border | faces hidden, wins under the names |
| Medium | `scenes.js`, `arms()` when they cheer | raised paws covered the faces of the winners | arms are drawn behind the head |
| Medium | `game.js`, clock at the end | "0" after a win with time left was wrong | "End" and the number of the round |
| Low | `game.css`, `.pull` | labels took two lines at 390 | smaller gaps and arrows |

## Limitations

- Not checked: Safari and WebKit (its system libraries are missing on the build machine), Firefox, real phones, a screen reader, native 200% zoom, forced colours. How the sounds sound was not judged by ear; the tests only see that they start.
- The real arcade was not available. The stand-in follows the calls in `arcade.js`.
- The probe does not measure text over the canvas. The name and Mute stand on the sky, where clouds pass: ink has 10.9 on the darkest sky colour and more on a cloud.
- The state has no number for a move. A hidden equal pull is read from the rope, so it stays unseen when the rope slips back in the same moment and ends where it was, or when equal moves of both teams cancel out.
- In windows lower than about 400px and narrower than 480px the result covers most of the garden while it shows. The buttons stay free.
- Names of a burst can lie over the animals in a low garden, because there is no sky for them. If no place is left, the newest name goes over the oldest.
- `og:image` is a relative path, because the address of the site is not known here. Some services want a full address.
- There is no `package.json` and no lockfile. The order does not allow them to be added, and the game has no packages to lock.
