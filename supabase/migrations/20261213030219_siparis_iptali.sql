-- Müşteri, ödemesi mağazaya ulaşmamış siparişini kendi sipariş sayfasından iptal edebilir.
-- Ödeme alındıktan sonra para iadesi gerektiği için iptal mağazayla konuşularak yapılır.

-- Yalnızca müşteri iptal edince dolar; panel kimin iptal ettiğini buradan bilir.
alter table public.orders add column customer_cancelled_at timestamptz;

-- Sipariş sayfasının tahmin edilemez anahtarını bilen kişi iptal edebilir (üye olmadan verilenler için de).
create function private.cancel_order(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders set status = 'iptal', customer_cancelled_at = now() where token = p_token and status = 'yeni';
  return found;
end
$$;

revoke all on function private.cancel_order(uuid) from public;
grant execute on function private.cancel_order(uuid) to anon, authenticated;

create function public.cancel_order(p_token uuid)
returns boolean
language sql
security invoker
set search_path = ''
as $$ select private.cancel_order(p_token) $$;

revoke all on function public.cancel_order(uuid) from public;
grant execute on function public.cancel_order(uuid) to anon, authenticated;
