# Design

The design of Cats vs Dogs as it is built. Styles are in `game.css`, the picture is in `scenes.js` and `animals.js`.

## Overview

A picture-book garden after rain: flat shapes, warm light, a brown ink line. It is for all ages and for a round of one minute, so everything important is readable at a glance. Three layers have three jobs:

1. **Top:** the name, the board (how the round stands) and the sound button.
2. **Middle:** the garden. The animals are the biggest thing on the screen. Only the animals, the flag, the poles, the frog, the birds and the labels move or have ink; the background has no ink line, or a thin soft one.
3. **Bottom:** the flower bed, with what to do now and the two moves.

The page has two layers of colour rules: the tokens in `:root` for the interface, and constants in the scripts for the picture.

## Colors

Primitives and roles are custom properties in `:root` of `game.css`. Components use the roles only.

| Role | Value | Use |
|---|---|---|
| `--page` | `--sky-200` `#cde8e2` | page behind the canvas, near the sky at the top |
| `--bed` | `--brown-700` `#4a3423` | the soil under the buttons: the background of `.bottom`, which starts 6px lower so the grass stays free. `scenes.js` paints the same value on the canvas |
| `--paper` | `--cream-100` `#fff6df` | board, end panel, Swap button |
| `--paper-worn` | `--cream-300` `#ecdcb6` | empty track, resting buttons, hover of Swap |
| `--text`, `--edge` | `--brown-900` `#35241a` | text on sky, paper and team colours; borders. The same value is `INK` in `animals.js` |
| `--text-on-bed` | `--cream-100` | text on the soil |
| `--cats` | `--orange-400` `#f7ab3e` | cats: button, face, track, collar, names. `TEAM.left` in `animals.js` |
| `--dogs` | `--blue-400` `#74b9e0` | dogs: the same places, and the tied cloths. `TEAM.right` |
| `--flag` | `--red-500` `#d9483b` | the flag on the track and in the garden |
| `--yours` | `--gold-300` `#ffd75e` | only behind "You won!" |
| `--late` | `--red-700` `#b3261c` | the clock in the last ten seconds |
| `--focus` | ink at the top, cream in `.bottom` | the focus ring |

Contrast, computed from these values: ink on sky 11.4, on paper 13.7, on orange 7.6, on blue 6.9, on a resting button 10.9, on gold 10.7; cream on soil 10.8; late red on paper 6.1. Against the soil, the orange button has 6.0, the blue one 5.4 and a resting one 8.6.

A colour never works alone: each team also has its side, its name, its face and its arrow.

## Typography

One family: Grandstander, a variable font (weights 100 to 900) in `fonts/grandstander-latin-wght-normal.woff2`, with Trebuchet MS, Avenir Next, Verdana and sans-serif behind it. The labels on the canvas use the same stack (`FONT` in `scenes.js`).

| Token | Size | Use |
|---|---|---|
| `--small` | 15px | wins, "seconds left", how the round stands, players, the text next to Swap |
| `--body` | 17px | what to do now, Mute, Swap, "Next round in a moment" |
| `--button` | 20px | the two moves, team names, the second line of the end panel |
| `--name` | 26px | the title, "You won!"; who won and the seconds in low windows |
| `--clock` | 34px | the seconds |
| `--banner` | 44 to 72px | who won, when the garden is high enough |

All sizes are in `rem`. Weights: 600 for text, 800 for names, numbers and buttons, 900 for the banner. Numbers that change have `tabular-nums`. Lines that can wrap have `text-wrap: balance`. All text is in sentence case.

## Layout

`main` is a column over the canvas: `.top`, free space, `.bottom`. Both ends are grids with named areas, so an area moves and the order in the HTML stays. The base step is 8px (`--step`), the margin at the sides 16px (`--side`), and the safe areas of phones are added.

