-- Renames, moves and deletes of published items wait here until you publish.
-- Safe to run more than once.
create table if not exists public.node_changes (
  node_id uuid primary key references public.nodes(id) on delete cascade,
  parent_id uuid references public.nodes(id) on delete cascade,
  name text not null,
  deleted boolean not null default false);

alter table public.node_changes enable row level security;
drop policy if exists "admin all" on public.node_changes;
create policy "admin all" on public.node_changes for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.node_changes from anon;
grant select, insert, update, delete on public.node_changes to authenticated;

-- Checked at the end of the transaction, so publishing can swap names safely.
alter table public.nodes drop constraint if exists nodes_parent_id_name_key;
alter table public.nodes add constraint nodes_parent_id_name_key unique nulls not distinct (parent_id, name) deferrable initially deferred;

create or replace function public.publish() returns void language plpgsql security definer set search_path = '' as $$
declare w text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select config->>'wallpaper' into w from public.desktop_config where status = 'draft';
  if w is null or not (w like '/wallpapers/%' or w like 'https://%/storage/v1/object/public/assets/%') then
    raise exception 'invalid wallpaper';
  end if;
  update public.nodes set is_published = true where not is_published;
  -- moves and renames first, so items moved out of a deleted folder survive
  update public.nodes n set name = c.name, parent_id = c.parent_id, updated_at = now()
    from public.node_changes c where c.node_id = n.id and not c.deleted;
  delete from public.nodes where id in (select node_id from public.node_changes where deleted);
  delete from public.node_changes where node_id is not null;
  update public.desktop_config set config = (select config from public.desktop_config where status = 'draft'), updated_at = now()
    where status = 'published';
end $$;
revoke all on function public.publish() from public, anon;
grant execute on function public.publish() to authenticated;
