// Usage: put your original food photos in photos-source/ then run  node scripts/optimize-photos.mjs
// Writes 1200px-wide WebP files (quality 78) into public/photos/. Then list them in src/lib/photos.ts.
import sharp from "sharp";
import { readdirSync, mkdirSync } from "node:fs";
import path from "node:path";
mkdirSync("public/photos", { recursive: true });
for (const f of readdirSync("photos-source").filter((f) => /\.(jpe?g|png|webp|heic)$/i.test(f))) {
  const out = path.join("public/photos", path.parse(f).name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".webp");
  await sharp(path.join("photos-source", f)).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
  console.log("wrote", out);
}
