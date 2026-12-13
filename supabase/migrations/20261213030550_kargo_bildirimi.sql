-- Kargo takibi: takip linkleri uzun olabilir; müşteriye kargo e-postası gittiyse ne zaman gittiği tutulur.
alter table public.orders drop constraint orders_tracking_check;
alter table public.orders add constraint orders_tracking_check check (char_length(tracking) <= 500);
alter table public.orders add column shipped_mail_at timestamptz;
grant update (shipped_mail_at) on public.orders to authenticated; -- Satırı yine yalnızca yönetici güncelleyebilir (RLS).
