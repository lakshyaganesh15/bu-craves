// Generates the hero / gallery food tiles from the pixel sprites (src/lib/sprites.json).
// These are ILLUSTRATIONS, not photographs. To use real photos, put optimised WebP files in public/photos/
// and list them in src/lib/photos.ts (see scripts/optimize-photos.mjs).
import sharp from "sharp";
import { readFileSync, mkdirSync } from "node:fs";

const data = JSON.parse(readFileSync("src/lib/sprites.json", "utf8"));
const W = 480, H = 600;
const BG = [["cream", "#F7F2E8", "#E9DFC9"], ["gold", "#F2BF55", "#E0A93C"], ["olive", "#52613B", "#445232"], ["ink", "#2E2A26", "#24211E"], ["brand", "#E8785A", "#D94F30"], ["sand", "#EDE5D3", "#DDD3BC"]];
const PICK = { coffee: [0, 4], burger: [1, 3], pizza: [4, 2], momos: [2, 5], noodles: [0, 1], chai: [5, 2], samosa: [3, 1], egg: [1, 0] };
mkdirSync("public/photos/tiles", { recursive: true });

function tile(name, bgIdx) {
  const sp = data.sprites[name], pal = data.palette;
  const scale = Math.floor((W * 0.64) / sp.w);
  const sw = sp.w * scale, sh = sp.rows.length * scale;
  const ox = Math.round((W - sw) / 2), oy = Math.round((H - sh) / 2) - 10;
  const [, c1, c2] = BG[bgIdx];
  const dots = [];
  for (let y = 18; y < H; y += 36) for (let x = 18 + ((y / 36) % 2) * 18; x < W; x += 36) dots.push(`<rect x="${x}" y="${y}" width="4" height="4" fill="#000" opacity=".06"/>`);
  const rect = (r, dx, dy, fill, op) => `<rect x="${ox + r.x * scale + dx}" y="${oy + r.y * scale + dy}" width="${r.w * scale}" height="${scale}" fill="${fill}" ${op ? `opacity="${op}"` : ""}/>`;
  const runs = [];
  sp.rows.forEach((row, y) => { let x = 0; while (x < row.length) { const ch = row[x]; if (ch === ".") { x++; continue; } let w = 1; while (x + w < row.length && row[x + w] === ch) w++; runs.push({ x, y, w, ch }); x += w; } });
  const shadow = runs.map((r) => rect(r, scale, scale, "#000", 0.18)).join("");
  const body = runs.map((r) => rect(r, 0, 0, pal[r.ch])).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>${dots.join("")}${shadow}${body}</svg>`;
}
let n = 0;
for (const [name, picks] of Object.entries(PICK)) for (const b of picks) {
  await sharp(Buffer.from(tile(name, b))).webp({ quality: 82 }).toFile(`public/photos/tiles/${name}-${BG[b][0]}.webp`); n++;
}
console.log(n, "tiles written to public/photos/tiles");
