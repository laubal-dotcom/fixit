-- ============================================================
-- FixIt demo seed — run AFTER migration 0001_init.sql
-- Demo accounts (passwords):
--   admin@fixit.demo      / Admin123!
--   reporter@fixit.demo   / Reporter123!
--   technician@fixit.demo / Tech123!
-- ============================================================

-- helper to create a confirmed auth user
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('a0000000-0000-0000-0000-000000000001'::uuid, 'admin@fixit.demo',      'Admin',      'Administrator',  'admin'),
      ('a0000000-0000-0000-0000-000000000002'::uuid, 'reporter@fixit.demo',   'Budi',       'Pelapor',       'reporter'),
      ('a0000000-0000-0000-0000-000000000003'::uuid, 'technician@fixit.demo', 'Andi',       'Teknisi',       'technician')
    ) as t(id, email, first_name, role_name, role)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, last_sign_in_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      u.id, 'authenticated', 'authenticated', u.email,
      crypt(case u.role
        when 'admin' then 'Admin123!'
        when 'reporter' then 'Reporter123!'
        else 'Tech123!' end, gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('full_name', u.first_name || ' ' || u.role_name, 'role', u.role),
      now(), now(), '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider,
      last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), u.id, u.id::text,
      jsonb_build_object('sub', u.id::text, 'email', u.email),
      'email', now(), now(), now()
    )
    on conflict do nothing;
  end loop;
end $$;

-- profiles are created by the on_auth_user_created trigger; ensure role is set
update public.profiles set role = 'admin'      where id = 'a0000000-0000-0000-0000-000000000001';
update public.profiles set role = 'reporter'   where id = 'a0000000-0000-0000-0000-000000000002';
update public.profiles set role = 'technician' where id = 'a0000000-0000-0000-0000-000000000003';

-- categories
insert into public.categories (name, description, icon) values
  ('Elektrikal',  'Kerusakan instalasi dan perangkat listrik', '⚡'),
  ('Plumbing',   'Kebocoran, pipa, dan sanitasi',             '🚿'),
  ('Struktur',   'Badan bangunan, dinding, atap',              '🏢'),
  ('Furniture',  'Meja, kursi, lemari, dan perlengkapan',     '🪑'),
  ('AC & HVAC',  'Pendingin ruangan dan ventilasi',           '❄️'),
  ('Keamanan',   'Kunci, CCTV, dan sistem keamanan',          '🔒'),
  ('Lainnya',    'Kategori kerusakan lainnya',                '🛠️')
on conflict (name) do nothing;

-- facilities (qr_payload filled by app; placeholder base URL updated on deploy)
insert into public.facilities (code, name, category_id, location, description) values
  ('FAC-001', 'Gedung A - Lantai 1',   (select id from public.categories where name='Elektrikal'), 'Jl. Sudirman No.1, Lantai 1', 'Area lobi dan ruang tunggu utama'),
  ('FAC-002', 'Gedung A - Lantai 2',   (select id from public.categories where name='Plumbing'),  'Jl. Sudirman No.1, Lantai 2', 'Ruang kerja dan pantry'),
  ('FAC-003', 'Gedung B - Server Room',(select id from public.categories where name='AC & HVAC'),  'Jl. Sudirman No.1, Gedung B',  'Ruangan server dan infrastruktur IT'),
  ('FAC-004', 'Aula Utama',            (select id from public.categories where name='Furniture'), 'Jl. Sudirman No.1',            'Aula pertemuan kapasitas 200 orang'),
  ('FAC-005', 'Area Parkir',           (select id from public.categories where name='Keamanan'),  'Jl. Sudirman No.1',            'Area parkir kendaraan operasional')
on conflict (code) do nothing;

-- QR payload: deep link that opens the report form pre-filled with the facility.
-- The app also stores an absolute URL at runtime; this path works with any domain.
update public.facilities
set qr_payload = '/report/new?facility=' || id::text
where qr_payload is null;
