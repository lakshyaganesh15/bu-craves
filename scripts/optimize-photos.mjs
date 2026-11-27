// Usage: put original food photos in photos-source/ named  NN-name.ext  (NN = slot number from the photo list),
// then run  node scripts/optimize-photos.mjs   -> writes public/photos/NN-name-p.webp (4:5 portrait) and -l.webp (16:9),
// both smart-cropped around the food, plus src/lib/photo-manifest.json. photos-source/ is git-ignored (originals stay on your machine).
import sharp from "sharp";
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
mkdirSync("public/photos", { recursive: true });
const manifest = {};
for (const f of readdirSync("photos-source").filter((f) => /\.(jpe?g|png|webp|avif|heic)$/i.test(f)).sort()) {
  const base = path.parse(f).name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const m = /^(\d+)-(.+)$/.exec(base);
  if (!m) { console.log("skip (name must start with a slot number):", f); continue; }
  if (Number(m[1]) >= 90) { console.log("skip (reference only, slot 90+):", f); continue; }
  const src = path.join("photos-source", f);
  // never enlarge: low-resolution sources keep their natural size (crop ratios stay 4:5 and 16:9)
  const { width: W0, height: H0 } = await sharp(src).rotate().metadata();
  const fit = (ratio, maxW) => { let w = Math.min(maxW, W0), h = Math.round(w / ratio); if (h > H0) { h = H0; w = Math.round(h * ratio); } return [w, h]; };
  const [pw, ph] = fit(0.8, 800), [lw, lh] = fit(16 / 9, 1200);
  await sharp(src).rotate().resize(pw, ph, { fit: "cover", position: "attention" }).webp({ quality: 76 }).toFile(`public/photos/${base}-p.webp`);
  await sharp(src).rotate().resize(lw, lh, { fit: "cover", position: "attention" }).webp({ quality: 76 }).toFile(`public/photos/${base}-l.webp`);
  manifest[m[1]] = { name: m[2], portrait: `/photos/${base}-p.webp`, landscape: `/photos/${base}-l.webp` };
  console.log("wrote", base);
}
writeFileSync("src/lib/photo-manifest.json", JSON.stringify(manifest, null, 1));
console.log(Object.keys(manifest).length, "photos in manifest");
