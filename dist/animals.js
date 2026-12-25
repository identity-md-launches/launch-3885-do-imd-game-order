// @ts-check
// The cats and the dogs. Everything is drawn from paths, in a space of its own:
// the paws stand on y = 0, the rope runs at y = ROPE, and the animal looks to the right.
// A dog on the right side of the puddle is the same drawing in a mirror.

/** @typedef {CanvasRenderingContext2D} G */
/**
 * @typedef {object} Coat
 * @property {"cat" | "dog"} kind
 * @property {string} fur @property {string} dark @property {string} belly
 * @property {string} [eye] @property {string} [earTone]
 * @property {"stripes" | "mask" | "patches" | "socks" | "spots" | "saddle" | "shaggy" | "plain"} mark
 * @property {"up" | "flop"} [ears]
 */
/**
 * @typedef {object} Pose
 * @property {number} lean 0 stands, 1 hangs in the rope
 * @property {number} tug 0 to 1, the pull that happens now
 * @property {number} cheer 0 holds the rope, 1 paws in the air
 * @property {number} mud 0 clean, 1 muddy
 * @property {boolean} soaked sits in the puddle
 * @property {boolean} blink
 * @property {number} sway -1 to 1, for the tail and the ears
 */

export const INK = "#35241a";
export const MUD = "#7c5535", MUD_DARK = "#5b3d26", MUD_LIGHT = "#a47a50";
export const TEAM = { left: "#f7ab3e", right: "#74b9e0" };
export const ROPE = -40;

/** @type {Coat[]} */
export const CATS = [
  { kind: "cat", fur: "#ee9440", dark: "#c4651f", belly: "#ffe7c4", eye: "#4c7a35", mark: "stripes" },
  { kind: "cat", fur: "#4a4653", dark: "#2f2c37", belly: "#fbf7ee", eye: "#d8c02f", mark: "socks" },
  { kind: "cat", fur: "#f6ecd9", dark: "#7a5a46", belly: "#fffaf0", eye: "#3f86b5", mark: "mask" },
  { kind: "cat", fur: "#9aa7b0", dark: "#6b7983", belly: "#e9eef0", eye: "#b8761c", mark: "stripes" },
  { kind: "cat", fur: "#fbf5e8", dark: "#e08a3a", belly: "#fffdf6", eye: "#4c7a35", mark: "patches" },
];
/** @type {Coat[]} */
export const DOGS = [
  { kind: "dog", fur: "#b77440", dark: "#7f4a24", belly: "#f6dfbd", mark: "plain", ears: "flop" },
  { kind: "dog", fur: "#fbf6ea", dark: "#3f3a40", belly: "#ffffff", mark: "spots", ears: "flop" },
  { kind: "dog", fur: "#e3a860", dark: "#c17f38", belly: "#fff1d8", mark: "plain", ears: "up" },
  { kind: "dog", fur: "#a9adae", dark: "#7f8587", belly: "#eceae2", mark: "shaggy", ears: "flop" },
  { kind: "dog", fur: "#5a4a44", dark: "#3a2f2b", belly: "#dc9a58", mark: "saddle", ears: "up" },
];

/** @param {G} g @param {string} fill @param {number} [line] */
const paint = (g, fill, line = 2.4) => { g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
/** @param {G} g @param {number} x @param {number} y @param {number} rx @param {number} ry @param {string} fill @param {number} [line] @param {number} [turn] */
const oval = (g, x, y, rx, ry, fill, line = 2.4, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); paint(g, fill, line); };
/** A limb: a thick line with an ink edge. @param {G} g @param {number[]} p x0 y0 cx cy x1 y1 @param {number} w @param {string} fill */
const limb = (g, p, w, fill) => {
  for (const [width, color] of /** @type {[number, string][]} */ ([[w + 4.4, INK], [w, fill]])) {
    g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.lineWidth = width; g.strokeStyle = color; g.stroke();
  }
};

