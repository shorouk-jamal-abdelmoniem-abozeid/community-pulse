-- Community Pulse | 001: schema (types, tables, constraints, indexes)
-- Content written by users/admins is stored as UTF-8 text (Arabic and English both supported).
-- Only `categories` carries separate name_ar / name_en columns because the UI must always show it in the active language.

create type public.user_role as enum ('user', 'admin');
create type public.need_status as enum ('pending', 'approved', 'rejected', 'under_review', 'in_progress', 'resolved');
create type public.need_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.initiative_status as enum ('planned', 'active', 'completed', 'cancelled');
create type public.question_type as enum ('single_choice', 'multiple_choice', 'text');

-- ---------- profiles (1:1 with auth.users) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) between 2 and 100),
  avatar_url text,
  governorate text,
  bio text check (bio is null or char_length(bio) <= 500),
  preferred_language text not null default 'ar' check (preferred_language in ('ar', 'en')),
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_ar text not null,
  name_en text not null,
  icon text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- needs ----------
create table public.needs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 5 and 150),
  description text not null check (char_length(description) between 20 and 5000),
  category_id uuid not null references public.categories (id) on delete restrict,
  governorate text not null check (char_length(governorate) between 2 and 60),
  city text not null check (char_length(city) between 2 and 100),
  neighborhood text check (neighborhood is null or char_length(neighborhood) <= 100),
  image_path text,
  affected_people int check (affected_people is null or affected_people >= 0),
  priority public.need_priority not null default 'medium',
  status public.need_status not null default 'pending',
  impact_score smallint not null default 3 check (impact_score between 1 and 5), -- set by admins only (see trigger)
  latitude numeric(9, 6) check (latitude is null or latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude is null or longitude between -180 and 180),
  votes_count int not null default 0 check (votes_count >= 0), -- maintained by trigger
  admin_note text,
  created_by uuid not null references public.profiles (id) on delete cascade,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index needs_status_idx on public.needs (status);
create index needs_category_idx on public.needs (category_id);
create index needs_governorate_idx on public.needs (governorate);
create index needs_created_by_idx on public.needs (created_by);
create index needs_created_at_idx on public.needs (created_at desc);
create index needs_votes_idx on public.needs (votes_count desc);

-- ---------- votes ----------
create table public.votes (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint votes_one_per_user unique (need_id, user_id)
);
create index votes_user_idx on public.votes (user_id);

-- ---------- comments ----------
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comments_need_idx on public.comments (need_id, created_at);
create index comments_user_idx on public.comments (user_id);

-- ---------- notifications (created by triggers only) ----------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('need_approved', 'need_rejected', 'status_changed', 'need_resolved', 'comment_reply')),
  need_id uuid references public.needs (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, is_read, created_at desc);

-- ---------- surveys ----------
create table public.surveys (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 200),
  description text,
  is_published boolean not null default false,
  is_closed boolean not null default false,
  results_public boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint surveys_dates_valid check (ends_at is null or ends_at > starts_at)
);

create table public.survey_questions (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys (id) on delete cascade,
  text text not null check (char_length(text) between 3 and 500),
  question_type public.question_type not null default 'single_choice',
  position int not null default 0,
  is_required boolean not null default true
);
create index survey_questions_survey_idx on public.survey_questions (survey_id, position);

create table public.survey_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.survey_questions (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 300),
  position int not null default 0
);
create index survey_options_question_idx on public.survey_options (question_id, position);

create table public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys (id) on delete cascade,
  question_id uuid not null references public.survey_questions (id) on delete cascade,
  option_id uuid references public.survey_options (id) on delete cascade,
  text_answer text check (text_answer is null or char_length(text_answer) <= 2000),
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint response_has_one_answer check ((option_id is not null) <> (text_answer is not null))
);
-- no duplicate choice rows, and one text answer per question per user
create unique index survey_responses_option_unique on public.survey_responses (question_id, user_id, option_id) where option_id is not null;
create unique index survey_responses_text_unique on public.survey_responses (question_id, user_id) where text_answer is not null;
create index survey_responses_survey_idx on public.survey_responses (survey_id);

-- ---------- initiatives ----------
create table public.initiatives (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 200),
  description text not null check (char_length(description) >= 10),
  category_id uuid references public.categories (id) on delete set null,
  governorate text,
  city text,
  image_path text,
  organizer text not null check (char_length(organizer) between 2 and 150),
  status public.initiative_status not null default 'planned',
  is_published boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index initiatives_status_idx on public.initiatives (status);

create table public.initiative_needs (
  initiative_id uuid not null references public.initiatives (id) on delete cascade,
  need_id uuid not null references public.needs (id) on delete cascade,
  primary key (initiative_id, need_id)
);
create index initiative_needs_need_idx on public.initiative_needs (need_id);
