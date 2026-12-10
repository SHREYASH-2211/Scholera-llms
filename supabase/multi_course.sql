-- Scholera multi-course extension. Run AFTER schema.sql and seed.sql.
-- Adds course ownership and secure discovery/enrollment without replacing content.

alter table public.courses
  add column if not exists owner_id uuid references public.profiles (id) on delete set null,
  add column if not exists semester text not null default 'Semester',
  add column if not exists academic_year integer not null default extract(year from current_date)::integer,
  add column if not exists allow_discovery boolean not null default false,
  add column if not exists archived_at timestamptz;

update public.courses
set semester = split_part(term, ' ', 1),
    academic_year = coalesce(substring(term from '([0-9]{4})')::integer, academic_year)
where semester = 'Semester';

with first_professor as (
  select distinct on (cm.course_id) cm.course_id, cm.user_id
  from public.course_members cm
  join public.profiles p on p.id = cm.user_id and p.role = 'professor'
  where cm.member_role = 'professor'
  order by cm.course_id, cm.created_at, cm.user_id
)
update public.courses c
set owner_id = fp.user_id
from first_professor fp
where c.id = fp.course_id and c.owner_id is null;

create table if not exists public.course_enrollment_codes (
  course_id uuid primary key references public.courses (id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.course_enrollment_attempts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  window_started_at timestamptz not null default now(),
  failed_attempts integer not null default 0,
  locked_until timestamptz
);

alter table public.course_enrollment_codes enable row level security;
alter table public.course_enrollment_attempts enable row level security;
revoke all on public.course_enrollment_codes, public.course_enrollment_attempts from anon, authenticated;

-- Existing courses receive fresh random codes. Their existing enrollments/content are untouched.
do $$
declare
  course_row record;
  new_code text;
begin
  for course_row in select c.id from public.courses c
                    where not exists (
                      select 1 from public.course_enrollment_codes ec where ec.course_id = c.id
                    )
  loop
    loop
      new_code := replace(gen_random_uuid()::text, '-', '');
      exit when not exists (
        select 1 from public.course_enrollment_codes ec where ec.code = new_code
      );
    end loop;
    insert into public.course_enrollment_codes (course_id, code)
    values (course_row.id, new_code);
  end loop;
end;
$$;

create or replace function public.is_course_professor(p_course_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.courses c
    join public.profiles p on p.id = auth.uid() and p.role = 'professor'
    where c.id = p_course_id
      and (
        c.owner_id = auth.uid()
        or exists (
          select 1 from public.course_members cm
          where cm.course_id = c.id and cm.user_id = auth.uid() and cm.member_role = 'professor'
        )
      )
  );
$$;

create or replace function public.can_read_announcement(p_announcement_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.announcements a
    join public.courses c on c.id = a.course_id and c.archived_at is null
    where a.id = p_announcement_id
      and a.status = 'published'
      and public.is_course_member(a.course_id)
  );
$$;

create or replace function public.can_read_material_object(p_object_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.materials mt
    join public.modules md on md.id = mt.module_id
    join public.courses c on c.id = mt.course_id and c.archived_at is null
    where mt.storage_path = p_object_name
      and md.status = 'published'
      and public.is_course_member(mt.course_id)
  );
$$;

create or replace function public.create_course(
  p_title text,
  p_code text,
  p_description text,
  p_semester text,
  p_academic_year integer,
  p_allow_discovery boolean default false
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_course_id uuid;
  v_enrollment_code text;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'professor'
  ) then
    raise exception 'Only a professor can create a course' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 120
     or char_length(btrim(coalesce(p_code, ''))) not between 1 and 30
     or char_length(coalesce(p_description, '')) > 2000
     or char_length(btrim(coalesce(p_semester, ''))) not between 1 and 30
     or p_academic_year is null
     or p_academic_year not between 2000 and 2100 then
    raise exception 'Course details are invalid' using errcode = '22023';
  end if;

  insert into public.courses (
    code, title, description, term, semester, academic_year, allow_discovery, owner_id
  )
  values (
    upper(btrim(p_code)), btrim(p_title), btrim(coalesce(p_description, '')),
    btrim(p_semester) || ' ' || p_academic_year, btrim(p_semester),
    p_academic_year, coalesce(p_allow_discovery, false), auth.uid()
  )
  returning id into v_course_id;

  insert into public.course_members (course_id, user_id, member_role)
  values (v_course_id, auth.uid(), 'professor');

  loop
    v_enrollment_code := replace(gen_random_uuid()::text, '-', '');
    exit when not exists (
      select 1 from public.course_enrollment_codes ec where ec.code = v_enrollment_code
    );
  end loop;
  insert into public.course_enrollment_codes (course_id, code)
  values (v_course_id, v_enrollment_code);

  return jsonb_build_object('course_id', v_course_id, 'enrollment_code', v_enrollment_code);
end;
$$;

create or replace function public.update_course_details(
  p_course_id uuid,
  p_title text,
  p_code text,
  p_description text,
  p_semester text,
  p_academic_year integer,
  p_allow_discovery boolean
)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_course_professor(p_course_id) then
    raise exception 'Only an authorised professor can edit this course' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 120
     or char_length(btrim(coalesce(p_code, ''))) not between 1 and 30
     or char_length(coalesce(p_description, '')) > 2000
     or char_length(btrim(coalesce(p_semester, ''))) not between 1 and 30
     or p_academic_year is null
     or p_academic_year not between 2000 and 2100 then
    raise exception 'Course details are invalid' using errcode = '22023';
  end if;

  update public.courses
  set title = btrim(p_title),
      code = upper(btrim(p_code)),
      description = btrim(coalesce(p_description, '')),
      semester = btrim(p_semester),
      academic_year = p_academic_year,
      term = btrim(p_semester) || ' ' || p_academic_year,
      allow_discovery = coalesce(p_allow_discovery, false)
  where id = p_course_id;
end;
$$;

create or replace function public.archive_course(p_course_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_course_professor(p_course_id) then
    raise exception 'Only an authorised professor can archive this course' using errcode = '42501';
  end if;
  update public.courses set archived_at = coalesce(archived_at, now()) where id = p_course_id;
end;
$$;

create or replace function public.unarchive_course(p_course_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_course_professor(p_course_id) then
    raise exception 'Only an authorised professor can unarchive this course' using errcode = '42501';
  end if;
  update public.courses set archived_at = null where id = p_course_id;
end;
$$;

create or replace function public.delete_course(p_course_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_course_professor(p_course_id) then
    raise exception 'Only an authorised professor can delete this course' using errcode = '42501';
  end if;
  delete from public.courses where id = p_course_id;
end;
$$;

create or replace function public.get_course_enrollment_code(p_course_id uuid)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  v_code text;
begin
  if not public.is_course_professor(p_course_id) then
    raise exception 'Only an authorised professor can view this enrollment code' using errcode = '42501';
  end if;
  select code into v_code from public.course_enrollment_codes where course_id = p_course_id;
  return v_code;
end;
$$;

create or replace function public.regenerate_course_enrollment_code(p_course_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text;
begin
  if not public.is_course_professor(p_course_id) then
    raise exception 'Only an authorised professor can regenerate this enrollment code' using errcode = '42501';
  end if;
  loop
    v_code := replace(gen_random_uuid()::text, '-', '');
    exit when not exists (
      select 1 from public.course_enrollment_codes ec where ec.code = v_code
    );
  end loop;
  update public.course_enrollment_codes
  set code = v_code, created_at = now()
  where course_id = p_course_id;
  return v_code;
end;
$$;

create or replace function public.discover_courses(p_query text default '')
returns table (
  id uuid,
  code text,
  title text,
  description text,
  semester text,
  academic_year integer,
  professor_name text,
  student_count bigint
)
language sql stable security definer set search_path = public as $$
  select c.id, c.code, c.title, c.description, c.semester, c.academic_year,
         p.full_name,
         (select count(*) from public.course_members cm
          where cm.course_id = c.id and cm.member_role = 'student')
  from public.courses c
  join public.profiles p on p.id = c.owner_id
  where auth.uid() is not null
    and exists (select 1 from public.profiles me where me.id = auth.uid() and me.role = 'student')
    and c.allow_discovery
    and c.archived_at is null
    and not exists (
      select 1 from public.course_members mine
      where mine.course_id = c.id and mine.user_id = auth.uid()
    )
    and (
      btrim(coalesce(p_query, '')) = ''
      or c.title ilike '%' || btrim(p_query) || '%'
      or c.code ilike '%' || btrim(p_query) || '%'
      or p.full_name ilike '%' || btrim(p_query) || '%'
    )
  order by c.title
  limit 50;
$$;

create or replace function public.enroll_course(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_attempt public.course_enrollment_attempts%rowtype;
  v_course_id uuid;
  v_archived boolean;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student'
  ) then
    raise exception 'Only a student can enroll in a course' using errcode = '42501';
  end if;

  insert into public.course_enrollment_attempts (user_id)
  values (auth.uid())
  on conflict (user_id) do nothing;
  select * into v_attempt from public.course_enrollment_attempts
  where user_id = auth.uid() for update;

  if v_attempt.locked_until > now() then
    return jsonb_build_object('status', 'rate_limited');
  end if;
  if v_attempt.window_started_at < now() - interval '15 minutes' then
    update public.course_enrollment_attempts
    set window_started_at = now(), failed_attempts = 0, locked_until = null
    where user_id = auth.uid();
    v_attempt.failed_attempts := 0;
  end if;

  select ec.course_id, c.archived_at is not null
  into v_course_id, v_archived
  from public.course_enrollment_codes ec
  join public.courses c on c.id = ec.course_id
  where ec.code = btrim(coalesce(p_code, ''));

  if v_course_id is null then
    update public.course_enrollment_attempts
    set failed_attempts = failed_attempts + 1,
        locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
    where user_id = auth.uid();
    return jsonb_build_object(
      'status',
      case when v_attempt.failed_attempts + 1 >= 5 then 'rate_limited' else 'invalid_code' end
    );
  end if;
  if v_archived then
    return jsonb_build_object('status', 'archived');
  end if;
  if exists (
    select 1 from public.course_members cm
    where cm.course_id = v_course_id and cm.user_id = auth.uid()
  ) then
    return jsonb_build_object('status', 'already_enrolled');
  end if;

  insert into public.course_members (course_id, user_id, member_role)
  values (v_course_id, auth.uid(), 'student');
  update public.course_enrollment_attempts
  set failed_attempts = 0, locked_until = null, window_started_at = now()
  where user_id = auth.uid();
  return jsonb_build_object('status', 'joined', 'course_id', v_course_id);
end;
$$;

create or replace function public.course_dashboard_summary(p_course_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_is_professor boolean := public.is_course_professor(p_course_id);
  v_is_student boolean;
begin
  v_is_student := public.is_course_member(p_course_id)
    and exists (select 1 from public.courses c where c.id = p_course_id and c.archived_at is null)
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student');
  if not v_is_professor and not v_is_student then
    raise exception 'Not authorised to view this course' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'student_count', (select count(*) from public.course_members cm
                       where cm.course_id = c.id and cm.member_role = 'student'),
      'module_count', (select count(*) from public.modules m
                       where m.course_id = c.id and (v_is_professor or m.status = 'published')),
      'unread_count', case when v_is_student then (
        select count(*) from public.announcements a
        where a.course_id = c.id and a.status = 'published'
          and not exists (
            select 1 from public.read_receipts rr
            where rr.announcement_id = a.id and rr.user_id = auth.uid()
          )
      ) else 0 end,
      'professor_name', (select p.full_name from public.profiles p where p.id = c.owner_id)
    )
    from public.courses c where c.id = p_course_id
  );
end;
$$;

create or replace function public.list_course_students(p_course_id uuid)
returns table (user_id uuid, full_name text, email text, enrolled_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_course_professor(p_course_id) then
    raise exception 'Only an authorised professor can view the class list' using errcode = '42501';
  end if;
  return query
    select p.id, p.full_name, p.email, cm.created_at
    from public.course_members cm
    join public.profiles p on p.id = cm.user_id
    where cm.course_id = p_course_id and cm.member_role = 'student'
    order by p.full_name, p.id;
end;
$$;

-- Course rows are visible to active students and authorised course professors.
drop policy if exists "courses: members read" on public.courses;
create policy "courses: members read" on public.courses
  for select to authenticated
  using (
    public.is_course_professor(id)
    or (archived_at is null and public.is_course_member(id))
  );

-- Students may leave only their own active enrollment. Membership creation is RPC-only.
drop policy if exists "course_members: read own" on public.course_members;
drop policy if exists "course_members: read own or managed" on public.course_members;
create policy "course_members: read own or managed" on public.course_members
  for select to authenticated
  using (user_id = auth.uid() or public.is_course_professor(course_id));
grant delete on public.course_members to authenticated;
drop policy if exists "course_members: student leaves" on public.course_members;
create policy "course_members: student leaves" on public.course_members
  for delete to authenticated
  using (
    user_id = auth.uid()
    and member_role = 'student'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student')
  );

drop policy if exists "modules: students read published" on public.modules;
create policy "modules: students read published" on public.modules
  for select to authenticated
  using (
    status = 'published'
    and public.is_course_member(course_id)
    and exists (select 1 from public.courses c where c.id = course_id and c.archived_at is null)
  );

drop policy if exists "materials: students read published" on public.materials;
create policy "materials: students read published" on public.materials
  for select to authenticated
  using (
    public.is_course_member(course_id)
    and public.module_is_published(module_id)
    and exists (select 1 from public.courses c where c.id = course_id and c.archived_at is null)
  );

drop policy if exists "announcements: students read published" on public.announcements;
create policy "announcements: students read published" on public.announcements
  for select to authenticated
  using (
    status = 'published'
    and public.is_course_member(course_id)
    and exists (select 1 from public.courses c where c.id = course_id and c.archived_at is null)
  );

grant execute on function
  public.create_course(text, text, text, text, integer, boolean),
  public.update_course_details(uuid, text, text, text, text, integer, boolean),
  public.archive_course(uuid),
  public.unarchive_course(uuid),
  public.delete_course(uuid),
  public.get_course_enrollment_code(uuid),
  public.regenerate_course_enrollment_code(uuid),
  public.discover_courses(text),
  public.enroll_course(text),
  public.course_dashboard_summary(uuid),
  public.list_course_students(uuid)
to authenticated;
revoke all on function
  public.create_course(text, text, text, text, integer, boolean),
  public.update_course_details(uuid, text, text, text, text, integer, boolean),
  public.archive_course(uuid),
  public.unarchive_course(uuid),
  public.delete_course(uuid),
  public.get_course_enrollment_code(uuid),
  public.regenerate_course_enrollment_code(uuid),
  public.discover_courses(text),
  public.enroll_course(text),
  public.course_dashboard_summary(uuid),
  public.list_course_students(uuid)
from public, anon;

