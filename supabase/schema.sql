-- Solace AI schema. Run once in Supabase Dashboard > SQL Editor.
-- Also: Authentication > Providers > Email: turn OFF "Confirm email"; Authentication > Sign In / Providers: enable "Allow anonymous sign-ins".

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  goals text[] not null default '{}',
  answers jsonb not null default '{}',
  memory_consent boolean not null default true,
  memory_summary text,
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
  type text not null check (type in ('breathe','affirmation','reflection')),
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
