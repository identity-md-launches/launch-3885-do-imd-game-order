// @ts-check
// The garden: draws the state of the round and nothing else. It keeps no count and no clock of the game.
import { arms, body, CATS, DOGS, INK, MUD, MUD_DARK, MUD_LIGHT, ROPE, TEAM } from "./animals.js";
import { splash } from "./sound.js";

/** @typedef {CanvasRenderingContext2D} G */
/** @typedef {"left" | "right"} Side */
/** @typedef {{ who: string, side: Side, real: boolean }} Move */
/** @typedef {{ phase: "waiting" | "running" | "over", round: number, players: number, ready: boolean, left: number, right: number, seconds: number | null, won: Side | "none" | null, youWon: boolean, yourSide: Side | null, yourMoves: number, score: Record<string, number>, feed: Move[], arcade: boolean }} State */
/** @typedef {{ side: Side, i: number, tug: number, q: number, mud: number, soaked: boolean, x: number, y: number }} Animal */
/** @typedef {{ w: number, h: number, top: number, bot: number, cx: number, feet: number, k: number, n: number, hy: number, half: number }} Plan */

// Distances in units of the animals: how far the flag goes to a line, where the first animal stands, the gap to the next, half the puddle.
const LINE = 36, FIRST = 90, GAP = 46, PUDDLE = 60, MOST = 5, LEAST = 3;
const PAPER = "#fff6df", FONT = '"Grandstander Variable", "Trebuchet MS", sans-serif';

/** @type {Record<Side, Animal[]>} */
const teams = { left: [], right: [] };
for (const side of /** @type {Side[]} */ (["left", "right"])) for (let i = 0; i < MOST; i++) teams[side].push({ side, i, tug: 0, q: 0, mud: 0, soaked: false, x: 0, y: 0 });
/** One name for each move. `x`, `y` and `wide`: its place, found when it is drawn for the first time. @typedef {{ text: string, side: Side, slot: number, age: number, mine: boolean, x: number, y: number, wide: number }} Tag */
/** @type {Tag[]} */
let tags = [];
/** @type {{ x: number, y: number, vx: number, vy: number, r: number, color: string, age: number, life: number, spin: number }[]} */
let bits = [];
/** Who pulls as which animal: the newest names keep a place. @type {Record<Side, string[]>} */
const places = { left: [], right: [] };
/** @type {Plan | null} */
let plan = null;
/** @type {HTMLCanvasElement | null} */
let back = null;
let backKey = "", pull = 0, speed = 0, kick = 0, overT = 0, croak = 0, hop = 0;
/** @type {Side | null} */
let own = null;

const clamp = (/** @type {number} */ v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (/** @type {number} */ v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
/** The same "random" numbers every time, so the garden never jumps. @param {number} seed */
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** One pull. `mine`: the animal of this player, the one next to the puddle. @param {Side} side @param {boolean} mine */
function heave(side, mine, slot = 0) {
  for (const a of teams[side]) a.tug = Math.max(a.tug, a.i === slot ? 1 : 0.4);
  kick = side === "left" ? -1 : 1; hop = 1;
  if (!plan) return;
  const a = teams[side][slot], s = side === "left" ? 1 : -1;
  for (let i = 0; i < (mine ? 9 : 5); i++) bits.push({ x: a.x + s * 14 * plan.k, y: plan.feet - 2, vx: s * (30 + Math.random() * 80) * plan.k, vy: -(40 + Math.random() * 90) * plan.k, r: (1.4 + Math.random() * 2) * plan.k, color: i % 3 ? "#6f9a45" : MUD, age: 0, life: 0.6, spin: 0 });
}
/** This player pressed a button: show it at once. @param {Side} side */
export const press = (side) => heave(side, true);
/** A move from the feed. @param {Move} f @param {boolean} mine @param {boolean} shown the press was drawn already */
export function event(f, mine, shown) {
  const n = plan?.n ?? LEAST, list = places[f.side], from = own === f.side || mine ? 1 : 0;
  let slot = 0;
  if (!mine) {
    if (!list.includes(f.who)) { const free = [...Array(MOST).keys()].find((i) => !list[i]); if (free !== undefined && free < n - from) list[free] = f.who; else { list.length = Math.min(list.length, n - from); list.push(f.who); list.shift(); } }
    slot = clamp(list.indexOf(f.who) + from, 0, n - 1);
  }
  if (!shown) heave(f.side, mine, slot);
  tags.push({ text: f.real ? `${f.who} swapped` : f.who, side: f.side, slot, age: 0, mine, x: 0, y: 0, wide: 0 });
}
/** The first pull of a round: the frog croaks. */
export const begin = () => { croak = 1; };

// ── the garden behind the game ──

/** @param {number} w @param {number} h @param {number} top @param {number} bot @returns {Plan} */
function lay(w, h, top, bot) {
  const tall = (bot - top) / 218, wide = (/** @type {number} */ n) => w / 2 / (FIRST + (n - 1) * GAP + 42);
  let n = LEAST, k = Math.min(wide(LEAST), tall);
  for (const m of [5, 4]) if (Math.min(wide(m), tall) >= k * 0.84) { n = m; k = Math.min(wide(m), tall); break; }
  const feet = bot - 47 * k;
  return { w, h, top, bot, cx: w / 2, feet, k, n, hy: feet - 32 * k, half: w / 2 / k };
}

/** @param {G} g @param {string} fill @param {number} [line] */
const fill = (g, fill, line = 0, ink = "#6d4a33") => { g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = ink; g.stroke(); } };
/** @param {G} g @param {number} x @param {number} y @param {number} rx @param {number} ry @param {string} color */
const dot = (g, x, y, rx, ry, color, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fillStyle = color; g.fill(); };
/** @param {G} g @param {number} x @param {number} y @param {number} w @param {number} h @param {string} color */
const box = (g, x, y, w, h, color, r = 0, line = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); fill(g, color, line); };
/** Leaves as one cloud of circles. @param {G} g @param {number[][]} balls @param {string} color */
const leaves = (g, balls, color) => { g.beginPath(); for (const [x, y, r] of balls) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fillStyle = color; g.fill(); };
/** @param {G} g @param {number} x @param {number} y @param {number} r @param {string} petal @param {string} heart */
function flower(g, x, y, r, petal, heart, petals = 6) { for (let i = 0; i < petals; i++) { const a = (i / petals) * 6.283; dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, r * 0.62, r * 0.5, petal, a); } dot(g, x, y, r * 0.56, r * 0.52, heart); }

