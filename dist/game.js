// @ts-check
// The page around the garden: the board, the words, the buttons and the keys. arcade.js gives the state and takes the moves.
import { move, settings, subscribe, swap } from "./arcade.js";
import { COOLDOWN_MS, LEAST_MOVES, PLAYS, run } from "./engine.js";
import { begin, draw, event, press } from "./scenes.js";
import * as sound from "./sound.js";

/** @typedef {import("./scenes.js").State} State */
/** @typedef {import("./scenes.js").Move} Move */
/** @typedef {import("./scenes.js").Side} Side */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const steps = PLAYS.tug.sizes[settings.size] ?? PLAYS.tug.sizes[0], most = PLAYS.tug.most[settings.size] ?? PLAYS.tug.most[0];
const NAME = { left: "Cats", right: "Dogs" }, SIDES = /** @type {Side[]} */ (["left", "right"]);
/** @type {State | null} */
let state = null;
/** The press that the feed has not shown yet. @type {{ side: Side, at: number } | null} */
let mine = null;
/** The arcade has not answered the last press yet. After ANSWER_MS the player may try again. */
let sent = false, muted = false, answer = 0;
const ANSWER_MS = 4000, RULE = `Make ${LEAST_MOVES} pulls for your team to share a win.`;

/** @param {string} id @param {string} text */
const write = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
const many = (/** @type {number} */ n, /** @type {string} */ one, /** @type {string} */ more) => (n === 1 ? `1 ${one}` : `${n} ${more}`);

/** How many steps the dogs are ahead. Below zero: the cats. @param {State} s */
const ahead = (s) => Math.round((s.right - s.left) * steps);
/** @param {State} s */
function stand(s) {
  if (s.phase === "over") return s.won === "left" || s.won === "right" ? `${NAME[s.won]} win the round` : "The round is a draw";
  const lead = ahead(s);
  return lead ? `${lead < 0 ? "Cats" : "Dogs"} lead: ${Math.abs(lead)} of ${steps} steps` : "The rope is even";
}
/** @param {State} s */
function todo(s) {
  if (s.phase === "over") return "Rest your paws and pick a side.";
  if (!s.ready || sent) return "Catch your breath.";
  if (s.phase === "waiting") return "Pick a side and pull. The first pull starts the round.";
  if (!s.yourSide) return "Pick a side. Pull the flag over its line.";
  return `Pull again. ${RULE}`; // always: yourMoves counts the pulls for both teams
}
/** @param {State} s */
function endWords(s) {
  if (s.won !== "left" && s.won !== "right") return ["A draw!", "Nobody fell in."];
  const wet = s.won === "left" ? "dogs" : "cats";
  if (s.youWon) return [`${NAME[s.won]} win!`, "You won!"];
  if (s.yourSide === s.won) return [`${NAME[s.won]} win!`, `Your team won. ${RULE}`];
  return [`${NAME[s.won]} win!`, s.yourSide ? "Your team is in the puddle." : `The ${wet} are in the puddle.`];
}

/** How many steps the rope moved by pulls between two states. The engine says where the rope would be without them. @param {State} s @param {State} old */
function pulled(s, old) {
  const on = old.phase === "running" && old.round === s.round, from = on ? ahead(old) : 0, start = on ? most - (old.seconds ?? most) : 0;
  if (s.phase === "waiting" || old.phase === "over" && old.round === s.round) return 0;
  const end = s.phase === "running" ? most - (s.seconds ?? most) : Math.abs(ahead(s)) >= steps ? start : most;
  return ahead(s) - run({ kind: "tug", size: settings.size }, { no: s.round, start: 0, t: start * 1000, a: from, b: 0, p: 1, last: start * 1000, end: null }, end * 1000).a;
}
/** How many moves at the start of the feed are new. It holds the last eight, newest first. @param {State} s @param {State} old */
function fresh(s, old) {
  const now = s.feed, was = old.feed, key = (/** @type {Move[]} */ list) => list.map((f) => `${f.who}/${f.side}/${!!f.real}`).join("|");
  if (!was.length) return now.length;
  const fits = [...now.keys(), now.length].filter((i) => { const same = now.slice(i); return key(same) === key(was.slice(0, same.length)) && (now.length === 8 || same.length === was.length); });
  if (fits[0] !== 0 || now.length < 8) return fits[0] ?? now.length;
  // A full feed that looks the same can still hold new moves, such as nine pulls by one player. Then the rope shows how many.
  const by = pulled(s, old), net = (/** @type {number} */ i) => now.slice(0, i).reduce((sum, f) => sum + (f.side === "left" ? -1 : 1), 0);
  return by ? fits.find((i) => net(i) === by) ?? 0 : 0;
}

