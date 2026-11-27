# Outlet managers

Every outlet (Gobble Mess, Paid Mess, Quench, Southern, Snapeatz, House of Chow, Kathi, B2B, restaurants...)
can have its **own manager login**. A manager is *not* an admin: they only see and change their own outlet.

## What a manager can do (page: `/manager`, link "My outlet")
- See their outlet's review count, average food rating and "never again" votes.
- See which tags students use (too oily, served cold, great value ...) and which dishes need attention.
- Read recent reviews (anonymous: no reviewer names) and generate the AI management report.
- Add/edit dishes and prices, and arrange the weekly menu for their outlet.

## What a manager cannot do
- Open `/admin`, create places, hide reviews, or see reports.
- Edit another outlet (enforced by Postgres row level security, not just the UI).
- Rate their own outlet (so owners can't inflate their own ratings). They can rate other outlets.

## Give someone a manager login
1. The person signs up in the app with their `@bennett.edu.in` email.
2. In Supabase, open **SQL Editor** and run (one line per outlet):

```sql
select public.assign_place_manager('gobble.manager@bennett.edu.in', 'gobble-mess');
select public.assign_place_manager('paid.manager@bennett.edu.in',   'paid-mess');
```

Place slugs: `gobble-mess`, `paid-mess`, `quench`, `southern`, `snapeatz`, `house-of-chow`, `kathi`, `b2b`,
and the restaurants (`grill`, `night-food`, `red-bucket`, `behrouz`, `thalaiva-kitchen`, `muradabadi-biryani`, `biryani-blues`).
One person can manage several outlets: run the line again with another slug.

To take it away:

```sql
select public.remove_place_manager('gobble.manager@bennett.edu.in', 'gobble-mess');
```

These functions only work from the SQL editor. No one can call them from the app.