/** The path of the puddle, `grow` bigger or smaller than it is. @param {G} g @param {number} grow */
function puddle(g, grow) {
  const a = PUDDLE + grow, b = 19 + grow * 0.45; g.beginPath(); g.moveTo(-a, 1);
  g.bezierCurveTo(-a - 3, -b * 0.8, -a * 0.62, -b * 0.86, -a * 0.42, -b * 0.8); g.bezierCurveTo(-a * 0.2, -b * 1.24, a * 0.2, -b * 1.16, a * 0.36, -b * 0.86); g.bezierCurveTo(a * 0.66, -b, a + 5, -b * 0.7, a, 2);
  g.bezierCurveTo(a - 1, b * 0.86, a * 0.6, b * 0.8, a * 0.46, b * 0.92); g.bezierCurveTo(a * 0.2, b * 1.22, -a * 0.24, b * 1.2, -a * 0.4, b * 0.9); g.bezierCurveTo(-a * 0.7, b * 0.98, -a + 2, b * 0.8, -a, 1); g.closePath();
}

/** Everything that stands still. Drawn once for each size of the window. @param {G} g @param {Plan} p */
function garden(g, p) {
  const { w, h, cx, k, hy, feet, half, bot } = p, X = (/** @type {number} */ u) => cx + u * k, Y = (/** @type {number} */ u) => hy + u * k, r = dice(77), v = clamp((hy - 60) / (238 * k), 0.4, 1);
  /** The house and the tree get smaller when the garden is low, so the sky behind the title stays free. @param {number} u @param {() => void} paint */
  const sized = (u, paint) => { g.save(); g.translate(X(u), hy); g.scale(v, v); g.translate(-X(u), -hy); paint(); g.restore(); };
  // Hills and trees of the neighbours, far away.
  for (const [c, y, a, f, s] of /** @type {[string, number, number, number, number][]} */ ([["#b9d9b4", -112, 16, 0.011, 1], ["#9cc99a", -88, 12, 0.017, 4]])) { g.beginPath(); g.moveTo(0, hy); for (let u = -half; u <= half + 6; u += 6) g.lineTo(X(u), Y(y - Math.sin(u * f + s) * a)); g.lineTo(w, hy); g.fillStyle = c; g.fill(); }
  // The hedge.
  const balls = []; for (let u = -half - 10; u < half + 20; u += 13) balls.push([X(u), Y(-52 - r() * 9), (15 + r() * 6) * k]);
  leaves(g, balls, "#4f8f58"); g.fillStyle = "#4f8f58"; g.fillRect(0, Y(-52), w, 54 * k);
  for (let i = 0; i < half * 0.9; i++) dot(g, X(-half + r() * half * 2), Y(-62 + r() * 40), 3.4 * k, 1.8 * k, r() > 0.5 ? "#64a567" : "#43804e", r() * 3);
  // The apple tree.
  const tx = half * 0.6; sized(tx, () => {
  g.beginPath(); g.moveTo(X(tx - 10), Y(4)); g.quadraticCurveTo(X(tx - 5), Y(-50), X(tx - 12), Y(-118)); g.lineTo(X(tx + 12), Y(-118)); g.quadraticCurveTo(X(tx + 5), Y(-50), X(tx + 13), Y(4)); fill(g, "#8b5e3d");
  g.strokeStyle = "#734b2f"; g.lineWidth = 1.8 * k; for (const [a, b, c] of [[-2, -20, -60], [4, -8, -40], [1, -64, -96]]) { g.beginPath(); g.moveTo(X(tx + a), Y(b)); g.quadraticCurveTo(X(tx + a + 2), Y((b + c) / 2), X(tx + a - 1), Y(c)); g.stroke(); }
  const crown = [[-46, -150, 30], [-20, -178, 36], [18, -182, 38], [48, -152, 32], [0, -146, 38], [-30, -130, 22], [32, -128, 24], [66, -170, 24]];
  leaves(g, crown.map(([a, b, c]) => [X(tx + a), Y(b + 5), c * k]), "#3f7f4b"); leaves(g, crown.map(([a, b, c]) => [X(tx + a - 2), Y(b - 2), (c - 4) * k]), "#5aa05a"); leaves(g, crown.slice(1, 5).map(([a, b, c]) => [X(tx + a - 8), Y(b - 10), (c - 17) * k]), "#78b968");
  for (const [a, b] of [[-48, -140], [-16, -162], [22, -150], [44, -170], [8, -190], [-30, -186], [58, -140]]) { dot(g, X(tx + a), Y(b), 5.6 * k, 5.4 * k, "#d9483b"); dot(g, X(tx + a - 1.8), Y(b - 1.8), 1.5 * k, 1.2 * k, "#f6a394"); g.strokeStyle = "#5d3d28"; g.lineWidth = 1.4 * k; g.beginPath(); g.moveTo(X(tx + a), Y(b - 5)); g.lineTo(X(tx + a + 1.5), Y(b - 9)); g.stroke(); }
  });
  // The fence.
  g.strokeStyle = "#cdb48c"; box(g, 0, Y(-38), w, 5.5 * k, "#e3cfa6"); box(g, 0, Y(-15), w, 5.5 * k, "#e3cfa6");
  for (let u = Math.floor(-half / 15) * 15; u < half + 12; u += 15) { const t = -49 - r() * 3.5, tilt = (r() - 0.5) * 0.8; g.beginPath(); g.moveTo(X(u - 5), Y(3)); g.lineTo(X(u - 5 + tilt), Y(t)); g.lineTo(X(u + tilt), Y(t - 7)); g.lineTo(X(u + 5 + tilt), Y(t)); g.lineTo(X(u + 5), Y(3)); g.closePath(); fill(g, "#fbefd2", 1.1 * k, "#d3ba90"); g.fillStyle = "#ecd9b2"; g.fillRect(X(u + 2), Y(t + 1), 2.6 * k, (2 - t) * k); }
  // The house, on the side of the cats.
  const wall = -Math.max(100, half - 118), left = -half - 90, wide = wall - left; sized(wall, () => {
  box(g, X(left), Y(-172), wide * k, 176 * k, "#f6cfa6");
  g.fillStyle = "#eabd90"; g.fillRect(X(wall - 7), Y(-172), 7 * k, 176 * k); for (let i = 0; i < 16; i++) { const y = -164 + r() * 156, x = left + r() * (wide - 22); box(g, X(x), Y(y), 11 * k, 4.4 * k, "#eec096", 1.5 * k); }
  box(g, X(left), Y(-8), wide * k, 12 * k, "#b98d6c");
  g.beginPath(); g.moveTo(X(left - 30), Y(-232)); g.lineTo(X(wall - 34), Y(-232)); g.lineTo(X(wall + 15), Y(-168)); g.lineTo(X(left - 30), Y(-168)); g.closePath(); fill(g, "#c9583f");
  g.save(); g.clip(); for (let y = -226, i = 0; y < -166; y += 12, i++) for (let x = left - 24 + (i % 2) * 8; x < wall + 20; x += 16) { g.beginPath(); g.arc(X(x), Y(y), 8 * k, 0, Math.PI); g.lineWidth = 1.6 * k; g.strokeStyle = "#a94432"; g.stroke(); } g.restore();
  box(g, X(left), Y(-170), (wide + 15) * k, 5 * k, "#8e3a2b");
  const wx = wall - 52; box(g, X(wx - 24), Y(-142), 48 * k, 50 * k, "#fbefd2", 3 * k); box(g, X(wx - 19), Y(-137), 38 * k, 40 * k, "#7eb7c4"); g.beginPath(); g.moveTo(X(wx - 19), Y(-97)); g.lineTo(X(wx - 6), Y(-137)); g.lineTo(X(wx + 6), Y(-137)); g.lineTo(X(wx - 8), Y(-97)); g.fillStyle = "#a6d3d6"; g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(wx + s * 19), Y(-137)); g.lineTo(X(wx + s * 2), Y(-137)); g.quadraticCurveTo(X(wx + s * 7), Y(-114), X(wx + s * 19), Y(-108)); g.closePath(); fill(g, "#fff6df"); }
  box(g, X(wx - 1.6), Y(-137), 3.2 * k, 40 * k, "#fbefd2"); box(g, X(wx - 27), Y(-92), 54 * k, 10 * k, "#9a6440", 2 * k);
  for (let i = 0; i < 7; i++) { const x = X(wx - 23 + i * 7.6), y = Y(-95 - (i % 2) * 4); g.strokeStyle = "#3f7f4b"; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(x, Y(-90)); g.lineTo(x, y); g.stroke(); flower(g, x, y, 2.7 * k, ["#e8586a", "#fff6df", "#f7ab3e"][i % 3], "#ffe27a", 5); }
  });
  // The kennel, on the side of the dogs.
  const kx = half - 46; box(g, X(kx - 33), Y(-52), 66 * k, 60 * k, "#74a9c9"); g.strokeStyle = "#5c90b1"; g.lineWidth = 1.4 * k; for (const y of [-40, -26, -12]) { g.beginPath(); g.moveTo(X(kx - 33), Y(y)); g.lineTo(X(kx + 33), Y(y)); g.stroke(); }
  g.beginPath(); g.moveTo(X(kx - 42), Y(-48)); g.lineTo(X(kx), Y(-88)); g.lineTo(X(kx + 42), Y(-48)); g.lineTo(X(kx + 33), Y(-43)); g.lineTo(X(kx), Y(-75)); g.lineTo(X(kx - 33), Y(-43)); g.closePath(); fill(g, "#c9583f"); g.beginPath(); g.moveTo(X(kx - 33), Y(-44)); g.lineTo(X(kx), Y(-76)); g.lineTo(X(kx + 33), Y(-44)); g.fillStyle = "#74a9c9"; g.fill();
  g.beginPath(); g.moveTo(X(kx - 16), Y(8)); g.lineTo(X(kx - 16), Y(-20)); g.arc(X(kx), Y(-20), 16 * k, Math.PI, 0); g.lineTo(X(kx + 16), Y(8)); fill(g, "#3e2f2a"); bone(g, X(kx), Y(-51), 0.62 * k, PAPER);
  // The lawn, mown in stripes that run to the back.
  const green = g.createLinearGradient(0, hy, 0, bot); green.addColorStop(0, "#7fb457"); green.addColorStop(1, "#94c763"); g.fillStyle = green; g.fillRect(0, hy, w, h - hy);
  g.save(); g.beginPath(); g.rect(0, hy, w, h - hy); g.clip(); g.fillStyle = "#a5d371"; g.globalAlpha = 0.55; for (let i = -14; i < 14; i += 2) { const a = 36, b = 58; g.beginPath(); g.moveTo(X(i * a), hy); g.lineTo(X((i + 1) * a), hy); g.lineTo(X((i + 1) * b), bot + 8); g.lineTo(X(i * b), bot + 8); g.fill(); } g.restore();
  g.fillStyle = "#5d9448"; g.globalAlpha = 0.6; g.fillRect(0, hy, w, 4 * k); g.globalAlpha = 1;
  const deep = (bot - hy) / k;
  for (let i = 0; i < half * 0.75; i++) { const u = -half + r() * half * 2, v = 5 + r() * (deep - 8), s = (0.6 + v / deep * 0.7) * k; g.strokeStyle = r() > 0.4 ? "#6ba34a" : "#b7de81"; g.lineWidth = 1.4 * s; for (const q of [-3, 0, 3]) { g.beginPath(); g.moveTo(X(u) + q * s * 0.4, Y(v)); g.quadraticCurveTo(X(u) + q * s * 0.6, Y(v) - 3 * s, X(u) + q * 1.1 * s, Y(v) - (q ? 5 : 7) * s); g.stroke(); } }
  for (let i = 0; i < half * 0.16; i++) { const u = -half + r() * half * 2, v = 8 + r() * (deep - 14); if (Math.abs(u) < PUDDLE + 14) continue; const s = (0.55 + v / deep * 0.6) * k; flower(g, X(u), Y(v), 2.7 * s, r() > 0.35 ? "#fffaf0" : "#ffd75e", r() > 0.35 ? "#f7ab3e" : "#e58f2a"); }
  // Things that somebody left on the grass.
  yarn(g, X(-half * 0.74), Y(deep - 14), 8 * k); const bx = X(half * 0.7), by = Y(deep - 13); dot(g, bx + 1.5 * k, by + 6 * k, 8 * k, 2.4 * k, "#5d944888"); dot(g, bx, by, 7 * k, 7 * k, "#d8e04e"); g.strokeStyle = "#fbfbe4"; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(bx - 8 * k, by, 6.5 * k, -0.85, 0.85); g.moveTo(bx + 4 * k, by + 4.8 * k); g.arc(bx + 8 * k, by, 6.5 * k, 2.4, 3.9); g.stroke();
  // The ground around the puddle, wet and full of paw prints.
  g.save(); g.translate(cx, feet); g.scale(k, k); puddle(g, 13); g.fillStyle = "#7f9a48"; g.fill(); puddle(g, 7); g.fillStyle = "#93754a"; g.fill(); puddle(g, 2.4); g.fillStyle = MUD_DARK; g.fill(); puddle(g, -1.5); g.fillStyle = MUD; g.fill();
  for (const [x, y, s] of [[-83, 9, 1], [-101, 15, 0.9], [-122, 11, 1], [82, 10, 1], [103, 14, 0.9], [124, 9, 1]]) { dot(g, x, y, 3.4 * s, 2 * s, "#6d8a3f"); for (const q of [-3, 0, 3]) dot(g, x + q * s, y - 3 * s, 1.1 * s, 0.9 * s, "#6d8a3f"); }
  g.restore();
  // The flower bed under the buttons.
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, bot + 2); for (let x = 0; x <= w + 24; x += 24) g.lineTo(x, bot + Math.sin(x * 0.07) * 2.5 + 1); g.lineTo(w, h); g.fillStyle = "#4a3423"; g.fill();
  g.lineCap = "round"; for (let x = -4; x < w + 8; x += 7) { g.strokeStyle = r() > 0.5 ? "#4f8f3f" : "#6ba34a"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, bot + 5); g.quadraticCurveTo(x + 1, bot, x + (r() - 0.5) * 9, bot - 5 - r() * 7); g.stroke(); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = cx + s * (w / 2 - 14 - i * 19 * Math.min(1.5, k)), y = bot - (26 - i * 6) * Math.min(1.5, k), m = Math.min(1.5, k); g.strokeStyle = "#3f7f4b"; g.lineWidth = 2.6 * m; g.beginPath(); g.moveTo(x, bot + 5); g.quadraticCurveTo(x - s * 3, (y + bot) / 2, x, y); g.stroke(); dot(g, x - s * 5 * m, (y + bot) / 2 + 3 * m, 5.5 * m, 2.3 * m, "#4f8f3f", s * 0.6); flower(g, x, y, 5 * m, ["#e8586a", "#ffd75e", "#c99be0"][i], i === 1 ? "#b8641f" : "#ffe27a", 7); }
}
/** @param {G} g @param {number} x @param {number} y @param {number} s @param {string} color */
function bone(g, x, y, s, color) { for (const q of [-1, 1]) for (const v of [-1, 1]) dot(g, x + q * 10 * s, y + v * 3.4 * s, 4.2 * s, 4.2 * s, color); g.fillStyle = color; g.fillRect(x - 10 * s, y - 3 * s, 20 * s, 6 * s); }
/** @param {G} g @param {number} x @param {number} y @param {number} r */
function yarn(g, x, y, r) { g.strokeStyle = "#cf4a5c"; g.lineWidth = r * 0.17; g.lineCap = "round"; g.beginPath(); g.moveTo(x + r * 0.6, y + r * 0.8); g.bezierCurveTo(x + r * 2, y + r * 1.4, x + r * 2.2, y + r * 0.4, x + r * 3.4, y + r * 0.9); g.stroke(); dot(g, x, y, r, r, "#e8586a"); g.strokeStyle = "#f7949f"; for (const [a, b, c] of [[-0.5, 0.5, 1.1], [0, 0.72, 0.5], [0.45, 0.6, 1.9]]) { g.beginPath(); g.ellipse(x + a * r * 0.3, y, r * b, r * 0.8, c, 0.5, 3.4); g.stroke(); } }

