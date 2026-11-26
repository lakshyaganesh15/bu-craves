// Generates the home-page hero artwork (original, self-generated vector illustrations, rendered to WebP).
// Run: node scripts/generate-hero.mjs      → writes public/hero/*.webp
// To use real photos instead, drop your own .webp/.jpg files into public/hero and edit src/lib/hero.ts.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const W = 1200, H = 800;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const grain = (cx, cy, r, n, colors, len = 14, th = 4.5) =>
  Array.from({ length: n }, () => {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${len / 2}" ry="${th / 2}" fill="${pick(colors)}" transform="rotate(${(rnd() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" opacity="${(0.8 + rnd() * 0.2).toFixed(2)}"/>`;
  }).join("");

const defs = `
<defs>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#3b2312" flood-opacity="0.32"/></filter>
  <filter id="sh2" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#3b2312" flood-opacity="0.28"/></filter>
  <filter id="tex"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 0.09 0"/></filter>
  <radialGradient id="brass" cx="35%" cy="30%"><stop offset="0" stop-color="#f3cf7a"/><stop offset="0.55" stop-color="#c8923a"/><stop offset="1" stop-color="#8a5a1c"/></radialGradient>
  <radialGradient id="steel" cx="35%" cy="30%"><stop offset="0" stop-color="#f4f4f2"/><stop offset="0.6" stop-color="#c9ccce"/><stop offset="1" stop-color="#9aa0a4"/></radialGradient>
  <radialGradient id="rice" cx="40%" cy="35%"><stop offset="0" stop-color="#fff6c9"/><stop offset="1" stop-color="#f0c75e"/></radialGradient>
  <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1608" stop-opacity="0.35"/></radialGradient>
  <linearGradient id="crepe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1b552"/><stop offset="0.5" stop-color="#e3963a"/><stop offset="1" stop-color="#c8742a"/></linearGradient>
</defs>`;
const finish = `<rect width="${W}" height="${H}" filter="url(#tex)"/><rect width="${W}" height="${H}" fill="url(#vig)"/>`;
const svg = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}<rect width="${W}" height="${H}" fill="${bg}"/>${body}${finish}</svg>`;

const wood = (c1, c2) => Array.from({ length: 14 }, (_, i) => `<rect x="0" y="${i * 60}" width="${W}" height="2" fill="${i % 2 ? c1 : c2}" opacity="0.35"/>`).join("");

// 1. Biryani handi
function biryani() {
  seed = 11;
  const cx = 600, cy = 410;
  const chicken = [[520, 380], [660, 360], [600, 460], [700, 450], [500, 470]].map(([x, y], i) =>
    `<g transform="rotate(${i * 37} ${x} ${y})" filter="url(#sh2)"><ellipse cx="${x}" cy="${y}" rx="46" ry="30" fill="#8c4a1f"/><ellipse cx="${x - 6}" cy="${y - 6}" rx="34" ry="19" fill="#b4672c"/><ellipse cx="${x + 18}" cy="${y + 4}" rx="9" ry="6" fill="#e7b277" opacity="0.8"/></g>`).join("");
  const onions = Array.from({ length: 18 }, () => {
    const a = rnd() * 6.28, d = 60 + rnd() * 150;
    return `<ellipse cx="${cx + Math.cos(a) * d}" cy="${cy + Math.sin(a) * d * 0.9}" rx="${10 + rnd() * 8}" ry="3.5" fill="#7a3b12" transform="rotate(${rnd() * 180} ${cx + Math.cos(a) * d} ${cy + Math.sin(a) * d})"/>`;
  }).join("");
  const mint = Array.from({ length: 14 }, () => {
    const a = rnd() * 6.28, d = 40 + rnd() * 170;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9;
    return `<path d="M${x} ${y} q 12 -16 26 0 q -12 16 -26 0z" fill="${pick(["#2f8f46", "#3fa35a", "#1f6e37"])}" transform="rotate(${rnd() * 360} ${x} ${y})"/>`;
  }).join("");
  return svg("#e9c795", `${wood("#c99a62", "#f1d7ab")}
    <circle cx="${cx}" cy="${cy}" r="330" fill="url(#brass)" filter="url(#sh)"/>
    <circle cx="${cx}" cy="${cy}" r="300" fill="#7d4f1a"/>
    <circle cx="${cx}" cy="${cy}" r="285" fill="url(#rice)"/>
    ${grain(cx, cy, 280, 1500, ["#fff3bd", "#f7d56d", "#f0b648", "#fffbe6", "#e89a33"])}
    ${grain(cx - 60, cy - 40, 120, 220, ["#e0752c", "#f08a3c"], 12, 5)}
    ${onions}${chicken}${mint}
    <circle cx="${cx}" cy="${cy}" r="318" fill="none" stroke="#fff3c4" stroke-opacity="0.5" stroke-width="5"/>
    <g filter="url(#sh2)"><circle cx="1010" cy="180" r="80" fill="#fff"/><circle cx="1010" cy="180" r="62" fill="#f1ede2"/><circle cx="1010" cy="180" r="48" fill="#f6efdc"/>
    <path d="M985 165 q25 -22 50 0 q-25 22 -50 0z" fill="#e8b92b"/></g>
    <g filter="url(#sh2)"><circle cx="190" cy="640" r="62" fill="#f3b83a"/><circle cx="190" cy="640" r="50" fill="#f8cd5e"/><path d="M190 590v100M140 640h100M155 605l70 70M225 605l-70 70" stroke="#f3b83a" stroke-width="3"/></g>`);
}

