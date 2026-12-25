# Cats vs Dogs

A quick tug of war in a garden. Cats pull on the left and dogs pull on the right, over a muddy puddle. The losers fall in.

Many people play the same round together. A round takes at most 60 seconds. The flag must go 10 steps to your side to cross your line, or be on your side when time runs out. The rope slips one step back to the middle every four seconds. A win counts for you from three pulls for your team.

- Press **Pull for cats** or **Pull for dogs**, or use the left and right arrow keys. Your paws rest two seconds after each pull. The buttons also rest until the arcade answers a pull, for at most four seconds.
- **Mute** turns the sound off. There is no sound before the first click, tap or key.
- Do It For IMD, the arcade around the game, counts the moves and runs the rules. Without it the game plays a practice round with computer players.
- This page is only the quick tug of war. `kind` and `size` in the address are removed before the game starts, because `arcade.js` would read them. The rest of the address stays.

## Install, preview and rebuild

There is nothing to install: the game has no packages, so there is no `package.json` and no lockfile. You need Node 20 or newer to rebuild it.

```sh
node build.mjs                                  # checks the paths and writes dist/
node build.mjs --check                          # fails when dist/ is not the same as the source
python3 -m http.server 8000 --directory dist    # then open http://localhost:8000
npx -p typescript@7 tsc -p tsconfig.json        # optional: checks the types in the JSDoc comments
```

`dist/` is the finished website. It is static, all its paths are relative, and it works in any folder of any host. After a change to a file here, run `node build.mjs` and commit `dist/` too.

## Files

| File | What it does |
|---|---|
| `index.html` | the settings (`kind: "tug"`, `size: 0`) and the page |
| `game.css` | colours, type sizes and layouts. `DESIGN.md` explains them |
| `game.js` | the board, the words, the buttons and the keys |
| `scenes.js` | the garden: background, rope, flag, puddle, falls, names |
| `animals.js` | the five cats and five dogs, drawn from paths |
| `sound.js` | all sounds, made in code |
| `arcade.js` | talks to the arcade, or runs a practice round. Keep it as it is |
| `engine.js` | the rules. Keep it as it is, because the arcade counts with the same rules |
| `build.mjs` | writes `dist/` |
| `cover.webp` | 1280x800 picture of the game in play, for the arcade's list |
| `fonts/` | Grandstander, a font under the SIL Open Font License (`fonts/OFL.txt`) |

`VALIDATION.md` has the checks that ran, and what was not checked.

## The state

`subscribe(fn)` in `arcade.js` gives the state, about four times a second and after every move. `move("left")` and `move("right")` send a move. `swap()` opens the arcade's swap window. The page only draws the state. It never counts moves, time or winners.

| Field | Meaning | In this game |
|---|---|---|
| `phase` | `waiting` (the first move starts the round), `running`, or `over` for six seconds | the words, the pose of the animals, the end panel |
| `round`, `players` | the number of the round, and how many people moved in it | the board |
| `ready` | the player may move now. There are two seconds between two moves | the buttons rest while it is false |
| `left`, `right` | 0 to 1: how far the flag is on each side. 1 is over the line | the rope, the flag, the track and "Cats lead: 3 of 10 steps". After a win on time the flag stays where it was |
| `seconds` | until the round ends by itself, or null | the clock, and a tick for each of the last five seconds |
| `won` | after a round: `left`, `right`, or `none` for a draw | who falls into the puddle |
| `youWon`, `yourSide`, `yourMoves` | this player's part in the round | "You won!", the "You" label, what to do now. `yourMoves` counts the pulls for both teams, so the page never uses it to say that you have enough |
| `score` | how many rounds ended with each `won` | the wins of each team |
| `feed` | the last eight moves, newest first: `who`, `side`, and `real` when it was a swap with own coins | an animal pulls, with a name and a sound for each new move. When eight equal moves hide a ninth, the way of the rope shows it |
| `pot` | tokens that the arcade can still give to winners, or null | not shown, because the arcade shows it |
| `arcade` | false in practice | the Swap button and its text are hidden while it is false |

`aim` and `holder` belong to other games and are always null here.

MIT, see `LICENSE`. The font has its own license, see `fonts/OFL.txt`.