| Window | Top | Bottom |
|---|---|---|
| narrow (default) | name and Mute, then the board | what to do, two buttons side by side, Swap |
| from 56rem wide | name, board, Mute in one row | button, words and Swap, button |
| from 38rem wide and at most 30rem high | one row, the board has two short lines | as wide, with buttons of 64px |
| the same, at most 48rem wide | the title takes two lines, team faces and the word "Mute" are hidden (the button keeps its name) | narrower buttons |
| below 38rem wide and at most 30rem high | one row, the title takes two lines, the track is under the clock, no faces | as narrow, with buttons of 48px and gaps of 4px |
| the same, below 30rem wide | name and Mute, then the low board | the same |
| at most 23.5rem wide | the board is a little tighter | smaller arrows and padding in the buttons |
| at most 21rem wide | team faces are hidden | the label of a button can take two lines |

The end panel lies over the sky of a high garden. In windows of at most 38rem high (below 56rem wide) and in all windows of at most 30rem high it is small and stands in the flow between top and bottom, so it cannot cover the two moves. If there is no room at all, `.top` gives way and the panel goes over the board.

`#todo` keeps two lines free (three from 56 to 64rem wide) wherever its longest text needs them, and centres a shorter one. So the edge of the garden stands still when the words change.

The garden adapts by itself. `game.js` measures the free space between `.board` and `.bottom`, and `lay()` in `scenes.js` gets the scale from it: 3, 4 or 5 animals in a team, as big as they fit. The house and the tree get smaller when the sky is low, so the title stays on the sky. A kite fills the high sky of a phone.

## Elevation & Depth

There are no shadows in the interface. A 3px ink border makes a surface, and the two moves have an 8px lower edge that reads as thickness. In the picture depth comes from order (hills, hedge, tree, fence, house, lawn, puddle, animals, frog) and from soft flat shadows under paws.

## Shapes

Round and a little uneven. Radius: board 18px, end panel 24px, moves 22px, small buttons 12px, track 8px. Animals are built from ovals and thick lines with an ink edge (`oval`, `limb` and `paint` in `animals.js`, about 2.4 units of ink).

## Components

- **Move button** (`.pull`, `#left`, `#right`): team colour, arrow on the outer side, 76px high, 92px in wide windows, 64 or 48px in low ones. States: ready; hover a little lighter; pressed `scale(.96)`; focus a 3px ring; resting (`aria-disabled="true"`) the colour goes and fills again from the outer edge (`.filling`). It rests while `state.ready` is false, before the first state, and until the arcade answers a press (at most `ANSWER_MS`); it fills only while `state.ready` is false. It uses `aria-disabled` and not `disabled`, so the focus of a keyboard player stays.
- **Small button** (`.plain`, `#mute`, `#swap`): at least 44px high. Mute has no surface and changes its word and icon. Swap has a paper surface.
- **Board** (`.board`): teams with wins, clock, track, how the round stands, players. The track is decoration for the text under it; `--pull` from -1 to 1 moves it, always from `left` and `right`, also after the round.
- **End panel** (`.end`, `.on`, `.yours`): who won, what it means for this player, and that the next round comes. `.yours` adds the gold strip. In a low garden it has one or two short lines.
- **Name label** (`label()` in `scenes.js`): paper with ink. Team colour for a pull that happens now, cream for "You". Each move has its own label for 2.1 seconds; `hang()` finds a free place for it: over the animal, a row higher, next to it, then lower.
- **Animals** (`CATS`, `DOGS`, `body()`, `arms()`): one coat object for each animal, one pose object for each picture. The pose has lean, tug, cheer, mud, blink and sway.
- **News** (`#news`, `role="status"`): start, change of the lead and result for screen readers. The board itself is not live, because it changes all the time.

Motion: a pull is seen in the same frame as the press. Under `prefers-reduced-motion` the garden stands still between changes, the losers sit in the puddle at once, there are no petals and no mud in the air, and the buttons do not fill.

## Do's and Don'ts

- Do take a role token for a new surface or text, and ink for its border.
- Do use orange only for cats and blue only for dogs. Gold is only for "You won!".
- Do keep new things of the background without a dark ink line, so the animals stay in front.
- Do draw from `state` only. Do not add a timer or a counter for the game.
- Do not put text over the garden without a paper surface. The name and Mute stand on the sky.
- Do not add a shadow to a surface that has an ink border.
- For one more panel: start with `.end`, use `--paper`, a 3px `--edge` border, a radius of 18 to 24px and the six type sizes.
