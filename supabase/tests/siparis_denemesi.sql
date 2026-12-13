-- Sipariş kuralları denemesi. Supabase SQL Editor'a yapıştırıp çalıştırın.
-- Sondaki hata bilerek verilir: hiçbir kayıt kalmaz, sonuç hata mesajında yazar.
-- Beklenen: kapali=KC_KAPALI; siparis=3150.00/100.00; bedava=0.00; foto=bej/sari; ic not gizli; fiyat=KC_FIYAT; secenek=KC_SECENEK:900000001;
--           onaysiz=KC_FORM; stok=KC_URUN:900000002; anon okuyamaz; uye okur=0; admin okur=2; admin durum degistirir=1; admin tutar degistiremez;
--           odenmis iptal=false; iptal=true/iptal; ikinci iptal=false;
--           ad=Marka Renkli; stok 10: siparisler=5, fazla=KC_STOK:900000001, iptal=8, geri=5, anon stok degistiremez
do $$
declare
  r text := ''; stocks text := ''; n int; t uuid; t2 uuid; o jsonb;
  base jsonb := '{"accepted":"true","name":"Ayşe Deneme","phone":"0532 000 00 00","email":"a@ornek.test","city":"İzmir","district":"Bornova","address":"Deneme mahallesi 1. sokak no 2"}';
begin
  insert into public.categories (id, name, slug) values (900000001, 'Deneme', 'siparis-deneme');
  insert into public.products (id, category_id, brand, name, slug, price, options, stock, images, image_options)
  values (900000001, 900000001, 'Marka', 'Renkli', 'siparis-renkli', 1525, '{Sarı,Bej}', 10, '{sari,detay,bej}', '{"sari":"Sarı","bej":"Bej"}'), (900000002, 900000001, null, 'Tukendi', 'siparis-tukendi', 10, '{}', 0, '{}', '{}');
  insert into public.settings (key, value) values ('shop_open', '0'), ('company_title', 'X'), ('iban', 'TR1'), ('shipping_fee', '100'), ('shipping_free_over', '4000')
  on conflict (key) do update set value = excluded.value;

  set local role anon;
  begin
    perform public.place_order(base || '{"total":"3150","items":[{"id":900000001,"qty":2,"option":"Sarı"}]}');
    r := r || 'kapali=ALDI';
  exception when raise_exception then r := r || 'kapali=' || sqlerrm;
  end;
  reset role;
  update public.settings set value = '1' where key = 'shop_open';

  set local role anon;
  t := public.place_order(base || '{"total":"3150","items":[{"id":900000001,"qty":2,"option":"Sarı"}]}');
  o := public.get_order(t);
  r := r || '; siparis=' || (o ->> 'total') || '/' || (o ->> 'shipping');
  t2 := public.place_order(base || '{"total":"4575","items":[{"id":900000001,"qty":3,"option":"Bej"}]}');
  r := r || '; bedava=' || (public.get_order(t2) ->> 'shipping');
  r := r || '; foto=' || (public.get_order(t2) #>> '{items,0,image}') || '/' || (o #>> '{items,0,image}');
  r := r || case when o ? 'admin_note' then '; ic not ACIK' else '; ic not gizli' end;
  begin
    perform public.place_order(base || '{"total":"1","items":[{"id":900000001,"qty":2,"option":"Sarı"}]}');
    r := r || '; fiyat=ALDI';
  exception when raise_exception then r := r || '; fiyat=' || sqlerrm;
  end;
  begin
    perform public.place_order(base || '{"total":"1625","items":[{"id":900000001,"qty":1}]}');
    r := r || '; secenek=ALDI';
  exception when raise_exception then r := r || '; secenek=' || sqlerrm;
  end;
  begin
    perform public.place_order((base - 'accepted') || '{"total":"1625","items":[{"id":900000001,"qty":1,"option":"Bej"}]}');
    r := r || '; onaysiz=ALDI';
  exception when raise_exception then r := r || '; onaysiz=' || sqlerrm;
  end;
  begin
    perform public.place_order(base || '{"total":"110","items":[{"id":900000002,"qty":1}]}');
    r := r || '; stok=ALDI';
  exception when raise_exception then r := r || '; stok=' || sqlerrm;
  end;
  select stock into n from public.products where id = 900000001;
  stocks := 'siparisler=' || n;
  begin
    -- İki renk ayrı ayrı yeter, birlikte yetmez.
    perform public.place_order(base || '{"total":"9150","items":[{"id":900000001,"qty":3,"option":"Sarı"},{"id":900000001,"qty":3,"option":"Bej"}]}');
    stocks := stocks || ', fazla=ALDI';
  exception when raise_exception then stocks := stocks || ', fazla=' || sqlerrm;
  end;
  begin
    select count(*) into n from public.orders;
    r := r || '; anon OKUDU';
  exception when insufficient_privilege then r := r || '; anon okuyamaz';
  end;
  reset role;

  perform set_config('request.jwt.claims', '{"role":"authenticated","user_metadata":{"role":"admin"}}', true);
  set local role authenticated;
  select count(*) into n from public.orders where token in (t, t2);
  r := r || '; uye okur=' || n;
  reset role;

  perform set_config('request.jwt.claims', '{"role":"authenticated","app_metadata":{"role":"admin"}}', true);
  set local role authenticated;
  select count(*) into n from public.orders where token in (t, t2);
  r := r || '; admin okur=' || n;
  update public.orders set status = 'odendi' where token = t;
  get diagnostics n = row_count;
  r := r || '; admin durum degistirir=' || n;
  begin
    update public.orders set total = 1 where token = t;
    r := r || '; admin TUTAR DEGISTIRDI';
  exception when insufficient_privilege then r := r || '; admin tutar degistiremez';
  end;
  reset role;

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  r := r || '; odenmis iptal=' || public.cancel_order(t) || '; iptal=' || public.cancel_order(t2);
  r := r || '/' || (public.get_order(t2) ->> 'status') || '; ikinci iptal=' || public.cancel_order(t2);
  reset role;

  r := r || '; ad=' || (o #>> '{items,0,name}') || '; stok 10: ' || stocks;
  select stock into n from public.products where id = 900000001;
  r := r || ', iptal=' || n;
  update public.orders set status = 'yeni' where token = t2;
  select stock into n from public.products where id = 900000001;
  r := r || ', geri=' || n;
  set local role anon;
  begin
    update public.products set stock = 99 where id = 900000001;
    get diagnostics n = row_count;
    r := r || ', anon stok degistirir=' || n;
  exception when insufficient_privilege then r := r || ', anon stok degistiremez';
  end;
  reset role;

  raise exception 'SONUC (hepsi geri alindi): %', r;
end $$;
