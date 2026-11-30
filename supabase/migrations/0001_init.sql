-- ============================================================
-- FixIt — Smart Facility Maintenance Management System
-- Supabase PostgreSQL schema, functions, triggers, RLS
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- ENUMS ----------
create type user_role as enum ('admin', 'reporter', 'technician');
create type report_status as enum (
  'pending', 'verified', 'assigned', 'in_progress',
  'repaired', 'completed', 'rejected'
);
create type priority_level as enum ('low', 'medium', 'high', 'urgent');

-- ---------- TABLES ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role user_role not null default 'reporter',
  phone text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  icon text default '🔧',
  created_at timestamptz not null default now()
);

create table public.facilities (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category_id uuid references public.categories (id) on delete set null,
  location text not null,
  description text,
  qr_payload text,               -- deep link encoded in the printed QR
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  report_number text not null unique,
  facility_id uuid not null references public.facilities (id),
  category_id uuid references public.categories (id),
  reporter_id uuid not null references public.profiles (id),
  assigned_technician_id uuid references public.profiles (id),
  title text not null,
  description text not null,
  priority priority_level not null default 'medium',
  status report_status not null default 'pending',
  before_photos jsonb not null default '[]'::jsonb,   -- [{name,url}]
  rejection_reason text,
  verified_at timestamptz,
  assigned_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_reports_status on public.reports (status);
create index idx_reports_facility on public.reports (facility_id);
create index idx_reports_reporter on public.reports (reporter_id);
create index idx_reports_technician on public.reports (assigned_technician_id);
create index idx_reports_created on public.reports (created_at desc);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  technician_id uuid not null references public.profiles (id),
  assigned_by uuid references public.profiles (id),
  note text,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index idx_assignments_technician on public.assignments (technician_id);

create table public.repair_histories (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  technician_id uuid references public.profiles (id),
  actor_id uuid references public.profiles (id),
  from_status report_status,
  to_status report_status not null,
  action text not null,            -- 'status_change' | 'note' | 'photo'
  note text,
  photos jsonb not null default '[]'::jsonb,  -- after-repair photos
  created_at timestamptz not null default now()
);
create index idx_repair_histories_report on public.repair_histories (report_id);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.reports (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id),
  technician_id uuid references public.profiles (id),
  score smallint not null check (score between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  report_id uuid references public.reports (id) on delete cascade,
  type text not null default 'status_change',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_notifications_user on public.notifications (user_id, is_read);

-- ---------- FUNCTIONS ----------
-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Generate report number: RPT-YYYYMM-XXXX
create or replace function public.next_report_number()
returns trigger
language plpgsql
as $$
begin
  if new.report_number is null or new.report_number = '' then
    new.report_number := 'RPT-' || to_char(now(), 'YYYYMM') || '-' ||
      lpad(nextval('public.report_number_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create sequence if not exists public.report_number_seq;

create trigger trg_report_number
  before insert on public.reports
  for each row execute function public.next_report_number();

-- Keep updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;
create trigger trg_reports_updated before update on public.reports
  for each row execute function public.touch_updated_at();

-- Notify relevant users when a report's status changes
create or replace function public.notify_status_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  msg text;
  tech uuid;
begin
  if new.status is distinct from old.status then
    msg := 'Laporan ' || new.report_number || ' berubah status: ' ||
           old.status || ' → ' || new.status;

    -- notify reporter
    insert into public.notifications (user_id, report_id, message)
    values (new.reporter_id, new.id, msg)
    on conflict do nothing;

    -- notify assigned technician
    if new.assigned_technician_id is not null
       and new.assigned_technician_id <> new.reporter_id then
      insert into public.notifications (user_id, report_id, message)
      values (new.assigned_technician_id, new.id, msg);
    end if;

    -- notify all admins
    insert into public.notifications (user_id, report_id, message)
    select p.id, new.id, msg from public.profiles p where p.role = 'admin';
  end if;
  return new;
end;
$$;

create trigger trg_notify_status
  after update on public.reports
  for each row execute function public.notify_status_change();

-- ---------- STORAGE ----------
insert into storage.buckets (id, name, public)
values ('report-photos', 'report-photos', true)
on conflict (id) do nothing;

-- ---------- GRANTS ----------
-- Ensure API roles can access tables (RLS still restricts rows).
do $$
declare t text;
begin
  foreach t in array array['profiles','categories','facilities','reports','assignments','repair_histories','ratings','notifications']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
grant usage, select on sequence public.report_number_seq to authenticated, anon, service_role;

-- ---------- ROW LEVEL SECURITY ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.facilities enable row level security;
alter table public.reports enable row level security;
alter table public.assignments enable row level security;
alter table public.repair_histories enable row level security;
alter table public.ratings enable row level security;
alter table public.notifications enable row level security;

-- helper: current role
create or replace function public.my_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

-- profiles: everyone reads profiles (names needed for display), users update own, admin manages all
create policy profiles_select on public.profiles for select using (true);
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid() or my_role() = 'admin');
create policy profiles_admin_all on public.profiles for all
  using (my_role() = 'admin') with check (my_role() = 'admin');

-- categories & facilities: readable by all authenticated; writable by admin
create policy categories_read on public.categories for select using (true);
create policy categories_admin on public.categories for all
  using (my_role() = 'admin') with check (my_role() = 'admin');

create policy facilities_read on public.facilities for select using (true);
create policy facilities_admin on public.facilities for all
  using (my_role() = 'admin') with check (my_role() = 'admin');

-- reports
-- reporter: own reports (all actions on own rows except status control is fine—status enforced by app+verify)
create policy reports_select on public.reports for select using (
  reporter_id = auth.uid()
  or assigned_technician_id = auth.uid()
  or my_role() = 'admin'
);
create policy reports_insert on public.reports for insert
  with check (reporter_id = auth.uid() and status = 'pending');
-- admin full control
create policy reports_admin_all on public.reports for all
  using (my_role() = 'admin') with check (my_role() = 'admin');
-- technician may update status/photos on reports assigned to them
create policy reports_tech_update on public.reports for update
  using (assigned_technician_id = auth.uid())
  with check (assigned_technician_id = auth.uid());

-- assignments
create policy assignments_select on public.assignments for select using (
  technician_id = auth.uid()
  or exists (select 1 from public.reports r where r.id = assignments.report_id and r.reporter_id = auth.uid())
  or my_role() = 'admin'
);
create policy assignments_admin on public.assignments for all
  using (my_role() = 'admin') with check (my_role() = 'admin');
create policy assignments_tech_update on public.assignments for update
  using (technician_id = auth.uid()) with check (technician_id = auth.uid());

-- repair histories: visible to reporter of the report, assigned tech, admin
create policy histories_select on public.repair_histories for select using (
  exists (select 1 from public.reports r where r.id = repair_histories.report_id
          and (r.reporter_id = auth.uid() or r.assigned_technician_id = auth.uid()))
  or my_role() = 'admin'
);
create policy histories_insert on public.repair_histories for insert
  with check (
    my_role() = 'admin'
    or exists (select 1 from public.reports r where r.id = repair_histories.report_id
               and r.assigned_technician_id = auth.uid())
  );

-- ratings: reporter rates own completed report; readable by involved parties + admin
create policy ratings_select on public.ratings for select using (
  reporter_id = auth.uid() or my_role() = 'admin'
  or exists (select 1 from public.reports r where r.id = ratings.report_id
             and r.assigned_technician_id = auth.uid())
);
create policy ratings_insert on public.ratings for insert
  with check (reporter_id = auth.uid());
create policy ratings_admin on public.ratings for all
  using (my_role() = 'admin') with check (my_role() = 'admin');

-- notifications: users manage their own
create policy notifications_select on public.notifications for select
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete
  using (user_id = auth.uid());
-- inserts only via security-definer trigger / admin
create policy notifications_admin on public.notifications for all
  using (my_role() = 'admin') with check (my_role() = 'admin');

-- storage policies for report-photos bucket
create policy photos_public_read on storage.objects for select
  using (bucket_id = 'report-photos');
create policy photos_auth_insert on storage.objects for insert
  with check (bucket_id = 'report-photos' and auth.role() = 'authenticated');
create policy photos_auth_update on storage.objects for update
  using (bucket_id = 'report-photos' and auth.role() = 'authenticated');
create policy photos_auth_delete on storage.objects for delete
  using (bucket_id = 'report-photos' and (auth.role() = 'authenticated' or my_role() = 'admin'));
