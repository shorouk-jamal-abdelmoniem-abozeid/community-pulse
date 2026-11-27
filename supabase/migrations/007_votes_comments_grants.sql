-- Community Pulse | 007: API grants for Stage 5 (voting and comments)
--
-- WHY: the tables, the "one vote per user per need" UNIQUE constraint (votes_one_per_user), the vote counter trigger,
-- the comment guards and all RLS policies already exist (migrations 001-003). What is missing is the table-level
-- privileges (GRANT) the Supabase API roles need; without them every request fails with "42501: permission denied".
--
-- Grants only decide WHICH OPERATIONS a role may attempt. RLS (003) still decides WHICH ROWS, and the triggers (002) still
-- protect the sensitive columns:
--   * votes:    a user can only insert / delete / read their OWN vote; only on a public, not yet resolved need.
--   * comments: anyone can read non-hidden comments of visible needs; only a logged-in user can write, only as themselves
--               and only on public needs; users edit/delete only their own comments; only admins can hide (is_hidden) any
--               comment, enforced by trigger comments_guard.
--
-- Safe to run more than once. It does not create tables, change RLS policies or touch any data.

-- Votes (guests get nothing: they cannot vote). Column list: the id and created_at come from defaults.
grant select, delete on public.votes to authenticated;
grant insert (need_id, user_id) on public.votes to authenticated;

-- Comments: guests may read; `is_hidden` is not insertable, so a new comment is always visible.
grant select on public.comments to anon, authenticated;
grant insert (need_id, user_id, body) on public.comments to authenticated;
grant update (body, is_hidden) on public.comments to authenticated;  -- is_hidden: admins only (trigger + RLS)
grant delete on public.comments to authenticated;
