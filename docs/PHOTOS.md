# Food photos

Slot numbers come from the photo list shared with the team (01 pizza … 40 pav bhaji). To add or replace a photo:

1. Save the original as `photos-source/NN-name.jpg` (NN = slot number; `photos-source/` is git-ignored).
2. Run `node scripts/optimize-photos.mjs` — it writes `public/photos/NN-name-p.webp` (portrait) and `-l.webp` (landscape) and updates `src/lib/photo-manifest.json`.
3. Commit `public/photos` and `src/lib/photo-manifest.json`.

`src/lib/photos.ts` decides where each slot is used (`SLOT_FOR_ART`); slots without a photo fall back to the pixel illustration automatically.

## Attribution

All photos are labelled "illustrative photo" in the app (alt text) unless marked as taken at Bennett.

| Slot | File | Dish | Source / licence | Taken at Bennett? |
| --- | --- | --- | --- | --- |
| 04 | 04-biryani | Biryani | _to be filled in_ | no |
| 26 | 26-paneer-curry | Kadai paneer | _to be filled in_ | no |
| 27 | 27-dal | Dal tadka | _to be filled in_ | no |
| 29 | 29-garlic-naan | Garlic naan | _to be filled in_ | no |
| 30 | 30-soup | Soup | _to be filled in_ | no |