subscribe((/** @type {State} */ s) => {
  const old = state; state = s;
  if (sent && (!old || s.yourMoves !== old.yourMoves || s.ready !== old.ready || s.round !== old.round || s.phase !== old.phase)) settle();
  if (old) {
    const count = fresh(s, old), moved = s.yourMoves > (s.round === old.round ? old.yourMoves : 0);
    const list = s.feed.slice(0, count), own = !moved ? -1 : Math.max(0, list.findIndex((f) => f.who === "You" || f.side === mine?.side));
    for (let i = count - 1; i >= 0; i--) {
      const me = i === own, shown = me && !!mine && mine.side === s.feed[i].side && Date.now() - mine.at < 8000;
      event(s.feed[i], me, shown); if (!shown) sound.pull(s.feed[i].side, me); if (me) mine = null;
    }
    if (s.phase === "running" && old.phase !== "running") { begin(); sound.start(); $("news").textContent = "The round starts."; }
    if (s.phase === "running" && s.seconds !== old.seconds && s.seconds !== null && s.seconds <= 5 && s.seconds > 0) sound.tick(s.seconds);
    if (s.phase === "running" && old.phase === "running" && Math.sign(s.right - s.left) !== Math.sign(old.right - old.left) && s.right !== s.left) $("news").textContent = stand(s);
  }
  if (s.phase === "over" && old?.phase !== "over") { if (old) sound.over(s.won ?? "none", s.youWon); $("news").textContent = `${endWords(s).join(" ")} Next round in a moment.`; }

  write("time", s.phase === "over" ? "End" : String(s.seconds ?? most)); write("timeWord", s.phase === "over" ? `of round ${s.round}` : s.phase === "waiting" ? "seconds" : s.seconds === 1 ? "second left" : "seconds left");
  $("time").parentElement?.classList.toggle("hurry", s.phase === "running" && (s.seconds ?? 99) <= 10);
  write("catsWon", many(s.score.left ?? 0, "win", "wins")); write("dogsWon", many(s.score.right ?? 0, "win", "wins"));
  write("people", many(s.players, "player", "players")); write("stand", stand(s));
  const pull = Math.max(-1, Math.min(1, s.right - s.left));
  $("track").style.setProperty("--pull", String(pull)); $("track").classList.toggle("cats-lead", pull < 0);
  $("swapRow").hidden = !s.arcade; $("practice").hidden = s.arcade;
  buttons();
  $("end").classList.toggle("on", s.phase === "over");
  if (s.phase === "over") { const [who, you] = endWords(s); write("endWho", who); write("endYou", you); $("end").classList.toggle("yours", s.youWon); }
});

/** What to do now, and the two moves. A button rests while state.ready is false, and until the arcade answers a press. It stays in the tab order, so a player with a keyboard does not lose the place every two seconds. */
function buttons() {
  if (!state) return;
  write("todo", todo(state));
  for (const side of SIDES) { const b = $(side); b.setAttribute("aria-disabled", String(!state.ready || sent)); b.classList.toggle("filling", !state.ready && state.phase !== "over"); }
}
/** The arcade answered the last press, or it took too long. */
function settle() { sent = false; clearTimeout(answer); }
/** @param {Side} side */
function go(side) {
  sound.wake();
  if (!state?.ready || sent) return;
  mine = { side, at: Date.now() }; sent = true; answer = setTimeout(() => { settle(); buttons(); }, ANSWER_MS);
  press(side); sound.pull(side, true); buttons(); move(side);
}
$("bottom").style.setProperty("--rest", `${COOLDOWN_MS}ms`);
for (const side of SIDES) $(side).onclick = () => go(side);
addEventListener("keydown", (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const side = e.key === "ArrowLeft" ? "left" : e.key === "ArrowRight" ? "right" : null;
  if (side) { e.preventDefault(); go(side); }
});
$("swap").onclick = () => swap();
$("mute").onclick = () => { muted = !muted; sound.mute(muted); sound.wake(); $("mute").classList.toggle("muted", muted); write("muteWord", muted ? "Unmute" : "Mute"); };

// The picture fills the window. The animals stand in the free space between the board and the buttons.
const view = /** @type {HTMLCanvasElement} */ ($("view")), ctx = /** @type {CanvasRenderingContext2D} */ (view.getContext("2d")), calm = matchMedia("(prefers-reduced-motion: reduce)");
let top = 0, bottom = 0;
const measure = () => { top = $("board").getBoundingClientRect().bottom; bottom = $("bottom").getBoundingClientRect().top; $("end").style.setProperty("--sky-top", `${Math.round(top + Math.max(8, Math.min(28, (bottom - top) * 0.05)))}px`); };
new ResizeObserver(measure).observe($("board")); new ResizeObserver(measure).observe($("bottom")); addEventListener("resize", measure); measure();
let last = 0;
/** @param {number} at */
function frame(at) {
  const t = at / 1000, dt = Math.min(0.05, Math.max(0, t - last)), scale = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; last = t;
  if (view.width !== Math.round(w * scale) || view.height !== Math.round(h * scale)) { view.width = Math.round(w * scale); view.height = Math.round(h * scale); measure(); }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (state && w > 0 && h > 0) draw(ctx, w, h, top, Math.max(bottom, top + 40), t, dt, state, calm.matches);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
