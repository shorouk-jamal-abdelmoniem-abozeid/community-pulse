-- Community Pulse | 010: data for the Reports & Analytics page (/reports)
--
-- WHY: the page needs totals per status / governorate / category and a votes-per-day trend. Plain table reads cannot do this
-- safely: `votes` is private (RLS: own rows only) and the API returns at most 1000 rows, so counting in the browser would be wrong.
-- This function returns ONLY aggregated numbers (no user ids, no individual votes). It runs as the table owner so it can count
-- votes, and it restricts itself to the needs the caller may see anyway: public statuses for everybody, every status for admins.
-- Creates one function, changes no table/policy/data. Safe to run more than once.

create or replace function public.get_reports_data(p_days int default 30)
returns jsonb
language sql stable security definer set search_path = public as
$$
  with visible as (
    select n.id, n.title, n.status::text as status, n.governorate, n.category_id, n.votes_count
    from public.needs n
    where public.is_public_need_status(n.status) or public.is_admin()
  ),
  days as (
    select d::date as day
    from generate_series(current_date - (greatest(least(coalesce(p_days, 30), 365), 1) - 1), current_date, interval '1 day') d
  ),
  votes_per_day as (
    select v.created_at::date as day, count(*) as n
    from public.votes v join visible on visible.id = v.need_id
    group by 1
  )
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'needs', (select count(*) from visible),
      'votes', (select coalesce(sum(votes_count), 0) from visible),
      'comments', (select count(*) from public.comments c join visible on visible.id = c.need_id where not c.is_hidden)
    ),
    'by_status', coalesce((
      select jsonb_agg(jsonb_build_object('key', s.status, 'count', s.n) order by s.n desc, s.status)
      from (select status, count(*) as n from visible group by status) s), '[]'::jsonb),
    'by_governorate', coalesce((
      select jsonb_agg(jsonb_build_object('key', g.governorate, 'count', g.n) order by g.n desc, g.governorate)
      from (select governorate, count(*) as n from visible group by governorate) g), '[]'::jsonb),
    'by_category', coalesce((
      select jsonb_agg(jsonb_build_object('key', k.slug, 'count', k.n) order by k.n desc, k.slug)
      from (select c.slug, count(*) as n from visible join public.categories c on c.id = visible.category_id group by c.slug) k), '[]'::jsonb),
    'votes_by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', days.day, 'count', coalesce(vp.n, 0)) order by days.day)
      from days left join votes_per_day vp on vp.day = days.day), '[]'::jsonb),
    'top_needs', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'votes', t.votes_count) order by t.votes_count desc, t.id)
      from (select id, title, votes_count from visible where votes_count > 0 order by votes_count desc, id limit 5) t), '[]'::jsonb)
  )
$$;
grant execute on function public.get_reports_data(int) to anon, authenticated;