// ── things that move ──

/** @param {G} g @param {Plan} p @param {number} t */
function air(g, p, t) {
  const { w, h, top, cx, hy, k } = p, sky = g.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, "#bfe4e6"); sky.addColorStop(0.55, "#dcefdc"); sky.addColorStop(1, "#fdeebf"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const sx = cx + p.half * 0.12 * k, sy = Math.max(top + 30 * k, hy - 190 * k); for (const [r, a] of [[46, 0.22], [33, 0.35], [21, 1]]) { g.globalAlpha = a; dot(g, sx, sy, r * k, r * k, "#fff3b0"); } g.globalAlpha = 1;
  for (const [i, [a, y, s]] of [[0.1, 0.12, 1], [0.55, 0.42, 0.72], [0.86, 0.08, 1.15], [0.34, 0.6, 0.6]].entries()) { const span = w + 180 * k, x = ((a * span + t * (3 + i) * k) % span) - 90 * k, Y = 14 + y * (hy - 150 * k), q = s * k; g.beginPath(); for (const [m, n, r] of [[-26, 4, 13], [-8, -5, 18], [14, -2, 15], [30, 5, 11]]) { g.moveTo(x + (m + r) * q, Y + n * q); g.arc(x + m * q, Y + n * q, r * q, 0, 7); } g.rect(x - 26 * q, Y + 3 * q, 56 * q, 13 * q); g.fillStyle = "#fffaf0"; g.fill(); }
}

