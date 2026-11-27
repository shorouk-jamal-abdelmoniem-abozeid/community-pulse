-- Community Pulse | 003: Row Level Security

alter table public.profiles          enable row level security;
alter table public.categories        enable row level security;
alter table public.needs             enable row level security;
alter table public.votes             enable row level security;
alter table public.comments          enable row level security;
alter table public.notifications     enable row level security;
alter table public.surveys           enable row level security;
alter table public.survey_questions  enable row level security;
alter table public.survey_options    enable row level security;
alter table public.survey_responses  enable row level security;
alter table public.initiatives       enable row level security;
alter table public.initiative_needs  enable row level security;

-- ---------- profiles: private; only name/avatar are exposed through a view ----------
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- no INSERT policy (rows are created by trigger) and no DELETE policy (cascade from auth.users)

create view public.public_profiles as
  select id, full_name, avatar_url from public.profiles;
grant select on public.public_profiles to anon, authenticated;

-- ---------- categories ----------
create policy categories_select on public.categories for select to anon, authenticated
  using (is_active or public.is_admin());
create policy categories_admin_all on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- needs ----------
create policy needs_select on public.needs for select to anon, authenticated
  using (public.is_public_need_status(status) or created_by = auth.uid() or public.is_admin());
create policy needs_insert on public.needs for insert to authenticated
  with check (created_by = auth.uid());                       -- status forced to 'pending' by trigger
create policy needs_update_own_pending on public.needs for update to authenticated
  using (created_by = auth.uid() and status = 'pending')
  with check (created_by = auth.uid() and status = 'pending');
create policy needs_update_admin on public.needs for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy needs_delete_own_pending on public.needs for delete to authenticated
  using (created_by = auth.uid() and status = 'pending');
create policy needs_delete_admin on public.needs for delete to authenticated
  using (public.is_admin());

-- ---------- votes ----------
create policy votes_select_own on public.votes for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy votes_insert on public.votes for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.needs n where n.id = need_id and n.status in ('approved', 'under_review', 'in_progress'))
  );
create policy votes_delete_own on public.votes for delete to authenticated
  using (user_id = auth.uid());

-- ---------- comments ----------
create policy comments_select on public.comments for select to anon, authenticated
  using (
    (not is_hidden and exists (select 1 from public.needs n where n.id = need_id))  -- needs RLS applies in subquery
    or user_id = auth.uid()
    or public.is_admin()
  );
create policy comments_insert on public.comments for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.needs n where n.id = need_id and public.is_public_need_status(n.status))
  );
create policy comments_update_own on public.comments for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy comments_update_admin on public.comments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy comments_delete on public.comments for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------- notifications (inserted only by SECURITY DEFINER triggers) ----------
create policy notifications_select_own on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete_own on public.notifications for delete to authenticated
  using (user_id = auth.uid());
-- users may only toggle is_read
revoke update on public.notifications from authenticated;
grant update (is_read) on public.notifications to authenticated;

-- ---------- surveys ----------
create policy surveys_select on public.surveys for select to anon, authenticated
  using ((is_published and starts_at <= now()) or public.is_admin());
create policy surveys_admin_all on public.surveys for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy survey_questions_select on public.survey_questions for select to anon, authenticated
  using (exists (select 1 from public.surveys s where s.id = survey_id));
create policy survey_questions_admin_all on public.survey_questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy survey_options_select on public.survey_options for select to anon, authenticated
  using (exists (select 1 from public.survey_questions q where q.id = question_id));
create policy survey_options_admin_all on public.survey_options for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy survey_responses_select_own on public.survey_responses for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy survey_responses_insert on public.survey_responses for insert to authenticated
  with check (user_id = auth.uid());                          -- openness/duplicates validated by trigger

-- Published aggregate results without exposing individual responses
create or replace function public.get_survey_results(p_survey_id uuid)
returns table (question_id uuid, option_id uuid, response_count bigint)
language sql stable security definer set search_path = public as
$$
  select r.question_id, r.option_id, count(*)::bigint
  from public.survey_responses r
  join public.surveys s on s.id = r.survey_id
  where r.survey_id = p_survey_id
    and r.option_id is not null
    and ((s.is_published and s.starts_at <= now() and s.results_public) or public.is_admin())
  group by r.question_id, r.option_id
$$;
grant execute on function public.get_survey_results(uuid) to anon, authenticated;

-- ---------- initiatives ----------
create policy initiatives_select on public.initiatives for select to anon, authenticated
  using (is_published or public.is_admin());
create policy initiatives_admin_all on public.initiatives for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy initiative_needs_select on public.initiative_needs for select to anon, authenticated
  using (
    exists (select 1 from public.initiatives i where i.id = initiative_id)
    and exists (select 1 from public.needs n where n.id = need_id)
  );
create policy initiative_needs_admin_all on public.initiative_needs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
