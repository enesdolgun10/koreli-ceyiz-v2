-- Fiyatın en son ne zaman belirlendiği ya da doğrulandığı. Panel eskiyen fiyatı bununla hatırlatır.
-- Boşsa fiyat eski siteden taşınmıştır, ne zaman belirlendiği bilinmez (ürün numarası 1000'den küçük olanlar).
alter table public.products add column price_checked_at timestamptz;
update public.products set price_checked_at = created_at where id >= 1000;
alter table public.products alter column price_checked_at set default now();

create function private.touch_price()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.price_checked_at = now();
  return new;
end
$$;
revoke all on function private.touch_price() from public;

create trigger products_touch_price before update on public.products
  for each row when (new.price is distinct from old.price)
  execute function private.touch_price();
