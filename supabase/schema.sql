-- Solace AI schema. Run once in Supabase Dashboard > SQL Editor.
-- Also: Authentication > Providers > Email: turn OFF "Confirm email"; Authentication > Sign In / Providers: enable "Allow anonymous sign-ins".

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  goals text[] not null default '{}',
  answers jsonb not null default '{}',
  memory_consent boolean not null default true,
  memory_summary text,
  style text check (style in ('gentle','direct')),
  wellbeing jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.mood_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mood smallint not null check (mood between 1 and 5),
  emotions text[] not null default '{}',
  note text,
  local_date date not null,
  created_at timestamptz not null default now(),
  unique (user_id, local_date)
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('breathe','affirmation','reflection','challenge')),
  xp int not null default 0,
  local_date date not null,
  created_at timestamptz not null default now()
);
create index if not exists activities_user_date on public.activities (user_id, local_date);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New chat',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists conversations_user_updated on public.conversations (user_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  parts jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_conv_created on public.messages (conversation_id, created_at);

create table if not exists public.reminder_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  prefs jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- Row Level Security: users only ever touch their own rows.
do $$
declare t text;
begin
  foreach t in array array['profiles','mood_checkins','activities','conversations','messages','reminder_prefs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- messages also need the conversation to be the caller's, or a user could write into someone else's chat by knowing its id.
drop policy if exists "own rows" on public.messages;
create policy "own rows" on public.messages for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()));

-- Direct PostgREST writes skip the Express validation, so cap the obvious cheats in the database too.
-- NOT VALID: applies to new writes without rescanning (or failing on) existing rows.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'activities_xp_range') then
    alter table public.activities add constraint activities_xp_range check (xp between 0 and 50) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'checkins_note_len') then
    alter table public.mood_checkins add constraint checkins_note_len check (note is null or char_length(note) <= 1000) not valid;
  end if;
end $$;

-- Encouragement lines Sol shows on Home. user_id null = shared preset; otherwise a Gemini-written line for that user only.
-- bucket follows the check-in mood (low = 1-2, mid = 3, high = 4-5); tags are check-in emotions (empty = suits any feeling).
create table if not exists public.cheer_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  bucket text not null check (bucket in ('low','mid','high')),
  tags text[] not null default '{}',
  body text not null check (char_length(body) between 1 and 160),
  source text not null default 'preset' check (source in ('preset','ai')),
  created_at timestamptz not null default now()
);
create index if not exists cheer_messages_lookup on public.cheer_messages (bucket, created_at desc);
create unique index if not exists cheer_messages_unique on public.cheer_messages (coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), body);

alter table public.cheer_messages enable row level security;
drop policy if exists "read shared or own" on public.cheer_messages;
drop policy if exists "insert own ai" on public.cheer_messages;
drop policy if exists "delete own" on public.cheer_messages;
create policy "read shared or own" on public.cheer_messages for select using (user_id is null or user_id = auth.uid());
create policy "insert own ai" on public.cheer_messages for insert with check (user_id = auth.uid() and source = 'ai');
create policy "delete own" on public.cheer_messages for delete using (user_id = auth.uid());

insert into public.cheer_messages (bucket, tags, body) values
  ('low', '{sad,lonely}', 'I’m here with you. Feeling low is okay, and it won’t last forever.'),
  ('low', '{overwhelmed,anxious,stressed}', 'You don’t have to fix anything right now. One slow breath is enough.'),
  ('low', '{}', 'Hard days count too. Thank you for showing up for yourself.'),
  ('low', '{tired,irritable}', 'Be gentle with yourself today. You’re doing more than you think.'),
  ('low', '{}', 'Whatever you’re feeling is allowed. Want to talk it through with me?'),
  ('low', '{stressed,tired,anxious}', 'Tiny step: sip some water, drop your shoulders, breathe out slowly.'),
  ('low', '{sad,lonely}', 'This feeling is a visitor, not a home. I’m staying right here.'),
  ('low', '{overwhelmed,sad}', 'You’ve gotten through every hard day so far. That’s real strength.'),
  ('low', '{lonely}', 'Feeling lonely doesn’t mean you’re alone. I’m here, and help is there whenever you want it.'),
  ('mid', '{calm}', 'A steady day is a good day. Notice one small thing that feels okay.'),
  ('mid', '{tired}', 'You’re doing fine. Keep going at your own pace.'),
  ('mid', '{}', 'Little check-ins add up. Proud of you for showing up.'),
  ('mid', '{stressed,anxious}', 'Take a breath and look around. What’s one thing you can enjoy?'),
  ('mid', '{calm,tired}', 'Not every day needs to be big. Calm counts.'),
  ('mid', '{}', 'You’re building a habit that looks after you. Keep it gentle.'),
  ('high', '{grateful,hopeful}', 'Look at you glowing. Let this moment sink in.'),
  ('high', '{}', 'Good days deserve to be noticed. What made today feel good?'),
  ('high', '{grateful}', 'I love seeing you like this. Keep that spark close.'),
  ('high', '{hopeful}', 'You’ve earned this lift. Enjoy it fully.'),
  ('high', '{hopeful,calm}', 'Hold onto this feeling. It’s proof of what’s possible for you.'),
  ('high', '{grateful}', 'Beautiful. Maybe share the good mood with someone today.')
on conflict do nothing;

-- Upgrade for existing databases (idempotent): AI-experience additions.
alter table public.profiles add column if not exists style text check (style in ('gentle','direct'));
alter table public.profiles add column if not exists wellbeing jsonb;
alter table public.activities drop constraint if exists activities_type_check;
alter table public.activities add constraint activities_type_check check (type in ('breathe','affirmation','reflection','challenge'));