/** A kite, when there is much sky above the roof, as on a phone. @param {G} g @param {Plan} p @param {number} t */
function kite(g, p, t) {
  const { cx, hy, k, top } = p, roof = hy - 238 * k; if (roof - top < 70 * k) return;
  const x = cx + (44 + Math.sin(t * 0.5) * 9) * k, y = (top + roof) / 2 + (6 + Math.sin(t * 0.8) * 6) * k; g.strokeStyle = "#8b6a4a"; g.lineWidth = 1.1 * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 6 * k, hy - 150 * k, cx - 26 * k, hy - 60 * k); g.stroke();
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(0.35 + Math.sin(t * 0.9) * 0.1); g.lineJoin = "round"; g.strokeStyle = "#cf4a5c"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 26); for (let i = 1; i <= 24; i++) g.lineTo(Math.sin(i * 0.5 - t * 3) * i * 0.28, 26 + i * 1.7); g.stroke();
  for (const i of [8, 15, 22]) { const q = Math.sin(i * 0.5 - t * 3) * i * 0.28; g.beginPath(); g.moveTo(q, 26 + i * 1.7); g.lineTo(q - 6, 23 + i * 1.7); g.lineTo(q - 6, 29 + i * 1.7); g.lineTo(q + 6, 23 + i * 1.7); g.lineTo(q + 6, 29 + i * 1.7); g.closePath(); g.fillStyle = "#ffd75e"; g.fill(); }
  g.beginPath(); g.moveTo(0, -24); g.lineTo(18, -4); g.lineTo(0, 26); g.lineTo(-18, -4); g.closePath(); g.fillStyle = "#e8586a"; g.fill(); g.beginPath(); g.moveTo(0, -24); g.lineTo(18, -4); g.lineTo(0, -4); g.lineTo(0, 26); g.lineTo(-18, -4); g.lineTo(0, -4); g.closePath(); g.fillStyle = "#ffd75e"; g.fill(); g.restore();
}

