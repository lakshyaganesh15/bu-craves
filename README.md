# BU Craves — Eat Better. Order Smarter. Make Your Voice Count.

A mobile-first web app where Bennett University students rate food at the campus **mess**, campus **food points** and **outside restaurants** that deliver to the campus gate — and an **AI report** turns those reviews into something the mess committee or a restaurant owner can act on.

> Status: submitted for the AI Builderthon. Phase 1 (ratings, comparison, AI report) plus the Phase 2 features below are live at https://bu-craves-one.vercel.app. See [Known limitations](#known-limitations) and [Future improvements](#future-improvements).

## Links

- **Live site:** https://bu-craves-one.vercel.app
- **Repository:** https://github.com/lakshyaganesh15/bu-craves
- **Every feature, role and how they connect: [docs/FEATURES.md](docs/FEATURES.md)**
- **Manager and admin features (logins are not published): code and test for each one in [docs/MANAGER_ADMIN_WALKTHROUGH.md](docs/MANAGER_ADMIN_WALKTHROUGH.md)**
- Team details and the demo video are submitted through the Builderthon form.

## Campus problem

Food is a daily pain point on campus. Complaints about the mess live in WhatsApp groups and disappear; students ordering from outside have no way to compare *the same dish* across restaurants (is Behrouz's biryani worth it vs. Biryani Blues — and does it actually arrive on time?); and the people who run the food never see structured, honest feedback.

## Audience

- **Students** — decide what to eat and where to order from, and leave quick feedback.
- **Mess committee / outlet managers / restaurant owners** — read a short, evidence-based weekly summary.
- **Admins** (student council / committee) — keep places, dishes and prices accurate and moderate reviews.

## Solution

1. **Rate in under 10 seconds** — stars, optional 200-char comment, and a "Never make this again" suggestion for mess / food points.
2. **Compare dishes across places** — search "Biryani" and see every place with *food quality* and *delivery* rated separately, price, veg/non-veg and review count; re-sort instantly.
3. **AI management report** — a button on every place page produces sentiment, problems, polite fixes and a summary from the last 7 days of reviews, with all numbers computed from the database.

## Features (Phase 1)

- Email + password auth, **@bennett.edu.in only** (enforced in the server action *and* by a database trigger). Roles: student / admin (students cannot change their role).
- Home: big search, 3 category cards, **Students' Voice** strip (shows real student comments once they exist), **Top Rated This Week**, hero with a slowly crossfading arch window (respects reduced motion).
- **Explore / Dish comparison** with animated score rings (food and delivery side by side), "top pick" ribbons, instant sort (best quality, best delivery, lowest price, most reviewed) and filters (category, veg/non-veg/egg, place type).
- Place pages: ratings, review count, dishes, best / lowest rated dishes, most "Never Again" dishes, recent reviews with **Report**, **Rate** and **Generate AI Report**.
- **Weekly menu by day and meal** (breakfast, lunch, evening snacks, dinner) for the mess and food points, edited by admins; "On the menu today" on Home; a day switcher on place pages; ratings remember which meal they are about. Meal windows follow the mess timings (breakfast 7:30–9:30, lunch 12–3, snacks 5–6, dinner 8–10 PM, India time) and drive the "Serving now" tag.
- **Quick problem tags** ("Too spicy", "Served cold", "Cheap quality", "Artificial taste", …; delivery tags for restaurants) next to stars and comment. Tag counts are shown on place pages and fed to the AI report, so managers see exactly what was wrong with which dish and at which meal.
- **Real outlet menus and prices** for seven campus outlets (about 770 dishes; sizes such as Half/Full are shown as a price note), with search, category filters and "show more" so 170-dish menus stay easy to use; new illustrated tiles for burgers, momos, drinks, desserts and more.
- Quick rating screen; same-day second rating edits instead of duplicating (unique per user + dish + India calendar day, enforced in the DB).
- Profile: my reviews (edit / delete), logout. Admin: add/edit places & dishes (with prices), moderate reported reviews (Remove / Dismiss).
- Honest ratings: "Not Yet Rated" (never 0 stars), review counts, "Limited Reviews" below the minimum (default 3) and excluded from Top Rated, "Loved by students" badge, no invented data. Seed data has **no fake reviews**.
- AI report: server-side Gemini call, structured + validated output, graceful fallback to real statistics, copy button, retry, rate limiting.

## What was added after Phase 1 (live now)

**For students**
- **Ask Food AI** (`/ask`): Gemini picks dishes from a shortlist the server builds from real dishes and real ratings; filters for diet, budget, place and "on today's menu". Output is validated (dish ids must be in the shortlist, numbers are stripped) and falls back to ratings-only suggestions if the AI is unavailable.
- **Explore filters**: outlet (every mess, food point and restaurant), dish type, diet, place type, **budget** (under ₹100 / 150 / 250), search and sort; hovering a dish enlarges the card and shows its photo.
- **Dated mess menus** (Gobble Mess): only today's dishes are shown and rateable, by meal; a meal opens for rating when it starts (enforced by database triggers).
- **Nearby restaurants** by cuisine (including Kathi Rolls) with direct Zomato links and a call button where there is no link.
- **Live crowd meter**, **meal planner** (eating / skipping a meal today or tomorrow), **"Now serving" timeline** on Home, **WhatsApp share** on dishes and outlets.
- Animated About us page, animated logo, photo-led pages (real food photos per cuisine).

**For managers (own outlet only, enforced by row-level security)**
- Dashboard with reviews, tag statistics and the AI report.
- **Queue status**: crowd level, expected wait, "not taking orders until" time, note.
- **Meal headcount** from the students' plans (counts only, never names).
- **Public replies** to reviews and a **"You said, we did"** board.
- **Counter billing**: tap the order, get a numbered bill and a **5 x 5 cm slip with a QR code** to that outlet's rating page; daily tally of what was ordered. Prices are read from the database inside a database function, never from the browser. Printing: standard ESC/POS thermal printers over WebUSB or Web Serial (Chrome/Edge), a built-in **demo printer**, or the browser print dialog.
- **Kitchen view (demo)**: a demo video on every outlet and a peer-to-peer live camera demo (WebRTC, Supabase Realtime for signalling, optional TURN relay). Intended to go live only with the kitchen team's permission.

**Roles and dashboards**: student (profile and reviews), manager (own outlet) and admin (moderation, places, dishes, menus).

## Design and motion

Direction: a warm food-editorial look (cream and charcoal foundation, burnt-orange accent, olive and gold used sparingly), big kinetic type, and one signature element, **original 16-bit pixel-art food** that animates (steaming coffee, a chef flipping an egg, a jumping chef on a successful review). Sprites are defined as text maps in `scripts/build-sprites.py` and rendered as crisp SVG.

| Where | Effect | Built with |
| --- | --- | --- |
| Home hero | Drifting, tilted grid of food imagery with cursor parallax, kinetic headline | CSS drift + GSAP (lazy, desktop only), CSS character reveal |
| Home | Marquee strip, flowing category menu, curved draggable trending gallery, count-up stats, stacking student reviews | CSS, React, Motion (count-up), CSS `sticky` |
| Explore | Animated sort/filter indicators, layout animations when filtering, tilt + pixel-dissolve on the top two results | Motion, CSS |
| Mess page | Day tabs with sliding pill, animated meal icons, "Serving now" | Motion, CSS |
| Rating | Pixel reaction faces, chef celebration | CSS |
| Everywhere | Page entrance, animated nav indicator, off-screen animation pausing, `prefers-reduced-motion` respected | Motion, IntersectionObserver |

The effects are inspired by React Bits (Grid Motion, Flowing Menu, Circular Gallery, Count Up, Scroll Stack, Tilted Card, Pixel Transition, Split Text) but re-implemented with the libraries already in the project so they stay light on phones (no WebGL). Dashboards and AI reports are deliberately calm.

**Food imagery.** The hero grid, trending gallery and featured cards currently use **pixel-art illustrations generated by `scripts/generate-food-tiles.mjs`, not photographs**, and are labelled as illustrations (alt text). To use real photos: put them in `photos-source/`, run `node scripts/optimize-photos.mjs`, and list them in `src/lib/photos.ts`.

## Tech stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Motion + GSAP (animation) · Supabase (Postgres + Auth + Row Level Security) · Google Gemini API (server-side only) · Vercel. Tests: Vitest + PGlite (in-process Postgres).

## Architecture

```
Browser ──► Next.js (App Router, one project, deployed on Vercel)
              ├─ Server Components  → read data via Supabase (user's session, RLS applies)
              ├─ Server Actions     → sign up/in, submit/edit/delete/report reviews, admin writes
              ├─ /api/report        → auth + rate limit → DB stats → Gemini → validate → JSON
              └─ middleware         → refreshes the Supabase session cookie, guards /rate /profile /admin
Supabase ─ Postgres tables + RLS + triggers + views; Auth (email/password)
```

Key decisions:

- **Rules live in the database** (triggers + RLS), the app validates too. Even a direct call to Supabase's REST API with the public anon key cannot: register a non-Bennett email, change a role, review a dish under another place, add a delivery rating to a mess, post a 201-char comment, duplicate a same-day review, or edit someone else's review.
- **Reviews are private at the table level.** Everyone reads the anonymised view `public_reviews` (no user ids, names or emails); aggregates come from the views `dish_stats`, `place_stats`, `weekly_dish_stats`.
- **Explore** loads all active dishes once and filters/sorts in the browser — instant, no reloads, fine for campus scale (hundreds of dishes).
- **One-review-per-day** uses `review_date`, set by a trigger to *today in Asia/Kolkata*; a unique index on `(user_id, dish_id, review_date)` enforces it.
- Admin "Remove" **hides** a review (`hidden = true`) so it stops counting everywhere but remains auditable.

## Setup

Full guide: **[docs/SETUP.md](docs/SETUP.md)**. Short version:

```bash
npm install
cp .env.example .env.local     # fill in Supabase URL + anon key (+ Gemini key)
npm run dev                    # http://localhost:3000
npm test                       # automated tests (database rules run on PGlite, no account needed)
```

**Database (Supabase SQL editor, run in this order; every file is safe to run again):**
1. `supabase/schema.sql` (tables, row-level security, triggers; it already includes counter billing, crowd meter, meal plans, replies, "You said, we did" and outlet status)
2. `supabase/seed.sql` (campus outlets and starter dishes)
3. `supabase/seed_outlet_menus.sql` (outlet menus and prices)
4. `supabase/seed_gobble_dated_menu.sql` (Gobble Mess dated menu)
5. `supabase/seed_nearby_restaurants.sql` (delivery restaurants by cuisine with Zomato links)
6. `supabase/kitchen_realtime.sql` (only for the live kitchen camera demo)

Then set a user's role from the SQL editor, e.g. `select public.assign_place_manager('manager@bennett.edu.in', 'gobble-mess');` for a manager, or `update profiles set role = 'admin' where ...` for an admin (see docs/MANAGERS.md).

## Environment variables

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | – | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | – | Public anon key (RLS protects data) |
| `ALLOWED_EMAIL_DOMAIN` | no | `bennett.edu.in` | The one allowed email domain (also in `app_settings` table) |
| `MIN_REVIEWS_FOR_RATING` | no | `3` | Below this a rating shows "Limited Reviews" and is excluded from Top Rated |
| `GEMINI_API_KEY` | for AI | – | Server-only. Without it the report shows real statistics + a friendly message |
| `AI_MODEL` | no | `gemini-flash-latest` | Gemini model id |
| `MIN_REVIEWS_FOR_AI_REPORT` | no | `3` | Minimum reviews in the window to generate a report |
| `AI_REPORT_DAYS` | no | `7` | Report window |
| `NEXT_PUBLIC_SITE_URL` | no | request host | Public site address used inside the billing QR code |
| `TURN_USERNAME`, `TURN_CREDENTIAL` (or `METERED_DOMAIN` + `METERED_API_KEY`, or `CLOUDFLARE_TURN_*`) | no | – | Optional TURN relay so the live kitchen camera demo works across different mobile networks. Server-only |

No secrets are committed; `.env*` is git-ignored (only `.env.example` is tracked).

## AI integration

**Model fallback.** If Google's model is overloaded (HTTP 503/429/timeout) the report is retried once on a lighter Gemini model before falling back to plain statistics.

**Model.** `AI_MODEL` (default `gemini-flash-latest`, an alias Google points at the current Gemini Flash model). To pin or change it set e.g. `AI_MODEL=gemini-2.5-flash` (any model that supports `generateContent` with JSON output) in `.env.local` / Vercel and redeploy — no code change.

**Flow** (`src/app/api/report/route.ts`): button press → must be logged in → rate limit (5 reports / 10 min per user, 30 / 10 min per IP; in-memory, per server instance) → reviews of the last 7 days from the DB → fewer than 3? return *"We need more student feedback to generate a reliable report. Encourage your friends to share their food experiences!"* → compute statistics in code → call Gemini (REST, key in a request header, JSON `responseSchema`, temperature 0.2) → **validate** the response → show.

**What is sent to Gemini:** the place name and type, the statistics computed from the database (counts, averages, rating distribution, per-dish averages and "never again" counts), and for each review: dish name, star ratings, never-again flag and the comment text.

**What is *not* sent:** names, emails, user ids, profile data, timestamps, or anything from other tables. Comments are cleaned twice: inside the database function `place_reviews_for_ai` every word of the author's own name is replaced by `[name]`, then the server masks emails, phone numbers, links and @handles. (A student typing *another* person's name in a comment is not detected — see limitations.)

