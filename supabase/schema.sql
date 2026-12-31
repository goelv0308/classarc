-- ============================================================
-- ClassArc Database Schema & Row Level Security (Supabase)
-- Built by Vivaan Goel · Age 14 · Founder & Lead Developer
-- ============================================================
-- Run this entire script in:
-- Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

-- Extensions
create extension if not exists "pgcrypto";

-- 1. BOARDS TABLE
create table if not exists public.boards (
  code text primary key,
  name text not null,
  short_name text not null,
  region text not null default 'India',
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. PROFILES TABLE (extends auth.users safely)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null check (char_length(full_name) between 2 and 60),
  avatar text not null default '🦉',
  avatar_color text not null default 'teal',
  grade int not null default 8 check (grade between 1 and 12),
  board text not null default 'CBSE',
  school text default '',
  bio text default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  is_suspended boolean not null default false,
  show_on_leaderboard boolean not null default true,
  use_initials_publicly boolean not null default false,
  xp int not null default 0 check (xp >= 0),
  quizzes_taken int not null default 0 check (quizzes_taken >= 0),
  questions_answered int not null default 0 check (questions_answered >= 0),
  questions_correct int not null default 0 check (questions_correct >= 0),
  streak int not null default 0 check (streak >= 0),
  daily_goal int not null default 10 check (daily_goal between 5 and 100),
  last_quiz_date date,
  theme_pref text not null default 'system' check (theme_pref in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. QUESTIONS TABLE
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  grade_min int not null check (grade_min between 1 and 12),
  grade_max int not null check (grade_max between 1 and 12 and grade_max >= grade_min),
  board text not null default 'ALL',
  subject text not null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  prompt text not null check (char_length(prompt) >= 5),
  options jsonb not null check (jsonb_array_length(options) = 4),
  correct_index int not null check (correct_index between 0 and 3),
  explanation text not null default '',
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_questions_grade on public.questions (grade_min, grade_max);
create index if not exists idx_questions_subject on public.questions (subject);
create index if not exists idx_questions_board on public.questions (board);

-- 4. QUIZ ATTEMPTS TABLE
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  grade int not null check (grade between 1 and 12),
  board text not null,
  subject text not null,
  difficulty text not null default 'mixed',
  total_questions int not null check (total_questions > 0),
  correct_answers int not null check (correct_answers >= 0 and correct_answers <= total_questions),
  xp_earned int not null default 0 check (xp_earned >= 0),
  duration_seconds int not null default 0 check (duration_seconds >= 0),
  is_daily_challenge boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_attempts_user on public.quiz_attempts (user_id, created_at desc);

-- 5. ANNOUNCEMENTS TABLE
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  body text not null check (char_length(body) between 2 and 600),
  level text not null default 'info' check (level in ('info', 'success', 'warning')),
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. QUESTION REPORTS TABLE (student safety & quality moderation)
create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id text not null,
  question_preview text not null default '',
  reported_by uuid references public.profiles(id) on delete set null,
  reason text not null check (char_length(reason) between 3 and 300),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================================

-- Security-definer helper to avoid recursive RLS lookups
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_suspended = false
  );
$$;

-- Updated-at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_questions_updated on public.questions;
create trigger trg_questions_updated
before update on public.questions
for each row execute function public.set_updated_at();

-- Prevent non-admins from self-escalating role or forging stats directly
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user not in ('postgres', 'service_role') and not public.is_admin() then
    new.role := old.role;
    new.is_suspended := old.is_suspended;
    new.xp := old.xp;
    new.quizzes_taken := old.quizzes_taken;
    new.questions_answered := old.questions_answered;
    new.questions_correct := old.questions_correct;
    new.streak := old.streak;
    new.last_quiz_date := old.last_quiz_date;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
before update on public.profiles
for each row execute function public.protect_profile_columns();

-- Automatically create profile row when a new Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grade int;
begin
  v_grade := coalesce((new.raw_user_meta_data->>'grade')::int, 8);
  if v_grade < 1 or v_grade > 12 then
    v_grade := 8;
  end if;

  insert into public.profiles (
    id, email, full_name, avatar, avatar_color, grade, board, school
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email, 'Student'), '@', 1)),
    coalesce(nullif(new.raw_user_meta_data->>'avatar', ''), '🦉'),
    coalesce(nullif(new.raw_user_meta_data->>'avatar_color', ''), 'teal'),
    v_grade,
    coalesce(nullif(new.raw_user_meta_data->>'board', ''), 'CBSE'),
    coalesce(new.raw_user_meta_data->>'school', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Atomic RPC for submitting a completed quiz attempt safely
create or replace function public.submit_quiz_attempt(
  p_grade int,
  p_board text,
  p_subject text,
  p_difficulty text,
  p_total_questions int,
  p_correct_answers int,
  p_xp_earned int,
  p_duration_seconds int,
  p_is_daily_challenge boolean default false
)
returns public.quiz_attempts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt public.quiz_attempts;
  v_today date := current_date;
  v_last_date date;
  v_streak int;
  v_safe_xp int;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_total_questions <= 0 or p_correct_answers < 0 or p_correct_answers > p_total_questions then
    raise exception 'Invalid quiz score payload';
  end if;

  -- Cap XP server-side to prevent inflated leaderboard tampering
  v_safe_xp := least(greatest(p_xp_earned, 0), p_total_questions * 25 + 40);

  insert into public.quiz_attempts (
    user_id, grade, board, subject, difficulty,
    total_questions, correct_answers, xp_earned,
    duration_seconds, is_daily_challenge
  )
  values (
    v_user_id, p_grade, p_board, p_subject, p_difficulty,
    p_total_questions, p_correct_answers, v_safe_xp,
    greatest(p_duration_seconds, 0), coalesce(p_is_daily_challenge, false)
  )
  returning * into v_attempt;

  select last_quiz_date, streak into v_last_date, v_streak
  from public.profiles where id = v_user_id;

  if v_last_date is null then
    v_streak := 1;
  elsif v_last_date = v_today then
    v_streak := greatest(v_streak, 1);
  elsif v_last_date = v_today - 1 then
    v_streak := v_streak + 1;
  else
    v_streak := 1;
  end if;

  update public.profiles
  set
    xp = xp + v_safe_xp,
    quizzes_taken = quizzes_taken + 1,
    questions_answered = questions_answered + p_total_questions,
    questions_correct = questions_correct + p_correct_answers,
    streak = v_streak,
    last_quiz_date = v_today,
    updated_at = now()
  where id = v_user_id;

  return v_attempt;
end;
$$;

-- Safe public leaderboard view (exposes NO email or personal contact info)
create or replace view public.public_leaderboard as
select
  p.id,
  case
    when p.use_initials_publicly then
      split_part(p.full_name, ' ', 1) ||
      case
        when position(' ' in p.full_name) > 0 then ' ' || left(split_part(p.full_name, ' ', 2), 1) || '.'
        else ''
      end
    else p.full_name
  end as display_name,
  p.avatar,
  p.avatar_color,
  p.grade,
  p.board,
  p.xp,
  p.quizzes_taken,
  p.questions_answered,
  p.questions_correct,
  p.streak,
  p.updated_at
from public.profiles p
where p.show_on_leaderboard = true
  and p.is_suspended = false;

-- Grant read on safe view
grant select on public.public_leaderboard to anon, authenticated;

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

alter table public.boards enable row level security;
alter table public.profiles enable row level security;
alter table public.questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.announcements enable row level security;
alter table public.question_reports enable row level security;

-- Boards
drop policy if exists "Boards readable by everyone" on public.boards;
create policy "Boards readable by everyone" on public.boards
  for select using (true);

drop policy if exists "Admins manage boards" on public.boards;
create policy "Admins manage boards" on public.boards
  for all using (public.is_admin()) with check (public.is_admin());

-- Profiles
drop policy if exists "Users read own profile or admin reads all" on public.profiles;
create policy "Users read own profile or admin reads all" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Questions
drop policy if exists "Active questions readable by authenticated users" on public.questions;
create policy "Active questions readable by authenticated users" on public.questions
  for select using (active = true or public.is_admin());

drop policy if exists "Admins manage questions" on public.questions;
create policy "Admins manage questions" on public.questions
  for all using (public.is_admin()) with check (public.is_admin());

-- Quiz attempts
drop policy if exists "Users read own quiz attempts or admin reads all" on public.quiz_attempts;
create policy "Users read own quiz attempts or admin reads all" on public.quiz_attempts
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users insert own quiz attempts" on public.quiz_attempts;
create policy "Users insert own quiz attempts" on public.quiz_attempts
  for insert with check (auth.uid() = user_id);

-- Announcements
drop policy if exists "Active announcements readable by all" on public.announcements;
create policy "Active announcements readable by all" on public.announcements
  for select using (active = true or public.is_admin());

drop policy if exists "Admins manage announcements" on public.announcements;
create policy "Admins manage announcements" on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());

