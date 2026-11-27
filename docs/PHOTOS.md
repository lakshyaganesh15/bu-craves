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
| 08 | 08-paneer-roll | Paneer tikka roll | _to be filled in_ (looks AI-generated: label as illustrative) | no |
| 35 | 35-cold-coffee | Iced coffee | _to be filled in_ (low resolution, 431 px wide) | no |

| 07 | 07-masala-dosa | Masala dosa | _to be filled in_ | no |
| 02 | 02-burger | Bacon cheeseburger | _to be filled in_ (contains bacon: consider a veg or chicken burger) | no |
| 01 | 01-pizza | Margherita pizza | _to be filled in_ | no |
| 32 | 32-gulab-jamun | Gulab jamun | _to be filled in_ | no |
| 33 | 33-waffle | Waffles with berries | _to be filled in_ (small website text on the honey dipper) | no |

| 15 | 15-paratha | Lachha paratha | _to be filled in_ | no |
| 14 | 14-pasta | Creamy penne pasta | _to be filled in_ (contains meat pieces) | no |
| 13 | 13-milkshake | Freakshakes | _to be filled in_ | no |

| 40 | 40-pav-bhaji | Pav bhaji | _to be filled in_ | no |
| 39 | 39-chole-bhature | Chole kulche | _to be filled in_ (shows Amul butter packets) | no |
| 21 | 21-paneer-wrap | Paneer wrap | _to be filled in_ | no |
| 23 | 23-biryani-pan | Mutton biryani in a kadhai | _to be filled in_ (contains meat) | no |

| 09 | 09-hakka-noodles | Hakka noodles | _to be filled in_ | no |
| 34 | 34-iced-mocha | Iced mocha (stand-in for mocktails; swap for a mojito) | _to be filled in_ | no |
| 22 | 22-idli-sambar | Idli with sambar and chutneys | _to be filled in_ | no |
| 31 | 31-kebab | Kebab on flatbread (meat) | _to be filled in_ | no |
| 03 | 03-momos | Steamed momos | _to be filled in_ | no |

| 41 | 41-spring-roll | Spring rolls (extra slot) | _to be filled in_ | no |
| 38 | 38-nachos | Loaded nachos (contains meat) | _to be filled in_ | no |
| 12 | 12-veg-sandwich | Grilled veg sandwich (chutney, tomato, beetroot) | _to be filled in_ | no |
| 05 | 05-coffee | Latte art coffee (cropped from the sandwich photo) | _to be filled in_ | no |
| 17 | 17-dal-rice | Dal with jeera rice | _to be filled in_ | no |
| 06 | 06-thali | North Indian thali with naan and papad | _to be filled in_ | no |
| 19 | 19-mess-thali | Home-style thali (roti, sabzi, raita) | _to be filled in_ | no |
| — | 90-deli-sandwich-ham | Deli sandwich with ham | not used (contains ham; kept for reference) | no |
| 11 | 11-samosa | Samosas | _to be filled in_ | no |
| 10 | 10-chai | Masala chai | _to be filled in_ | no |

Not used: a 220 px burger (too small), a thali with a Vecteezy watermark (not licensed for use).
