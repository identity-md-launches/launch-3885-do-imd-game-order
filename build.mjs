// Writes the finished website to dist/. It needs Node 20 or newer and no packages.
//   node build.mjs           writes dist/ again
//   node build.mjs --check   writes nothing, and fails when dist/ is not the same as the source
import { cp, mkdir, readdir, readFile, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url)), dist = join(root, "dist");
const files = ["index.html", "game.css", "game.js", "scenes.js", "animals.js", "sound.js", "arcade.js", "engine.js", "favicon.svg", "cover.webp", "fonts/grandstander-latin-wght-normal.woff2", "fonts/OFL.txt", "LICENSE"];
const stop = (why) => { console.error(`Build stopped: ${why}`); process.exit(1); };

// Every address in the page, the styles and the scripts must be relative and must be one of the files above.
for (const name of files.filter((f) => /\.(html|css|js)$/.test(f))) {
  const text = await readFile(join(root, name), "utf8"), found = [...text.matchAll(/(?:href|src|content)="(\.?\/[^"]*|https?:[^"]*)"|url\("([^"]+)"\)|from "([^"]+)"/g)].map((m) => m[1] ?? m[2] ?? m[3]);
  for (const path of found) if (!path.startsWith("./") || !files.includes(path.slice(2))) stop(`${name} points to ${path}`);
}
if (!(await readFile(join(root, "index.html"), "utf8")).includes('window.SETTINGS = { kind: "tug", size: 0 };')) stop("the settings in index.html are not tug and 0");

if (process.argv.includes("--check")) {
  const there = (await readdir(dist, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).length;
  if (there !== files.length) stop(`dist/ has ${there} files, not ${files.length}`);
  for (const name of files) if (!(await readFile(join(root, name))).equals(await readFile(join(dist, name)).catch(() => Buffer.alloc(0)))) stop(`dist/${name} is old. Run node build.mjs`);
  console.log(`dist/ is the same as the source (${files.length} files)`);
} else {
  await rm(dist, { recursive: true, force: true });
  let bytes = 0;
  for (const name of files) { await mkdir(dirname(join(dist, name)), { recursive: true }); await cp(join(root, name), join(dist, name)); bytes += (await stat(join(root, name))).size; }
  console.log(`dist/ written: ${files.length} files, ${(bytes / 1024).toFixed(0)} KB`);
}