/** The washing between the house and the tree. @param {G} g @param {Plan} p @param {number} t */
function washing(g, p, t) {
  const { cx, hy, k, half } = p, a = -Math.max(100, half - 118), b = half * 0.6 - 9, y0 = -119, at = (/** @type {number} */ q) => [cx + (a + (b - a) * q) * k, hy + (y0 + Math.sin(q * Math.PI) * 11) * k];
  g.strokeStyle = "#8b6a4a"; g.lineWidth = 1.4 * k; g.beginPath(); for (let q = 0; q <= 1.001; q += 0.1) { const [x, y] = at(q); if (q) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  const items = b - a > 210 ? [0.1, 0.25, 0.4, 0.55, 0.7, 0.86] : [0.18, 0.4, 0.62, 0.84];
  for (const [i, q] of items.entries()) {
    const [x, y] = at(q), s = Math.sin(t * 1.5 + i * 1.3) * 0.09; g.save(); g.translate(x, y); g.scale(k, k); g.rotate(s);
    if (i % 3 === 0) { g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.lineTo(5, 14); g.quadraticCurveTo(15, 15, 13, 21); g.lineTo(-1, 21); g.quadraticCurveTo(-5, 20, -5, 15); g.closePath(); fill(g, i ? "#8fc4a5" : "#e8586a"); g.fillStyle = PAPER; g.fillRect(-5, 3, 10, 3); g.fillRect(-5, 9, 10, 3); }
    else if (i % 3 === 1) { g.beginPath(); g.moveTo(-15, 0); g.lineTo(15, 0); g.lineTo(15 + s * 20, 25); g.lineTo(-15 + s * 20, 25); g.closePath(); fill(g, "#fff6df"); g.fillStyle = "#74b9e0"; g.fillRect(-15, 4, 30, 3); g.fillRect(-14, 18, 29, 3); }
    else { g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.lineTo(16, 7); g.lineTo(12, 13); g.lineTo(9, 10); g.lineTo(9, 25); g.lineTo(-9, 25); g.lineTo(-9, 10); g.lineTo(-12, 13); g.lineTo(-16, 7); g.closePath(); fill(g, "#f7c65f"); for (const [m, n] of [[-4, 9], [4, 9], [0, 16], [-5, 21], [5, 21]]) dot(g, m, n, 1.5, 1.5, "#c9583f"); }
    g.fillStyle = "#a9794f"; for (const m of i % 3 === 0 ? [0] : [-6, 6]) g.fillRect(m - 1, -3, 2.2, 7); g.restore();
  }
}

/** Three small birds on the fence look at the side that is ahead. @param {G} g @param {Plan} p @param {number} t @param {boolean} calm */
function birds(g, p, t, calm) {
  for (const [i, u] of [-12, 8, 27].entries()) {
    const up = calm ? 0 : Math.max(0, Math.sin(hop * Math.PI + i * 0.4)) * hop * 7, dir = pull + Math.sin(t * 0.7 + i * 2) * 0.25 < 0 ? -1 : 1;
    g.save(); g.translate(p.cx + u * p.k, p.hy + (-58 - up) * p.k); g.scale(p.k * dir * 0.9, p.k * 0.9);
    g.strokeStyle = "#c4651f"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, 0); g.lineTo(-1, 5); g.moveTo(2, 0); g.lineTo(2, 5); g.stroke();
    const c = ["#4d7fa6", "#c9583f", "#8a6b52"][i]; g.beginPath(); g.moveTo(-5, -4); g.lineTo(-14, -1); g.lineTo(-6, 0); fill(g, c); dot(g, 0, -5, 7, 6.4, c); dot(g, 2.4, -3, 4.4, 4, "#fbe9c8"); g.beginPath(); g.moveTo(6, -8); g.lineTo(11, -6.4); g.lineTo(6, -5); fill(g, "#f7ab3e"); dot(g, 3.4, -8, 1.1, 1.3, INK); dot(g, -2.4, -4.6, 3.6, 2.6, "#00000022", 0.3); g.restore();
  }
}

/** The two lines that the flag must cross: a pole behind the puddle, a peg in front of it. @param {G} g @param {number} t */
function lines(g, t) {
  for (const [s, color] of /** @type {[number, string][]} */ ([[-1, TEAM.left], [1, TEAM.right]])) {
    const x = s * LINE; g.setLineDash([4, 4]); g.lineCap = "butt"; g.lineWidth = 2.2; g.strokeStyle = "#fff6dfb0"; g.beginPath(); g.moveTo(x, -16); g.lineTo(x, 19); g.stroke(); g.setLineDash([]);
    box(g, x - 2.4, -104, 4.8, 88, PAPER, 2, 0); g.save(); g.beginPath(); g.roundRect(x - 2.4, -104, 4.8, 88, 2); g.clip(); g.fillStyle = color; for (let y = -102; y < -16; y += 14) { g.beginPath(); g.moveTo(x - 3, y + 4); g.lineTo(x + 3, y); g.lineTo(x + 3, y + 7); g.lineTo(x - 3, y + 11); g.fill(); } g.restore();
    g.beginPath(); g.roundRect(x - 2.4, -104, 4.8, 88, 2); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke();
    const f = Math.sin(t * 2.2 + s) * 1.6; g.beginPath(); g.moveTo(x, -102); g.quadraticCurveTo(x + s * 10, -103 + f, x + s * 24, -93 + f); g.quadraticCurveTo(x + s * 10, -88 + f, x, -83); g.closePath(); fill(g, color, 1.8, INK); dot(g, x, -106, 3.4, 3.4, color); g.beginPath(); g.arc(x, -106, 3.4, 0, 7); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke();
  }
}

