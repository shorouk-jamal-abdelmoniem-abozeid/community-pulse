# Community Pulse – نبض المجتمع

Bilingual (Arabic RTL / English LTR) community-needs platform. React + TypeScript + Vite + Tailwind + Supabase.
Independent project, not officially connected to any Egyptian government agency.

## Status

**Implemented** (migrations 001–008, 010–014, plus the About and Contact pages):
- **Public:** homepage, needs list (search, category filter, pagination) and details, reports (`/reports`), surveys, initiatives, register / login.
- **Logged-in users:** submit a need with an optional image, **edit or delete their own pending needs** (Stage 2B), vote, comment, personal dashboard, notifications, read-only profile.
- **Admins:** dashboard (counters for all six statuses), all-needs list, quick approve / reject, status selector with a moderator note on the details page, hide / unhide / delete comments.
- Arabic / English with RTL / LTR, one visual identity.

**Testing:** the features above were tested manually by the project owner during development (authentication, needs, images, admin moderation, voting, comments, dashboard, surveys, initiatives, notifications, reports). There are no automated tests yet.

**Not done yet:**
- The homepage still shows **clearly labelled demo data** from `src/data/demoData.ts` (not connected to Supabase).
- Admins can only approve / reject. The `under_review`, `in_progress` and `resolved` statuses can only be set in the SQL Editor for now.
- No admin screens for categories, surveys, initiatives or users (use the Supabase Table Editor).
- The profile page is read-only. Users can edit / delete a need only while it is pending (Stage 2B); after review only the team can change it.
- `/about`, `/contact` and `/forgot-password` are "coming soon" placeholders; there are no privacy / terms pages.
- Production email setup (confirmation links, SMTP, password reset) is planned as the final stage.

## Run locally
```bash
npm install
cp .env.example .env     # Windows PowerShell: copy .env.example .env
npm run typecheck
npm run dev              # http://localhost:5173
npm run build            # production build
```
Without Supabase credentials the site still runs; /login, /register and /profile show a setup message instead of the forms.

