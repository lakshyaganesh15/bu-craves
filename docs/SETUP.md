# Setup guide — BU Craves

Everything below uses free tiers. Allow about 15 minutes.

## 1. Create the Supabase project (free)

1. Go to <https://supabase.com> → **Start your project** → sign in (GitHub works).
2. **New project**: pick an organisation, name it `bu-craves`, set a database password (save it), choose the region closest to you (e.g. *South Asia (Mumbai)*), plan **Free**. Wait ~2 minutes.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** (labelled *anon* or *publishable*) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Never use the `service_role` key anywhere in this app.

## 2. Run the SQL

1. In Supabase open **SQL Editor → New query**.
2. Paste the whole of [`supabase/schema.sql`](../supabase/schema.sql) and click **Run**. It creates tables, row level security policies, triggers, views and functions. It is safe to run again.
3. New query → paste [`supabase/seed.sql`](../supabase/seed.sql) → **Run**. This adds the 15 places and their (unverified, price-less) dishes. No reviews, ratings or users are created.

> **Allowed email domain in the database.** `schema.sql` stores the domain in the one-row table `app_settings` (default `bennett.edu.in`). A trigger on `auth.users` rejects any other domain, so even someone calling Supabase's API directly cannot register with another address. If you ever change the domain, change it in both places:
> `update public.app_settings set value = 'yourdomain.edu' where key = 'allowed_email_domain';` and `ALLOWED_EMAIL_DOMAIN` in your env.

> **Updating an existing project after a new version?** Open `supabase/schema.sql` again, paste it into a new SQL query and run it. It is safe to re-run: it only adds what is new (for example the weekly menu table and the meal/tags columns on reviews) and never deletes data.

3. *(Optional demo data)* New query → paste [`supabase/seed_mess_menu_demo.sql`](../supabase/seed_mess_menu_demo.sql) → **Run**. This loads a demo 7-day menu (breakfast, lunch, evening snacks, dinner) for Gobble Mess, with all dishes unverified and no prices. **Only Friday matches the official Bennett portal menu; the other days are AI-generated placeholders.** Replace them with the real menu in `/admin` → Weekly menu.

4. *(Outlet menus)* New query → paste [`supabase/seed_outlet_menus.sql`](../supabase/seed_outlet_menus.sql) → **Run**. This loads the real menus and prices of Snapeats, Kathi (Infinity Kitchens), Paid Mess (Calcutta's Chef), B2B, Quench, Southern and House of Chow (about 770 dishes, all "unverified, editable"). Items whose price was not legible have no price. It is generated from `supabase/data/outlet_menus.txt` (edit the text, run `python3 scripts/gen-outlet-menus.py`, run the SQL again).

## 3. Turn off email confirmation (easy demo sign-ups)

By default Supabase emails a confirmation link, and the free tier only sends a few emails per hour. For a hackathon demo, turn it off:

1. **Authentication → Sign In / Providers** (older dashboards: *Authentication → Providers*) → **Email**.
2. Switch **Confirm email** **off** → **Save**.

Now sign-up logs the student straight in. For production, turn it back on and configure custom SMTP.

## 4. Configure environment variables locally

```bash
cp .env.example .env.local
```

Edit `.env.local`:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | from step 1 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 1 |
| `ALLOWED_EMAIL_DOMAIN` | `bennett.edu.in` |
| `MIN_REVIEWS_FOR_RATING` | `3` |
| `GEMINI_API_KEY` | from step 5 (optional — without it reports show plain statistics) |
| `AI_MODEL` | `gemini-flash-latest` (see README → AI integration) |
| `MIN_REVIEWS_FOR_AI_REPORT` | `3` |
| `AI_REPORT_DAYS` | `7` |

Then:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## 5. Get a Gemini API key (free)

1. Open <https://aistudio.google.com/apikey> → **Create API key**.
2. Put it in `GEMINI_API_KEY`. It is only ever read by the server route `/api/report`; it is never sent to the browser.

## 6. Create the first admin

Roles cannot be changed from the app (a database trigger blocks it), so the first admin is promoted from the SQL editor:

1. Sign up in the app with a `@bennett.edu.in` email.
2. In Supabase **SQL Editor** run (use your email):

```sql
update public.profiles
   set role = 'admin'
 where id = (select id from auth.users where email = 'you@bennett.edu.in');
```

3. Reload the app. An **Admin** link appears in the top bar (desktop) and on the Profile page.

## 7. Deploy on Vercel (free)

1. Push this repository to GitHub.
2. <https://vercel.com> → **Add New… → Project** → import the repo. Framework is detected as **Next.js**; keep the defaults.
3. Under **Environment Variables** add every variable from the table in step 4 (use the same values; never commit them).
4. **Deploy**. When it finishes, copy the production URL.
5. In Supabase **Authentication → URL Configuration** set **Site URL** to the Vercel URL (needed only if you keep email confirmation on).
6. `/api/report` may take up to ~20 s; Vercel's free plan allows this (`maxDuration` is set to 60 s in code and capped by your plan).

## 8. Smoke-test checklist

1. Sign up with `someone@gmail.com` → rejected. With `you@bennett.edu.in` → works.
2. Rate a dish; averages appear. Rate the same dish again the same day → the form says *update*, and the review count does not change.
3. Explore → search **Biryani** → 7 restaurants, quality and delivery shown separately; try each sort chip.
4. Open a place with ≥ 3 reviews in the last 7 days → **Generate AI Report**. With fewer → the "We need more student feedback…" message.
5. As a student open `/admin` → 404. As admin → place/dish forms and reported reviews.

## Troubleshooting

- **"Almost there — connect Supabase" screen** — env vars missing; restart `npm run dev` after editing `.env.local`.
- **"Database error saving new user"** — the email domain is not the one in `app_settings`.
- **Sign-up works but I'm not logged in** — email confirmation is still on (step 3).
- **AI report says the AI summary isn't switched on** — `GEMINI_API_KEY` missing. If a key is set and it still fails, check the model name in `AI_MODEL` and the server logs (`[ai-report]` lines).
