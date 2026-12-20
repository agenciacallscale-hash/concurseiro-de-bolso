-- Concurseiro de Bolso — schema inicial PostgreSQL/Supabase
-- Execute no SQL Editor do projeto Supabase. Revise políticas antes de produção.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  area text not null default 'PF',
  role_name text,
  state_name text,
  organization text,
  exam_board text,
  exam_date date,
  minutes_per_day integer not null default 60 check (minutes_per_day > 0),
  daily_goal integer not null default 10 check (daily_goal in (10,20,50)),
  difficult_subjects text[] not null default '{}',
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists one_active_track_per_user
  on public.tracks(user_id) where is_active;

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  area text,
  created_at timestamptz not null default now()
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  unique(subject_id, name)
);

create table if not exists public.question_packs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  area text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid references public.question_packs(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  organization text,
  state_name text,
  role_name text,
  exam_board text,
  exam_year integer,
  difficulty text check (difficulty in ('Fácil','Médio','Difícil')),
  question_type text not null default 'generated' check (question_type in ('previous_exam','practice','generated')),
  statement text not null,
  alternatives jsonb not null default '[]'::jsonb,
  source_reference text,
  source_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  answer_index integer not null check (answer_index >= 0),
  explanation text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid references public.tracks(id) on delete set null,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_index integer,
  is_correct boolean not null,
  elapsed_seconds integer not null default 0,
  mode text not null default 'practice',
  answered_at timestamptz not null default now()
);

create table if not exists public.error_notebook (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  mistake_count integer not null default 1,
  next_review_at date not null default current_date + 3,
  interval_days integer not null default 3,
  last_result boolean,
  updated_at timestamptz not null default now(),
  unique(user_id, question_id)
);

create table if not exists public.daily_missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid references public.tracks(id) on delete cascade,
  mission_date date not null default current_date,
  goal integer not null check (goal in (10,20,50)),
  completed integer not null default 0,
  completed_at timestamptz,
  unique(user_id, track_id, mission_date)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid references public.tracks(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  questions_count integer not null default 0,
  correct_count integer not null default 0,
  mode text not null default 'practice'
);

create table if not exists public.mock_exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid references public.tracks(id) on delete set null,
  title text not null,
  mode text not null default 'practice',
  question_ids uuid[] not null default '{}',
  duration_minutes integer not null default 120,
  score numeric,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.essays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid references public.tracks(id) on delete set null,
  theme text,
  content text not null,
  estimated_score numeric,
  feedback jsonb,
  attachment_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organization text not null,
  role_name text,
  exam_board text,
  status text not null,
  registration_deadline date,
  exam_date date,
  summary text,
  source_url text not null,
  published_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  plan_date date not null,
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  target_questions integer not null default 10,
  completed_questions integer not null default 0,
  notes text,
  unique(user_id, track_id, plan_date, subject_id, topic_id)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan_code text not null default 'free',
  status text not null default 'inactive',
  provider_customer_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_points (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points bigint not null default 0,
  study_streak integer not null default 0,
  last_study_date date,
  updated_at timestamptz not null default now()
);

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.tracks enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.question_packs enable row level security;
alter table public.questions enable row level security;
alter table public.question_answer_keys enable row level security;
alter table public.question_attempts enable row level security;
alter table public.error_notebook enable row level security;
alter table public.daily_missions enable row level security;
alter table public.study_sessions enable row level security;
alter table public.mock_exams enable row level security;
alter table public.essays enable row level security;
alter table public.exam_notices enable row level security;
alter table public.study_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.user_points enable row level security;

-- Profiles: user can read/update only their own row; role changes are admin-only.
drop policy if exists "profile read own" on public.profiles;
create policy "profile read own" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_admin());
drop policy if exists "profile update own basic fields" on public.profiles;
create policy "profile update own basic fields" on public.profiles for update to authenticated
using (id = auth.uid() and role = 'student')
with check (id = auth.uid() and role = 'student');
drop policy if exists "admin manage profiles" on public.profiles;
create policy "admin manage profiles" on public.profiles for all to authenticated
using (public.is_admin()) with check (public.is_admin());

-- User-owned data tables.
do $$
declare t text;
begin
  foreach t in array array['tracks','error_notebook','daily_missions','study_sessions','mock_exams','essays','study_plans']
  loop
    execute format('drop policy if exists "owner access" on public.%I', t);
    execute format('create policy "owner access" on public.%I for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin())', t);
  end loop;
end $$;

