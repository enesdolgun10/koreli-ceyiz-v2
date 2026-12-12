-- RLS denemesi. Supabase SQL Editor'a yapıştırıp çalıştırın.
-- Sondaki hata bilerek verilir: hiçbir kayıt kalmaz, sonuç hata mesajında yazar.
-- Beklenen: anon okur=1; anon ekleyemez; anon guncelleyemez; uye okur=1; uye ekleyemez;
--           uye gunceller=0; uye yukleyemez; admin okur=2; admin gunceller=2; admin yukler
-- Sayılar katalogdan bağımsızdır: sadece denemenin kendi kayıtları (id < 0) sayılır.
do $$
declare r text := ''; n int;
begin
  insert into public.categories (id, name, slug) values (-1, 'Deneme', 'rls-deneme');
  insert into public.products (id, category_id, name, slug, price, is_active)
  values (-1, -1, 'Acik', 'rls-acik', 10, true), (-2, -1, 'Gizli', 'rls-gizli', 10, false);

  set local role anon;
  select count(*) into n from public.products where id < 0;
  r := r || 'anon okur=' || n;
  begin
    insert into public.settings (key, value) values ('rls', 'x');
    r := r || '; anon EKLEDI';
  exception when insufficient_privilege then r := r || '; anon ekleyemez';
  end;
  begin
    update public.products set price = 1 where id < 0;
    r := r || '; anon GUNCELLEDI';
  exception when insufficient_privilege then r := r || '; anon guncelleyemez';
  end;
  reset role;

  -- Admin olmayan üye, kendi değiştirebildiği user_metadata ile admin taklidi yapıyor.
  perform set_config('request.jwt.claims', '{"role":"authenticated","user_metadata":{"role":"admin"}}', true);
  set local role authenticated;
  select count(*) into n from public.products where id < 0;
  r := r || '; uye okur=' || n;
  begin
    insert into public.settings (key, value) values ('rls', 'x');
    r := r || '; uye EKLEDI';
  exception when insufficient_privilege then r := r || '; uye ekleyemez';
  end;
  update public.products set price = 1 where id < 0;
  get diagnostics n = row_count;
  r := r || '; uye gunceller=' || n;
  begin
    insert into storage.objects (bucket_id, name) values ('catalog', 'urun/rls.webp');
    r := r || '; uye YUKLEDI';
  exception when insufficient_privilege then r := r || '; uye yukleyemez';
  end;
  reset role;

  perform set_config('request.jwt.claims', '{"role":"authenticated","app_metadata":{"role":"admin"}}', true);
  set local role authenticated;
  select count(*) into n from public.products where id < 0;
  r := r || '; admin okur=' || n;
  update public.products set price = 20 where id < 0;
  get diagnostics n = row_count;
  r := r || '; admin gunceller=' || n;
  insert into storage.objects (bucket_id, name) values ('catalog', 'urun/rls.webp');
  r := r || '; admin yukler';
  reset role;

  raise exception 'SONUC (hepsi geri alindi): %', r;
end $$;
