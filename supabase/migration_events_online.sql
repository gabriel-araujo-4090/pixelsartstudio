  -- Additive migration for the existing event tables.
  -- Review the live schema and run this in Supabase before deploying the frontend.

  alter table public.events add column if not exists legacy_id text;
  alter table public.event_products add column if not exists legacy_id text;
  alter table public.event_sales add column if not exists request_id uuid;
  alter table public.event_sales add column if not exists request_payload jsonb;

  do $$
  begin
    if exists (
      select 1 from public.events
      where status = 'in_progress'
      group by group_id
      having count(*) > 1
    ) then
      raise exception 'Resolve duplicate in-progress events per group before this migration';
    end if;

    if exists (
      select 1
      from public.event_products
      where removed_at is null
      group by event_id, lower(btrim(name))
      having count(*) > 1
    ) then
      raise exception 'Resolve duplicate active product names per event before this migration';
    end if;
  end $$;

  create unique index if not exists events_one_in_progress_per_group
    on public.events (group_id) where status = 'in_progress';
  create unique index if not exists events_group_legacy_id_key
    on public.events (group_id, legacy_id) where legacy_id is not null;
  create unique index if not exists event_products_event_legacy_id_key
    on public.event_products (event_id, legacy_id) where legacy_id is not null;
  create unique index if not exists event_products_active_name_key
    on public.event_products (event_id, lower(btrim(name))) where removed_at is null;
  create unique index if not exists event_sales_request_id_key
    on public.event_sales (group_id, event_id, request_id) where request_id is not null;

  alter table public.events enable row level security;
  alter table public.event_products enable row level security;
  alter table public.event_sales enable row level security;
  alter table public.event_sale_items enable row level security;

  grant select, insert, update on public.events to authenticated;
  grant select, insert, update on public.event_products to authenticated;
  grant select on public.event_sales, public.event_sale_items to authenticated;

  do $$
  begin
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = 'events' and policyname = 'events_group_select'
    ) then
      create policy events_group_select on public.events for select to authenticated
        using (exists (
          select 1 from public.group_members gm
          where gm.group_id = events.group_id and gm.user_id = auth.uid()
        ));
    end if;
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = 'event_products' and policyname = 'event_products_group_select'
    ) then
      create policy event_products_group_select on public.event_products for select to authenticated
        using (exists (
          select 1 from public.group_members gm
          where gm.group_id = event_products.group_id and gm.user_id = auth.uid()
        ));
    end if;
  end $$;

  drop policy if exists events_owner_insert on public.events;
  create policy events_owner_insert on public.events for insert to authenticated
    with check (
      status = 'in_progress'
      and exists (
        select 1 from public.group_members gm
        where gm.group_id = events.group_id and gm.user_id = auth.uid() and gm.role = 'owner'
      )
    );

  drop policy if exists events_owner_update on public.events;
  create policy events_owner_update on public.events for update to authenticated
    using (
      status = 'in_progress'
      and exists (
        select 1 from public.group_members gm
        where gm.group_id = events.group_id and gm.user_id = auth.uid() and gm.role = 'owner'
      )
    )
    with check (
      status = 'in_progress'
      and exists (
        select 1 from public.group_members gm
        where gm.group_id = events.group_id and gm.user_id = auth.uid() and gm.role = 'owner'
      )
    );

  drop policy if exists event_products_owner_insert on public.event_products;
  create policy event_products_owner_insert on public.event_products for insert to authenticated
    with check (
      exists (
        select 1 from public.group_members gm
        where gm.group_id = event_products.group_id and gm.user_id = auth.uid() and gm.role = 'owner'
      )
      and exists (
        select 1 from public.events e
        where e.id = event_products.event_id and e.group_id = event_products.group_id
          and e.status = 'in_progress'
      )
    );

  drop policy if exists event_products_owner_update on public.event_products;
  create policy event_products_owner_update on public.event_products for update to authenticated
    using (
      exists (
        select 1 from public.group_members gm
        where gm.group_id = event_products.group_id and gm.user_id = auth.uid() and gm.role = 'owner'
      )
      and exists (
        select 1 from public.events e
        where e.id = event_products.event_id and e.group_id = event_products.group_id
          and e.status = 'in_progress'
      )
    )
    with check (
      exists (
        select 1 from public.group_members gm
        where gm.group_id = event_products.group_id and gm.user_id = auth.uid() and gm.role = 'owner'
      )
      and exists (
        select 1 from public.events e
        where e.id = event_products.event_id and e.group_id = event_products.group_id
          and e.status = 'in_progress'
      )
    );

  drop policy if exists event_products_owner_delete on public.event_products;
  create policy event_products_owner_delete on public.event_products for delete to authenticated
    using (
      exists (
        select 1 from public.group_members gm
        where gm.group_id = event_products.group_id and gm.user_id = auth.uid() and gm.role = 'owner'
      )
      and exists (
        select 1 from public.events e
        where e.id = event_products.event_id and e.group_id = event_products.group_id
          and e.status = 'in_progress'
      )
    );

  create or replace function public.pixelsart_lock_open_event_product()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
  declare
    v_group_id uuid;
    v_event_id uuid;
    v_status text;
  begin
    if tg_op = 'UPDATE' and
      (new.group_id <> old.group_id or new.event_id <> old.event_id) then
      raise exception 'An event product cannot be moved to another event';
    end if;
    if tg_op = 'DELETE' then
      v_group_id := old.group_id;
      v_event_id := old.event_id;
    else
      v_group_id := new.group_id;
      v_event_id := new.event_id;
    end if;

    select e.status into v_status
    from public.events e
    where e.id = v_event_id and e.group_id = v_group_id
    for update;
    if not found or (
      v_status <> 'in_progress'
      and not (tg_op = 'INSERT' and v_status = 'completed' and new.legacy_id is not null)
    ) then
      raise exception 'Products can only be changed while the event is in progress';
    end if;
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end;
  $$;

  revoke all on function public.pixelsart_lock_open_event_product() from public;

  drop trigger if exists pixelsart_event_product_lock on public.event_products;
  create trigger pixelsart_event_product_lock
  before insert or update or delete on public.event_products
  for each row execute function public.pixelsart_lock_open_event_product();

  create or replace function public.pixelsart_complete_event(
    p_group_id uuid,
    p_event_id uuid
  )
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
  as $$
  declare
    v_status text;
    v_event_date date;
  begin
    if not exists (
      select 1 from public.group_members gm
      where gm.group_id = p_group_id and gm.user_id = auth.uid() and gm.role = 'owner'
    ) then
      raise exception 'Only a group owner can complete events' using errcode = '42501';
    end if;

    select e.status, e.event_date into v_status, v_event_date
    from public.events e
    where e.id = p_event_id and e.group_id = p_group_id
    for update;
    if not found or v_status <> 'in_progress' then
      raise exception 'The event is not available for completion';
    end if;
    if v_event_date is null then raise exception 'An event date is required'; end if;

    update public.events
    set status = 'completed', completed_at = now(), updated_at = now()
    where id = p_event_id and group_id = p_group_id;
    return p_event_id;
  end;
  $$;

  revoke all on function public.pixelsart_complete_event(uuid, uuid) from public;
  grant execute on function public.pixelsart_complete_event(uuid, uuid) to authenticated;

  create or replace function public.pixelsart_register_event_sale(
    p_group_id uuid,
    p_event_id uuid,
    p_request_id uuid,
    p_items jsonb
  )
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
  as $$
  declare
    v_event_status text;
    v_product_id uuid;
    v_product public.event_products%rowtype;
    v_quantity integer;
    v_line jsonb;
    v_sale_id uuid;
    v_existing_payload jsonb;
    v_sale_price numeric;
    v_subtotal numeric;
    v_total numeric := 0;
  begin
    if not exists (
      select 1 from public.group_members gm
      where gm.group_id = p_group_id and gm.user_id = auth.uid() and gm.role = 'owner'
    ) then
      raise exception 'Only a group owner can register event sales' using errcode = '42501';
    end if;
    if p_request_id is null then
      raise exception 'A sale request id is required';
    end if;

    select e.status into v_event_status
    from public.events e
    where e.id = p_event_id and e.group_id = p_group_id
    for update;
    if not found then raise exception 'Event not found'; end if;
    select es.id, es.request_payload into v_sale_id, v_existing_payload
    from public.event_sales es
    where es.group_id = p_group_id and es.event_id = p_event_id and es.request_id = p_request_id;
    if found then
      if v_existing_payload is distinct from p_items then
        raise exception 'The sale request id was already used with different data';
      end if;
      return v_sale_id;
    end if;
    if v_event_status <> 'in_progress' then
      raise exception 'The event is not available for sales';
    end if;
    if p_items is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
      raise exception 'A sale must contain at least one item';
    end if;

    for v_product_id in
      select distinct (value ->> 'product_id')::uuid
      from jsonb_array_elements(p_items)
      order by 1
    loop
      select ep.* into v_product
      from public.event_products ep
      where ep.id = v_product_id
        and ep.group_id = p_group_id
        and ep.event_id = p_event_id
        and ep.removed_at is null
      for update;
      if not found then
        raise exception 'A product is not available in this event';
      end if;

      select sum((value ->> 'quantity')::integer)::integer into v_quantity
      from jsonb_array_elements(p_items)
      where (value ->> 'product_id')::uuid = v_product_id;
      if v_quantity is null or v_quantity <= 0 then
        raise exception 'Sale quantities must be positive integers';
      end if;
      if v_quantity > v_product.available_quantity then
        raise exception 'Insufficient stock for product %', v_product.name;
      end if;
    end loop;

    insert into public.event_sales (group_id, event_id, total, request_id, request_payload)
    values (p_group_id, p_event_id, 0, p_request_id, p_items)
    returning id into v_sale_id;

    for v_line in select value from jsonb_array_elements(p_items)
    loop
      v_product_id := (v_line ->> 'product_id')::uuid;
      v_quantity := (v_line ->> 'quantity')::integer;
      v_sale_price := (v_line ->> 'sale_unit_price')::numeric;
      if v_quantity is null or v_quantity <= 0 or v_sale_price is null or v_sale_price < 0
        or not public.has_valid_money_precision(v_sale_price) then
        raise exception 'Invalid sale quantity or price';
      end if;

      select ep.* into v_product
      from public.event_products ep
      where ep.id = v_product_id and ep.group_id = p_group_id
        and ep.event_id = p_event_id and ep.removed_at is null;
      if not found or v_sale_price > v_product.unit_price then
        raise exception 'The sale price exceeds the product price';
      end if;

      v_subtotal := v_quantity * v_sale_price;
      if not public.has_valid_money_precision(v_subtotal) then
        raise exception 'The sale subtotal exceeds the supported precision';
      end if;
      insert into public.event_sale_items (
        group_id, event_id, sale_id, event_product_id, product_name,
        quantity, list_unit_price, sale_unit_price, subtotal
      ) values (
        p_group_id, p_event_id, v_sale_id, v_product.id, v_product.name,
        v_quantity, v_product.unit_price, v_sale_price, v_subtotal
      );
      v_total := v_total + v_subtotal;
    end loop;

    if not public.has_valid_money_precision(v_total) then
      raise exception 'The sale total exceeds the supported precision';
    end if;
    update public.event_sales set total = v_total where id = v_sale_id;

    update public.event_products ep
    set available_quantity = ep.available_quantity - sold.quantity,
        updated_at = now()
    from (
      select (value ->> 'product_id')::uuid as product_id,
        sum((value ->> 'quantity')::integer)::integer as quantity
      from jsonb_array_elements(p_items)
      group by (value ->> 'product_id')::uuid
    ) sold
    where ep.id = sold.product_id and ep.group_id = p_group_id
      and ep.event_id = p_event_id;

    return v_sale_id;
  end;
  $$;

  revoke all on function public.pixelsart_register_event_sale(uuid, uuid, uuid, jsonb) from public;
  grant execute on function public.pixelsart_register_event_sale(uuid, uuid, uuid, jsonb) to authenticated;

  create or replace function public.pixelsart_replace_event_stock(
    p_group_id uuid,
    p_event_id uuid,
    p_products jsonb
  )
  returns void
  language plpgsql
  security definer
  set search_path = ''
  as $$
  declare
    v_event_status text;
    v_product jsonb;
    v_name text;
    v_price numeric;
    v_quantity integer;
  begin
    if not exists (
      select 1 from public.group_members gm
      where gm.group_id = p_group_id and gm.user_id = auth.uid() and gm.role = 'owner'
    ) then
      raise exception 'Only a group owner can replace event stock' using errcode = '42501';
    end if;

    select e.status into v_event_status
    from public.events e
    where e.id = p_event_id and e.group_id = p_group_id
    for update;
    if not found or v_event_status <> 'in_progress' then
      raise exception 'The event is not available for stock changes';
    end if;
    if p_products is null or jsonb_typeof(p_products) is distinct from 'array' then
      raise exception 'Products must be an array';
    end if;

    update public.event_products
    set removed_at = now(), updated_at = now()
    where group_id = p_group_id and event_id = p_event_id and removed_at is null;

    for v_product in select value from jsonb_array_elements(p_products)
    loop
      v_name := btrim(v_product ->> 'name');
      v_price := (v_product ->> 'unit_price')::numeric;
      v_quantity := (v_product ->> 'quantity')::integer;
      if v_name is null or v_name = '' or v_price is null or v_price < 0
        or v_quantity is null or v_quantity < 0
        or not public.has_valid_money_precision(v_price) then
        raise exception 'Invalid product name, price, or quantity';
      end if;
      insert into public.event_products (
        group_id, event_id, name, unit_price, initial_quantity, available_quantity
      ) values (
        p_group_id, p_event_id, v_name, v_price, v_quantity, v_quantity
      );
    end loop;
  end;
  $$;

  revoke all on function public.pixelsart_replace_event_stock(uuid, uuid, jsonb) from public;
  grant execute on function public.pixelsart_replace_event_stock(uuid, uuid, jsonb) to authenticated;

  create or replace function public.pixelsart_import_legacy_event_snapshot(
    p_group_id uuid,
    p_snapshot jsonb
  )
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
  as $$
  declare
    v_legacy_id text;
    v_existing_id uuid;
    v_existing_date date;
    v_event_id uuid;
    v_completed boolean;
    v_event_date date;
    v_completed_at timestamptz;
    v_product jsonb;
    v_sale jsonb;
    v_line jsonb;
    v_sale_id uuid;
    v_product_id uuid;
    v_quantity integer;
    v_price numeric;
    v_subtotal numeric;
    v_total numeric;
  begin
    if not exists (
      select 1 from public.group_members gm
      where gm.group_id = p_group_id and gm.user_id = auth.uid() and gm.role = 'owner'
    ) then
      raise exception 'Only a group owner can import legacy events' using errcode = '42501';
    end if;
    if p_snapshot is null or jsonb_typeof(p_snapshot) is distinct from 'object'
      or jsonb_typeof(p_snapshot -> 'produtos') is distinct from 'array'
      or jsonb_typeof(p_snapshot -> 'vendas') is distinct from 'array' then
      raise exception 'Invalid legacy event snapshot';
    end if;

    v_legacy_id := p_snapshot ->> 'id';
    if v_legacy_id is null or btrim(v_legacy_id) = '' then
      raise exception 'Legacy event id is required';
    end if;
    select e.id into v_existing_id
    from public.events e where e.group_id = p_group_id and e.legacy_id = v_legacy_id;
    if found then return v_existing_id; end if;

    v_completed := (p_snapshot ->> 'concluido')::boolean;
    if (p_snapshot ->> 'concluido') is distinct from 'true'
      and (p_snapshot ->> 'concluido') is distinct from 'false' then
      raise exception 'Legacy event completion state is invalid';
    end if;
    v_event_date := nullif(p_snapshot ->> 'data', '')::date;
    v_completed_at := nullif(p_snapshot ->> 'concluidoEm', '')::timestamptz;
    if v_completed and (v_event_date is null or v_completed_at is null) then
      raise exception 'Completed legacy events need a date and completion time';
    end if;
    if not v_completed then
      select e.id, e.event_date
        into v_existing_id, v_existing_date
      from public.events e
      where e.group_id = p_group_id and e.status = 'in_progress'
      for update;

      if v_existing_id is not null then
        if v_existing_date is not null
          or exists (
            select 1 from public.event_products ep
            where ep.group_id = p_group_id and ep.event_id = v_existing_id
          )
          or exists (
            select 1 from public.event_sales s
            where s.group_id = p_group_id and s.event_id = v_existing_id
          ) then
          raise exception 'A remote in-progress event already contains data; the local event was not imported';
        end if;

        delete from public.events e
        where e.group_id = p_group_id and e.id = v_existing_id;
      end if;
    end if;

    insert into public.events (group_id, event_date, status, completed_at, legacy_id)
    values (
      p_group_id, v_event_date,
      case when v_completed then 'completed' else 'in_progress' end,
      case when v_completed then v_completed_at else null end,
      v_legacy_id
    )
    returning id into v_event_id;

    for v_product in select value from jsonb_array_elements(p_snapshot -> 'produtos')
    loop
      if (v_product ->> 'precoUnitario') is null
        or not public.has_valid_money_precision((v_product ->> 'precoUnitario')::numeric) then
        raise exception 'Local product price exceeds the supported precision';
      end if;
      insert into public.event_products (
        group_id, event_id, name, unit_price, initial_quantity,
        available_quantity, legacy_id
      ) values (
        p_group_id, v_event_id, v_product ->> 'nome',
        (v_product ->> 'precoUnitario')::numeric,
        (v_product ->> 'quantidadeInicial')::integer,
        (v_product ->> 'quantidadeDisponivel')::integer,
        v_product ->> 'id'
      );
    end loop;

    for v_sale in select value from jsonb_array_elements(p_snapshot -> 'vendas')
    loop
      if jsonb_typeof(v_sale -> 'itens') is distinct from 'array'
        or jsonb_array_length(v_sale -> 'itens') = 0 then
        raise exception 'A legacy sale must contain at least one item';
      end if;
      insert into public.event_sales (group_id, event_id, sold_at, total)
      values (p_group_id, v_event_id, (v_sale ->> 'dataHora')::timestamptz, 0)
      returning id into v_sale_id;
      v_total := 0;

      for v_line in select value from jsonb_array_elements(v_sale -> 'itens')
      loop
        v_quantity := (v_line ->> 'quantidade')::integer;
        v_price := (v_line ->> 'precoUnitario')::numeric;
        if v_quantity is null or v_quantity <= 0 or v_price is null
          or v_price < 0 or not public.has_valid_money_precision(v_price) then
          raise exception 'Legacy sale item has an invalid quantity or price';
        end if;
        v_subtotal := round(v_quantity * v_price, 8);
        select ep.id into v_product_id
        from public.event_products ep
        where ep.group_id = p_group_id and ep.event_id = v_event_id
          and ep.legacy_id = v_line ->> 'produtoId';

        insert into public.event_sale_items (
          group_id, event_id, sale_id, event_product_id, product_name,
          quantity, list_unit_price, sale_unit_price, subtotal
        ) values (
          p_group_id, v_event_id, v_sale_id, v_product_id,
          v_line ->> 'nomeProduto', v_quantity, v_price, v_price, v_subtotal
        );
        v_total := round(v_total + v_subtotal, 8);
      end loop;

      if (v_sale ->> 'total') is null
        or v_total <> round((v_sale ->> 'total')::numeric, 8) then
        raise exception 'Legacy sale total does not match its lines';
      end if;
      update public.event_sales set total = v_total where id = v_sale_id;
    end loop;

    return v_event_id;
  end;
  $$;

  revoke all on function public.pixelsart_import_legacy_event_snapshot(uuid, jsonb) from public;
  grant execute on function public.pixelsart_import_legacy_event_snapshot(uuid, jsonb) to authenticated;