-- Attempt history and points are read-only to students; trusted functions/admins write them.
drop policy if exists "read own attempts" on public.question_attempts;
create policy "read own attempts" on public.question_attempts for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin manage attempts" on public.question_attempts;
create policy "admin manage attempts" on public.question_attempts for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read own points" on public.user_points;
create policy "read own points" on public.user_points for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin manage points" on public.user_points;
create policy "admin manage points" on public.user_points for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Subscription state is written only by a trusted billing webhook/admin.
drop policy if exists "read own subscription" on public.subscriptions;
create policy "read own subscription" on public.subscriptions for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin manage subscriptions" on public.subscriptions;
create policy "admin manage subscriptions" on public.subscriptions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Answer keys are never exposed through the student-readable question catalog.
drop policy if exists "admin read answer keys" on public.question_answer_keys;
create policy "admin read answer keys" on public.question_answer_keys for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Shared catalog: students can read only approved/published content.
drop policy if exists "read active subjects" on public.subjects;
create policy "read active subjects" on public.subjects for select to authenticated using (true);
drop policy if exists "admin write subjects" on public.subjects;
create policy "admin write subjects" on public.subjects for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read topics" on public.topics;
create policy "read topics" on public.topics for select to authenticated using (true);
drop policy if exists "admin write topics" on public.topics;
create policy "admin write topics" on public.topics for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read active packs" on public.question_packs;
create policy "read active packs" on public.question_packs for select to authenticated using (is_active = true or public.is_admin());
drop policy if exists "admin write packs" on public.question_packs;
create policy "admin write packs" on public.question_packs for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read published questions" on public.questions;
create policy "read published questions" on public.questions for select to authenticated using ((is_published = true and status = 'approved') or public.is_admin());
drop policy if exists "admin write questions" on public.questions;
create policy "admin write questions" on public.questions for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read notices" on public.exam_notices;
create policy "read notices" on public.exam_notices for select to authenticated using (true);
drop policy if exists "admin write notices" on public.exam_notices;
create policy "admin write notices" on public.exam_notices for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Storage: private bucket for student documents and essays.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-files', 'student-files', false, 20971520, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "read own student files" on storage.objects;
create policy "read own student files" on storage.objects for select to authenticated
using (bucket_id = 'student-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "upload own student files" on storage.objects;
create policy "upload own student files" on storage.objects for insert to authenticated
with check (bucket_id = 'student-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "update own student files" on storage.objects;
create policy "update own student files" on storage.objects for update to authenticated
using (bucket_id = 'student-files' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'student-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "delete own student files" on storage.objects;
create policy "delete own student files" on storage.objects for delete to authenticated
using (bucket_id = 'student-files' and (storage.foldername(name))[1] = auth.uid()::text);

-- Resolve a submitted answer server-side so student clients never read answer keys.
create or replace function public.submit_question_answer(
  p_question_id uuid,
  p_selected_index integer,
  p_elapsed_seconds integer default 0,
  p_mode text default 'practice'
)
returns table(is_correct boolean, correct_index integer, explanation text)
language plpgsql
security definer
set search_path = public
as $
declare
  v_user uuid := auth.uid();
  v_key public.question_answer_keys%rowtype;
  v_published boolean;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;
  select q.is_published into v_published
  from public.questions q
  where q.id = p_question_id and q.status = 'approved';
  if coalesce(v_published, false) is false then
    raise exception 'Question unavailable';
  end if;
  select * into v_key from public.question_answer_keys
  where question_id = p_question_id;
  if not found then
    raise exception 'Answer key unavailable';
  end if;
  insert into public.question_attempts(user_id, question_id, selected_index, is_correct, elapsed_seconds, mode)
  values (v_user, p_question_id, p_selected_index, p_selected_index = v_key.answer_index,
          greatest(0, least(coalesce(p_elapsed_seconds, 0), 86400)), coalesce(p_mode, 'practice'));
  return query select p_selected_index = v_key.answer_index, v_key.answer_index, v_key.explanation;
end;
$;
revoke all on function public.submit_question_answer(uuid, integer, integer, text) from public;
grant execute on function public.submit_question_answer(uuid, integer, integer, text) to authenticated;

-- Admin bootstrap:
-- 1. Sign up the intended account through the app.
-- 2. In Supabase SQL Editor, execute:
-- update public.profiles set role = 'admin' where id = (
--   select id from auth.users where email = 'SEU_EMAIL_ADMIN'
-- );
-- Never give students access to the service_role key.
