#!/usr/bin/env node
// Downloads a food photo for every slot in scripts/photo-queries.json that has no photo yet, then optimises and credits it.
//
//   npm run photos                    uses the first source it has a key for, otherwise Openverse (no key needed)
//   npm run photos -- --source commons|pixabay|pexels|openverse
//   npm run photos -- --candidates            only download 10 candidates per missing slot into photos-candidates/ (numbered sheets)
//   npm run photos -- --slot 52 --pick 3      replace one photo with the 3rd search result
//   npm run photos -- --force                 refetch everything
//
// Sources (put keys in .env.local, never in git):
//   commons           Wikimedia Commons: NO KEY NEEDED, real photos (CC0 / public domain / CC BY / CC BY-SA, credited on /credits)
//   PIXABAY_API_KEY   free and instant: https://pixabay.com/api/docs/  (best results; licence: free, no attribution needed)
//   PEXELS_API_KEY    https://www.pexels.com/api/  (new keys are currently paused)
//   (none)            Openverse: no key; CC0 / public-domain / CC-BY photos only; anonymous quota is small, the script is resumable,
//                     just run it again later and it only fetches what is still missing.
// Output: photos-source/NN-name.jpg, src/lib/photo-credits.json, docs/PHOTO_CREDITS.md, photos-review.jpg (contact sheet).
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const onlySlot = flag("--slot"), pick = Number(flag("--pick") ?? 1), force = args.includes("--force");

for (const f of [".env.local", ".env"]) if (existsSync(f)) for (const l of readFileSync(f, "utf8").split("\n")) { const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(l); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const candidatesOnly = args.includes("--candidates");
const source = flag("--source") ?? (process.env.PIXABAY_API_KEY ? "pixabay" : process.env.PEXELS_API_KEY ? "pexels" : "commons");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Polite fetch: when a server says "slow down" (429/503) wait for Retry-After and try again.
async function pfetch(url, opts, tries = 6) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, opts);
    if ((r.status !== 429 && r.status !== 503) || i >= tries - 1) return r;
    const wait = Math.min(90, Number(r.headers.get("retry-after")) || 10 * (i + 1));
    console.error(`    (rate limited, waiting ${wait}s)`);
    await sleep(wait * 1000);
  }
}