// 2. Thali
function thali() {
  seed = 23;
  const cx = 600, cy = 400;
  const bowl = (x, y, fill, inner, extra = "") => `<g filter="url(#sh2)"><circle cx="${x}" cy="${y}" r="88" fill="url(#steel)"/><circle cx="${x}" cy="${y}" r="72" fill="${fill}"/><circle cx="${x}" cy="${y}" r="58" fill="${inner}" opacity="0.85"/>${extra}</g>`;
  return svg("#2f5d44", `<rect width="${W}" height="${H}" fill="#2f5d44"/>
    ${Array.from({ length: 22 }, (_, i) => `<path d="M0 ${i * 40} Q 300 ${i * 40 + 20} 600 ${i * 40} T 1200 ${i * 40}" stroke="#264d38" stroke-width="3" fill="none" opacity="0.5"/>`).join("")}
    <circle cx="${cx}" cy="${cy}" r="360" fill="url(#steel)" filter="url(#sh)"/>
    <circle cx="${cx}" cy="${cy}" r="338" fill="#d8dbdc"/><circle cx="${cx}" cy="${cy}" r="322" fill="#eceeee"/>
    ${bowl(cx - 130, cy - 130, "#d99a2b", "#f0bd4f", grain(cx - 130, cy - 130, 45, 40, ["#6a8f2b"], 8, 4))}
    ${bowl(cx + 130, cy - 130, "#c4521f", "#e0732f", Array.from({ length: 6 }, () => `<rect x="${cx + 105 + rnd() * 50}" y="${cy - 155 + rnd() * 50}" width="20" height="20" rx="3" fill="#f6e3b4"/>`).join(""))}
    ${bowl(cx - 150, cy + 100, "#b8481c", "#d4632a")}
    <g filter="url(#sh2)"><ellipse cx="${cx + 70}" cy="${cy + 120}" rx="140" ry="110" fill="#f7f4ec"/>${grain(cx + 70, cy + 120, 110, 520, ["#ffffff", "#f2eee0", "#fffdf5"], 14, 5)}</g>
    <g filter="url(#sh2)"><circle cx="${cx + 20}" cy="${cy - 10}" r="68" fill="#e1b36a"/><circle cx="${cx + 20}" cy="${cy - 10}" r="58" fill="#edc785"/>${Array.from({ length: 8 }, () => `<circle cx="${cx + 20 + (rnd() - .5) * 90}" cy="${cy - 10 + (rnd() - .5) * 90}" r="${3 + rnd() * 4}" fill="#b9843c" opacity=".6"/>`).join("")}</g>
    <g filter="url(#sh2)"><circle cx="${cx - 5}" cy="${cy + 15}" r="0" /></g>
    <g filter="url(#sh2)"><path d="M470 560 q40 -50 90 -10 q-30 50 -90 10z" fill="#d94a3d"/><path d="M880 560 q20 -50 70 -30 q-10 50 -70 30z" fill="#7bb04a"/></g>`);
}