/** Where the joints are for a pose. @param {Pose} p */
function joints(p) {
  const L = p.lean + p.tug * 0.45, drop = p.tug * 4;
  return {
    hip: [-6 - 13 * L, -21 + 4 * L + drop], neck: [-7 - 25 * L, -44 + 7 * L + drop], head: [-5 - 29 * L, -68 + 10 * L + drop],
    front: [14 + 5 * L, -2], back: [-7 + 4 * L, -2], tilt: -0.24 * L + p.tug * 0.06, L,
  };
}

/** Everything behind the rope: tail, legs, body and head. @param {G} g @param {Coat} c @param {Pose} p */
export function body(g, c, p) {
  const j = joints(p), cat = c.kind === "cat", [hx, hy] = j.hip, [nx, ny] = j.neck, sock = c.mark === "socks" ? c.belly : c.mark === "mask" ? c.dark : c.fur;
  g.lineCap = "round"; g.lineJoin = "round";
  // Tail: a cat's is long and curls, a dog's is short and wags.
  if (cat) { limb(g, [hx - 6, hy + 5, hx - 27, hy + 11, hx - 24 + p.sway * 5, hy - 17], 5.5, c.mark === "mask" || c.mark === "patches" ? c.dark : c.fur); }
  else limb(g, [hx - 7, hy + 1, hx - 19, hy - 1, hx - 19 + p.sway * 7, hy - 16], c.mark === "shaggy" ? 9 : 6.5, c.mark === "spots" ? c.fur : c.dark);
  // Legs braced against the grass.
  limb(g, [hx + 1, hy + 4, hx - 1, -8, j.back[0], j.back[1] - 1], 9, c.dark === c.fur ? c.dark : c.fur);
  oval(g, j.back[0] + 3, -3, 7.5, 4.4, sock);
  limb(g, [hx + 4, hy + 4, (hx + j.front[0]) / 2 + 5, hy - 1, j.front[0], j.front[1] - 2], 10, c.fur);
  oval(g, j.front[0] + 3.5, -3.4, 8.2, 4.8, sock);
  // Body, with the belly on the side of the puddle.
  limb(g, [hx, hy, (hx + nx) / 2 - 2, (hy + ny) / 2, nx, ny], 23, c.fur);
  g.save(); g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + nx) / 2 - 2, (hy + ny) / 2, nx, ny); g.lineWidth = 12; g.strokeStyle = c.belly; g.translate(5.2, 1); g.stroke(); g.restore();
  if (c.mark === "stripes") { g.strokeStyle = c.dark; g.lineWidth = 2.6; for (const k of [0.15, 0.5, 0.85]) { const x = hx + (nx - hx) * k - 11, y = hy + (ny - hy) * k; g.beginPath(); g.moveTo(x + 0.5, y); g.quadraticCurveTo(x + 4, y + 1.5, x + 8, y - 0.5); g.stroke(); } }
  if (c.mark === "patches") { oval(g, hx - 6, hy - 4, 5, 6.5, c.dark, 0); oval(g, nx - 6, ny + 9, 4, 4, "#4a4653", 0); }
  if (c.mark === "spots") for (const [x, y, r] of [[-7, -2, 3.2], [-8, -12, 2.4], [-3, -19, 2.8], [-1, 4, 2.2]]) oval(g, hx + x, hy + y, r, r * 0.9, c.dark, 0);
  if (c.mark === "saddle") { g.beginPath(); g.moveTo(hx - 9, hy - 2); g.quadraticCurveTo((hx + nx) / 2 - 12, (hy + ny) / 2, nx - 9, ny + 2); g.lineWidth = 6; g.strokeStyle = c.dark; g.stroke(); }
  if (p.mud > 0.02) { g.globalAlpha = Math.min(1, p.mud * 1.6); for (const [x, y, r] of [[-6, 1, 5], [4, -6, 4], [-3, -13, 4.5], [6, 5, 5]]) oval(g, hx + x, hy + y, r, r * 0.85, MUD, 0); g.globalAlpha = 1; }
  neckwear(g, c, nx, ny);
  g.save(); g.translate(j.head[0], j.head[1]); g.rotate(j.tilt); (cat ? catHead : dogHead)(g, c, p); g.restore();
}

