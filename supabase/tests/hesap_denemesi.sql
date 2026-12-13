-- Müşteri hesabı kuralları denemesi. Supabase SQL Editor'a yapıştırıp çalıştırın.
-- Sondaki hata bilerek verilir: hiçbir kayıt kalmaz, sonuç hata mesajında yazar.
-- Beklenen: a=2 (biri eski misafir siparisi); b=0; onaysiz e-posta=0; hesap bagi gizli; a tabloyu okur=0; a adres=1; b a'nin adresini okur=0, degistirir=0;
--           b baskasi adina ekleyemez; anon siparis listesi alamaz; a silindi=true; siparis kaldi=2, bagli=0; admin silinemez=false; a urun degistirir=0; a ayar yazamaz
do $$
declare
  r text := ''; n int; t uuid;
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); y uuid := gen_random_uuid();
  base jsonb := '{"accepted":"true","name":"Ayşe Deneme","phone":"0532 000 00 01","city":"İzmir","district":"Bornova","address":"Deneme mahallesi 1. sokak no 2","total":"110","items":[{"id":900000001,"qty":1}]}';
begin
  insert into auth.users (id, email, email_confirmed_at, raw_app_meta_data, aud, role) values
    (a, 'a@hesap.test', now(), '{}', 'authenticated', 'authenticated'), (b, 'b@hesap.test', now(), '{}', 'authenticated', 'authenticated'),
    (c, 'c@hesap.test', null, '{}', 'authenticated', 'authenticated'), (y, 'y@hesap.test', now(), '{"role":"admin"}', 'authenticated', 'authenticated');
  insert into public.categories (id, name, slug) values (900000001, 'Deneme', 'hesap-deneme');
  insert into public.products (id, category_id, name, slug, price) values (900000001, 900000001, 'Deneme', 'hesap-urun', 10);
  insert into public.settings (key, value) values ('shop_open', '1'), ('company_title', 'X'), ('iban', 'TR1'), ('shipping_fee', '100'), ('shipping_free_over', '')
  on conflict (key) do update set value = excluded.value;

  set local role anon;
  t := public.place_order(base || '{"email":"A@hesap.test"}');
  perform public.place_order(base || '{"email":"c@hesap.test"}');
  begin
    perform public.my_orders();
    r := 'anon LISTE ALDI';
  exception when insufficient_privilege then r := 'anon siparis listesi alamaz';
  end;
  reset role;

  perform set_config('request.jwt.claims', jsonb_build_object('role', 'authenticated', 'sub', a)::text, true);
  set local role authenticated;
  -- Formdaki e-posta başka olsa da sipariş hesaba bağlanır; gönderilen user_id dikkate alınmaz.
  t := public.place_order(base || jsonb_build_object('email', 'baska@hesap.test', 'user_id', b));
  r := r || '; a=' || jsonb_array_length(public.my_orders());
  r := r || case when public.get_order(t) ? 'user_id' then '; hesap bagi ACIK' else '; hesap bagi gizli' end;
  select count(*) into n from public.orders;
  r := r || '; a tabloyu okur=' || n;
  insert into public.customers (name, phone, city, district, address) values ('Ayşe Deneme', '905320000001', 'İzmir', 'Bornova', 'Deneme mahallesi 1');
  select count(*) into n from public.customers;
  r := r || '; a adres=' || n;
  update public.products set price = 1 where id = 900000001;
  get diagnostics n = row_count;
  r := r || '; a urun degistirir=' || n;
  begin
    insert into public.settings (key, value) values ('deneme', '1');
    r := r || '; a AYAR YAZDI';
  exception when insufficient_privilege then r := r || '; a ayar yazamaz';
  end;
  reset role;

  perform set_config('request.jwt.claims', jsonb_build_object('role', 'authenticated', 'sub', b)::text, true);
  set local role authenticated;
  r := r || '; b=' || jsonb_array_length(public.my_orders());
  select count(*) into n from public.customers;
  r := r || '; b adres okur=' || n;
  update public.customers set name = 'Ele geçti' where user_id = a;
  get diagnostics n = row_count;
  r := r || '; b adres degistirir=' || n;
  begin
    insert into public.customers (user_id, name, phone, city, district, address) values (c, 'Ayşe Deneme', '905320000001', 'İzmir', 'Bornova', 'Deneme mahallesi 1');
    r := r || '; b BASKASINA EKLEDI';
  exception when insufficient_privilege then r := r || '; b baskasi adina ekleyemez';
  end;
  reset role;

  perform set_config('request.jwt.claims', jsonb_build_object('role', 'authenticated', 'sub', c)::text, true);
  set local role authenticated;
  r := r || '; onaysiz e-posta=' || jsonb_array_length(public.my_orders());
  reset role;

  perform set_config('request.jwt.claims', jsonb_build_object('role', 'authenticated', 'sub', a)::text, true);
  set local role authenticated;
  r := r || '; a silindi=' || public.delete_my_account();
  reset role;
  select count(*) into n from public.orders where email in ('A@hesap.test', 'baska@hesap.test');
  r := r || '; siparis kaldi=' || n;
  select count(*) into n from public.orders where user_id is not null;
  r := r || ', bagli=' || n;
  select count(*) into n from public.customers where user_id = a;
  r := r || '; adres kaldi=' || n;

  perform set_config('request.jwt.claims', jsonb_build_object('role', 'authenticated', 'sub', y)::text, true);
  set local role authenticated;
  r := r || '; admin silindi=' || public.delete_my_account();
  reset role;

  raise exception 'SONUC (hepsi geri alindi): %', r;
end $$;
