-- TimeWise Supabase setup
-- Run this entire script in Supabase Dashboard -> SQL Editor -> New query.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_data enable row level security;

-- A SECURITY DEFINER helper avoids recursive RLS checks on profiles.
create or replace function public.is_timewise_admin()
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

revoke all on function public.is_timewise_admin() from public;
grant execute on function public.is_timewise_admin() to authenticated;

drop policy if exists "Users can read own profile or admins can read all" on public.profiles;
create policy "Users can read own profile or admins can read all"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_timewise_admin());

drop policy if exists "Users can read own data" on public.user_data;
create policy "Users can read own data"
on public.user_data for select to authenticated
using (user_id = auth.uid());

drop policy if exists "Users can insert own data" on public.user_data;
create policy "Users can insert own data"
on public.user_data for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "Users can update own data" on public.user_data;
create policy "Users can update own data"
on public.user_data for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Create a profile automatically whenever someone registers.
create or replace function public.handle_new_timewise_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_timewise_auth_user_created on auth.users;
create trigger on_timewise_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_timewise_user();

-- IMPORTANT: After creating your own account, promote only your account
-- to admin by running this separately and replacing the email:
-- update public.profiles
-- set role = 'admin'
-- where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
