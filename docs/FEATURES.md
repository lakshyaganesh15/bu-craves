# BU Craves: every feature, and how they connect

Live site: https://bu-craves-one.vercel.app · Repository: https://github.com/lakshyaganesh15/bu-craves

## Three roles, three dashboards (enforced by the database, not just the screen)
| Role | Dashboard | What they can do |
| --- | --- | --- |
| Student (Bennett email only) | Profile, Rate, Explore, Nearby, Ask AI, outlet pages | Rate, plan meals, report crowd, ask AI, compare, share, report unfair reviews |
| Outlet / mess manager | My outlet (own outlet only) | Queue status, headcount, AI report, replies, "You said, we did", counter billing, edit menu, kitchen demo |
| Admin | Admin | Moderate reported reviews, manage places, dishes, prices and menus |

## Student features
- **Rate in ten seconds**: stars, quick tags, optional comment, "Never make this again" suggestion. Anonymous. One review per dish per day (a second rating the same day edits the first).
- **Dated mess menus (Gobble Mess)**: only today's dishes show, split into breakfast, lunch, snacks and dinner; a meal opens for rating when it starts.
- **Explore**: compare every dish. Filters: outlet (every mess, food point and restaurant), dish type, veg / non-veg / egg, place type, budget (under 100 / 150 / 250), search, sort (quality, delivery, price, reviews). Hover a dish card: it grows and its photo fills the card.
- **Ask Food AI**: Gemini picks dishes from a server-built shortlist of real dishes (diet, budget, place, today's menu).
- **Nearby restaurants**: delivery restaurants by cuisine (Biryani, Pizza, Burger, Momos, South Indian, Indian Sweets, Cakes & Waffles, North Indian, Tandoori, Kathi Rolls) with direct Zomato links, a call button where there is no link, and food and delivery rated separately.
- **Live crowd meter**: students report Quiet / Moderate / Busy / Packed; the page shows the recent average and the outlet's own status and wait time.
- **Meal planner**: mess students mark "eating" or "skipping" for today (before it starts) or tomorrow.
- **Now serving timeline** on Home: which meal is on now and what is next.
- **WhatsApp share** on dishes and outlets.
- **About us** page, animated logo, photo-led pages.

## Manager features (own outlet only)
- **Queue status**: crowd level, expected wait, "not taking orders until", note (expires after 3 hours).
- **Meal headcount**: how many students plan to eat or skip, today and tomorrow (counts only, never names).
- **AI report**: weekly summary of complaints and praise from real reviews.
- **Public replies** to reviews (student stays anonymous) and **"You said, we did"** board.
- **Counter billing**: tap the order, numbered bill, 5 x 5 cm slip with a QR code to the rating page, daily tally of dishes ordered. Prices come from the database. Printing: ESC/POS thermal printers over WebUSB / Bluetooth, a built-in demo printer, or the browser print dialog.
- **Menu editor**: add and edit dishes, prices and the weekly or dated menu.
- **Kitchen view (demo)**: demo video on every outlet and a peer-to-peer live camera demo (WebRTC), intended only with the kitchen team's permission.

## Admin features
- Moderate reported reviews (remove or dismiss), add and edit places and dishes, prices and menus.

## How the features connect (the loop)
1. A student sees the crowd meter, the queue status the manager posted, and today's menu, then decides where to eat (or asks Food AI).
2. Mess students' "eat / skip" plans become the manager's **headcount**, so the kitchen cooks the right amount.
3. At the counter, the manager creates a **bill**; its **QR code** opens that outlet's rating page.
4. The student's **rating** updates averages on Explore, Nearby and the outlet page.
5. Reviews feed the manager's **AI report** and tag statistics.
6. The manager **replies** and publishes **"You said, we did"**, which students see on the outlet page.
7. The admin moderates reported reviews, keeping the data trustworthy.

## Technical points
Next.js 15 + TypeScript, Supabase (Postgres, Auth, row-level security, Realtime), Gemini API (server-side only, validated output, rate-limited, fallback to statistics), WebRTC, Vercel. Rules (Bennett-only emails, one review per dish per day, meal windows, manager-only-own-outlet, bill prices) are enforced in the database. Over 150 automated tests, including database-rule tests.

## Honest notes
- The kitchen live camera and thermal printing are demos; they were not tested on real kitchen or printer hardware.
- The demo video is a rough screen recording; the live site shows everything above.