## Supabase setup
1. Create a project at https://supabase.com (free tier is fine).
2. **Project Settings → API**: copy *Project URL* and the *anon public* key into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Never use or commit the `service_role` key in the frontend.
3. **SQL Editor → New query**: run the files in `supabase/migrations/` one at a time, in this order: **001, 002, 003, 004, 005, 006, 007, 008, 010, 011, 012, 013, 014** (see [Database migrations](#database-migrations)). The numbering has no `009` on purpose: the demo data lives outside the migrations folder (see [Optional demo data](#optional-demo-data-009)).
   - All thirteen files are required. `014` creates the `contact_messages` table used by the Contact page and the admin *Messages* tab. `011` is needed for login and the profile page to work; `012` is needed to save the moderator note; `013` is needed to edit / delete your own pending needs.
   - With the CLI (`npx supabase link --project-ref <ref>` then `npx supabase db push`) only the files in `supabase/migrations/` are applied. The demo data is **not** applied, because it is in `supabase/optional/`.
4. **Authentication → Providers → Email**: keep enabled. For development you may turn off "Confirm email"; for the demo keep it on and set **Authentication → URL Configuration** → Site URL `http://localhost:5173` and add `http://localhost:5173/**` to Redirect URLs.
5. Register a normal account through the app (`/register`), then promote it to admin in the SQL Editor (the only allowed way):
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
6. Verify: **Table Editor** shows 14 tables with RLS enabled (12 from `001` plus `survey_participations` and `initiative_participants` from `008`), `categories` has 8 rows, **Storage** has `need-images` and `initiative-images`.

## Security model (implemented in SQL)
- RLS enabled on all 14 tables; `is_admin()` is `SECURITY DEFINER`.
- Roles cannot be changed through the API (trigger rejects any request carrying a user JWT); only SQL editor / service role.
- Non-admins cannot set `status`, `votes_count`, `impact_score`, review fields on needs (trigger); new needs are forced to `pending`.
- Owners can edit / delete a need only while it is `pending` (RLS `needs_update_own_pending`, `needs_delete_own_pending`); the update cannot move it out of `pending`. Migration 013 only adds the grants those policies need.
- One vote per user per need (unique constraint); counter maintained by trigger.
- Survey responses validated by trigger (open survey, valid option, no duplicate answers); aggregate results via `get_survey_results()`.
- Notifications are created only by triggers; users can only toggle `is_read`.
- Storage: images only (jpeg/png/webp, 5 MB); users write only to their own `<user-id>/` folder.

## Database migrations

Run in the Supabase **SQL Editor**, one file at a time, in numeric order.

| # | File | What it does | Required | Safe to run again |
|---|---|---|---|---|
| 001 | `001_schema.sql` | Types and tables | Yes | No (run once) |
| 002 | `002_functions_triggers.sql` | Helper functions and triggers (role protection, vote counter, notifications, survey validation) | Yes | No (run once) |
| 003 | `003_rls_policies.sql` | Row Level Security policies, `public_profiles` view, survey results function | Yes | No (run once) |
| 004 | `004_storage_and_seed.sql` | Storage buckets and policies, the 8 categories | Yes | No (run once) |
| 005 | `005_api_grants_needs.sql` | API grants: categories, needs, `public_profiles`, helper functions | Yes | Yes |
| 006 | `006_admin_moderation_grants.sql` | `UPDATE (status)` on needs (admin moderation) | Yes | Yes |
| 007 | `007_votes_comments_grants.sql` | API grants for votes and comments | Yes | Yes |
| 008 | `008_surveys_initiatives_notifications.sql` | Survey / initiative / notification grants, `survey_participations`, `initiative_participants`, stricter survey results | Yes | Yes |
| 010 | `010_reports_function.sql` | `get_reports_data()` for `/reports` | Yes | Yes |
| 011 | `011_profiles_grants.sql` | API grants for `profiles` (login and profile) | Yes | Yes |
| 012 | `012_admin_note_grant.sql` | `UPDATE (admin_note)` on needs (moderator note, Stage 2A) | Yes | Yes |
| 013 | `013_need_owner_edit_delete_grants.sql` | `UPDATE (title, description, category_id, governorate, city, image_path)` and `DELETE` on needs (owners edit / delete their own pending needs, Stage 2B) | Yes | Yes |

`009` is intentionally missing from this list. The optional demo data is `supabase/optional/009_demo_needs.sql`; it is never part of the setup and is run by hand only (see below).

Why grants exist: RLS decides **which rows** a role may touch, but the API roles (`anon`, `authenticated`) also need table-level `GRANT`s. Without them requests fail with `42501: permission denied for table ...` even when the policies are correct.

### Required API permissions (summary)

Only the tables the app uses are listed. Policies are in `003` and `008`; grants are in the migration shown.

| Table / object | `anon` | `authenticated` | Grant in |
|---|---|---|---|
| `profiles` | none | SELECT, UPDATE (RLS: own row; admins see all) | **011** |
| `public_profiles` (view) | SELECT | SELECT | 003 / 005 |
| `categories` | SELECT | SELECT | 005 |
| `needs` | SELECT | SELECT, INSERT, DELETE, UPDATE (`status`, `admin_note`, `title`, `description`, `category_id`, `governorate`, `city`, `image_path`) | 005 / 006 / 012 / 013 |
| `votes` | none | SELECT, DELETE, INSERT (`need_id`, `user_id`) | 007 |
| `comments` | SELECT | SELECT, DELETE, INSERT (`need_id`, `user_id`, `body`), UPDATE (`body`, `is_hidden`) | 007 |
| `notifications` | none | SELECT, UPDATE (`is_read` only) | 003 / 008 |
| `surveys`, `survey_questions`, `survey_options` | SELECT | SELECT | 008 |
| `survey_responses` | none | SELECT, INSERT | 008 |
| `initiatives` | SELECT | SELECT | 008 |
| `initiative_participants` | none | SELECT, DELETE, INSERT (`initiative_id`, `user_id`) | 008 |
| `survey_participations` | none | none (private; written only by a trigger) | 008 |
| Functions `is_admin`, `is_public_need_status`, `get_survey_results`, `get_initiative_participant_counts`, `get_reports_data` | EXECUTE | EXECUTE | 005 / 003 / 008 / 010 |
| Storage `need-images` / `initiative-images` | read | own-folder upload / delete (`need-images`); admins only (`initiative-images`) | 004 (policies) |

Deliberately **not** granted because the app does not use them yet: `initiative_needs` (no GRANT; RLS only), `needs` UPDATE of columns the app does not write (`priority`, `affected_people`, `neighborhood`, `latitude`, `longitude`, …), `notifications` DELETE, and `comments.parent_id` (so replies cannot be created through the API). Add these in the stage that builds the feature.

### Migration 011 and the `profiles` permission fix

`003` enables RLS on `profiles` and defines the policies (`profiles_select`, `profiles_update_own`, `profiles_update_admin`), but no migration granted the API role access to the table. The app reads the signed-in user's own profile after login, so without a grant it fails with `42501: permission denied for table profiles`.

This was first fixed manually in the SQL Editor with:

```sql
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
```

Migration `011_profiles_grants.sql` contains exactly that statement so a fresh setup is reproducible. If you already ran it by hand, running `011` again changes nothing.

- `anon` gets **no** access to `profiles`; author names come from the `public_profiles` view.
- Safety does not rely on the grant: RLS limits access to your own row (admins: all rows), and the trigger `profiles_guard` (002) rejects any change of `role` or `id` made through the API.
- `UPDATE` is not used by the app yet (the profile page is read-only). It is there for the future profile editor.
- **Known limitation:** a table-level `UPDATE` also covers `created_at`, so a user could change their own "member since" date through the API. This is cosmetic, and a column-level grant can replace it when the profile editor is built.

Check the grants (read-only):
```sql
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'profiles' and grantee in ('anon', 'authenticated')
order by grantee, privilege_type;
```
Expected: `authenticated` SELECT and UPDATE, and no `anon` rows.

### Optional demo data (009)

`supabase/optional/009_demo_needs.sql` inserts 19 sample needs (details under *Stage 8* below). It is **not** a migration and is **not** part of the required setup. It lives outside `supabase/migrations/` so that `supabase db push` can never apply it by accident.

**Run it manually, only when you want demo data:**
1. Use a development or demo project. Never run it on a production project that will show real community data.
2. Register an account and promote it to admin first (the needs are attached to your first admin, or your oldest account). If no profile exists yet the script does nothing and prints a notice.
3. Open the file, paste it into the Supabase **SQL Editor** and run it yourself. It is safe to run again (fixed ids, `on conflict do nothing`).

The rows are ordinary rows in `public.needs`; nothing marks them as demo data. Remove them again with:
```sql
delete from public.needs where id::text like 'c0a11e00-0000-4000-8000-0000000000__';
```

## Stage 2B – Edit and delete your own pending needs

### Migration 013 (required)
Run `supabase/migrations/013_need_owner_edit_delete_grants.sql` once in the SQL Editor (safe to repeat). It contains two statements: `grant update (title, description, category_id, governorate, city, image_path) on public.needs to authenticated;` and `grant delete on public.needs to authenticated;`. It adds no tables, changes **no** RLS policy or trigger and touches no data. Without it, saving an edit or deleting fails with `42501: permission denied for table needs`.

### What it does
- `/needs/:id/edit` (logged in) opens the **same form as `/submit`** (`components/needs/NeedForm.tsx`), pre-filled. Only the owner of a **pending** need can use it; otherwise a clear message is shown (not your need / already reviewed / not found).
- **Photo:** keep it (default), **replace** it, or **remove** it. A removed or replaced photo is deleted from storage only **after** the need was saved; if saving fails, a newly uploaded photo is deleted again and the old one stays.
- The need **stays pending** after an edit; nothing is published or notified.
- **Edit** and **Delete** appear on the need details page and in *Dashboard → My needs*, only for your own pending needs. Delete asks for confirmation, deletes the row first and the photo afterwards, then returns to *My needs* with a confirmation message.
- If the need was approved/rejected (or deleted) while the page was open, the update/delete changes 0 rows; the app shows "This need can no longer be changed" and changes nothing.

### Why it is secure (database, not only the UI)
- RLS `needs_update_own_pending` / `needs_delete_own_pending` (migration 003): own row **and** `status = 'pending'`; the update's `WITH CHECK` keeps it pending.
- Trigger `needs_guard_update`: a non-admin who sends `status`, `admin_note`, `votes_count`, `impact_score`, `reviewed_*` or `created_by` gets `42501`. The new column grant covers only the six form columns.
- Storage policies (004): users delete only files in their own `<user-id>/` folder; the app also skips deleting paths outside that folder.
- Deleting a need cascades to its votes, comments and notifications (a pending need normally has none).
- Side effect to know about: because grants apply to the role, an **admin** can now also edit those six columns of, and delete, any need through the API (they could already do it in the SQL Editor). The admin UI does not use this.

### Test checklist (Stage 2B)
1. Run migration 013. Log in as a normal user, submit a need **with a photo**, open it: **Edit** and **Delete** are visible on the details page and in *Dashboard → My needs*.
2. **Edit** the title, description, category, governorate and city: *Save changes* returns to the details page with "Your changes were saved", the status is still pending and the photo is unchanged.
3. Edit again and **replace** the photo: the new photo shows; in Storage → `need-images` the old file is gone and exactly one new file exists in your folder.
4. Edit again and **remove** the photo: the placeholder shows and the file is gone from Storage. Pressing *Remove* and then *Keep current photo* before saving keeps it.
5. Try a `.txt` file and a file over 5 MB: a message is shown and the stored photo stays.
6. Open the edit page in two tabs; as admin approve the need; press *Save changes* in the open tab: "This need can no longer be changed" appears and nothing changed (also true for *Delete*).
7. Approved / rejected needs: no Edit / Delete buttons. Open `/needs/<approved-id>/edit` directly: "This need can't be edited". Open `/needs/<someone-else's-id>/edit`: "You can't edit this need".
8. **Delete** a pending need: a confirmation appears; *Cancel* does nothing; *OK* returns to *My needs* with "Your need was deleted", and the row and its photo are gone.
9. Arabic / English, RTL / LTR and phone width.
10. Database check (SQL Editor; each block ends with `rollback`, so nothing is saved). Replace the ids. As the **owner**, editing and deleting a pending need must work; a **non-owner**, or an edit of an approved need, must change 0 rows; moderation columns must be rejected:
   ```sql
   begin;
   set local role authenticated;
   select set_config('request.jwt.claims', '{"sub":"<owner-user-id>","role":"authenticated"}', true);
   update public.needs set title = 'Edited title' where id = '<owner-pending-need-id>';   -- expected: UPDATE 1
   update public.needs set status = 'approved' where id = '<owner-pending-need-id>';       -- expected: 42501 not allowed to modify moderation fields
   rollback;
   ```
   ```sql
   begin;
   set local role authenticated;
   select set_config('request.jwt.claims', '{"sub":"<other-regular-user-id>","role":"authenticated"}', true);
   update public.needs set title = 'Hacked' where id = '<owner-pending-need-id>';           -- expected: UPDATE 0
   delete from public.needs where id = '<owner-pending-need-id>';                           -- expected: DELETE 0
   rollback;
   ```
   ```sql
   begin;
   set local role authenticated;
   select set_config('request.jwt.claims', '{"sub":"<owner-user-id>","role":"authenticated"}', true);
   update public.needs set title = 'Edited title' where id = '<owner-approved-need-id>';   -- expected: UPDATE 0
   delete from public.needs where id = '<owner-approved-need-id>';                          -- expected: DELETE 0
   delete from public.needs where id = '<owner-pending-need-id>';                           -- expected: DELETE 1
   rollback;
   ```

## Structure
See `src/` (components, pages, layouts, contexts, hooks, services, types, utils, translations, data), `supabase/migrations/` (required) and `supabase/optional/` (demo data, manual only).
Adding text: add the key to **both** `translations/ar/*.json` and `translations/en/*.json`.

## Authentication (Stage 2)
- `src/services/authService.ts` – signUp / signIn / signOut / fetchProfile (maps Supabase errors to translation keys).
- `src/contexts/AuthContext.tsx` + `src/hooks/useAuth.ts` – session (persisted by supabase-js in localStorage) and own profile.
- `src/components/auth/ProtectedRoute.tsx` – guards `/profile`; unauthenticated users go to `/login` and return afterwards.
- The profile row is created by the `on_auth_user_created` trigger with `role = 'user'`. The client sends only `full_name` and `preferred_language`; the role cannot be chosen or changed from the app.

### Configure Supabase Auth
1. **Authentication → Providers → Email**: enabled. "Confirm email" ON = users must click the emailed link (registration shows a "check your email" screen); OFF = users are signed in immediately (handy for quick local tests).
2. **Authentication → URL Configuration**: Site URL `http://localhost:5173`; Redirect URLs add `http://localhost:5173/**`.
3. Optional: **Authentication → Policies/Settings** → minimum password length 8 (matches the form).
4. Built-in Supabase email sending is rate-limited (a few emails per hour) – for repeated tests, turn "Confirm email" off or create users in **Authentication → Users**.

## Community needs (Stage 3)
| Route | Page | Access |
|---|---|---|
| `/needs` | List: search (title/description), category filter, 9 per page. Filters are kept in the URL (`/needs?category=education&q=...&page=2`). | everyone |
| `/needs/:id` | Details: category, governorate, city, status, author, date. | everyone (non-public needs: only their owner) |
| `/submit` | Form: title, description, category, governorate, city/village. | logged-in users only |

Code: `src/services/needsService.ts` (all Supabase queries), `src/hooks/useCategories.ts`, `src/components/needs/`, `src/pages/public/Need*Page.tsx`, `src/pages/user/SubmitNeedPage.tsx`, translations in `src/translations/*/needs.json`.

How it follows the database design
- The form sends only title, description, category, governorate, city and `created_by` (= your user id). Status is never sent: it defaults to `pending` and the trigger `needs_guard_insert` forces it, so users cannot publish or approve their own needs.
- The public list shows only `approved`, `under_review`, `in_progress`, `resolved`. A need stays invisible to others until it is approved. Its owner can open it by its link (RLS allows this) and sees a notice.
- `needs.city` is `NOT NULL` in the schema, which is why the form has a required **City or village** field.
- `needs.governorate` is stored as a stable key (`cairo`, `sohag`, `kafr-el-sheikh`, ...) and translated for display, so it filters the same in Arabic and English.
- Author names come from the `public_profiles` view (id, name, avatar only); the `profiles` table stays private.

### Migration 005 (required)
RLS decides which rows are visible, but the API roles also need `GRANT`s (the same reason `public.profiles` needed them in Stage 2; see migration `011`). Run `supabase/migrations/005_api_grants_needs.sql` once in the SQL Editor (safe to repeat). To check the grants afterwards:
```sql
select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name in ('categories', 'needs', 'public_profiles')
  and grantee in ('anon', 'authenticated')
order by table_name, grantee, privilege_type;
```
Expected: `categories` SELECT (anon, authenticated); `needs` SELECT (anon, authenticated) and INSERT (authenticated); `public_profiles` SELECT (anon, authenticated).

### Approving a need (SQL alternative)
New needs are `pending`. Admins approve them in the admin dashboard (below). Without an admin account you can still approve them in the SQL Editor:
```sql
select id, title, status from public.needs order by created_at desc;      -- find them
update public.needs set status = 'approved' where status = 'pending';      -- approve all pending
```

### Test checklist
1. Run migration 005. Open `/needs` logged out: the empty state ("No community needs yet") appears, with no error.
2. Open `/submit` logged out: you are sent to `/login`; after logging in you return to `/submit`.
3. Submit the form empty: every required field shows a translated message. Fill it correctly and submit: success screen. Check **Table Editor → needs**: one row, `status = pending`, `created_by` = your user id.
4. Click "View my submission": details page with the blue "waiting for review" notice. Open the same link in a private window: "Need not found".
5. Submit 3-4 needs in different categories/governorates, approve them with the SQL above, then check `/needs`: cards appear; search by a word from a title (also in Arabic); filter by category; `Clear filters`; click a card to open its details.
6. Homepage category tiles link to `/needs?category=<slug>` and should pre-select the category.
7. Switch language on every page: text, layout direction, governorate names and dates change; your own Arabic/English titles keep their natural direction.
8. Stop Supabase access (rename `.env`, restart): `/needs` shows the setup notice instead of crashing. Restore `.env`.

## Need images + admin dashboard

### Migration 006 (required for the admin buttons)
Run `supabase/migrations/006_admin_moderation_grants.sql` once in the SQL Editor (safe to repeat). It contains one statement, `grant update (status) on public.needs to authenticated;`. It adds no tables and changes no policy.
Image upload needs **no** new migration: it uses the existing `need-images` bucket (migration 004) and the existing `needs.image_path` column.

### Optional image on `/submit`
- JPG / JPEG / PNG / WEBP, max 5 MB (checked in the browser and again by the bucket's own limits). Preview, Change and Remove are available before submitting.
- The file is uploaded to `need-images/<user-id>/<random-name>.<ext>` (the storage policy only allows your own folder), then the path is saved in `needs.image_path`. If saving the need fails, the uploaded file is deleted again.
- Needs without an image still work; cards, details pages and admin lists show a placeholder.
- Note: the bucket is public, so anyone who knows the exact image URL can open it. The URL contains a random name, but treat photos of non-approved needs as "unlisted", not secret.

### Admin area (`/admin`)
| Route | Page |
|---|---|
| `/admin` | Statistics (total, pending, approved, rejected, under review, in progress, resolved) + newest pending needs |
| `/admin/needs` | All needs, search (title, description, city) and status filter, Approve / Reject buttons; filters live in the URL (`?status=pending&q=...`) |
| `/admin/needs/:id` | Full details (photo, author, category, location, date) + status selector and moderator note (see *Stage 2A*) |

- Make an account admin (the only allowed way, in the SQL Editor): see step 5 of *Supabase setup*. Then log out and in again.
- The "Admin" link in the navbar and the `/admin` pages appear only for `role = 'admin'`. Regular users who open `/admin` see "Access denied"; logged-out visitors go to `/login`.
- Approve is offered for pending / rejected needs, Reject for pending / approved needs. Approved needs (and in progress / resolved ones) are public; pending and rejected stay hidden from everyone except their author and admins.
- Code: `src/services/adminService.ts`, `src/components/auth/AdminRoute.tsx`, `src/components/admin/ModerationButtons.tsx`, `src/pages/admin/`, translations in `src/translations/*/admin.json`.

### Why moderation is secure (database, not only the UI)
The frontend check is only for convenience. The database enforces the rules even if someone calls the API directly:
- RLS policy `needs_update_admin` (003): only `is_admin()` users can update arbitrary needs; `needs_update_own_pending` lets an author touch only their own *pending* need and keep it pending.
- Trigger `needs_guard_update` (002): a non-admin who changes `status` or any moderation column gets `42501: not allowed to modify moderation fields`; for admins it stamps `reviewed_by` / `reviewed_at`.
- `profiles.role` cannot be changed through the API (trigger `profiles_guard`), so nobody can promote themselves.
- Migration 006 grants UPDATE on the **`status` column**; migration 012 adds **`admin_note`**. Those are the only need columns the API can update (Stage 2A).
- No service-role key is used anywhere in the frontend; only the anon key from `.env`.

### Test checklist (images + admin)
1. Run migration 006. Promote your account to admin (SQL above) and log out / in: an **Admin** link appears in the navbar.
2. With a **second, regular account**: open `/admin` → "Access denied". Submit a need **with** a JPG/PNG/WEBP image (preview → Change → Remove → pick again), and one **without** an image. Try a `.gif` or a file over 5 MB: a translated error appears and the file is not accepted.
3. Check **Storage → need-images → `<your-user-id>/`**: the file is there; **Table Editor → needs**: `image_path` is filled for the first need and empty for the second.
4. As admin: `/admin` shows the counters; click **Pending** → the two needs are listed. Open one → photo, author, date; click **Approve**: status badge changes to Approved.
5. Log out and open `/needs`: the approved need appears (with its image, or a placeholder if it has none); the still-pending one does not. Then, as admin, reject the pending need: it stays hidden publicly, and its author sees the "not approved" notice on its details page.
6. Optional database check (SQL Editor) that a regular user cannot approve a need even through the API. Replace the two ids with a regular user's id and one of their pending needs:
   ```sql
   begin;
   set local role authenticated;
   select set_config('request.jwt.claims', '{"sub":"<regular-user-id>","role":"authenticated"}', true);
   update public.needs set status = 'approved' where id = '<pending-need-id>';
   rollback;
   ```
   Expected: an error (`not allowed to modify moderation fields` or a row-level security error), or `UPDATE 0`. The need must still be `pending`.
7. Switch Arabic/English on `/submit`, `/needs`, `/admin`, `/admin/needs`: texts and direction follow the language; resize to a phone width: the admin list stacks vertically and the tabs scroll sideways.

## Stage 2A – Admin status and moderator note

### Migration 012 (required)
Run `supabase/migrations/012_admin_note_grant.sql` once in the SQL Editor (safe to repeat). It contains one statement, `grant update (admin_note) on public.needs to authenticated;`. It adds no tables, changes no policy or trigger and touches no data. There is deliberately **no** length `CHECK` on `admin_note`; the form limits the note to 1000 characters in the browser only.

### What it does
- `/admin/needs/:id` has a **status selector** (approved, under review, in progress, resolved, rejected; the current status is not repeated) and a **note from the moderators**. Status and note are saved in **one** update, so a rejection reason is stored together with the rejection. Moving a need back to `pending` is not offered.
- Leaving the selector on "Keep current status" saves **only the note**. A note-only edit does not create a notification, because the notification trigger fires only when `status` changes.
- Rejecting a need that is already public asks for confirmation first.
- The quick **Approve / Reject** buttons on `/admin/needs` are unchanged.
- `/admin` now also counts needs that are under review, in progress and resolved (each card links to the filtered list).
- The note is shown on the need's public details page. For the author of a rejected need it appears inside the "not approved" notice.

### `admin_note` is a visible note
`needs` has a table-level SELECT grant for `anon` (migration 005), so anyone can read `admin_note` of a public need through the API; for rejected needs only the author and admins can (RLS). Treat it as a message to the author and the public. **Never store private or internal information in it.**

### Why it is secure (database, not only the UI)
- The column grant applies to every logged-in user, but a non-admin who sends `admin_note` (or `status`) is rejected by trigger `needs_guard_update` (`42501: not allowed to modify moderation fields`), and RLS only lets owners touch their own *pending* need.
- If a row can no longer be updated (for example it was deleted meanwhile), PostgREST answers "0 rows"; the app treats that as a permission error and shows the usual friendly message.
- Side effect to know about: an admin can now also edit `admin_note` of any need through the API. That is the purpose of the migration.

### Test checklist (Stage 2A)
1. Run migration 012. As admin open `/admin/needs/<id>` of a **pending** need, choose **Under review** and write a note, then **Save changes**: the badge changes, the note stays in the box after the reload, and a success message appears.
2. Log in as the need's author: the status-change notification appears in `/notifications` (one for the change). Open the need: the moderator note is visible (inside the "not approved" notice if the need is rejected).
3. As admin save **only a note change** on the same need: success message, **no** new notification for the author.
4. Open an **approved** need and choose **Rejected**: a confirmation appears; after confirming the need is hidden from `/needs` when logged out. Move a **rejected** need to **In progress**: it becomes public again.
5. Clear the note and save: the note disappears from the details page.
6. `/admin`: the new cards (under review, in progress, resolved) show the right numbers and link to `/admin/needs?status=...`.
7. `/admin/needs`: the Approve / Reject buttons still work as before.
8. Switch Arabic / English: texts and direction follow the language; check the phone width.
9. Database check (SQL Editor, each block ends with `rollback`, so nothing is saved). Replace the ids. **Regular user** must be rejected:
   ```sql
   begin;
   set local role authenticated;
   select set_config('request.jwt.claims', '{"sub":"<regular-user-id>","role":"authenticated"}', true);
   update public.needs set admin_note = 'hello' where id = '<that-user-pending-need-id>';
   rollback;
   ```
   Expected: `42501: not allowed to modify moderation fields`. Repeat with `set status = 'approved'` (same error) and with the id of somebody else's approved need (`UPDATE 0`).
   **Admin**: one status change creates exactly one notification, a note-only edit creates none:
   ```sql
   begin;
   select count(*) as before from public.notifications where need_id = '<need-id>';
   set local role authenticated;
   select set_config('request.jwt.claims', '{"sub":"<admin-user-id>","role":"authenticated"}', true);
   update public.needs set status = 'under_review', admin_note = 'Test note' where id = '<need-id>';
   update public.needs set admin_note = 'Edited note' where id = '<need-id>';
   reset role;
   select count(*) as after from public.notifications where need_id = '<need-id>';
   select status, admin_note, reviewed_by from public.needs where id = '<need-id>';
   rollback;
   ```
   Expected: both updates report `UPDATE 1`, `after` is `before + 1`, and `reviewed_by` is the admin id.

## Stage 5 – Voting and comments

### Migration 007 (required)
Run `supabase/migrations/007_votes_comments_grants.sql` once in the SQL Editor (safe to repeat). Tables, the `votes_one_per_user` UNIQUE constraint, the vote-counter trigger, the comment guards and all RLS policies already existed (001–003); 007 only adds the missing API grants for `votes` and `comments`. It changes no policy and no data.

### What it does
- **Vote** (`/needs/:id`): logged-in users toggle "Support this need". The UI updates immediately, then the real count is re-read from `needs.votes_count` (kept accurate by a trigger). Guests see the count and a "Log in to support" link. Voting is open for approved / under review / in progress needs.
- **One vote per user**: enforced by `unique (need_id, user_id)`; a duplicate insert is ignored by the UI.
- **Comments**: everyone reads visible comments (author + date); logged-in users post (1–2000 characters, checked in the form and by a CHECK constraint). Authors can edit/delete only their own comments (RLS). Comments are allowed on public needs, including resolved ones.
- **Admin moderation**: admins can Hide / Unhide or Delete any comment, on the public need page and on `/admin/needs/:id`. Hidden comments disappear for everyone except their author and admins (RLS `comments_select`; only admins can change `is_hidden`, trigger `comments_guard`). Need Approve / Reject is unchanged.
- Code: `src/services/engagementService.ts`, `src/components/needs/VoteButton.tsx`, `src/components/needs/CommentsSection.tsx`; texts in `src/translations/*/needs.json` (`vote`, `comments`).

### Test checklist
1. Run migration 007. Logged out, open an approved need: count and comments are visible; the button says "Log in to support" and there is no comment form (a login link instead).
2. Log in, support the need: the count goes up at once; reload: still "Supported". Click again: support removed, count down. Check **Table Editor → votes**: at most one row per user/need.
3. Post a comment (empty → validation message; 2001 characters is blocked). It shows your name and date. Edit it, then delete it.
4. With a second regular account: you see the first user's comments but no Edit button on them.
5. As admin: Hide a comment, then open the need logged out: the comment is gone; the author still sees it marked "Hidden by moderators". Unhide it.
6. Switch Arabic/English: all texts, plural counts and direction follow the language.

## Stage 6 – User dashboard (`/dashboard`)

**No new SQL migration is needed.** The dashboard only reads the signed-in user's own rows, which existing policies and grants (003, 005, 007) already allow, and it reuses `updateComment` / `deleteComment` from Stage 5.

- Route `/dashboard` is inside `ProtectedRoute` (guests are sent to `/login`); a "My dashboard" link appears in the navbar for logged-in users only.
- **Overview**: welcome, needs submitted, pending / approved / rejected, votes received (sum of `votes_count` of your needs), comments written.
- **My needs**: title, category, date, status, votes, link to details. Read-only on purpose: users cannot change a status, and editing/deleting needs would require new table grants (`needs` only grants UPDATE on `status`, for admins), so it is not offered.
- **My votes**: needs you support, with links (needs that are no longer visible to you are skipped).
- **My comments**: your comments with the related need and date; edit and delete your own (RLS refuses anyone else's).
- Every query also filters by the current user id; RLS (`votes_select_own`, `comments_select`, `needs_select`) is the real protection.
- Code: `src/pages/user/DashboardPage.tsx`, `src/components/dashboard/`, `src/services/dashboardService.ts`, `src/translations/*/dashboard.json`.

### Test checklist
1. Logged out, open `/dashboard`: redirected to `/login`, then back after login. The navbar link shows only when logged in.
2. With a user who has needs / votes / comments: counters match the lists (votes received = sum of votes on your needs).
3. Open a need from each tab; edit and delete one of your comments from "My comments" and confirm it changes on the need page.
4. A second account must see only its own data. Switch Arabic/English and a phone width: texts, RTL/LTR and tabs scrolling work.

## Stage 7 – Surveys, initiatives and notifications

### Migration 008 (required)
Run `supabase/migrations/008_surveys_initiatives_notifications.sql` once in the SQL Editor (safe to repeat). It inserts no data. It:
1. **Grants** the API roles access to the tables that already existed (surveys, questions, options, responses, initiatives, notifications). RLS policies from 003 are unchanged.
2. **One participation per survey, race-safe**: new private table `survey_participations` (primary key survey + user, filled by the validation trigger) so concurrent submissions are serialised by the database; several answers of one submission still work and a submission is all-or-nothing. Existing responders are backfilled into it.
3. **Results rule in the database**: `get_survey_results` now returns data only after the user took part, when the survey is closed/ended, or to admins (before, any published results were readable at any time).
4. **New table `initiative_participants`** (primary key `(initiative_id, user_id)` = no duplicate joins) with RLS: you can join only as yourself, only a published initiative that is planned/active, and leave only your own row. The list of participants is private; counts come from the function `get_initiative_participant_counts()`.

### Pages
| Route | What |
|---|---|
| `/surveys`, `/surveys/:id` | Published surveys with Open/Closed status and closing date; logged-in users answer once; results appear after participating or when closed |
| `/initiatives`, `/initiatives/:id` | Published initiatives (image, location, date, status, participants); join / leave when logged in |
| `/notifications` (logged in) | Own notifications, read/unread, "Mark as read", "Mark all as read"; the navbar bell shows the unread count |

- Notifications are created only by existing database triggers (need approved / rejected / status changed / resolved). Users can only flip `is_read`.
- Surveys and initiatives are created by admins in the database (no admin editor yet), so the pages are empty until you add rows; no sample data is inserted.
- Required questions are checked in the form only; the database checks the survey is open, the options are valid and there are no duplicates.
- Code: `src/services/{surveys,initiatives,notifications}Service.ts`, `src/pages/public/{Survey,Initiative}*.tsx`, `src/pages/user/NotificationsPage.tsx`, `src/translations/*/community.json`.

### Test checklist
1. Run 008. Add a survey (published, with a question and options) and an initiative (published) in the Table Editor.
2. Logged out: lists and details open; survey form shows a login link; results are hidden; join shows "Log in to join".
3. Take the survey: answers save, results appear. Reload and try again: "already taken". Close the survey (`is_closed = true`): results show for everyone.
4. Join / leave an initiative: the count changes; joining twice is impossible.
5. Approve a user's need as admin: that user gets a notification, the bell shows 1, "Mark as read" lowers it.
6. Check Arabic/English, RTL and phone width.

## Stage 8 – Reports & analytics + demo data

### SQL (run in the Supabase SQL Editor; both are safe to repeat)
1. **`010_reports_function.sql`** (required for `/reports`): creates the function `get_reports_data(days)`. It returns aggregated numbers only (no user ids, no individual votes) and only for needs the caller may see: public statuses for everyone, all statuses for admins. Votes are private under RLS and the API caps results at 1000 rows, so this cannot be computed safely in the browser. It changes no table, policy or data.
2. **`supabase/optional/009_demo_needs.sql`** (optional demo content, run manually only when you want it; see *Optional demo data* above): 19 realistic Arabic needs across 19 governorates and all 8 categories. Statuses: 7 approved, 3 under review, 3 in progress, 3 resolved (public) and 2 pending + 1 rejected (private, via the existing RLS). Idempotent: fixed ids + `on conflict do nothing`.
   - It creates **no users, votes, comments or notifications**. `needs.created_by` must be a real profile, so the needs are attached to your first admin (or oldest) account; if nobody has registered yet it does nothing and prints a notice. Register first, then run it.
   - `votes_count` stays 0 on purpose (a trigger maintains it from real votes). Votes and comments cannot be seeded safely without fake accounts: create them from the app with real users.
   - Remove the demo rows: `delete from public.needs where id::text like 'c0a11e00-0000-4000-8000-0000000000__';`

### `/reports`
Public page (navbar + footer link "Reports"): totals (needs, votes, comments), needs by status, by category, by governorate (top 10), voting trend per day (7 / 30 / 90 days) and the most supported needs. Charts are plain HTML/SVG (RTL/LTR safe, no extra library). Everything comes from the database function above; with no votes yet the trend and top list show an honest "no votes" message.
Code: `src/pages/public/ReportsPage.tsx`, `src/components/reports/`, `src/services/reportsService.ts`, `src/translations/*/reports.json`.

## Contact page and About page (migration 014)

`/about` is a static page. `/contact` saves messages in `public.contact_messages`. Run `supabase/migrations/014_contact_messages.sql` once in the SQL Editor (safe to repeat). It creates one table with RLS: anyone may INSERT (name, email, subject, message only; `user_id` is forced to NULL or the sender's own id), only admins may SELECT, mark as read (`is_read` only) or DELETE. Admins manage messages at `/admin/messages`. Spam protection / rate limiting is not included; add CAPTCHA or an Edge Function if the form is abused.