// Each provider returns [{ imageUrls: [...], credit: {...} }] best first. imageUrls are tried in order.
const providers = {
  async pixabay(q) {
    if (!process.env.PIXABAY_API_KEY) throw new Error("Missing PIXABAY_API_KEY (free: https://pixabay.com/api/docs/)");
    const base = process.env.PIXABAY_BASE || "https://pixabay.com/api/";
    const u = `${base}?key=${process.env.PIXABAY_API_KEY}&q=${encodeURIComponent(q)}&image_type=photo&orientation=vertical&category=food&min_width=800&per_page=20&safesearch=true`;
    const r = await fetch(u);
    if (!r.ok) throw Object.assign(new Error(`Pixabay ${r.status}`), { status: r.status });
    return ((await r.json()).hits ?? []).map((h) => ({ imageUrls: [h.largeImageURL], credit: { source: "Pixabay", photographer: h.user, photographerUrl: `https://pixabay.com/users/${h.user}-${h.user_id}/`, url: h.pageURL, license: "Pixabay Content License (free, no attribution required)" } }));
  },
  async pexels(q) {
    if (!process.env.PEXELS_API_KEY) throw new Error("Missing PEXELS_API_KEY");
    const base = process.env.PEXELS_BASE || "https://api.pexels.com/v1";
    const r = await fetch(`${base}/search?query=${encodeURIComponent(q)}&per_page=15&orientation=portrait&size=large`, { headers: { Authorization: process.env.PEXELS_API_KEY } });
    if (!r.ok) throw Object.assign(new Error(`Pexels ${r.status}`), { status: r.status });
    return ((await r.json()).photos ?? []).filter((p) => p.width >= 1000).map((p) => ({ imageUrls: [p.src.large2x ?? p.src.large], credit: { source: "Pexels", photographer: p.photographer, photographerUrl: p.photographer_url, url: p.url, license: "Pexels License (free to use)" } }));
  },
  async commons(q) {
    const base = process.env.COMMONS_BASE || "https://commons.wikimedia.org/w/api.php";
    const url = `${base}?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1600`;
    const r = await pfetch(url, { headers: { "User-Agent": "BUCravesPhotoFetch/1.0 (student campus food app; polite, low volume)" } });
    if (!r.ok) throw Object.assign(new Error(`Commons ${r.status}`), { status: r.status });
    const pages = Object.values((await r.json()).query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    const strip = (h) => String(h ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    const out = [];
    for (const p of pages) {
      const ii = p.imageinfo?.[0];
      if (!ii || !/^image\/(jpeg|png)$/.test(ii.mime) || ii.width < 900 || ii.height < 700) continue;
      const m = ii.extmetadata ?? {};
      const lic = strip(m.LicenseShortName?.value);
      if (!/^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)/i.test(lic) || /NC|ND/.test(lic)) continue;
      if (/(logo|map|diagram|menu|poster|sign|screenshot|stamp|coin)/i.test(p.title)) continue;
      out.push({
        imageUrls: [ii.thumburl, ii.url].filter(Boolean),
        credit: { source: "Wikimedia Commons", photographer: strip(m.Artist?.value) || "Unknown", photographerUrl: ii.descriptionurl, url: ii.descriptionurl, license: lic },
      });
    }
    return out;
  },
  async openverse(q) {
    const base = process.env.OPENVERSE_BASE || "https://api.openverse.org/v1";
    const r = await fetch(`${base}/images/?q=${encodeURIComponent(q)}&license=cc0,pdm,by&category=photograph&aspect_ratio=tall&size=large&page_size=20&mature=false`);
    if (!r.ok) throw Object.assign(new Error(`Openverse ${r.status}`), { status: r.status });
    return ((await r.json()).results ?? []).filter((p) => (p.width ?? 1000) >= 800).map((p) => ({
      imageUrls: [p.url, `${base}/images/${p.id}/thumb/?full_size=true`, `${base}/images/${p.id}/thumb/`],
      credit: { source: "Openverse", photographer: p.creator || "Unknown", photographerUrl: p.creator_url || p.foreign_landing_url, url: p.foreign_landing_url, license: `${String(p.license).toUpperCase()} ${p.license_version ?? ""}`.trim() },
    }));
  },
};
if (!providers[source]) { console.error("Unknown --source. Use commons, pixabay, pexels or openverse."); process.exit(1); }

async function download(urls) {
  for (const u of urls) {
    try {
      const r = await pfetch(u, { headers: { "User-Agent": "BUCravesPhotoFetch/1.0 (student campus food app; polite, low volume)" } });
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      const meta = await sharp(buf).metadata();
      if ((meta.width ?? 0) >= 500) return buf;
    } catch { /* try the next url */ }
  }
  return null;
}

const queries = JSON.parse(readFileSync("scripts/photo-queries.json", "utf8"));
const manifest = existsSync("src/lib/photo-manifest.json") ? JSON.parse(readFileSync("src/lib/photo-manifest.json", "utf8")) : {};
const credits = existsSync("src/lib/photo-credits.json") ? JSON.parse(readFileSync("src/lib/photo-credits.json", "utf8")) : {};
mkdirSync("photos-source", { recursive: true });
const todo = Object.entries(queries).filter(([slot]) => (onlySlot ? slot === onlySlot : force || !manifest[slot]));
console.log(todo.length ? `Source: ${source}. Fetching ${todo.length} photo(s)…` : "Nothing to fetch: every slot already has a photo (use --force to refetch).");

let stopped = false;
for (const [slot, q] of todo) {
  let results;
  try {
    // "a|b|c" = several searches merged (de-duplicated), best first
    results = []; const seen = new Set();
    for (const part of q.query.split("|")) {
      for (const c of await providers[source](part.trim())) if (!seen.has(c.imageUrls[0])) { seen.add(c.imageUrls[0]); results.push(c); }
      if (source === "commons") await sleep(2500);
    }
  }
  catch (e) {
    console.error(`  ${slot} ${q.name}: ${e.message}`);
    if (e.status === 401 || e.status === 403 || e.status === 429 || /Missing/.test(e.message)) { console.error(e.status === 429 ? "  Rate limit reached. Run `npm run photos` again later: it continues where it stopped." : "  Check your key."); stopped = true; break; }
    continue;
  }
  if (candidatesOnly) {
    mkdirSync("photos-candidates", { recursive: true });
    const tiles = [];
    for (const c of results.slice(0, 10)) { const b = await download(c.imageUrls); if (b) tiles.push({ b, c }); }
    const cols = 5, W = 300, H = 225, L = 26, P = 8, comps = [];
    for (let i = 0; i < tiles.length; i++) {
      const x = P + (i % cols) * (W + P), y = P + Math.floor(i / cols) * (H + L + P);
      comps.push({ input: await sharp(tiles[i].b).rotate().resize(W, H, { fit: "cover" }).toBuffer(), left: x, top: y });
      comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${L}"><text x="2" y="19" font-size="16" font-family="sans-serif" font-weight="700">#${results.indexOf(tiles[i].c) + 1}  ${tiles[i].c.credit.license.slice(0, 18)}</text></svg>`), left: x, top: y + H });
    }
    if (tiles.length) await sharp({ create: { width: P + cols * (W + P), height: P + Math.ceil(tiles.length / cols) * (H + L + P), channels: 3, background: "#ffffff" } }).composite(comps).jpeg({ quality: 80 }).toFile(`photos-candidates/${slot}-${q.name}.jpg`);
    console.log(`  ${slot} ${q.name}: ${tiles.length} candidates (of ${results.length} results)`);
    continue;
  }
  const order = [...results.slice(Math.max(0, pick - 1)), ...results.slice(0, Math.max(0, pick - 1))];
  let done = false;
  for (const c of order.slice(0, 6)) {
    const buf = await download(c.imageUrls);
    if (!buf) continue;
    await sharp(buf).rotate().jpeg({ quality: 90 }).toFile(`photos-source/${slot}-${q.name}.jpg`);
    credits[slot] = { name: q.name, query: q.query, ...c.credit };
    console.log(`  ${slot} ${q.name}  ← "${q.query}"  (${c.credit.source}, ${c.credit.photographer})`);
    done = true; break;
  }
  if (!done) console.error(`  ${slot} ${q.name}: no usable result for "${q.query}"`);
  await sleep(source === "openverse" ? 1500 : 300);
}

if (candidatesOnly) { console.log("\nCandidate sheets are in photos-candidates/. Pick with: npm run photos -- --source commons --slot NN --pick K"); process.exit(0); }
writeFileSync("src/lib/photo-credits.json", JSON.stringify(credits, null, 1));
const rows = Object.entries(credits).sort().map(([s, c]) => `| ${s} | ${c.name} | [${c.photographer}](${c.photographerUrl}) | [${c.source}](${c.url}) | ${c.license} |`);
writeFileSync("docs/PHOTO_CREDITS.md", `# Photo credits\n\nStock photos fetched by \`scripts/fetch-photos.mjs\` (also shown in the app at /credits).\n\n| Slot | Dish | Photographer | Source | Licence |\n| --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`);

const r = spawnSync("node", ["scripts/optimize-photos.mjs"], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);

const m = JSON.parse(readFileSync("src/lib/photo-manifest.json", "utf8"));
const keys = Object.keys(m).filter((k) => credits[k]).sort();
if (keys.length) {
  const cols = 6, W = 220, H = 275, L = 30, P = 10, comps = [];
  for (let i = 0; i < keys.length; i++) {
    const x = P + (i % cols) * (W + P), y = P + Math.floor(i / cols) * (H + L + P);
    comps.push({ input: await sharp("public" + m[keys[i]].portrait).resize(W, H, { fit: "cover" }).toBuffer(), left: x, top: y });
    comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${L}"><text x="2" y="20" font-size="15" font-family="sans-serif" font-weight="700">${keys[i]} ${m[keys[i]].name.replace(/-/g, " ").slice(0, 22)}</text></svg>`), left: x, top: y + H });
  }
  await sharp({ create: { width: P + cols * (W + P), height: P + Math.ceil(keys.length / cols) * (H + L + P), channels: 3, background: "#F7F2E8" } }).composite(comps).jpeg({ quality: 82 }).toFile("photos-review.jpg");
  console.log("\nOpen photos-review.jpg to check the new photos. To swap one:  npm run photos -- --slot NN --pick 3");
}
if (stopped) process.exit(2);
