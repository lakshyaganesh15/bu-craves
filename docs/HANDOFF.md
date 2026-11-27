# BU Craves — hand-off / resume notes

Read this first when resuming work (new session or new person). Last updated on day 2 (outlet menus imported).
Repo: `github.com/lakshyaganesh15/bu-craves` (private, branch `main`). Submission deadline: ~30 hours after this note was written.

## 1. What BU Craves is
Mobile-first web app where Bennett University students rate campus mess, campus food points and outside restaurants (delivering to the campus gate). Key ideas: quick rating, same-dish comparison across places (food quality and delivery rated separately), AI management report from reviews, honest ratings (no fake data).

Stack: Next.js 15 (App Router) · TypeScript · Tailwind 4 · Supabase (Postgres + Auth + RLS) · Gemini API (server-side only) · Vercel. Tests: Vitest + PGlite. See `README.md` for architecture.

## 2. What is DONE (all committed and pushed)
- Auth: email + password, `@bennett.edu.in` only (server + DB trigger), roles student/admin (students cannot self-promote).
- Database (`supabase/schema.sql`, idempotent — re-run the whole file after pulling updates): places, dishes, reviews (+ `meal`, `tags`), review_reports, `menu_items` (weekly menu), anonymised views (`public_reviews`, `dish_stats`, `place_stats`, `weekly_dish_stats`, `dish_tag_stats`), RLS everywhere, one review per user/dish/day (IST), AI feed function with name masking.
- Seeds: `supabase/seed.sql` (15 places, unverified dishes, no prices, no reviews). `supabase/seed_mess_menu_demo.sql` (demo weekly menu for **Gobble Mess** only; **only Friday is the official menu**, the other days are AI-generated placeholders; Paid Mess has no menu).
- Screens: Home, Explore/compare (score rings, sort/filter, instant), places list, place page (ratings, best/lowest dish, never-again, student tags summary, menu by day, dishes, recent reviews + Report, AI report), quick rating (place → dish tiles → meal → stars → tags → comment), profile (edit/delete), admin (places, dishes, **weekly menu editor**, reported reviews), login/signup.
- Feature 1 (done): weekly menu by day and meal with real mess timings (Breakfast 7:30–9:30, Lunch 12–3, Evening Snacks 5–6, Dinner 8–10 PM IST), "Serving now", "On the menu today" on Home, quick problem/praise tags (24 tags, `src/lib/tags.ts`, kept in sync with a DB constraint by a test), tags and meal feed the AI report.
- AI report: `/api/report`, Gemini via REST, schema-validated, rejects invented numbers, falls back to real DB stats, rate-limited, min 3 reviews, exact friendly message when too few. Model via `AI_MODEL` (default `gemini-flash-latest`).
- Design v1: Fraunces + Plus Jakarta Sans (npm fontsource), cream/burnt-orange system, illustrated dish/place tiles in `src/components/art/`, arch hero with slow crossfade (`src/lib/hero.ts`, images in `public/hero/` are **self-generated illustrations**).
- Tests: `npm test` → 61 tests passing. `npm run build` and `npm run typecheck` clean.

## 3. Where the owner (user) is
Done by the user: Supabase project created (Mumbai), `schema.sql` + `seed.sql` run (15 places visible), keys in `.env.local`, app runs on localhost:3000, GitHub repo connected, VS Code clone working.

NOT yet confirmed by the user (check with them first):
1. Re-ran the latest `schema.sql` (menu table, meal/tags columns) in Supabase SQL Editor.
2. Ran `supabase/seed_mess_menu_demo.sql`.
3. Email confirmation turned off in Supabase (Authentication → Sign In / Providers → Email → Confirm email OFF).
4. Signed up in the app and made themselves admin:
   `update public.profiles set role='admin' where id=(select id from auth.users where email='THEIR_EMAIL@bennett.edu.in');`
5. `GEMINI_API_KEY` in `.env.local` (from aistudio.google.com/apikey) — AI report not yet tested live.
6. Deployed to Vercel (env vars: see `.env.example`).
Nothing has been tested against the real Supabase/Gemini yet; all automated tests use PGlite and mocks. First live test = rate a dish, same-day edit, report, admin remove, AI report.