/** Light on the mud, and bubbles. @param {G} g @param {number} t */
function shine(g, t) {
  g.save(); puddle(g, -1.5); g.clip(); g.globalAlpha = 0.5; dot(g, -20, -9, 26, 4.2, MUD_LIGHT, -0.06); dot(g, 30, 8, 20, 3.2, MUD_LIGHT, -0.08); g.globalAlpha = 0.55; dot(g, -27, -10, 10, 1.5, "#dfe9d6", -0.06); dot(g, 37, 7, 7, 1.1, "#dfe9d6", -0.08);
  for (let i = 0; i < 4; i++) { const v = (t * 0.32 + i * 0.27) % 1, x = [-38, 8, 24, -8][i], y = [5, -4, -9, 10][i]; g.globalAlpha = 0.6 * (1 - v); g.lineWidth = 1.2; g.strokeStyle = MUD_LIGHT; g.beginPath(); g.ellipse(x, y, 2 + v * 11, 0.8 + v * 3.6, 0, 0, 7); g.stroke(); if (v < 0.3) { g.globalAlpha = 0.9; dot(g, x, y - 1, 2.4 * (v / 0.3), 2 * (v / 0.3), MUD_LIGHT); } }
  g.restore();
}

/** The frog on the stone is the referee. @param {G} g @param {State} s @param {number} t */
function frog(g, s, t) {
  const look = clamp(pull * 2, -1, 1), up = s.phase === "over" && s.won !== "none" && s.won ? (s.won === "left" ? -1 : 1) : 0, puff = croak * Math.abs(Math.sin(croak * 9)) * 4 + Math.max(0, Math.sin(t * 1.3) - 0.8) * 5;
  g.save(); g.translate(0, 41); g.lineJoin = "round"; g.lineCap = "round";
  dot(g, 1, 2, 24, 4.6, "#5d944899"); g.beginPath(); g.ellipse(0, -2, 21, 6.4, 0, 0, 7); fill(g, "#b3b1a3", 2, INK); dot(g, -5, -4.4, 10, 2, "#d0cebf");
  if (up) { g.beginPath(); g.moveTo(up * 8, -13); g.lineTo(up * 21, -27); g.lineWidth = 6.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.2; g.strokeStyle = "#6fae4c"; g.stroke(); g.beginPath(); g.arc(up * 25, -34, 8.6, 0, 7); fill(g, up < 0 ? TEAM.left : TEAM.right, 2, INK); }
  for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 11, -7, 6.4, 4.8, q * 0.5, 0, 7); fill(g, "#5c9a3f", 2, INK); }
  g.beginPath(); g.ellipse(0, -13, 13, 10.4, 0, 0, 7); fill(g, "#6fae4c", 2, INK); dot(g, 0, -8.4, 8 + puff * 0.5, 4.6 + puff * 0.5, "#dcebad");
  for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 7, -23, 5.2, 0, 7); fill(g, "#6fae4c", 2, INK); dot(g, q * 7, -23.4, 3.5, 3.5, "#fffdf4"); dot(g, q * 7 + look * 1.5, -23.2, 1.7, 2.2, INK); }
  g.beginPath(); g.moveTo(-7, -15); g.quadraticCurveTo(0, up || croak > 0.1 ? -10 : -12.4, 7, -15); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke(); g.restore();
}

/** @param {G} g @param {Plan} p @param {number} slack @param {number} t */
function rope(g, p, slack, t) {
  const end = FIRST + (p.n - 1) * GAP + 6, shift = pull * LINE, y = (/** @type {number} */ x) => ROPE * (1 - slack) + slack * (3 + Math.sin(x * 0.07) * 4) + (1 - slack) * (Math.sin(x * 0.045 + t * 40) * kickSize() * 1.6 + (1 - clamp(Math.abs(x) / 80)) * (1 - tension) * 7);
  g.beginPath(); g.moveTo(shift - end - 12, -2); g.quadraticCurveTo(shift - end - 13, y(-end) * 0.5, shift - end, y(-end)); for (let x = -end; x <= end; x += 8) g.lineTo(shift + x, y(x)); g.quadraticCurveTo(shift + end + 13, y(end) * 0.5, shift + end + 12, -2);
  g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 7.4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = "#e9c583"; g.stroke(); g.lineCap = "butt"; g.setLineDash([2.4, 5]); g.strokeStyle = "#bf9350"; g.stroke(); g.setLineDash([]);
  // The flag, a red cloth with a knot.
  const fy = y(0), sway = clamp(-speed * 0.5, -0.7, 0.7) + Math.sin(t * 2.4) * 0.07, low = 1 - slack * 0.45; g.save(); g.translate(shift, fy); g.rotate(sway * (1 - slack)); g.beginPath(); g.moveTo(-3, 1); g.quadraticCurveTo(-14, 11 * low, -13, 25 * low); g.quadraticCurveTo(-6, 21 * low, 0, 31 * low); g.quadraticCurveTo(6, 21 * low, 13, 25 * low); g.quadraticCurveTo(14, 11 * low, 3, 1); g.closePath(); fill(g, "#d9483b", 2.2, INK);
  for (const [x, v] of [[-7, 14], [0, 11], [7, 14], [-4, 20], [4, 20]]) dot(g, x, v * low, 1.5, 1.5, PAPER); g.beginPath(); g.ellipse(0, 0, 5.4, 5.8, 0, 0, 7); fill(g, "#d9483b", 2.2, INK); g.restore();
}
let tension = 0; const kickSize = () => Math.abs(kick);

