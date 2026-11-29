# Manager and admin features: a walkthrough for reviewers

Manager and admin logins are **not published** (they control real data on the live site). So that nothing is hidden, this page lists every manager and admin feature, the code that implements it, and the automated test that proves it. Organizers who want a live look can ask the team for a temporary manager login (contact details are in the Builderthon form).

Live site: https://bu-craves-one.vercel.app · How roles are assigned: [MANAGERS.md](MANAGERS.md) · All features: [FEATURES.md](FEATURES.md)

## Roles
| Role | How someone becomes one | Page |
| --- | --- | --- |
| Student | Signs up with a `@bennett.edu.in` email (enforced in the server action and a database trigger) | Profile, Rate, Explore, Ask AI, Nearby |
| Manager | Assigned from the Supabase SQL editor with `assign_place_manager(email, outlet)`; students cannot promote themselves | `/manager`, `/manager/billing`, `/kitchen/live` |
| Admin | Role set in the database | `/admin` |

A student opening `/manager` or `/admin` gets a 404 (page test), and the database independently refuses their writes (row-level-security tests).

## Manager dashboard (`/manager`, `src/app/manager/page.tsx`)
| Feature | What it does | Code | Test |
| --- | --- | --- | --- |
| Summary and tags | Review count, average food rating, "never again" votes, top complaints and praise, dishes needing attention | `src/app/manager/page.tsx` | `tests/db.test.ts` |
| AI report | Weekly summary of complaints and praise from real reviews (Gemini, validated, falls back to statistics) | `src/app/api/report/route.ts`, `src/lib/ai/report.ts`, `src/components/AiReportPanel.tsx` | `tests/server.test.ts` |
| Queue status | Crowd level, expected wait, "not taking orders until", note; shown on the outlet page above student reports; expires after 3 hours | `src/components/OutletStatusEditor.tsx`, `src/actions/campus.ts`, `src/lib/status.ts`, `supabase/outlet_status.sql` | `tests/campus_features.test.ts`, `tests/status.test.ts` |
| Meal headcount | How many students plan to eat or skip each meal today and tomorrow (counts only, never names) | `src/components/HeadcountPanel.tsx`, `meal_headcount()` in `supabase/campus_features.sql` | `tests/campus_features.test.ts` |
| Public replies | One reply per review, shown on the outlet page; the student stays anonymous | `src/components/ReplyBox.tsx`, `supabase/review_replies.sql` | `tests/campus_features.test.ts` |
| You said, we did | Manager publishes what students said and what was changed | `src/components/UpdatesEditor.tsx`, `src/components/YouSaidWeDid.tsx` | `tests/campus_features.test.ts` |
| Menu editor | Add and edit dishes, prices, weekly and dated menus for their own outlet | `src/components/AdminForms.tsx`, `src/components/MenuEditor.tsx`, `src/actions/admin.ts` | `tests/db.test.ts`, `tests/gobble_dated_menu.test.ts` |
| Counter billing | Tap the order, numbered bill, 5 x 5 cm slip with a QR code to the rating page, daily tally of dishes ordered; prices read from the database | `src/app/manager/billing/page.tsx`, `src/components/BillingCounter.tsx`, `src/components/BillSlip.tsx`, `create_bill()` in `supabase/billing.sql` | `tests/billing.test.ts` |
| Printing | ESC/POS thermal printers over WebUSB / Web Serial, a built-in demo printer, or the browser print dialog | `src/lib/printer.ts`, `src/lib/escpos.ts` | `tests/escpos.test.ts` |
| Kitchen view (demo) | Peer-to-peer live camera demo (WebRTC) and demo video; intended only with the kitchen team's permission | `src/components/KitchenBroadcast.tsx`, `src/lib/kitchen-rtc.ts`, `src/app/api/turn/route.ts` | WebRTC handshake script `scripts/test-kitchen-rtc.cjs` |

## What a manager cannot do (enforced by the database)
- Edit, bill or reply for another outlet (`is_place_manager()` row-level-security policies; billing, replies, status and updates tests reject other outlets' managers).
- Open `/admin`, hide reviews, or rate their own outlet.
- Read bills of other outlets, or insert bills directly (only `create_bill()` can).

## Admin dashboard (`/admin`, `src/app/admin/page.tsx`)
- Moderate reported reviews (remove or dismiss): `src/components/ReportedReviews.tsx`
- Add and edit places, dishes, prices and menus: `src/components/AdminForms.tsx`, `src/actions/admin.ts`
- Tests: `tests/db.test.ts` (a student cannot insert into `places`, cannot change their own role), `tests/server.test.ts` (student and logged-out users get 404 on the admin page).

## How the dashboards connect to the student side
1. The manager's queue status and wait time appear on the student's outlet page.
2. Students' "eating or skipping" plans become the manager's headcount.
3. A bill's QR code opens the outlet's rating page; the student's rating updates Explore, Nearby and the outlet page.
4. Reviews feed the manager's AI report and tag statistics.
5. The manager's replies and "You said, we did" entries are shown back to students.
6. The admin moderates reported reviews so the data stays trustworthy.

## Run it yourself
`npm install && npm test` runs all 151 tests, including the database rules above (no accounts needed). To try the dashboards locally, create a Supabase project, run the SQL files in the order given in the README, sign up, and promote yourself with `assign_place_manager`.
