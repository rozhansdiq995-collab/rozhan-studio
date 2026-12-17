-- Run this in Supabase SQL Editor.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  content text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.projects enable row level security;
create policy "Users can read own projects" on public.projects for select using (auth.uid() = user_id);
create policy "Users can insert own projects" on public.projects for insert with check (auth.uid() = user_id);
create policy "Users can update own projects" on public.projects for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own projects" on public.projects for delete using (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit)
values ('subtitle-files', 'subtitle-files', false, 52428800)
on conflict (id) do nothing;

create policy "Users can view own subtitle files" on storage.objects for select
using (bucket_id = 'subtitle-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users can upload own subtitle files" on storage.objects for insert
with check (bucket_id = 'subtitle-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users can update own subtitle files" on storage.objects for update
using (bucket_id = 'subtitle-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users can delete own subtitle files" on storage.objects for delete
using (bucket_id = 'subtitle-files' and (storage.foldername(name))[1] = auth.uid()::text);