/** A paper label. @param {G} g @param {string} s @param {number} x @param {number} y @param {number} size @param {string} color @param {number} w */
function label(g, s, x, y, size, color, w) {
  g.font = `700 ${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; const wide = Math.min(w - 12, g.measureText(s).width + size), at = clamp(x, wide / 2 + 6, w - wide / 2 - 6);
  g.beginPath(); g.roundRect(at - wide / 2, y - size * 0.8, wide, size * 1.6, size * 0.45); g.moveTo(x - 5, y + size * 0.8); g.lineTo(x, y + size * 1.2); g.lineTo(x + 5, y + size * 0.8); g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.beginPath(); g.roundRect(at - wide / 2, y - size * 0.8, wide, size * 1.6, size * 0.45); g.stroke(); g.fillStyle = INK; g.fillText(s, at, y + size * 0.1, w - 12 - size);
}

/** Where the fallen ones sit, seen from the side they come from, and how deep. The first one goes the farthest. */
const SEATS = [[-37, 6, 35], [1, 10, 35], [38, 6, 35], [-18, -8, 19], [21, -8, 19]];

/** Draws one picture. `top` and `bot`: the free space between the board and the buttons. `calm`: the player asked for less motion.
 * @param {G} g @param {number} w @param {number} h @param {number} top @param {number} bot @param {number} t @param {number} dt @param {State} s @param {boolean} calm */
export function draw(g, w, h, top, bot, t, dt, s, calm) {
  const p = plan = lay(w, h, top, bot), { k, cx, feet, n } = p, now = calm ? 0 : t, dpr = g.getTransform().a, key = [w, h, top, bot, dpr].join();
  if (key !== backKey || !back) { backKey = key; back = document.createElement("canvas"); back.width = Math.round(w * dpr); back.height = Math.round(h * dpr); const b = /** @type {G} */ (back.getContext("2d")); b.scale(dpr, dpr); garden(b, p); }
  // Glide to the state.
  const over = s.phase === "over", side = over && (s.won === "left" || s.won === "right") ? s.won : null, loser = side === "left" ? "right" : side === "right" ? "left" : null;
  own = s.yourSide;
  overT = over ? overT + dt : 0;
  const lead = clamp(s.right - s.left, -1, 1), goal = Math.abs(lead) === 1 ? lead * 1.08 : lead, was = pull; pull += (goal - pull) * (1 - Math.exp(-dt * (over ? 9 : 6))); speed = dt ? (pull - was) / dt : 0;
  const fade = (/** @type {number} */ v, /** @type {number} */ long) => Math.max(0, v - dt / long); kick = Math.sign(kick) * fade(Math.abs(kick), 0.4); hop = fade(hop, 0.45); croak = fade(croak, 0.7);
  const want = s.phase === "running" ? 1 : 0; tension += (want - tension) * (1 - Math.exp(-dt * 5));
  const slack = over ? smooth((overT - (side ? 0.3 : 0.1)) / 0.45) : 0;

  air(g, p, now); kite(g, p, now); g.drawImage(back, 0, 0, w, h); washing(g, p, now); birds(g, p, now, calm);
  g.save(); g.translate(cx, feet); g.scale(k, k); lines(g, now); shine(g, now); g.restore();

  /** @type {{ a: Animal, dir: number, pose: import("./animals.js").Pose, X: number, G: number, arc: number, e: number, coat: import("./animals.js").Coat }[]} */
  const flying = [], /** @type {typeof flying} */ standing = [];
  for (const a of [...teams.left, ...teams.right]) {
    if (a.i >= n) continue;
    const dir = a.side === "left" ? -1 : 1, falls = a.side === loser && overT > (calm ? 0 : 0.28 + a.i * 0.17), from = a.q;
    a.tug = fade(a.tug, 0.55); a.q = falls || a.side !== loser && a.q > 0 && over ? Math.min(1, a.q + dt / 0.5) : Math.max(0, a.q - dt / 0.5); if (calm) a.q = falls ? 1 : 0;
    if (a.q === 1 && from < 1) { a.mud = 1; a.soaked = true; splash(a.i); if (!calm) for (let i = 0; i < 20; i++) { const v = Math.random() * 6.3; bits.push({ x: cx + (dir * SEATS[a.i][0] + Math.cos(v) * 18) * k, y: feet + SEATS[a.i][1] * k, vx: Math.cos(v) * (40 + Math.random() * 90) * k, vy: -(90 + Math.random() * 190) * k, r: (1.5 + Math.random() * 3.6) * k, color: i % 3 ? MUD : MUD_LIGHT, age: 0, life: 1.1, spin: 0 }); } }
    if (a.q < 1) a.soaked = false; if (!over) a.mud = fade(a.mud, 5);
    const x0 = dir * (FIRST + a.i * GAP) + pull * LINE, [sx, sy, deep] = SEATS[a.i], e = a.q, arc = Math.sin(Math.PI * e), glad = side === a.side ? smooth((overT - 0.55) / 0.3) : 0, jump = glad && !calm ? Math.abs(Math.sin(t * 6.5 + a.i * 1.1)) * 11 * glad : 0;
    const X = x0 + (dir * sx - x0) * e, G = sy * e, sink = deep * smooth((e - 0.65) / 0.35);
    a.x = cx + X * k; a.y = feet + (G + sink - arc * 46 - jump) * k;
    const strain = tension * (0.5 + Math.sin(now * 5.2 + a.i * 0.9 + dir) * 0.06), heave = side && !glad ? (a.side === side ? 1 : 0.8) * (1 - e) : 0;
    /** @type {import("./animals.js").Pose} */
    const pose = { lean: Math.max(0.12, strain, heave * 0.9) * (1 - glad) * (1 - e) + 0.05, tug: Math.max(heave, calm ? (a.tug > 0.4 ? 0.6 : 0) : Math.sin(Math.min(1, (1 - a.tug) * 4 + 0.15) * Math.PI / 2) * a.tug), cheer: e > 0 ? (e < 1 ? 0.5 * Math.sin(Math.PI * e) : 0) : glad, mud: a.mud, soaked: a.soaked, blink: Math.sin(now * 0.9 + a.i * 2.1 + dir) > 0.985, sway: Math.sin(now * (glad ? 13 : 2.6) + a.i) };
    (e > 0 ? flying : standing).push({ a, dir, pose, X, G, arc, e, coat: (dir < 0 ? CATS : DOGS)[a.i] });
  }
  const place = (/** @type {{ a: Animal, dir: number, arc: number }} */ o) => { g.translate(o.a.x, o.a.y); g.scale(-o.dir * k, k); g.rotate(o.arc * 0.75); };
  for (const o of standing) { g.globalAlpha = 0.22; dot(g, o.a.x + o.dir * 5 * k, feet + 1 * k, 25 * k, 4.6 * k, "#24401c"); g.globalAlpha = 1; }
  for (const o of standing.reverse()) { g.save(); place(o); if (o.pose.cheer > 0.4) arms(g, o.coat, o.pose); body(g, o.coat, o.pose); g.restore(); }
  g.save(); g.translate(cx, feet); g.scale(k, k); rope(g, p, slack, now); g.restore();
  for (const o of standing) if (o.pose.cheer <= 0.4) { g.save(); place(o); arms(g, o.coat, o.pose); g.restore(); }
  for (const o of flying.sort((a, b) => a.G - b.G)) {
    const mx = cx + o.X * k, my = feet + o.G * k; g.save();
    if (o.e > 0.55) { g.beginPath(); g.rect(0, 0, w, my); g.ellipse(mx, my, 27 * k, 6 * k, 0, 0, 7); g.clip(); }
    place(o); body(g, o.coat, o.pose); arms(g, o.coat, o.pose); g.restore();
    if (o.e === 1) { g.lineCap = "round"; g.lineWidth = 3.4 * k; g.strokeStyle = MUD_LIGHT; g.beginPath(); g.ellipse(mx, my + 0.5 * k, 27 * k, 6.4 * k, 0, 0.25, Math.PI - 0.25); g.stroke(); g.lineWidth = 1.6 * k; g.strokeStyle = MUD_DARK; g.beginPath(); g.ellipse(mx, my + 1.5 * k, (31 + Math.sin(now * 3 + o.a.i) * 2) * k, 8 * k, 0, 0.4, Math.PI - 0.4); g.stroke(); }
  }
  g.save(); g.translate(cx, feet); g.scale(k, k); frog(g, s, now); g.restore();

  // Mud, grass and petals in the air.
  if (s.youWon && over && !calm && overT > 0.5 && overT < 3.4 && Math.random() < dt * 34) bits.push({ x: Math.random() * w, y: top - 10, vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 70, r: 4 + Math.random() * 3.5, color: ["#e8586a", "#ffd75e", "#fffaf0", "#c99be0"][Math.floor(Math.random() * 4)], age: 0, life: 4, spin: 1 });
  bits = calm ? [] : bits.filter((b) => (b.age += dt) < b.life && b.y < bot + 10).slice(-260);
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.spin) b.vx = Math.sin(b.age * 3 + b.r * 9) * 46; else b.vy += 460 * k * dt; g.globalAlpha = Math.min(1, (b.life - b.age) * 4); dot(g, b.x, b.y, b.r, b.spin ? b.r * Math.abs(Math.sin(b.age * 4 + b.r)) * 0.7 + 1 : b.r, b.color, b.spin ? b.age * 2 : 0); }
  g.globalAlpha = 1;
  // The names, last, so that nothing covers them.
  const size = clamp(9.5 * k, 14, 20);
  tags = tags.filter((x) => (x.age += dt) < 2.1);
  for (const x of tags) if (!x.wide) hang(g, x, size, p);
  if (own && !tags.some((x) => x.mine && x.side === own) && !(over && bot - top < 300)) { const a = teams[own][0], arc = a.q > 0 && a.q < 1; if (!arc) label(g, "You", a.x - (own === "left" ? 1 : -1) * (a.q ? 4 : 14) * k, Math.max(top + size, a.y - 106 * k - size * 0.6), size, PAPER, w); }
  for (const x of tags) { const up = calm ? 0 : (1 - Math.exp(-x.age * 5)) * 7 * k; g.globalAlpha = clamp((2.1 - x.age) * 3); label(g, x.text, x.x, Math.max(top + size, x.y - up), size, x.side === "left" ? TEAM.left : TEAM.right, w); g.globalAlpha = 1; }
}

/** Finds a free place for a new name: over its animal, then in a row above, then next to it, then lower. Many moves can come at once, and each name is seen.
 * If all is full, the name goes over the oldest one. @param {G} g @param {Tag} tag @param {number} size @param {Plan} p */
function hang(g, tag, size, { w, top, k, n, cx, feet }) {
  g.font = `700 ${size}px ${FONT}`; const wideOf = (/** @type {string} */ s) => Math.min(w - 12, g.measureText(s).width + size), inside = (/** @type {number} */ x, /** @type {number} */ wide) => clamp(x, wide / 2 + 6, w - wide / 2 - 6);
  const over = (/** @type {Side} */ side, /** @type {number} */ slot) => { const a = teams[side][Math.min(slot, n - 1)]; return { x: a.x - (side === "left" ? 1 : -1) * 14 * k, y: Math.max(top + size, a.y - 102 * k - size * 0.6) }; };
  const high = size * 1.75, out = tag.side === "left" ? -1 : 1, at = over(tag.side, tag.slot), wide = wideOf(tag.text), others = tags.filter((o) => o.wide);
  const taken = others.map((o) => ({ x: inside(o.x, o.wide), y: o.y, wide: o.wide })); if (own && !tag.mine) { const you = over(own, 0), long = wideOf("You"); taken.push({ x: inside(you.x, long), y: you.y, wide: long }); }
  const up = Math.floor((at.y - top - size) / high), down = Math.floor((feet - at.y) / high), above = [...Array(up + 1).keys()], all = [...above, ...Array.from({ length: Math.max(0, down) }, (_, i) => -1 - i)];
  if (!tag.mine && tag.slot % 2 && up) above.push(...above.splice(0, 1)); // every other animal has its name one row higher
  for (const [rows, home] of /** @type {[number[], boolean][]} */ ([[above, true], [all, true], [all, false]])) for (let far = 0; far < (home ? w / 2 : w); far += 12) for (const shift of far ? [out * far, -out * far] : [0]) for (const row of rows) {
    const x = at.x + shift, y = at.y - row * high; if (far && (x !== inside(x, wide) || home && (x - cx) * out < wide / 2)) continue; // in the window, and on the side of the team while it has room
    if (taken.every((o) => Math.abs(o.x - inside(x, wide)) >= (o.wide + wide) / 2 + 3 || Math.abs(o.y - y) >= high * 0.94)) { Object.assign(tag, { x, y, wide }); return; }
  }
  const old = others.filter((o) => o.side === tag.side && o.age > 0.3).sort((a, b) => b.age - a.age)[0]; Object.assign(tag, old ? { x: old.x, y: old.y, wide } : { ...at, wide }); if (old) old.age = 9;
}
