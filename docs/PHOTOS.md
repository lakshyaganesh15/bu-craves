# Food photos

## Fetch photos automatically (recommended)

Pexels has paused new API keys, so `scripts/fetch-photos.mjs` works with other free sources:

1. **Best:** get a free Pixabay key (instant) at https://pixabay.com/api/docs/ and add `PIXABAY_API_KEY=your_key` to `.env.local`.
   **No key:** it falls back to Openverse (CC0 / public domain / CC-BY photos). The anonymous quota is small; just run the command again later and it continues where it stopped.
2. Run `npm run photos`. It searches every slot listed in `scripts/photo-queries.json` that has no photo yet, downloads the best result, compresses it and records the photographer and licence.
3. Open `photos-review.jpg` (a contact sheet). Replace a wrong one with `npm run photos -- --slot 52 --pick 3` (the 3rd search result). Change what a slot searches for by editing its `query` in `scripts/photo-queries.json`.
4. Commit `public/photos`, `src/lib/photo-manifest.json` and `src/lib/photo-credits.json`. Credits are shown at `/credits`.

Which dishes use which slot is decided by `RULES` in `src/lib/photos.ts` (first matching rule wins; veg dishes never get meat photos, non-veg dishes never get veg-only photos). Dishes with no matching photo keep the pixel illustration.

## Adding a photo by hand

Slot numbers come from the photo list shared with the team (01 pizza … 40 pav bhaji). To add or replace a photo:

1. Save the original as `photos-source/NN-name.jpg` (NN = slot number; `photos-source/` is git-ignored).
2. Run `node scripts/optimize-photos.mjs` — it writes `public/photos/NN-name-p.webp` (portrait) and `-l.webp` (landscape) and updates `src/lib/photo-manifest.json`.
3. Commit `public/photos` and `src/lib/photo-manifest.json`.

`src/lib/photos.ts` decides where each slot is used (`SLOT_FOR_ART`); slots without a photo fall back to the pixel illustration automatically.

## Attribution

All stock photos come from **Pexels** (https://www.pexels.com), used under the Pexels licence (free to use, attribution not required). Photos that did not come from Pexels are marked in the table. All photos are labelled "illustrative photo" in the app (alt text) unless marked as taken at Bennett.

| Slot | File | Dish | Source / licence | Taken at Bennett? |
| --- | --- | --- | --- | --- |
| 04 | 04-biryani | Biryani | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 26 | 26-paneer-curry | Kadai paneer | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 27 | 27-dal | Dal tadka | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 29 | 29-garlic-naan | Garlic naan | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 30 | 30-soup | Soup | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 08 | 08-paneer-roll | Paneer tikka roll | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) (looks AI-generated: label as illustrative) | no |
| 35 | 35-cold-coffee | Iced coffee | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) (low resolution, 431 px wide) | no |

| 07 | 07-masala-dosa | Masala dosa | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 02 | 02-burger | Bacon cheeseburger | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) (contains bacon: consider a veg or chicken burger) | no |
| 01 | 01-pizza | Margherita pizza | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 32 | 32-gulab-jamun | Gulab jamun | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 33 | 33-waffle | Waffles with berries | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) (small website text on the honey dipper) | no |

| 15 | 15-paratha | Lachha paratha | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 14 | 14-pasta | Creamy penne pasta | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) (contains meat pieces) | no |
| 13 | 13-milkshake | Freakshakes | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |

| 40 | 40-pav-bhaji | Pav bhaji | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 39 | 39-chole-bhature | Chole kulche | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) (shows Amul butter packets) | no |
| 21 | 21-paneer-wrap | Paneer wrap | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 23 | 23-biryani-pan | Mutton biryani in a kadhai | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) (contains meat) | no |

| 09 | 09-hakka-noodles | Hakka noodles | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 34 | 34-iced-mocha | Iced mocha (stand-in for mocktails; swap for a mojito) | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 22 | 22-idli-sambar | Idli with sambar and chutneys | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 31 | 31-kebab | Kebab on flatbread (meat) | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 03 | 03-momos | Steamed momos | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |

| 41 | 41-spring-roll | Spring rolls (extra slot) | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 38 | 38-nachos | Loaded nachos (contains meat) | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 12 | 12-veg-sandwich | Grilled veg sandwich (chutney, tomato, beetroot) | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 05 | 05-coffee | Latte art coffee (cropped from the sandwich photo) | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 17 | 17-dal-rice | Dal with jeera rice | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 06 | 06-thali | North Indian thali with naan and papad | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 19 | 19-mess-thali | Home-style thali (roti, sabzi, raita) | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 44 | 44-deli-sandwich-ham | Deli sandwich with ham | Pexels | no (non-veg dishes only) |
| 11 | 11-samosa | Samosas | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |
| 10 | 10-chai | Masala chai | Pexels (assumed; the sender said all photos are from Pexels except some, still to be listed) | no |

| 16 | 16-fries | French fries | Pexels | no |
| 25 | 25-bento-box | Bento box with meat (Chinese / rice bowl stand-in) | Pexels | no |
| 37 | 37-fried-egg | Quail egg dish | Pexels | no |

| 36 | 36-juice | Fresh juices | Pexels | no |
| 42 | 42-mojito | Mint mojito (extra slot) | Pexels | no |
| 43 | 43-paneer-tikka | Paneer tikka skewers (extra slot) | Pexels | no |

| 45 | 45-burger-fries | Burger with fries (extra slot; veg-looking, patty not visible) | Pexels | no |

Diet matching: photos showing meat (slots 02, 14, 23, 25, 31, 38, 44) are used only for non-veg dishes or as hero decoration, never for veg or egg dishes (`MEAT_SLOTS` in `src/lib/photos.ts`).

Not used: two duplicate files (fries, bento box) sent again.
 a 220 px burger (too small), a thali with a Vecteezy watermark (not licensed for use).
