-- Müşteri hesabı: kayıtlı teslimat bilgisi, hesaba bağlı siparişler, hesabı silme.
-- Yönetim yetkisi yine yalnızca app_metadata.role = 'admin' ile gelir; üye olan kişi bunu değiştiremez.

create table public.customers (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 100),
  phone text not null check (phone ~ '^\d{10,15}$'),
  city text not null check (char_length(city) between 2 and 40),
  district text not null check (char_length(district) between 2 and 60),
  address text not null check (char_length(address) between 10 and 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger customers_touch before update on public.customers
  for each row execute function private.touch_updated_at();

alter table public.customers enable row level security;
revoke all on public.customers from anon, authenticated;
grant select, insert, update on public.customers to authenticated;

create policy "Uye kendi bilgisini okur" on public.customers
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Uye kendi bilgisini ekler" on public.customers
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Uye kendi bilgisini gunceller" on public.customers
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Hesap silinince sipariş kaydı kalır (yasal saklama süresi), yalnızca bağı kopar.
alter table public.orders add column user_id uuid references auth.users (id) on delete set null;
create index orders_user_id_idx on public.orders (user_id) where user_id is not null;
create index orders_email_idx on public.orders (lower(email));

-- Siparişi girişli kişiye bağlar. Kimlik tarayıcıdan gelen veriden değil oturumdan okunur.
create function private.set_order_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.user_id := (select u.id from auth.users u where u.id = (select auth.uid()));
  return new;
end
$$;
revoke all on function private.set_order_user() from public;

create trigger orders_set_user before insert on public.orders
  for each row execute function private.set_order_user();

-- Üyenin siparişleri: girişliyken verdikleri ve onaylı e-postasıyla üye olmadan verdikleri.
-- orders tablosu üyeye kapalıdır; mağazanın iç notu bu yüzden hiç görünmez.
create function private.my_orders()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', o.id, 'token', o.token, 'status', o.status, 'total', o.total, 'items', o.items, 'created_at', o.created_at)
      order by o.id desc
    ),
    '[]'
  )
  from auth.users u
  join public.orders o
    on o.user_id = u.id or (o.user_id is null and u.email_confirmed_at is not null and lower(o.email) = lower(u.email))
  where u.id = (select auth.uid())
$$;

-- Yönetici hesabı buradan silinemez.
create function private.delete_my_account()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users u where u.id = (select auth.uid()) and coalesce(u.raw_app_meta_data ->> 'role', '') <> 'admin';
  return found;
end
$$;

revoke all on function private.my_orders(), private.delete_my_account() from public;
grant execute on function private.my_orders(), private.delete_my_account() to authenticated;

create function public.my_orders()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$ select private.my_orders() $$;

create function public.delete_my_account()
returns boolean
language sql
security invoker
set search_path = ''
as $$ select private.delete_my_account() $$;

revoke all on function public.my_orders(), public.delete_my_account() from public, anon;
grant execute on function public.my_orders(), public.delete_my_account() to authenticated;

-- get_order her sütunu döndürüyordu; hesap bağı sipariş adresinden görünmesin.
create or replace function private.get_order(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(o) - 'admin_note' - 'updated_at' - 'user_id' from public.orders o where o.token = p_token
$$;