/** Cats have a collar with a bell, dogs a tied cloth. Both in the colour of the team. @param {G} g @param {Coat} c @param {number} x @param {number} y */
function neckwear(g, c, x, y) {
  if (c.kind === "cat") { limb(g, [x - 8, y - 2, x + 2, y + 4, x + 11, y - 2], 4, TEAM.left); oval(g, x + 8, y + 4.5, 3.2, 3.2, "#ffe27a", 1.8); return; }
  g.beginPath(); g.moveTo(x - 11, y - 5); g.quadraticCurveTo(x, y + 2, x + 12, y - 5); g.lineTo(x + 8, y + 11); g.closePath(); paint(g, TEAM.right, 2.2);
}

/** The paws on the rope, or in the air. @param {G} g @param {Coat} c @param {Pose} p */
export function arms(g, c, p) {
  const j = joints(p), [nx, ny] = j.neck, up = p.cheer, sock = c.mark === "socks" ? c.belly : c.mark === "mask" ? c.dark : c.fur;
  g.lineCap = "round"; g.lineJoin = "round";
  for (const [i, reach] of [[0, 17], [1, 6]]) {
    const hold = [reach - 9 * j.L, ROPE + (i ? 1 : -0.5)], air = [nx + (i ? -27 : 31), ny - 33 + p.sway * 3], x = hold[0] + (air[0] - hold[0]) * up, y = hold[1] + (air[1] - hold[1]) * up;
    limb(g, [nx + (i ? 1 : 4), ny + 6, (nx + x) / 2 + 2, (ny + y) / 2 + 9 * (1 - up), x, y], 7.5, i || c.mark !== "saddle" ? c.fur : c.belly);
    oval(g, x, y, 5.4, 5.2, sock, 2.2);
  }
}