-- Question reports
drop policy if exists "Students submit reports" on public.question_reports;
create policy "Students submit reports" on public.question_reports
  for insert with check (auth.uid() = reported_by);

drop policy if exists "Admins view and manage reports" on public.question_reports;
create policy "Admins view and manage reports" on public.question_reports
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- SEED DEFAULT BOARDS
-- ============================================================
insert into public.boards (code, name, short_name, region, sort_order) values
  ('CBSE', 'Central Board of Secondary Education', 'CBSE', 'India', 1),
  ('ICSE', 'Indian Certificate of Secondary Education', 'ICSE', 'India', 2),
  ('ISC', 'Indian School Certificate (Classes 11–12)', 'ISC', 'India', 3),
  ('IB', 'International Baccalaureate', 'IB', 'International', 4),
  ('IGCSE', 'Cambridge IGCSE / International', 'IGCSE', 'International', 5),
  ('NIOS', 'National Institute of Open Schooling', 'NIOS', 'India', 6),
  ('MH', 'Maharashtra State Board (MSBSHSE)', 'MH Board', 'State', 7),
  ('UP', 'Uttar Pradesh Board (UPMSP)', 'UP Board', 'State', 8),
  ('KA', 'Karnataka State Board (KSEAB)', 'KA Board', 'State', 9),
  ('TN', 'Tamil Nadu State Board (TNBSE)', 'TN Board', 'State', 10),
  ('WB', 'West Bengal Board (WBBSE/WBCHSE)', 'WB Board', 'State', 11),
  ('GJ', 'Gujarat State Board (GSEB)', 'GJ Board', 'State', 12),
  ('RJ', 'Rajasthan State Board (RBSE)', 'RJ Board', 'State', 13),
  ('OTHER', 'Other State / National Board', 'Other Board', 'All', 14)
on conflict (code) do nothing;

-- Seed welcome announcement
insert into public.announcements (title, body, level, active)
values (
  'Welcome to ClassArc!',
  'Safe, ad-free quizzes for Classes 1–12 across all major boards. Built by Vivaan Goel (Age 14). Report any tricky question using the flag button during a quiz!',
  'success',
  true
);

-- ============================================================
-- AFTER SIGNING UP WITH YOUR ADMIN EMAIL, RUN THIS ONCE:
-- ============================================================
-- update public.profiles
-- set role = 'admin'
-- where email = 'your-email@example.com';
-- ============================================================
