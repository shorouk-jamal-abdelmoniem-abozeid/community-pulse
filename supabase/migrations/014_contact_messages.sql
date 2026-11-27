-- Community Pulse | 014: "Contact us" messages
--
-- WHAT: one new table, public.contact_messages, plus its RLS policies and API grants. Nothing else is changed
--       (no existing table, policy, trigger, function or data is touched). Safe to run more than once.
--
-- WHO MAY DO WHAT (enforced by the database, not by the browser):
--   * INSERT: anyone (anon or logged in) can send a message. The check forces user_id to be either NULL (visitor) or the
--     sender's own auth.uid(), so nobody can send a message "as" another user. Only name, email, subject and message are
--     writable; is_read always starts as false and id / created_at / user_id come from column defaults.
--   * SELECT / UPDATE / DELETE: admins only (public.is_admin()). There is no policy for anybody else, so a sender can never
--     read back their own or anyone else's message. Admins can change ONLY is_read (column grant).
--   * The app inserts WITHOUT "returning" the row on purpose: a visitor has no SELECT policy, so asking for it back would fail.
--
-- The CHECK constraints mirror the limits of the form (name 2-100, subject 3-150, message 10-3000, valid e-mail <= 254).
-- Rate limiting / spam protection is NOT included (see README).

create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles (id) on delete set null default auth.uid(),
  name       text not null check (char_length(btrim(name))    between 2 and 100),
  email      text not null check (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  subject    text not null check (char_length(btrim(subject)) between 3 and 150),
  message    text not null check (char_length(btrim(message)) between 10 and 3000),
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists contact_messages_insert on public.contact_messages;
create policy contact_messages_insert on public.contact_messages for insert to anon, authenticated
  with check (user_id is not distinct from auth.uid() and is_read = false);

drop policy if exists contact_messages_select_admin on public.contact_messages;
create policy contact_messages_select_admin on public.contact_messages for select to authenticated
  using (public.is_admin());

drop policy if exists contact_messages_update_admin on public.contact_messages;
create policy contact_messages_update_admin on public.contact_messages for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists contact_messages_delete_admin on public.contact_messages;
create policy contact_messages_delete_admin on public.contact_messages for delete to authenticated
  using (public.is_admin());

-- API privileges (RLS above decides which rows; these decide which operations/columns the API roles may even attempt).
revoke all on public.contact_messages from anon, authenticated;
grant insert (name, email, subject, message) on public.contact_messages to anon, authenticated;
grant select, delete on public.contact_messages to authenticated;
grant update (is_read) on public.contact_messages to authenticated;