/** @param {G} g @param {Pose} p @param {number} x1 @param {number} x2 @param {number} y @param {string} [iris] */
function eyes(g, p, x1, x2, y, iris) {
  g.lineWidth = 2.4; g.strokeStyle = INK;
  const strain = p.tug > 0.25 && !p.soaked, glad = p.cheer > 0.5;
  for (const [i, x] of [x1, x2].entries()) {
    g.beginPath();
    if (strain) { const k = i ? -1 : 1; g.moveTo(x - 3 * k, y - 3); g.lineTo(x + 2.6 * k, y); g.lineTo(x - 3 * k, y + 3); g.stroke(); }
    else if (glad) { g.arc(x, y + 1.5, 3.6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (p.blink) { g.arc(x, y - 1.5, 3.4, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
    else if (iris) { oval(g, x, y, 4, 4.8, "#fffdf4", 1.8); oval(g, x + 0.9, y + 0.4, 2.7, 3.7, iris, 0); oval(g, x + 1, y + 0.5, 1.4, 3, INK, 0); oval(g, x + 0.2, y - 1.6, 0.9, 0.9, "#fff", 0); }
    else { oval(g, x, y, 2.9, 3.6, INK, 0); oval(g, x + 0.8, y - 1.3, 1.1, 1.1, "#fff", 0); }
  }
}

/** Mud that runs down from the top of the head. @param {G} g @param {Pose} p @param {number} rx @param {number} ry */
function mudCap(g, p, rx, ry) {
  if (p.mud < 0.02) return;
  g.save(); g.globalAlpha = Math.min(1, p.mud * 1.6); g.beginPath(); g.moveTo(-rx * 0.98, -ry * 0.2);
  g.bezierCurveTo(-rx * 1.02, -ry * 1.25, rx * 1.02, -ry * 1.25, rx * 0.95, -ry * 0.3);
  g.quadraticCurveTo(rx * 0.86, ry * 0.12, rx * 0.72, -ry * 0.34); g.quadraticCurveTo(rx * 0.45, -ry * 0.62, rx * 0.3, -ry * 0.44); g.quadraticCurveTo(rx * 0.18, -ry * 0.22, rx * 0.06, -ry * 0.5);
  g.quadraticCurveTo(-rx * 0.2, -ry * 0.62, -rx * 0.34, -ry * 0.3); g.quadraticCurveTo(-rx * 0.5, ry * 0.42, -rx * 0.62, -ry * 0.1); g.quadraticCurveTo(-rx * 0.8, -ry * 0.4, -rx * 0.98, -ry * 0.2);
  paint(g, MUD, 1.8); oval(g, -rx * 0.25, -ry * 0.78, 4.5, 1.8, MUD_LIGHT, 0, -0.2); g.restore();
}

/** @param {G} g @param {Coat} c @param {Pose} p */
function catHead(g, c, p) {
  const ear = c.mark === "mask" ? c.dark : c.fur, flat = p.tug * 5 + (p.soaked ? 4 : 0);
  for (const [k, x] of [[-1, -12], [1, 11]]) {
    g.beginPath(); g.moveTo(x - 9, -9); g.quadraticCurveTo(x + k * 3 - 5, -24, x + k * (4 + flat * 0.7), -32 + flat); g.quadraticCurveTo(x + k * 5 + 6, -22, x + 9, -9); paint(g, c.mark === "patches" && k > 0 ? c.dark : ear);
    g.beginPath(); g.moveTo(x - 4, -14); g.lineTo(x + k * (3.4 + flat * 0.6), -26 + flat); g.lineTo(x + 5, -14); g.fillStyle = "#f3a9a0"; g.fill();
  }
  oval(g, 0, 0, 23, 19.5, c.fur);
  g.save(); g.beginPath(); g.ellipse(0, 0, 21.8, 18.3, 0, 0, 7); g.clip();
  if (c.mark === "mask") oval(g, 9, 5, 15, 13, c.dark, 0);
  else oval(g, 8, 10, 14, 10, c.belly, 0);
  if (c.mark === "patches") { oval(g, 13, -13, 13, 11, c.dark, 0); oval(g, -19, -3, 9, 10, "#4a4653", 0); }
  if (c.mark === "socks") { g.beginPath(); g.moveTo(8, -9); g.lineTo(2, 6); g.lineTo(14, 6); g.fillStyle = c.belly; g.fill(); }
  if (c.mark === "stripes") { g.strokeStyle = c.dark; g.lineWidth = 3; for (const [x, y, a, b] of [[-1, -19, -1, -11], [6, -19, 6, -9], [13, -18, 13, -11], [-23, -2, -14, -1], [-22, 5, -13, 4.5]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); } }
  g.restore();
  eyes(g, p, -2, 16, -1, c.eye);
  g.strokeStyle = INK; g.lineWidth = 1.3; g.globalAlpha = 0.75;
  for (const [x, y, a, b] of [[-5, 7, -21, 5], [-5, 9.5, -20, 12], [18, 7, 32, 4.5], [18, 9.5, 31, 12]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b + p.sway); g.stroke(); }
  g.globalAlpha = 1;
  const line = c.mark === "mask" ? "#fff0dc" : INK;
  g.beginPath(); g.moveTo(5, 4.4); g.lineTo(11, 4.4); g.lineTo(8, 7.8); g.closePath(); paint(g, "#e98579", 1.5);
  if (p.cheer > 0.5 || p.soaked) { g.beginPath(); g.moveTo(2.5, 9); g.quadraticCurveTo(8, 11, 13.5, 9); g.quadraticCurveTo(12, 17, 8, 17); g.quadraticCurveTo(4, 17, 2.5, 9); paint(g, "#b8443d", 1.8); }
  else { g.beginPath(); g.strokeStyle = line; g.lineWidth = 1.9; if (p.tug > 0.25) { g.moveTo(3, 12.5); g.lineTo(6, 10.6); g.lineTo(8, 12.5); g.lineTo(10, 10.6); g.lineTo(13, 12.5); } else { g.moveTo(3, 9.5); g.quadraticCurveTo(5.6, 13, 8, 9.6); g.quadraticCurveTo(10.6, 13, 13, 9.5); } g.stroke(); }
  mudCap(g, p, 23, 19.5);
}

/** @param {G} g @param {Coat} c @param {Pose} p */
function dogHead(g, c, p) {
  const up = c.ears === "up", tone = c.mark === "plain" && up ? c.fur : c.dark;
  if (up) for (const [k, x] of [[-1, -10], [1, 8]]) { g.beginPath(); g.moveTo(x - 8, -9); g.quadraticCurveTo(x - 5 + k * 2, -24, x + k * 3, -30 + p.tug * 4); g.quadraticCurveTo(x + 7 + k * 2, -22, x + 8, -9); paint(g, tone); g.beginPath(); g.moveTo(x - 3, -14); g.lineTo(x + k * 2.6, -24 + p.tug * 4); g.lineTo(x + 4, -14); g.fillStyle = "#f0c3a0"; g.fill(); }
  else { g.beginPath(); g.moveTo(8, -15); g.quadraticCurveTo(19, -25, 24, -14 - p.sway * 2); g.quadraticCurveTo(24, -5, 16, -8); g.closePath(); paint(g, c.dark); }
  oval(g, -1, 0, 20.5, 19, c.fur);
  if (c.mark === "spots") { oval(g, 5, -6, 8.5, 9, c.dark, 0, 0.3); oval(g, -9, 11, 2.6, 2.4, c.dark, 0); }
  if (c.mark === "saddle") { g.save(); g.beginPath(); g.ellipse(-1, 0, 19.3, 17.8, 0, 0, 7); g.clip(); oval(g, 9, 13, 18, 13, c.belly, 0); for (const x of [3, 14]) oval(g, x, -11, 2.8, 2, c.belly, 0); g.restore(); }
  if (c.mark === "plain" && up) { g.save(); g.beginPath(); g.ellipse(-1, 0, 19.3, 17.8, 0, 0, 7); g.clip(); oval(g, 6, 14, 18, 12, c.belly, 0); g.restore(); }
  // The open mouth is under the snout, with the tongue out.
  const wide = p.cheer > 0.5 || p.soaked ? 1 : p.tug > 0.25 ? 0 : 0.6;
  if (wide) { g.beginPath(); g.moveTo(6, 11); g.quadraticCurveTo(14, 13 + 13 * wide, 22, 11); paint(g, "#a63c37", 2); g.beginPath(); g.ellipse(15, 14 + 4.5 * wide, 4, 4 + 2 * wide, -0.15, 0, 7); paint(g, "#f08d86", 1.6); }
  oval(g, 15, 6, 13, 8.8, c.mark === "saddle" ? c.belly : c.belly, 2.2);
  oval(g, 25, 1.5, 4.8, 3.9, INK, 0); oval(g, 26, 0.3, 1.5, 0.9, "#fff", 0);
  if (!wide) { g.strokeStyle = INK; g.lineWidth = 1.9; g.beginPath(); g.moveTo(8, 11); g.lineTo(11, 9); g.lineTo(14, 11); g.lineTo(17, 9); g.lineTo(20, 11); g.stroke(); }
  if (c.mark === "spots" && !(p.tug > 0.25) && p.cheer <= 0.5 && !p.blink) oval(g, 3, -5, 4.6, 5.2, "#fffdf4", 0);
  if (c.mark === "saddle" || c.mark === "spots") { if (p.tug > 0.25 || p.cheer > 0.5 || p.blink) { g.save(); oval(g, 3, -5, 5.5, 5, c.belly, 0); if (c.mark === "saddle") oval(g, 14, -6, 5, 4.6, c.belly, 0); g.restore(); } else if (c.mark === "saddle") { oval(g, 3, -5, 4.6, 5.2, "#fffdf4", 0); oval(g, 14, -6, 4.4, 5, "#fffdf4", 0); } }
  eyes(g, p, 3, 14, -5.5);
  if (!up) { g.beginPath(); g.moveTo(-9, -16); g.bezierCurveTo(-24, -19, -30 - p.sway * 3, 2, -23 - p.sway * 3, 13); g.bezierCurveTo(-17, 18, -9, 8, -7, -4); g.closePath(); paint(g, c.dark); }
  if (c.mark === "shaggy") { g.beginPath(); g.moveTo(-14, -13); g.quadraticCurveTo(-4, -27, 9, -20); g.quadraticCurveTo(19, -18, 19, -7); g.lineTo(14, -10); g.lineTo(11, -4); g.lineTo(6, -9); g.lineTo(1, -3); g.lineTo(-3, -9); g.lineTo(-9, -4); g.closePath(); paint(g, c.belly, 2); }
  mudCap(g, p, 20, 19);
}
