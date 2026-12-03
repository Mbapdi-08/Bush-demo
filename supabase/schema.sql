-- BUSH demo database schema. Run in Supabase SQL Editor.
-- Use fake test accounts and never real youth/member data in this demo.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id,email,display_name,role)
  values (new.id,new.email,split_part(coalesce(new.email,''),'@',1),'member')
  on conflict (id) do nothing;
  return new;
end;
$$;

 drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'); $$;

create table if not exists public.news_posts (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 1 and 120),
 body text not null check (char_length(body) between 1 and 4000),
 author_name text not null default 'BUSH',
 published boolean not null default true,
 created_at timestamptz not null default now()
);

create table if not exists public.activities (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 1 and 120),
 room text not null,
 event_date date not null,
 event_time time not null default '18:00',
 created_at timestamptz not null default now()
);

create table if not exists public.activity_bookings (
 id uuid primary key default gen_random_uuid(),
 activity_id uuid not null references public.activities(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(activity_id,user_id)
);

alter table public.profiles enable row level security;
alter table public.news_posts enable row level security;
alter table public.activities enable row level security;
alter table public.activity_bookings enable row level security;

-- Profiles: member can read own record, admin can read all; users cannot self-promote.
drop policy if exists "profile_read_own_or_admin" on public.profiles;
create policy "profile_read_own_or_admin" on public.profiles for select to authenticated
using (id=auth.uid() or public.current_user_is_admin());
drop policy if exists "profile_update_own_name" on public.profiles;
create policy "profile_update_own_name" on public.profiles for update to authenticated
using (id=auth.uid()) with check (id=auth.uid() and role='member');
drop policy if exists "admin_manage_profiles" on public.profiles;
create policy "admin_manage_profiles" on public.profiles for all to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());

-- News: public can view published, admins manage all.
drop policy if exists "public_read_published_news" on public.news_posts;
create policy "public_read_published_news" on public.news_posts for select to anon, authenticated using (published=true);
drop policy if exists "admin_manage_news" on public.news_posts;
create policy "admin_manage_news" on public.news_posts for all to authenticated using (public.current_user_is_admin()) with check (public.current_user_is_admin());
-- Activities: anyone can see; only admins can create/update/delete.
drop policy if exists "public_read_activities" on public.activities;
create policy "public_read_activities" on public.activities for select to anon, authenticated using (true);
drop policy if exists "admin_manage_activities" on public.activities;
create policy "admin_manage_activities" on public.activities for all to authenticated using (public.current_user_is_admin()) with check (public.current_user_is_admin());
-- Bookings: members can see/create their own, admins can manage all.
drop policy if exists "member_read_own_bookings_or_admin" on public.activity_bookings;
create policy "member_read_own_bookings_or_admin" on public.activity_bookings for select to authenticated using (user_id=auth.uid() or public.current_user_is_admin());
drop policy if exists "member_create_own_booking" on public.activity_bookings;
create policy "member_create_own_booking" on public.activity_bookings for insert to authenticated with check (user_id=auth.uid());
drop policy if exists "admin_manage_bookings" on public.activity_bookings;
create policy "admin_manage_bookings" on public.activity_bookings for all to authenticated using (public.current_user_is_admin()) with check (public.current_user_is_admin());

-- Promote your test admin account only after creating/signing it up through Supabase Auth.
-- Replace the email with your own demo admin email and run this statement separately:
-- update public.profiles set role='admin' where email='admin@bush.demo';
