-- =====================================================================
-- Scholera: database schema, Row Level Security and Storage policies
-- Run this whole file once in the Supabase SQL Editor (safe to re-run).
-- Prerequisites: the private bucket `course-materials` and the two
-- Authentication users (professor@example.com, student@example.com) exist.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Trusted role configuration (database-side only)
--    Roles come from this table. It has RLS enabled and NO policies, so
--    the browser (anon / authenticated keys) can never read or change it.
-- ---------------------------------------------------------------------
create table if not exists public.role_assignments (
  email        text primary key,
  role         text not null check (role in ('professor', 'student')),
  display_name text not null
);

alter table public.role_assignments enable row level security;
revoke all on public.role_assignments from anon, authenticated;

insert into public.role_assignments (email, role, display_name) values
  ('professor@example.com', 'professor', 'Demo Professor'),
  ('student@example.com',   'student',   'Demo Student')
on conflict (email) do update
  set role = excluded.role, display_name = excluded.display_name;

-- ---------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null,
  role        text not null check (role in ('professor', 'student')),
  created_at  timestamptz not null default now()
);

create table if not exists public.courses (
  id                        uuid primary key default gen_random_uuid(),
  code                      text not null unique,
  title                     text not null,
  term                      text not null,
  description               text not null default '',
  current_week              int  not null default 1 check (current_week between 1 and 52),
  total_weeks               int  not null default 15 check (total_weeks between 1 and 52),
  -- Demonstration figure only. It is NOT the number of real accounts.
  demo_enrollment_count     int  not null default 0 check (demo_enrollment_count >= 0),
  is_empty_demo             boolean not null default false,
  created_at                timestamptz not null default now()
);

