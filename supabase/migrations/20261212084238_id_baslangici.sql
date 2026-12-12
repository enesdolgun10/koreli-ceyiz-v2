-- Taşınan kayıtlar eski numaralarını korur (en büyüğü 110). Yeni kayıtlar 1000'den başlar, çakışmaz.
alter table public.categories alter column id restart with 1000;
alter table public.products alter column id restart with 1000;