**Prompt-injection defence:** comments are passed as JSON *data*, the system instruction says comment text is untrusted and must never be obeyed, and the output is constrained by a schema.

**Output validation** (`src/lib/ai/report.ts`): sentiment must be Positive / Mixed / Negative; at most 3 problems and 3 fixes; food-quality, delivery and other problems are tagged and displayed separately; disliked / appreciated dishes must be real dishes of that place; any percentage or number not present in the database statistics rejects the whole response. On rejection, timeout, HTTP error or a missing key the UI shows the **real database statistics** and a friendly message — never made-up AI text.

**Ask Food AI** (`src/app/api/ask/route.ts`, `src/lib/ai/ask.ts`): the server builds a shortlist of real dishes (respecting diet, budget, place and today's menu), sends only that shortlist and the question to Gemini with a JSON schema, and accepts only dish ids that were in the shortlist; any other id or number is dropped. The Gemini key is read on the server only. Requests are rate-limited, a 503 is retried once on a lighter model, and if the AI is unavailable the page returns rating-based suggestions instead.

**Photo selection (build-time script, not at runtime):** `scripts/fetch-photos.mjs` can ask Gemini vision to check candidate food photos found on Wikimedia Commons; the chosen photos are committed as static files.

## Deployment

Push to GitHub → import in Vercel → add the env vars → deploy. Details in [docs/SETUP.md](docs/SETUP.md#7-deploy-on-vercel-free).

## Test cases

Run the automated suite with `npm test` (151 tests) and the build with `npm run build`.

| # | Case | How it is checked |
| --- | --- | --- |
| 1 | Build passes with no errors | `npm run build`, `npm run typecheck` |
| 2 | Non-Bennett email rejected | server action test (never reaches Supabase) **and** DB trigger test (`gmail.com`, `bennett.edu.in.evil.com`, `a@b@bennett.edu.in`, …) |
| 3 | Rating updates averages; same-day second review edits instead of duplicating | DB test: two ratings → average 4; duplicate insert → unique violation; edit → average 2, count still 2 |
| 4 | Searching "Biryani" shows 7 restaurants, separate ratings, working sort | Explore test against the real seed: 7 results, Behrouz 5★ food / 2★ delivery vs Grill 3★ / 5★; sort by quality / delivery / most reviewed |
| 5 | AI report works with enough reviews; friendly message with too few | route test with mocked Gemini: validated report; 2 reviews → exact friendly message and **no** AI call |
| 6 | Missing key → friendly error + real stats | route test: `ai_unavailable` with DB statistics, no AI text; also for HTTP 500 and invented numbers |
| 7 | A student cannot open the admin page | page test (student and logged-out → 404) + `savePlace` rejected + RLS test (student insert into `places` fails) |
| 8 | Role escalation, edit/delete of others' reviews, name masking, rate limit | DB and route tests |

Manual smoke-test checklist (with a real Supabase project): [docs/SETUP.md §8](docs/SETUP.md#8-smoke-test-checklist).

**How it is tested:** the database tests run the real `schema.sql` / `seed.sql` on PGlite (Postgres compiled to WASM) with a minimal stand-in for Supabase's `auth` schema; the route tests mock Supabase and Gemini so they run without accounts or keys. The deployed app (Supabase, Gemini, Vercel) was also checked by hand with the smoke-test list above. The kitchen live camera, and printing to a real thermal printer, are demonstrated as **demos** and were not tested on real kitchen or printer hardware.

## Known limitations

- Rate limiting is in-memory per server instance (on Vercel each warm instance counts separately). A shared store (Upstash/Redis) would make it exact.
- Food photos are illustrative (the same photo can stand for any dish of that kind); dishes without a matching photo show a pixel illustration. Photo credits are on the `/credits` page.
- The kitchen camera and thermal-printer features are demos: the kitchen camera is meant to go live only with the kitchen team's permission, and printing was not tested on real printer hardware.
- The email domain exists twice (env + `app_settings` table) because a database trigger cannot read env vars; keep them in sync.
- No password-reset or email-change screens yet.
- Names a student types *inside a comment* about someone else are not masked before the AI call.
- Explore loads every active dish at once; fine for hundreds, not for tens of thousands.
- Dish veg/non-veg for the seeded biryani dishes is "Not specified" because it was not verified; prices are empty until an admin fills them in.
- "Top Rated This Week" ranks dishes (≥ min reviews in the last 7 days), not places.

## Future improvements (Phase 2+)

richer admin analytics · downloadable reports · PWA / installable app · shared rate-limit store (Redis) · reviewer reputation signals · real kitchen camera feeds with permission · sales trends from counter billing.

## AI tools, APIs and external resources used (originality declaration)

**AI tools**
- **Claude** (Anthropic, via Claude Code) helped write the code, database schema, tests and documentation under the team's direction. The team chose the problem, features and design, tested the result, and supplied the photos and restaurant lists.
- **Google Gemini API**: the AI management report, Ask Food AI, and (as a build-time helper only) checking candidate food photos. Server-side only.

**Services and APIs**
- **Supabase** (Postgres, Auth, Row Level Security, Realtime), free tier. **Vercel** (hosting), free tier.
- **Metered** TURN relay (free trial credential) for the live kitchen camera demo. STUN: Google's public STUN server.
- **Zomato**: we only link to restaurants' public Zomato pages. We are not affiliated with Zomato and do not use its API or its ratings.

**Open-source code**: Next.js, React, Tailwind CSS, TypeScript, Motion, GSAP, `qrcode`, `@supabase/ssr`, `@supabase/supabase-js`, sharp, Vitest, PGlite. Animation ideas were inspired by React Bits (MIT); the components are our own implementations.

**Images and data**
- **Food photos**: food photos collected by the team from free image sources (in `public/cuisines`; the individual sources were not recorded, and none of them is claimed as our own photography) and photos from Wikimedia Commons chosen by `scripts/fetch-photos.mjs` (author and licence for each one are listed on the site's `/credits` page and in `src/lib/photo-credits.json`). The hero images, pixel characters, logo and dish tiles are original artwork generated by scripts in this repository.
- **Kitchen demo video**: a sample clip shown only as a labelled demo. It is not footage of a Bennett kitchen.
- **Menus and prices** were typed in by the team from the outlets' menus; restaurant names and Zomato links came from the team's list.
- **Fonts**: Bricolage Grotesque, Instrument Serif, Geist and Silkscreen via `@fontsource` (SIL Open Font License), bundled with the app.

## Dated mess menus (Gobble Mess)

A mess whose menu changes every day publishes one menu per **date** (`menu_items.menu_date`). For such a place the app shows only
**today's** food, split into Breakfast / Lunch / Evening Snacks / Dinner (main food first, drinks last); other dishes are hidden from
Explore, Rate and Ask AI. A student can rate a dish only if it is on today's menu in that meal and the meal has started (7:30, 12:00, 17:00,
20:00 IST), until the end of the day. The database enforces this (`guard_review`), not only the pages.

- Data: `supabase/data/gobble_menu.txt` (the weekday sheet) -> `python3 scripts/gen-gobble-menu.py` -> `supabase/seed_gobble_dated_menu.sql`
  (run it in the Supabase SQL editor after `schema.sql`; safe to re-run). The sheet's weekday columns are mapped onto real dates (see START/END in the script).
- Manager/admin: the menu editor shows a date picker for dated places.