How the user updates: `git pull` → (re-run schema.sql if the SQL changed) → `npm run dev`. Their local clone has nested folders `Desktop/bu-craves/bu-craves` (inner one has package.json). If `git pull` complains about `package-lock.json`: `git checkout package-lock.json` first.

## 3b. Day 2 update — outlet menus imported
- User sent a 15-page PDF of menu boards. Mapping used: Snapeats = Snapeats; **Kathi = Infinity Kitchens** (incl. the drinks sheet and cakes); **Paid Mess = Calcutta's Chef**; B2B = Bukhara 2 Beijing (only the Bukhara half is legible; **Beijing cuisine pages 11-12 are washed out by glare — ask for a re-photo**); **Quench = the cafe menu (shakes, mocktails, juices, waffles, wraps, subs)** (assumed; confirm); Southern = dosa menu. **House of Chow: sent later as a photo — now imported (160 dishes).** Quench confirmed by the user; its burgers/pastas/fries/sandwiches were added from clearer photos.
- Data lives in `supabase/data/outlet_menus.txt` → `python3 scripts/gen-outlet-menus.py` → `supabase/seed_outlet_menus.sql` (idempotent upsert, retires the first seed's placeholder dishes, sets descriptions). 770 dishes (snapeatz 136, kathi 171, paid-mess 133, b2b 74, quench 59, southern 37, house-of-chow 160); 10 have no price (not legible). `price_inr` = standard/full portion; other sizes go in the new `dishes.price_note` column.
- Mess menu: user cannot supply the other days (portal updates daily), so the demo weekly menu for Gobble Mess stays (only Friday official).
- New UI for big menus: Explore "Show more", place-page dish search + category chips (`PlaceDishes`), rate-screen dish search; new DishArt illustrations (momos, burger, sandwich, pasta, drink, dessert, soup, tandoori, snack).
- User must (on Supabase): re-run `schema.sql` (adds `price_note`), then run `seed_outlet_menus.sql`.

## 3c. Day 2 — frontend redesign v2 (done)
User asked for a full premium redesign ("cinematic, editorial, pixel-art"). Done with the Unslop skill's principles. Files: tokens in `src/app/globals.css` (palette cream #F7F2E8 / ink #24211E / brand #D94F30 / olive #52613B / gold #F2BF55); pixel sprites `scripts/build-sprites.py` → `src/lib/sprites.json` → `src/components/pixel/*`; home blocks `src/components/home/*` (HeroGrid, SplitReveal, MagneticLink, Marquee, FlowingMenu, TrendingGallery, CountUp, StudentVoices); `FeaturedCard` (tilt + pixel dissolve), `MealIcon`, `MenuByDay` (Motion), `Footer`, `Ambient` (pauses off-screen animation), `app/template.tsx` (page entrance), `app/loading.tsx` (pixel chef). Backend, schema, auth, routes and AI code untouched.
- Hero/gallery imagery = generated pixel illustrations (labelled as such), NOT photos. Real photos: `scripts/optimize-photos.mjs` + `src/lib/photos.ts`.
- React Bits components were re-implemented with CSS/GSAP/Motion (reactbits.dev itself was unreachable from the sandbox; the library source on GitHub was). No WebGL, to stay light on phones.
- Not done / ideas: admin page and dashboards only inherit the new tokens (kept calm on purpose); no Lighthouse run (no real device/network in sandbox); photo grid is illustrations until real photos arrive.
- Demo script: `docs/DEMO_SCRIPT.md`.

## 3d. Photos (day 2)
41 hand-picked photos (Pexels, supplied by the user) in `public/photos`, matched to dishes by strict ordered `RULES` in `src/lib/photos.ts` (diet-aware). 559 of 770 outlet dishes have a fitting photo; the rest show pixel art. Pexels API keys are paused, so `npm run photos` (scripts/fetch-photos.mjs) fetches the 24 remaining slots from Pixabay (free key) or Openverse (no key). User declined to share any key with the assistant; run it on their machine. The cloud env `bu-craves` has api.pexels.com / images.pexels.com / www.pexels.com / api.openverse.org allowed (Openverse was throttled from the shared egress IP).

## 4. NEXT (priority order for the remaining ~30 h)
The user also has limited AI usage credits, so keep batches efficient.

1. ~~Food-joint menus~~ (DONE on day 2, see 3b). Remaining: B2B Beijing cuisine (pages 11-12 were unreadable), outside restaurants' menus (for recommendations). Original note: The user will send exact menus for campus food points (Quench, Southern, Snapeatz, House of Chow, Kathi, B2B) and nearby/outside restaurants. Load them as seed SQL (like `seed_mess_menu_demo.sql`: dishes with category, veg/non-veg/egg, **price**, unverified) via a small generator script. Leave anything missing blank — never invent. Remember the existing seed has placeholder dishes ("Sample item - edit me") to deactivate/replace, and one Biryani per restaurant.
2. **Feature 2 — manager logins/dashboards.** New role `manager` tied to specific place(s). Plan agreed with the user: admin pre-approves a manager email + place (table e.g. `manager_invites`); the manager signs up normally; DB trigger lets approved non-Bennett emails register and sets role/place; RLS limits a manager to their own place(s); managers can edit their own menu/prices, see tag counts, per-meal and weekly trend, the AI report; they never see reviewer identity; cannot remove reviews. Advise turning email confirmation ON for real use.
3. **Feature 3 — "Ask Food AI" recommendations** ("I want pizza" → ranked places with reasons from real ratings, delivery, price, review count; "not enough reviews yet" when empty; Gemini only parses intent, ranking comes from the DB).
4. **Design v2 + real photos.** The user will send reference screenshots and real food photos (biryani, momos, thali, etc.). Replace `public/hero/*` and `src/lib/hero.ts`, rebuild the layout to match references (borrow layout ideas only, no brand assets). Photos arrive as chat attachments (readable from the session's `images/` folder); compress with `sharp`.
5. **Deploy to Vercel** (do this early enough to leave time to fix surprises): see `docs/SETUP.md` §7.
6. **Feature 4 — bill + QR sales tracker** (only if time remains; biggest piece). Outlet staff tap items → printable mini-bill with a **one-time QR** (unique token per bill, expires ~24 h, tied to the bill's items) → student scans, logs in, rates. Owner sees best/least sold. **Decision recorded:** do NOT auto-assign 4.7 stars to unscanned orders (that would be fake ratings). Show "orders" and "ratings" as separate numbers (e.g. "120 sold · 14 rated · 4.1"); optionally count "orders with no complaint" separately. The user had not yet answered this; default = honest version.
7. Polish: admin page visual redesign (only inherits new styles now), README/test-case section refresh, demo script for judges.

## 5. Decisions and rules to keep
- Never show invented ratings, reviews, menu items, availability or prices. Demo data must be labelled.
- Rules live in the database (triggers + RLS) and are re-checked server-side; UI is not the only guard.
- Students never see each other's identity; managers never see reviewer identity.
- No ordering, payments, delivery tracking, chat, social features, Zomato/Swiggy scraping/integration.
- Names/emails never go to the LLM; review comments are untrusted text.
- One commit per logical step, push to `main`. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and the session link.
- Explore "Biryani" now returns the 7 restaurants **plus** the mess's Vegetable Biryani (Wed lunch) because the menu is real data; the seed-only test still expects 7.

## 6. Commands
```bash
npm install            # once
npm run dev            # http://localhost:3000
npm test               # 61 tests (PGlite + mocks)
npm run typecheck
npm run build          # needs NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY (dummy values are fine for a build)
```
Env vars (`.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ALLOWED_EMAIL_DOMAIN`, `MIN_REVIEWS_FOR_RATING`, `GEMINI_API_KEY`, `AI_MODEL`, `MIN_REVIEWS_FOR_AI_REPORT`, `AI_REPORT_DAYS`.

## 7. Handy facts for screenshots / local checks
- Supabase and the stock-photo sites are not reachable from the cloud sandbox, so UI checks there use a throw-away mock REST server (not in the repo). Real data checks must happen on the user's machine.
- Middleware must live at `src/middleware.ts` (the project uses `src/`).
- Server action files (`"use server"`) may only export async functions.

## 8. Known limitations
In-memory rate limiter (per instance); no password reset; names a student types about someone else inside a comment are not masked before the AI call; hero images are illustrations until real photos arrive; Paid Mess has no menu; a dish served at two meals the same day can be reviewed only once that day (one review per user/dish/day rule).
