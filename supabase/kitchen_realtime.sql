-- Kitchen view LIVE DEMO: who may use the Realtime channels. Run once in the Supabase SQL editor (after schema.sql). Safe to re-run.
-- Channels: kitchen:<place slug>:host    (host -> viewers)  readable by any logged-in user, writable ONLY by that outlet's manager (or an admin)
--           kitchen:<place slug>:viewers (viewer -> host)   writable by any logged-in user, readable ONLY by that outlet's manager (or an admin)
-- Only small connection-setup messages travel here. The video itself goes phone -> viewer directly and is never stored.

drop policy if exists "kitchen host topic: read by logged-in users" on realtime.messages;
create policy "kitchen host topic: read by logged-in users" on realtime.messages
  for select to authenticated
  using (realtime.messages.extension = 'broadcast' and realtime.topic() ~ '^kitchen:[a-z0-9-]+:host$');

drop policy if exists "kitchen host topic: send by the outlet manager" on realtime.messages;
create policy "kitchen host topic: send by the outlet manager" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension = 'broadcast'
    and (
      public.is_admin()
      or exists (
        select 1 from public.place_managers pm join public.places p on p.id = pm.place_id
         where pm.user_id = auth.uid() and realtime.topic() = 'kitchen:' || p.slug || ':host'
      )
    )
  );

drop policy if exists "kitchen viewers topic: send by logged-in users" on realtime.messages;
create policy "kitchen viewers topic: send by logged-in users" on realtime.messages
  for insert to authenticated
  with check (realtime.messages.extension = 'broadcast' and realtime.topic() ~ '^kitchen:[a-z0-9-]+:viewers$');

drop policy if exists "kitchen viewers topic: read by the outlet manager" on realtime.messages;
create policy "kitchen viewers topic: read by the outlet manager" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (
      public.is_admin()
      or exists (
        select 1 from public.place_managers pm join public.places p on p.id = pm.place_id
         where pm.user_id = auth.uid() and realtime.topic() = 'kitchen:' || p.slug || ':viewers'
      )
    )
  );