// 3. Masala dosa
function dosa() {
  seed = 31;
  return svg("#f2e3c3", `${wood("#dcc89d", "#fff1d3")}
    <g transform="rotate(-12 600 410)" filter="url(#sh)">
      <path d="M170 410 C 330 250, 760 250, 1010 360 C 1050 380, 1050 440, 1010 460 C 760 570, 330 570, 170 410z" fill="url(#crepe)"/>
      <path d="M200 410 C 340 285, 740 280, 980 375 C 1010 390, 1010 430, 980 445 C 740 540, 340 535, 200 410z" fill="#f0b45a" opacity="0.65"/>
      ${Array.from({ length: 90 }, () => { const x = 260 + rnd() * 700, y = 330 + rnd() * 160; return `<circle cx="${x}" cy="${y}" r="${2 + rnd() * 5}" fill="#9a5a1b" opacity="${0.15 + rnd() * 0.3}"/>`; }).join("")}
      <path d="M300 410 C 420 340, 700 340, 880 400" stroke="#fbd38a" stroke-width="10" fill="none" opacity="0.6" stroke-linecap="round"/>
    </g>
    <g filter="url(#sh2)"><circle cx="1000" cy="610" r="92" fill="#fff"/><circle cx="1000" cy="610" r="74" fill="#f6f2e8"/><circle cx="1000" cy="610" r="62" fill="#f8f5ec"/>${grain(1000, 610, 42, 28, ["#4f9a3a", "#6cb24a"], 10, 5)}</g>
    <g filter="url(#sh2)"><circle cx="200" cy="170" r="92" fill="#fff"/><circle cx="200" cy="170" r="74" fill="#efe4cf"/><circle cx="200" cy="170" r="62" fill="#d4531e"/><circle cx="200" cy="170" r="40" fill="#e16a2c" opacity="0.7"/></g>
    <g filter="url(#sh2)"><circle cx="1010" cy="170" r="92" fill="#fff"/><circle cx="1010" cy="170" r="74" fill="#efe4cf"/><circle cx="1010" cy="170" r="62" fill="#b1431c"/>${grain(1010, 170, 44, 14, ["#e8c24a"], 12, 7)}</g>`);
}

// 4. Kathi roll
function kathi() {
  seed = 43;
  const roll = (x, y, rot, filling) => `<g transform="rotate(${rot} ${x} ${y})" filter="url(#sh)">
    <rect x="${x - 250}" y="${y - 62}" width="500" height="124" rx="62" fill="#e7bf79"/>
    <rect x="${x - 250}" y="${y - 62}" width="500" height="124" rx="62" fill="none" stroke="#b9843c" stroke-width="3" opacity=".5"/>
    <path d="M${x - 250} ${y - 20} q 250 -60 500 0" stroke="#cf9a4a" stroke-width="6" fill="none" opacity=".55"/>
    <ellipse cx="${x + 250}" cy="${y}" rx="40" ry="60" fill="#c98c3d"/><ellipse cx="${x + 252}" cy="${y}" rx="30" ry="50" fill="#e9d6a0"/>
    ${filling}</g>`;
  const onions = (x, y) => Array.from({ length: 9 }, () => `<ellipse cx="${x + (rnd() - .5) * 60}" cy="${y + (rnd() - .5) * 70}" rx="14" ry="5" fill="#9b2f66" opacity=".85"/>`).join("");
  return svg("#f4e6cc", `<rect width="${W}" height="${H}" fill="#fff9ec"/>
    ${Array.from({ length: 30 }, (_, i) => `<line x1="${i * 50 - 200}" y1="0" x2="${i * 50 + 200}" y2="${H}" stroke="#eadbb9" stroke-width="2"/>`).join("")}
    <g transform="rotate(-8 600 400)" filter="url(#sh2)"><rect x="140" y="170" width="920" height="470" rx="18" fill="#f1ecdf"/><rect x="140" y="170" width="920" height="470" rx="18" fill="none" stroke="#d6c9a8" stroke-width="3"/></g>
    ${roll(580, 330, -8, `<ellipse cx="830" cy="330" rx="26" ry="38" fill="#c9582a"/>${onions(826, 328)}`)}
    ${roll(560, 500, -8, `<ellipse cx="810" cy="500" rx="26" ry="38" fill="#a64a1f"/>${onions(806, 498)}<circle cx="822" cy="494" r="9" fill="#6aa84a"/>`)}
    <g filter="url(#sh2)"><circle cx="1010" cy="150" r="78" fill="#fff"/><circle cx="1010" cy="150" r="60" fill="#3f9a4b"/><circle cx="1010" cy="150" r="42" fill="#5fb85e" opacity=".8"/></g>
    <g filter="url(#sh2)"><path d="M170 680 q40 -70 110 -20 q-40 70 -110 20z" fill="#e84a3d"/><circle cx="330" cy="690" r="34" fill="#f5b73a"/></g>`);
}

mkdirSync("public/hero", { recursive: true });
const jobs = { "biryani": biryani, "thali": thali, "dosa": dosa, "kathi-roll": kathi };
for (const [name, fn] of Object.entries(jobs)) {
  await sharp(Buffer.from(fn())).webp({ quality: 74, effort: 5 }).toFile(`public/hero/${name}.webp`);
  console.log("wrote public/hero/" + name + ".webp");
}
