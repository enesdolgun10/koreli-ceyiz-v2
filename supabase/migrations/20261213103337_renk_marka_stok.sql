-- Fotoğrafın rengi: {"urun/abc.webp": "Sarı"}. Burada olmayan fotoğraf bütün renklerde ortaktır.
alter table public.products
  add column image_options jsonb not null default '{}' check (jsonb_typeof(image_options) = 'object');

-- Marka kategoriden ayrıdır, boş olabilir. Panelde seçilen liste ürünlerden çıkarılır.
alter table public.products
  add column brand text check (char_length(btrim(brand)) between 1 and 60);

-- Stok adedi. Boşsa adet hiç girilmemiştir ve sayılmaz (bu değişiklikten önceki ürünler).
alter table public.products add column stock integer check (stock between 0 and 100000);
update public.products set stock = 0 where not in_stock;
alter table public.products drop column in_stock;
alter table public.products add column in_stock boolean not null generated always as (stock is null or stock > 0) stored;

-- Öncekinden farkları: ad markayla yazılır, seçilen rengin fotoğrafı durur, sipariş edilen adet stoktan düşer.
create or replace function private.place_order(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s jsonb;
  line jsonb;
  item record;
  qty integer;
  choice text;
  lines jsonb := '[]';
  subtotal numeric := 0;
  shipping numeric;
  result uuid;
  digits text := regexp_replace(coalesce(p ->> 'phone', ''), '\D', '', 'g');
  short integer;
begin
  select jsonb_object_agg(key, value) into s from public.settings;
  if coalesce(s ->> 'shop_open', '') <> '1'
    or coalesce(s ->> 'company_title', '') = ''
    or coalesce(s ->> 'iban', '') = ''
    or coalesce(s ->> 'shipping_fee', '') = '' then
    raise exception 'KC_KAPALI';
  end if;

  if (p ->> 'accepted') is distinct from 'true'
    or char_length(btrim(coalesce(p ->> 'name', ''))) not between 3 and 100
    or char_length(digits) not between 10 and 15
    or coalesce(p ->> 'email', '') !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or char_length(p ->> 'email') > 100
    or char_length(btrim(coalesce(p ->> 'city', ''))) not between 2 and 40
    or char_length(btrim(coalesce(p ->> 'district', ''))) not between 2 and 60
    or char_length(btrim(coalesce(p ->> 'address', ''))) not between 10 and 300
    or char_length(coalesce(p ->> 'note', '')) > 500
    or jsonb_typeof(p -> 'items') is distinct from 'array'
    or jsonb_array_length(p -> 'items') not between 1 and 50 then
    raise exception 'KC_FORM';
  end if;

  -- Robotlar tabloyu doldurmasın.
  if (select count(*) from public.orders o where o.phone = digits and o.created_at > now() - interval '1 hour') >= 5
    or (select count(*) from public.orders o where o.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'KC_YOGUN';
  end if;

  -- Aynı anda gelen siparişler son ürünü iki kez satmasın. Hep aynı sırayla kilitlenir ki birbirlerini beklemesinler.
  perform 1 from public.products pr
  where pr.id::text in (select value ->> 'id' from jsonb_array_elements(p -> 'items'))
  order by pr.id for update;

  for line in select value from jsonb_array_elements(p -> 'items') loop
    if coalesce(line ->> 'id', '') !~ '^\d{1,9}$' or coalesce(line ->> 'qty', '') !~ '^\d{1,2}$' then
      raise exception 'KC_FORM';
    end if;
    qty := (line ->> 'qty')::integer;
    choice := coalesce(line ->> 'option', '');
    if qty not between 1 and 20 then
      raise exception 'KC_FORM';
    end if;
    select pr.id, concat_ws(' ', pr.brand, pr.name) as name, pr.slug, pr.price, pr.options, pr.stock is not null as counted,
      -- Seçilen rengin ilk fotoğrafı, yoksa kapak.
      coalesce((select i.path from unnest(pr.images) with ordinality i(path, nr) where choice <> '' and pr.image_options ->> i.path = choice order by i.nr limit 1), pr.images[1]) as image
    into item
    from public.products pr
    join public.categories c on c.id = pr.category_id
    where pr.id = (line ->> 'id')::integer and pr.is_active and pr.in_stock and c.is_active;
    if not found then
      raise exception 'KC_URUN:%', line ->> 'id';
    end if;
    if (cardinality(item.options) > 0 and choice <> all (item.options)) or (cardinality(item.options) = 0 and choice <> '') then
      raise exception 'KC_SECENEK:%', line ->> 'id';
    end if;
    lines := lines || (jsonb_build_object('id', item.id, 'name', item.name, 'slug', item.slug, 'image', item.image, 'option', choice, 'price', item.price, 'qty', qty)
      -- Stoktan düşüldü demek: iptalde geri eklenir.
      || case when item.counted then '{"counted": true}'::jsonb else '{}'::jsonb end);
    subtotal := subtotal + item.price * qty;
  end loop;

  shipping := (s ->> 'shipping_fee')::numeric;
  if coalesce(s ->> 'shipping_free_over', '') <> '' and subtotal >= (s ->> 'shipping_free_over')::numeric then
    shipping := 0;
  end if;

  -- Müşteri hangi toplamı gördüyse onu onaylar. Fiyat bu arada değiştiyse sipariş alınmaz.
  if coalesce(p ->> 'total', '') !~ '^\d{1,8}(\.\d{1,2})?$' or (p ->> 'total')::numeric <> subtotal + shipping then
    raise exception 'KC_FIYAT';
  end if;

  -- Aynı ürünün farklı renkleri tek stoktan düşer.
  select pr.id into short
  from public.products pr
  join (select (l ->> 'id')::integer as id, sum((l ->> 'qty')::integer) as qty from jsonb_array_elements(lines) l group by 1) t on t.id = pr.id
  where pr.stock < t.qty
  limit 1;
  if found then
    raise exception 'KC_STOK:%', short;
  end if;
  update public.products pr
  set stock = pr.stock - t.qty
  from (select (l ->> 'id')::integer as id, sum((l ->> 'qty')::integer) as qty from jsonb_array_elements(lines) l group by 1) t
  where pr.id = t.id and pr.stock is not null;

  insert into public.orders (customer_name, phone, email, city, district, address, note, items, subtotal, shipping, total, seller)
  values (
    btrim(p ->> 'name'), digits, btrim(p ->> 'email'), btrim(p ->> 'city'), btrim(p ->> 'district'), btrim(p ->> 'address'),
    nullif(btrim(coalesce(p ->> 'note', '')), ''), lines, subtotal, shipping, subtotal + shipping,
    s - 'shop_open' - 'working_hours_weekdays' - 'working_hours_sunday'
  )
  returning token into result;
  return result;
end
$$;

-- İptal edilen siparişin adetleri stoğa döner, iptalden vazgeçilirse yeniden düşer.
create function private.return_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  direction integer := case when new.status = 'iptal' then 1 else -1 end;
begin
  update public.products pr
  set stock = least(greatest(pr.stock + direction * t.qty, 0), 100000)
  from (select (l ->> 'id')::integer as id, sum((l ->> 'qty')::integer) as qty from jsonb_array_elements(new.items) l where l ? 'counted' group by 1) t
  where pr.id = t.id and pr.stock is not null;
  return null;
end
$$;
revoke all on function private.return_stock() from public;

create trigger orders_return_stock after update of status on public.orders
  for each row when ((old.status = 'iptal') is distinct from (new.status = 'iptal'))
  execute function private.return_stock();
