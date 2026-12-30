create extension if not exists "pgcrypto";

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.board_groups (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  name text not null,
  color text not null default '#6d5dfc',
  position integer not null default 0,
  collapsed boolean not null default false
);

create table if not exists public.board_items (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  group_id uuid not null references public.board_groups(id) on delete cascade,
  name text not null,
  owner_name text not null default '',
  owner_initials text not null default '',
  owner_color text not null default '#6d5dfc',
  status text not null default 'Not Started'
    check (status in ('Working on it', 'Done', 'Stuck', 'Not Started')),
  priority text not null default 'Medium'
    check (priority in ('Critical', 'High', 'Medium', 'Low')),
  due_date date,
  position integer not null default 0,
  description text,
  assignee_id uuid,
  done_at timestamptz,
  archived boolean not null default false
);

alter table public.board_items
  add column if not exists description text,
  add column if not exists assignee_id uuid,
  add column if not exists done_at timestamptz,
  add column if not exists archived boolean not null default false;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  initials text not null default '',
  avatar_color text not null default '#2563eb',
  created_at timestamptz not null default now()
);

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.board_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.board_members (
  board_id uuid not null references public.boards(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (board_id, user_id)
);

alter table public.workspaces enable row level security;
alter table public.boards enable row level security;
alter table public.board_groups enable row level security;
alter table public.board_items enable row level security;
alter table public.workspace_members enable row level security;
alter table public.board_members enable row level security;
alter table public.profiles enable row level security;
alter table public.task_comments enable row level security;

drop policy if exists "Profiles are readable by authenticated users" on public.profiles;
create policy "Profiles are readable by authenticated users"
  on public.profiles for select
  using (auth.role() = 'authenticated');

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Members can read task comments" on public.task_comments;
create policy "Members can read task comments"
  on public.task_comments for select
  using (auth.role() = 'authenticated');

drop policy if exists "Users can add task comments" on public.task_comments;
create policy "Users can add task comments"
  on public.task_comments for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their task comments" on public.task_comments;
create policy "Users can delete their task comments"
  on public.task_comments for delete
  using (auth.uid() = user_id);

-- Replace these authenticated-only stubs with workspace membership policies.
drop policy if exists "Workspace members can read workspaces" on public.workspaces;
drop policy if exists "Workspace members can modify boards" on public.boards;
drop policy if exists "Workspace members can modify groups" on public.board_groups;
drop policy if exists "Workspace members can modify items" on public.board_items;

create policy "Workspace members can read workspaces"
  on public.workspaces for select
  using (auth.role() = 'authenticated');

create policy "Workspace members can modify boards"
  on public.boards for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "Workspace members can modify groups"
  on public.board_groups for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "Workspace members can modify items"
  on public.board_items for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Workspace members can access memberships" on public.workspace_members;
create policy "Workspace members can access memberships"
  on public.workspace_members for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Board members can access board memberships" on public.board_members;
create policy "Board members can access board memberships"
  on public.board_members for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Optional starter data for a new BossFeb workspace.
insert into public.workspaces (id, name, slug)
values ('10000000-0000-4000-8000-000000000001', 'BossFeb Studio', 'bossfeb')
on conflict (slug) do nothing;

insert into public.boards (id, workspace_id, name, description)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Website Launch',
  'Plan and track the next product launch'
)
on conflict (id) do nothing;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, initials)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    upper(left(coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), 2))
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        initials = excluded.initials;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.board_groups (id, board_id, name, color, position)
values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'This Week', '#6d5dfc', 0),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'Next Week', '#00aaff', 1)
on conflict (id) do nothing;

insert into public.board_items (
  id, board_id, group_id, name, owner_name, owner_initials, owner_color,
  status, priority, due_date, position
)
values
  ('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Finalize campaign brief', '', '', '#94a3b8', 'Working on it', 'Critical', '2026-12-31', 0),
  ('40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Review landing page copy', '', '', '#94a3b8', 'Done', 'High', '2026-12-28', 1),
  ('40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Prepare launch assets', '', '', '#94a3b8', 'Stuck', 'Medium', '2027-01-02', 2),
  ('40000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002', 'Set up analytics events', '', '', '#94a3b8', 'Not Started', 'High', '2027-01-06', 0),
  ('40000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002', 'Schedule customer emails', '', '', '#94a3b8', 'Working on it', 'Low', '2027-01-08', 1)
on conflict (id) do nothing;