create table if not exists public.course_members (
  course_id    uuid not null references public.courses (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  member_role  text not null check (member_role in ('professor', 'student')),
  created_at   timestamptz not null default now(),
  primary key (course_id, user_id)
);

create table if not exists public.modules (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid not null references public.courses (id) on delete cascade,
  week_number   int  not null check (week_number between 1 and 52),
  title         text not null check (char_length(btrim(title)) between 1 and 120),
  description   text not null default '' check (char_length(description) <= 1000),
  status        text not null default 'draft' check (status in ('draft', 'published')),
  published_at  timestamptz,
  created_by    uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (course_id, week_number),
  unique (id, course_id)
);

create table if not exists public.materials (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid not null,
  module_id     uuid not null,
  file_name     text not null check (char_length(file_name) between 1 and 255),
  file_type     text not null check (file_type in ('pdf', 'pptx', 'docx', 'image', 'video')),
  mime_type     text not null default 'application/octet-stream',
  size_bytes    bigint not null check (size_bytes >= 0 and size_bytes <= 20971520),
  storage_path  text not null unique,
  is_demo       boolean not null default false,
  uploaded_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  foreign key (module_id, course_id)
    references public.modules (id, course_id) on delete cascade,
  -- Unique, structured storage path: <course_id>/<module_id>/<material_id>/<file>
  check (storage_path like course_id::text || '/' || module_id::text || '/' || id::text || '/%')
);

create table if not exists public.announcements (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid not null references public.courses (id) on delete cascade,
  module_id     uuid,
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  body          text not null check (char_length(btrim(body)) between 1 and 5000),
  status        text not null default 'draft' check (status in ('draft', 'published')),
  published_at  timestamptz,
  created_by    uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (module_id, course_id)
    references public.modules (id, course_id) on delete set null (module_id)
);

create table if not exists public.read_receipts (
  announcement_id  uuid not null references public.announcements (id) on delete cascade,
  user_id          uuid not null references public.profiles (id) on delete cascade,
  read_at          timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

-- ---------------------------------------------------------------------
-- 3. Indexes
-- ---------------------------------------------------------------------
create index if not exists idx_course_members_user      on public.course_members (user_id);
create index if not exists idx_modules_course_week     on public.modules (course_id, week_number);
create index if not exists idx_materials_module        on public.materials (module_id);
create index if not exists idx_materials_course_created on public.materials (course_id, created_at desc);
create index if not exists idx_announcements_course    on public.announcements (course_id, status, published_at desc);
create index if not exists idx_announcements_module    on public.announcements (module_id);
create index if not exists idx_read_receipts_user      on public.read_receipts (user_id);

-- ---------------------------------------------------------------------
-- 4. Trigger functions
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_modules_touch on public.modules;
create trigger trg_modules_touch before update on public.modules
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_announcements_touch on public.announcements;
create trigger trg_announcements_touch before update on public.announcements
  for each row execute function public.touch_updated_at();

-- Keeps status and published_at consistent. The server clock is the source of truth.
create or replace function public.sync_published_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if new.published_at is null then
      new.published_at := now();
    end if;
  else
    new.published_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_modules_published_at on public.modules;
create trigger trg_modules_published_at before insert or update on public.modules
  for each row execute function public.sync_published_at();

drop trigger if exists trg_announcements_published_at on public.announcements;
create trigger trg_announcements_published_at before insert or update on public.announcements
  for each row execute function public.sync_published_at();

-- Announcements may only be linked to PUBLISHED modules (checked when the link is set or changed).
create or replace function public.require_published_module_link()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.module_id is not null
     and (tg_op = 'INSERT' or new.module_id is distinct from old.module_id) then
    if not exists (
      select 1 from public.modules m
      where m.id = new.module_id and m.course_id = new.course_id and m.status = 'published'
    ) then
      raise exception 'Announcements can only link to published modules in the same course'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_announcements_module_link on public.announcements;
create trigger trg_announcements_module_link before insert or update on public.announcements
  for each row execute function public.require_published_module_link();

-- Profiles are created automatically for accounts listed in role_assignments.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  assignment public.role_assignments%rowtype;
begin
  select * into assignment from public.role_assignments where lower(email) = lower(new.email);
  if found then
    insert into public.profiles (id, email, full_name, role)
    values (new.id, new.email, assignment.display_name, assignment.role)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for the accounts that already exist.
insert into public.profiles (id, email, full_name, role)
select u.id, u.email, ra.display_name, ra.role
from auth.users u
join public.role_assignments ra on lower(ra.email) = lower(u.email)
on conflict (id) do update
  set role = excluded.role, full_name = excluded.full_name, email = excluded.email;

-- ---------------------------------------------------------------------
-- 5. Authorisation helpers (SECURITY DEFINER so policies do not recurse)
-- ---------------------------------------------------------------------
create or replace function public.is_course_professor(p_course_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.course_members cm
    join public.profiles p on p.id = cm.user_id
    where cm.course_id = p_course_id
      and cm.user_id = auth.uid()
      and cm.member_role = 'professor'
      and p.role = 'professor'
  );
$$;

create or replace function public.is_course_member(p_course_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.course_members cm
    where cm.course_id = p_course_id and cm.user_id = auth.uid()
  );
$$;

-- Compatible with both the base schema and multi_course.sql's optional archived_at column.
create or replace function public.is_course_active(p_course_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.courses c
    where c.id = p_course_id
      and to_jsonb(c)->>'archived_at' is null
  );
$$;

create or replace function public.module_is_published(p_module_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.modules m where m.id = p_module_id and m.status = 'published');
$$;

create or replace function public.can_read_announcement(p_announcement_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.announcements a
    where a.id = p_announcement_id
      and a.status = 'published'
      and public.is_course_member(a.course_id)
      and public.is_course_active(a.course_id)
  );
$$;

-- Used by storage policies: parses the course id from the first path segment.
create or replace function public.storage_course_id(p_object_name text)
returns uuid language plpgsql immutable set search_path = public as $$
begin
  return split_part(p_object_name, '/', 1)::uuid;
exception when others then
  return null;
end;
$$;

-- True when the object belongs to a PUBLISHED module of a course the caller belongs to.
create or replace function public.can_read_material_object(p_object_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.materials mt
    join public.modules md on md.id = mt.module_id
    where mt.storage_path = p_object_name
      and md.status = 'published'
      and public.is_course_member(mt.course_id)
      and public.is_course_active(mt.course_id)
  );
$$;

-- Demonstration enrolment figure vs real authenticated accounts.
create or replace function public.course_account_counts(p_course_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_course_professor(p_course_id)
     and (not public.is_course_member(p_course_id) or not public.is_course_active(p_course_id)) then
    raise exception 'Not a member of this course' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'demo_enrollment_count', c.demo_enrollment_count,
      'student_accounts', (select count(*) from public.course_members cm
                           where cm.course_id = c.id and cm.member_role = 'student'),
      'professor_accounts', (select count(*) from public.course_members cm
                             where cm.course_id = c.id and cm.member_role = 'professor')
    )
    from public.courses c where c.id = p_course_id
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 6. "Publish and announce": one transaction, professor-only
-- ---------------------------------------------------------------------
create or replace function public.publish_module(
  p_module_id          uuid,
  p_announce           boolean default false,
  p_announcement_title text    default null,
  p_announcement_body  text    default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_module           public.modules%rowtype;
  v_announcement_id  uuid;
  v_announced_at     timestamptz;
begin
  select * into v_module from public.modules where id = p_module_id for update;
  if not found then
    raise exception 'Module not found' using errcode = 'P0002';
  end if;
  if not public.is_course_professor(v_module.course_id) then
    raise exception 'Only a professor of this course can publish modules' using errcode = '42501';
  end if;
  if p_announce and (coalesce(btrim(p_announcement_title), '') = '' or coalesce(btrim(p_announcement_body), '') = '') then
    raise exception 'An announcement needs a title and a message' using errcode = '22023';
  end if;

  update public.modules set status = 'published' where id = p_module_id
  returning * into v_module;

  if p_announce then
    insert into public.announcements (course_id, module_id, title, body, status, created_by)
    values (v_module.course_id, v_module.id, btrim(p_announcement_title), btrim(p_announcement_body), 'published', auth.uid())
    returning id, published_at into v_announcement_id, v_announced_at;
  end if;

  return jsonb_build_object(
    'module_id', v_module.id,
    'module_published_at', v_module.published_at,
    'announcement_id', v_announcement_id,
    'announcement_published_at', v_announced_at
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Privileges and Row Level Security
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from public, anon;

grant select on public.profiles, public.courses, public.course_members,
                public.modules, public.materials, public.announcements, public.read_receipts
  to authenticated;
grant insert, update, delete on public.modules, public.materials, public.announcements to authenticated;
grant insert, delete on public.read_receipts to authenticated;

-- Profiles: users may read their own row and change ONLY their display name.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

revoke all on function public.is_course_active(uuid) from public, anon;
grant execute on function
  public.is_course_professor(uuid), public.is_course_member(uuid), public.is_course_active(uuid),
  public.module_is_published(uuid),
  public.can_read_announcement(uuid), public.storage_course_id(text), public.can_read_material_object(text),
  public.course_account_counts(uuid), public.publish_module(uuid, boolean, text, text)
  to authenticated;

alter table public.profiles       enable row level security;
alter table public.courses        enable row level security;
alter table public.course_members enable row level security;
alter table public.modules        enable row level security;
alter table public.materials      enable row level security;
alter table public.announcements  enable row level security;
alter table public.read_receipts  enable row level security;

-- profiles
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "profiles: update own name" on public.profiles;
create policy "profiles: update own name" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- courses (read-only for clients)
drop policy if exists "courses: members read" on public.courses;
create policy "courses: members read" on public.courses
  for select to authenticated
  using (
    public.is_course_professor(id)
    or (public.is_course_member(id) and public.is_course_active(id))
  );

-- course_members (read-only; users see only their own memberships)
drop policy if exists "course_members: read own" on public.course_members;
create policy "course_members: read own" on public.course_members
  for select to authenticated using (user_id = auth.uid());

-- modules
drop policy if exists "modules: professors manage" on public.modules;
create policy "modules: professors manage" on public.modules
  for all to authenticated
  using (public.is_course_professor(course_id))
  with check (public.is_course_professor(course_id));

drop policy if exists "modules: students read published" on public.modules;
create policy "modules: students read published" on public.modules
  for select to authenticated
  using (
    status = 'published'
    and public.is_course_member(course_id)
    and public.is_course_active(course_id)
  );

-- materials
drop policy if exists "materials: professors manage" on public.materials;
create policy "materials: professors manage" on public.materials
  for all to authenticated
  using (public.is_course_professor(course_id))
  with check (public.is_course_professor(course_id));

drop policy if exists "materials: students read published" on public.materials;
create policy "materials: students read published" on public.materials
  for select to authenticated
  using (
    public.is_course_member(course_id)
    and public.module_is_published(module_id)
    and public.is_course_active(course_id)
  );

-- announcements
drop policy if exists "announcements: professors manage" on public.announcements;
create policy "announcements: professors manage" on public.announcements
  for all to authenticated
  using (public.is_course_professor(course_id))
  with check (public.is_course_professor(course_id));

drop policy if exists "announcements: students read published" on public.announcements;
create policy "announcements: students read published" on public.announcements
  for select to authenticated
  using (
    status = 'published'
    and public.is_course_member(course_id)
    and public.is_course_active(course_id)
  );

-- read_receipts: each user manages only their own, only for announcements they can read
drop policy if exists "read_receipts: read own" on public.read_receipts;
create policy "read_receipts: read own" on public.read_receipts
  for select to authenticated
  using (user_id = auth.uid() and public.can_read_announcement(announcement_id));

drop policy if exists "read_receipts: insert own" on public.read_receipts;
create policy "read_receipts: insert own" on public.read_receipts
  for insert to authenticated
  with check (user_id = auth.uid() and public.can_read_announcement(announcement_id));

drop policy if exists "read_receipts: delete own" on public.read_receipts;
create policy "read_receipts: delete own" on public.read_receipts
  for delete to authenticated
  using (user_id = auth.uid() and public.can_read_announcement(announcement_id));

-- ---------------------------------------------------------------------
-- 8. Storage: private bucket `course-materials`
--    Object path: <course_id>/<module_id>/<material_id>/<sanitised file name>
-- ---------------------------------------------------------------------
-- Make sure the bucket stays private and enforces the 20 MB limit.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-materials', 'course-materials', false, 20971520,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png', 'image/jpeg', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = 20971520,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "course-materials: professors upload" on storage.objects;
create policy "course-materials: professors upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'course-materials'
    and public.is_course_professor(public.storage_course_id(name))
  );

drop policy if exists "course-materials: professors delete" on storage.objects;
create policy "course-materials: professors delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'course-materials'
    and public.is_course_professor(public.storage_course_id(name))
  );

-- Reads (including creating signed URLs): professors of the course, or members
-- reading an object that belongs to a published module. Drafts stay hidden from students.
drop policy if exists "course-materials: authorised read" on storage.objects;
create policy "course-materials: authorised read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'course-materials'
    and (
      public.is_course_professor(public.storage_course_id(name))
      or public.can_read_material_object(name)
    )
  );

-- No UPDATE policy: stored objects cannot be overwritten. No anon policies: no public access.
