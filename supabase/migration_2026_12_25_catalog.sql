-- Execute somente depois das consultas de verificacao do plano.
-- Este script precisa ser revisado contra o schema publicado.

alter table public.materials
  add column if not exists active boolean,
  add column if not exists legacy_id text,
  add column if not exists version integer;

alter table public.packaging
  add column if not exists active boolean,
  add column if not exists legacy_id text,
  add column if not exists version integer;

alter table public.pricing_settings
  add column if not exists version integer;

alter table public.materials
  add column if not exists updated_by uuid references auth.users(id);

alter table public.packaging
  add column if not exists updated_by uuid references auth.users(id);

alter table public.pricing_settings
  add column if not exists updated_by uuid references auth.users(id);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'materials' and column_name = 'cost'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'materials' and column_name = 'unit_price'
  ) then
    alter table public.materials rename column cost to unit_price;
  elsif exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'materials' and column_name = 'cost'
  ) then
    update public.materials set unit_price = cost where unit_price is null;
  end;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'packaging' and column_name = 'cost'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'packaging' and column_name = 'unit_price'
  ) then
    alter table public.packaging rename column cost to unit_price;
  elsif exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'packaging' and column_name = 'cost'
  ) then
    update public.packaging set unit_price = cost where unit_price is null;
  end;
end $$;

alter table public.materials add column if not exists unit_price numeric(20,8);
alter table public.packaging add column if not exists unit_price numeric(20,8);

do $$ begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='materials' and column_name='cost'
  ) then
    update public.materials set unit_price = cost;
    alter table public.materials drop column cost;
  end if;
end $$;

do $$ begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='packaging' and column_name='cost'
  ) then
    update public.packaging set unit_price = cost;
    alter table public.packaging drop column cost;
  end if;
end $$;

update public.materials set active = true where active is null;
update public.materials set version = 1 where version is null;
update public.packaging set active = true where active is null;
update public.packaging set version = 1 where version is null;
update public.pricing_settings set version = 1 where version is null;

alter table public.materials
  alter column unit_price type numeric(20,8),
  alter column unit_price set default 0,
  alter column unit_price set not null,
  alter column active set default true,
  alter column active set not null,
  alter column version set default 1,
  alter column version set not null;

alter table public.packaging
  alter column unit_price type numeric(20,8),
  alter column unit_price set default 0,
  alter column unit_price set not null,
  alter column active set default true,
  alter column active set not null,
  alter column version set default 1,
  alter column version set not null;

alter table public.pricing_settings
  alter column version set default 1,
  alter column version set not null;

do $$ begin
  if exists (
    select 1
    from public.group_members
    group by user_id
    having count(*) > 1
  ) then
    raise exception 'group_members contains duplicate user_id associations';
  end if;
end $$;

create unique index if not exists group_members_user_id_key
  on public.group_members (user_id);

create unique index if not exists materials_group_legacy_id_key
  on public.materials (group_id, legacy_id) where legacy_id is not null;
create unique index if not exists packaging_group_legacy_id_key
  on public.packaging (group_id, legacy_id) where legacy_id is not null;

create or replace function public.is_group_owner(target_group_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = auth.uid()
      and role = 'owner'
  );
$$;
revoke all on function public.is_group_owner(uuid) from public;
grant execute on function public.is_group_owner(uuid) to authenticated;

create or replace function public.set_catalog_audit_and_version()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  if tg_op = 'UPDATE' then
    new.version = coalesce(old.version, 1) + 1;
  else
    new.version = 1;
  end if;
  return new;
end;
$$;

drop trigger if exists materials_audit_version on public.materials;
create trigger materials_audit_version
before insert or update on public.materials
for each row execute function public.set_catalog_audit_and_version();

drop trigger if exists packaging_audit_version on public.packaging;
create trigger packaging_audit_version
before insert or update on public.packaging
for each row execute function public.set_catalog_audit_and_version();

drop trigger if exists pricing_settings_audit_version on public.pricing_settings;
create trigger pricing_settings_audit_version
before insert or update on public.pricing_settings
for each row execute function public.set_catalog_audit_and_version();

alter table public.materials enable row level security;
alter table public.packaging enable row level security;
alter table public.pricing_settings enable row level security;

do $$
declare policy_record record;
begin
  for policy_record in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('materials', 'packaging', 'pricing_settings')
  loop
    execute format('drop policy if exists %I on public.%I', policy_record.policyname, policy_record.tablename);
  end loop;
end $$;

create policy materials_select on public.materials for select to authenticated
  using (public.is_group_member(group_id));
create policy materials_insert on public.materials for insert to authenticated
  with check (public.is_group_owner(group_id));
create policy materials_update on public.materials for update to authenticated
  using (public.is_group_owner(group_id))
  with check (public.is_group_owner(group_id));
create policy materials_delete on public.materials for delete to authenticated
  using (public.is_group_owner(group_id));

create policy packaging_select on public.packaging for select to authenticated
  using (public.is_group_member(group_id));
create policy packaging_insert on public.packaging for insert to authenticated
  with check (public.is_group_owner(group_id));
create policy packaging_update on public.packaging for update to authenticated
  using (public.is_group_owner(group_id))
  with check (public.is_group_owner(group_id));
create policy packaging_delete on public.packaging for delete to authenticated
  using (public.is_group_owner(group_id));

create policy pricing_select on public.pricing_settings for select to authenticated
  using (public.is_group_member(group_id));
create policy pricing_insert on public.pricing_settings for insert to authenticated
  with check (public.is_group_owner(group_id));
create policy pricing_update on public.pricing_settings for update to authenticated
  using (public.is_group_owner(group_id))
  with check (public.is_group_owner(group_id));
create policy pricing_delete on public.pricing_settings for delete to authenticated
  using (public.is_group_owner(group_id));

do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='materials'
  ) then
    alter publication supabase_realtime add table public.materials;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='packaging'
  ) then
    alter publication supabase_realtime add table public.packaging;
  end if;
end $$;
