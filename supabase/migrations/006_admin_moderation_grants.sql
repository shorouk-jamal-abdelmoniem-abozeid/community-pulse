-- Community Pulse | 006: let the API update a need's status (admin moderation: approve / reject)
--
-- WHY: RLS decides WHICH ROWS a role may change, but the `authenticated` API role also needs the table-level
-- UPDATE privilege (migration 005 deliberately did not grant UPDATE on needs). We grant it for ONE column only: `status`.
--
-- WHO MAY ACTUALLY CHANGE A STATUS (already enforced by the database since migrations 002 and 003, not by this file):
--   * RLS policy `needs_update_admin`   -> only rows where public.is_admin() is true can be updated by an admin.
--   * RLS policy `needs_update_own_pending` -> an owner may only update their own pending need AND keep it pending.
--   * Trigger `needs_guard_update`      -> a non-admin who tries to change `status` (or any moderation column) gets
--                                          "42501: not allowed to modify moderation fields"; for admins it stamps
--                                          reviewed_by / reviewed_at automatically.
--   * Trigger `needs_notify_status`     -> notifies the author when the status changes.
-- A regular user's request therefore fails at the database even if someone calls the API directly.
--
-- Safe to run more than once. It does not create tables, change RLS policies or touch any data.

grant update (status) on public.needs to authenticated;
