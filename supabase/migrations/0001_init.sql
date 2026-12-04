-- Admins: GitHub numeric user ids. RLS on with no policies = not readable through the API.
create table public.admins (github_id text primary key);
alter table public.admins enable row level security;

-- Reads the id Supabase verified at GitHub login (auth.identities). Do NOT use user_metadata: users can edit it.
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.identities i join public.admins a on a.github_id = i.provider_id
    where i.user_id = auth.uid() and i.provider = 'github')
$$;

create table public.desktop_config (
  status text primary key check (status in ('draft','published')),
  config jsonb not null,
  updated_at timestamptz not null default now());
insert into public.desktop_config values
  ('draft','{"wallpaper":"/wallpapers/sky.jpg"}'), ('published','{"wallpaper":"/wallpapers/sky.jpg"}');

create table public.nodes (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.nodes(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('folder','file')),
  mime text, size int, storage_path text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (parent_id, name));
create index nodes_parent_idx on public.nodes (parent_id);
insert into public.nodes (name, kind, is_published) values
  ('Documents','folder',true), ('Pictures','folder',true), ('Videos','folder',true);

alter table public.desktop_config enable row level security;
create policy "read published" on public.desktop_config for select using (status = 'published');
create policy "admin all" on public.desktop_config for all using (public.is_admin()) with check (public.is_admin());

alter table public.nodes enable row level security;
create policy "read published" on public.nodes for select using (is_published);
create policy "admin all" on public.nodes for all using (public.is_admin()) with check (public.is_admin());

-- Public-read bucket (10 MB cap); only the admin can write.
insert into storage.buckets (id, name, public, file_size_limit) values ('assets','assets',true,10485760)
  on conflict (id) do nothing;
create policy "admin writes assets" on storage.objects for all to authenticated
  using (bucket_id = 'assets' and public.is_admin()) with check (bucket_id = 'assets' and public.is_admin());

-- One transaction: publish new files/folders and copy draft config to published.
create function public.publish() returns void language plpgsql security definer set search_path = '' as $$
declare w text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select config->>'wallpaper' into w from public.desktop_config where status = 'draft';
  if w is null or not (w like '/wallpapers/%' or w like 'https://%/storage/v1/object/public/assets/%') then
    raise exception 'invalid wallpaper';
  end if;
  update public.nodes set is_published = true where not is_published;
  update public.desktop_config set config = (select config from public.desktop_config where status = 'draft'), updated_at = now()
    where status = 'published';
end $$;
revoke all on function public.publish() from public, anon;
grant execute on function public.publish() to authenticated;

-- Table permissions for the API roles. Row Level Security above still decides which rows each may touch.
grant usage on schema public to anon, authenticated;
grant select on public.nodes, public.desktop_config to anon;
grant select, insert, update, delete on public.nodes, public.desktop_config to authenticated;
