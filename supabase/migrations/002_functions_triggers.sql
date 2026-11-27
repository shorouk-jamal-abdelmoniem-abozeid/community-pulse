-- Community Pulse | 002: helper functions and triggers

create or replace function public.is_public_need_status(s public.need_status)
returns boolean language sql immutable as
$$ select s in ('approved', 'under_review', 'in_progress', 'resolved') $$;

-- SECURITY DEFINER so it can read profiles without recursing into profiles' own RLS.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

-- ---------- generic updated_at ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger comments_updated before update on public.comments for each row execute function public.set_updated_at();
create trigger surveys_updated before update on public.surveys for each row execute function public.set_updated_at();
create trigger initiatives_updated before update on public.initiatives for each row execute function public.set_updated_at();

-- needs: do not bump updated_at when only the cached vote counter changes
create or replace function public.touch_need()
returns trigger language plpgsql as
$$
begin
  if (to_jsonb(new) - 'votes_count' - 'updated_at') is distinct from (to_jsonb(old) - 'votes_count' - 'updated_at') then
    new.updated_at = now();
  else
    new.updated_at = old.updated_at;
  end if;
  return new;
end $$;
create trigger needs_touch before update on public.needs for each row execute function public.touch_need();

-- ---------- profile creation on sign-up (role is ALWAYS 'user') ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as
$$
begin
  insert into public.profiles (id, full_name, preferred_language)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100), ''),
    case when new.raw_user_meta_data ->> 'preferred_language' = 'en' then 'en' else 'ar' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- role protection ----------
-- Requests made with a user JWT have auth.uid() set. The SQL editor, migrations and the service_role key do not,
-- so only those trusted contexts can change a role. Users (including admins) cannot via the public API.
create or replace function public.guard_profile_update()
returns trigger language plpgsql as
$$
begin
  if auth.uid() is not null then
    if new.role is distinct from old.role then
      raise exception 'role can only be changed by trusted server-side operations' using errcode = '42501';
    end if;
    if new.id is distinct from old.id then
      raise exception 'profile id cannot be changed' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile_update();

-- ---------- needs: protect moderation columns (RLS cannot restrict individual columns) ----------
create or replace function public.guard_need_insert()
returns trigger language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status = 'pending';
    new.votes_count = 0;
    new.impact_score = 3;
    new.admin_note = null;
    new.reviewed_by = null;
    new.reviewed_at = null;
  end if;
  return new;
end $$;
create trigger needs_guard_insert before insert on public.needs for each row execute function public.guard_need_insert();

-- pg_trigger_depth() = 1 means the UPDATE came directly from a client; nested updates from our own
-- SECURITY DEFINER triggers (e.g. vote counting) are allowed through.
create or replace function public.guard_need_update()
returns trigger language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is not null and pg_trigger_depth() = 1 then
    if not public.is_admin() then
      if new.status is distinct from old.status
         or new.votes_count is distinct from old.votes_count
         or new.impact_score is distinct from old.impact_score
         or new.admin_note is distinct from old.admin_note
         or new.reviewed_by is distinct from old.reviewed_by
         or new.reviewed_at is distinct from old.reviewed_at
         or new.created_by is distinct from old.created_by then
        raise exception 'not allowed to modify moderation fields' using errcode = '42501';
      end if;
    elsif new.status is distinct from old.status then
      new.reviewed_by = auth.uid();
      new.reviewed_at = now();
    end if;
  end if;
  return new;
end $$;
create trigger needs_guard_update before update on public.needs for each row execute function public.guard_need_update();

-- ---------- vote counter ----------
create or replace function public.sync_votes_count()
returns trigger language plpgsql security definer set search_path = public as
$$
begin
  if tg_op = 'INSERT' then
    update public.needs set votes_count = votes_count + 1 where id = new.need_id;
  elsif tg_op = 'DELETE' then
    update public.needs set votes_count = greatest(votes_count - 1, 0) where id = old.need_id;
  end if;
  return null;
end $$;
create trigger votes_count_sync after insert or delete on public.votes for each row execute function public.sync_votes_count();

-- ---------- comments: users may edit only the body of their own comment ----------
create or replace function public.guard_comment_update()
returns trigger language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.is_hidden is distinct from old.is_hidden
       or new.user_id is distinct from old.user_id
       or new.need_id is distinct from old.need_id
       or new.parent_id is distinct from old.parent_id then
      raise exception 'not allowed to modify this comment field' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger comments_guard before update on public.comments for each row execute function public.guard_comment_update();

-- a reply must belong to the same need as its parent
create or replace function public.validate_comment_parent()
returns trigger language plpgsql security definer set search_path = public as
$$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.comments p where p.id = new.parent_id and p.need_id = new.need_id
  ) then
    raise exception 'parent comment must belong to the same need';
  end if;
  return new;
end $$;
create trigger comments_validate_parent before insert on public.comments for each row execute function public.validate_comment_parent();

-- ---------- notifications ----------
create or replace function public.notify_need_status_change()
returns trigger language plpgsql security definer set search_path = public as
$$
begin
  insert into public.notifications (user_id, type, need_id)
  values (
    new.created_by,
    case new.status
      when 'approved' then 'need_approved'
      when 'rejected' then 'need_rejected'
      when 'resolved' then 'need_resolved'
      else 'status_changed'
    end,
    new.id
  );
  return null;
end $$;
create trigger needs_notify_status after update of status on public.needs
  for each row when (old.status is distinct from new.status) execute function public.notify_need_status_change();

create or replace function public.notify_comment_reply()
returns trigger language plpgsql security definer set search_path = public as
$$
declare parent_author uuid;
begin
  if new.parent_id is not null then
    select user_id into parent_author from public.comments where id = new.parent_id;
    if parent_author is not null and parent_author <> new.user_id then
      insert into public.notifications (user_id, type, need_id, comment_id)
      values (parent_author, 'comment_reply', new.need_id, new.id);
    end if;
  end if;
  return null;
end $$;
create trigger comments_notify_reply after insert on public.comments for each row execute function public.notify_comment_reply();

-- ---------- survey response validation ----------
create or replace function public.validate_survey_response()
returns trigger language plpgsql security definer set search_path = public as
$$
declare q public.survey_questions; s public.surveys;
begin
  select * into q from public.survey_questions where id = new.question_id;
  if not found or q.survey_id <> new.survey_id then
    raise exception 'question does not belong to this survey';
  end if;

  select * into s from public.surveys where id = new.survey_id;
  if not s.is_published or s.is_closed or s.starts_at > now() or (s.ends_at is not null and s.ends_at < now()) then
    raise exception 'survey is not open for responses' using errcode = '42501';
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

  if q.question_type <> 'multiple_choice' and exists (
    select 1 from public.survey_responses r where r.question_id = new.question_id and r.user_id = new.user_id
  ) then
    raise exception 'you have already answered this question' using errcode = '23505';
  end if;
  return new;
end $$;
create trigger survey_responses_validate before insert on public.survey_responses for each row execute function public.validate_survey_response();
