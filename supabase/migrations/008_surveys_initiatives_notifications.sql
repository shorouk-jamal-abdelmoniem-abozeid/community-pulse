-- Community Pulse | 008: Stage 7 (surveys, initiatives, notifications)
--
-- What already existed (001-003) and is REUSED unchanged: tables surveys / survey_questions / survey_options /
-- survey_responses / initiatives / notifications, their RLS policies, the notification triggers (need approved/rejected/...)
-- and the survey-response trigger (its function is replaced, section 2). This file only adds what was missing. Safe to run more than once.
-- It deletes/changes no existing data and does not loosen any existing policy. The only rows it writes are the backfill
-- into the NEW table survey_participations (section 2).

-- ---------- 1. API grants (RLS decides which rows; these let the API roles attempt the operations) ----------
grant select on public.surveys, public.survey_questions, public.survey_options to anon, authenticated;
grant select on public.survey_responses to authenticated;                                  -- RLS: own rows (admins: all)
grant insert (survey_id, question_id, option_id, text_answer, user_id) on public.survey_responses to authenticated;
grant select on public.initiatives to anon, authenticated;                                 -- RLS: published only (admins: all)
grant select on public.notifications to authenticated;                                     -- RLS: own rows. (UPDATE of is_read only was granted in 003)

-- ---------- 2. Surveys: ONE participation per user per survey (race-safe) ----------
-- Why the first draft was wrong: "created_at < now()" cannot see rows of another transaction that is still running, so two
-- simultaneous submissions both passed. It could also be fooled by transaction start times (the second request may have
-- started before the first one's rows were stamped).
--
-- Fix: a participation marker with a PRIMARY KEY (survey_id, user_id). The database itself serialises concurrent inserts of the
-- same key: the second transaction WAITS until the first one commits (then it is refused) or rolls back (then it may proceed).
-- The marker also stores the id of the transaction that created it. Rows of the SAME submission (one API request = one
-- transaction) see their own transaction id and are accepted, so several answers/options of one submission still work;
-- anything arriving from a different (earlier OR concurrent) transaction is refused with 23505.
-- Everything in one request is still all-or-nothing: if any row fails, the whole transaction, including the marker, rolls back.
-- The existing survey_responses rows and policies are not touched.
create table if not exists public.survey_participations (
  survey_id uuid not null references public.surveys (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tx_id bigint not null,                              -- txid_current() of the submitting transaction (0 = backfilled)
  created_at timestamptz not null default now(),
  primary key (survey_id, user_id)
);

-- Private bookkeeping: written only by the SECURITY DEFINER trigger below. RLS on + no policy + no grants = API roles see nothing.
alter table public.survey_participations enable row level security;
revoke all on table public.survey_participations from anon, authenticated;

-- People who already answered before this migration keep counting as participants (this only ADDS rows to the new table).
insert into public.survey_participations (survey_id, user_id, tx_id)
select distinct survey_id, user_id, 0 from public.survey_responses
on conflict (survey_id, user_id) do nothing;

create or replace function public.validate_survey_response()
returns trigger language plpgsql security definer set search_path = public as
$$
declare q public.survey_questions; s public.surveys;
begin
  -- the RLS check (user_id = auth.uid()) runs after BEFORE triggers, so refuse a foreign user_id here before locking anything
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then
    raise exception 'cannot answer a survey for another user' using errcode = '42501';
  end if;

  select * into q from public.survey_questions where id = new.question_id;
  if not found or q.survey_id <> new.survey_id then
    raise exception 'question does not belong to this survey';
  end if;

  select * into s from public.surveys where id = new.survey_id;
  if not s.is_published or s.is_closed or s.starts_at > now() or (s.ends_at is not null and s.ends_at < now()) then
    raise exception 'survey is not open for responses' using errcode = '42501';
  end if;

  -- Claim the participation. If another transaction is claiming it right now, this statement waits for it to finish.
  insert into public.survey_participations (survey_id, user_id, tx_id)
  values (new.survey_id, new.user_id, txid_current())
  on conflict (survey_id, user_id) do nothing;

  -- Only the transaction that created the marker may add answers (this is what allows several rows in one submission).
  if not exists (
    select 1 from public.survey_participations p
    where p.survey_id = new.survey_id and p.user_id = new.user_id and p.tx_id = txid_current()
  ) then
    raise exception 'you have already taken this survey' using errcode = '23505';
  end if;

  if q.question_type = 'text' then
    if new.text_answer is null or char_length(btrim(new.text_answer)) = 0 then
      raise exception 'a text answer is required';
    end if;
  else
    if new.option_id is null or not exists (
      select 1 from public.survey_options o where o.id = new.option_id and o.question_id = new.question_id
    ) then
      raise exception 'invalid option for this question';
    end if;
  end if;

  -- single choice / text: one answer per question inside the submission (multiple choice may have several options;
  -- the unique indexes from 001 already forbid the same option twice)
  if q.question_type <> 'multiple_choice' and exists (
    select 1 from public.survey_responses r where r.question_id = new.question_id and r.user_id = new.user_id
  ) then
    raise exception 'you have already answered this question' using errcode = '23505';
  end if;
  return new;
end $$;
-- The trigger survey_responses_validate (002) already calls this function by name, so it needs no change.

-- ---------- 3. Surveys: results only after participation or when the survey is closed ----------
-- Same signature as in 003, stricter body: before, anyone could read published results at any time.
create or replace function public.get_survey_results(p_survey_id uuid)
returns table (question_id uuid, option_id uuid, response_count bigint)
language sql stable security definer set search_path = public as
$$
  select r.question_id, r.option_id, count(*)::bigint
  from public.survey_responses r
  join public.surveys s on s.id = r.survey_id
  where r.survey_id = p_survey_id
    and r.option_id is not null
    and (
      public.is_admin()
      or (
        s.is_published and s.starts_at <= now() and s.results_public
        and (
          s.is_closed
          or (s.ends_at is not null and s.ends_at < now())
          or exists (select 1 from public.survey_responses me where me.survey_id = s.id and me.user_id = auth.uid())
        )
      )
    )
  group by r.question_id, r.option_id
$$;
grant execute on function public.get_survey_results(uuid) to anon, authenticated;

-- ---------- 4. Initiatives: participants (this table did not exist) ----------
create table if not exists public.initiative_participants (
  initiative_id uuid not null references public.initiatives (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (initiative_id, user_id)            -- database-level protection against joining twice
);
create index if not exists initiative_participants_user_idx on public.initiative_participants (user_id);

alter table public.initiative_participants enable row level security;

drop policy if exists initiative_participants_select_own on public.initiative_participants;
create policy initiative_participants_select_own on public.initiative_participants for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- join: only as yourself, only a published initiative that is still planned or active
drop policy if exists initiative_participants_insert on public.initiative_participants;
create policy initiative_participants_insert on public.initiative_participants for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.initiatives i where i.id = initiative_id and i.is_published and i.status in ('planned', 'active'))
  );

-- leave: only your own participation
drop policy if exists initiative_participants_delete_own on public.initiative_participants;
create policy initiative_participants_delete_own on public.initiative_participants for delete to authenticated
  using (user_id = auth.uid());

grant select, delete on public.initiative_participants to authenticated;
grant insert (initiative_id, user_id) on public.initiative_participants to authenticated;

-- Participant COUNTS are public, but the list of who joined is not (policy above), so counts come from this function.
create or replace function public.get_initiative_participant_counts()
returns table (initiative_id uuid, participants bigint)
language sql stable security definer set search_path = public as
$$
  select p.initiative_id, count(*)::bigint
  from public.initiative_participants p
  join public.initiatives i on i.id = p.initiative_id
  where i.is_published or public.is_admin()
  group by p.initiative_id
$$;
grant execute on function public.get_initiative_participant_counts() to anon, authenticated;
