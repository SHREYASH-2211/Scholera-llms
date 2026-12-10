-- =====================================================================
-- Scholera: demonstration data (run AFTER schema.sql; safe to re-run)
--
-- This file creates courses, memberships, 15 modules and sample
-- announcements. Every statement uses fixed IDs + ON CONFLICT DO NOTHING,
-- so re-running never duplicates rows or overwrites edits you made in the app.
--
-- The 120 learning materials are NOT inserted here. Each one needs a real
-- file in Storage, so `npm run seed:storage` uploads the file first and
-- only then inserts its metadata row. That way no row ever points at a
-- missing object. See README.md, "Sample data setup".
-- =====================================================================

-- ---------------------------------------------------------------------
-- Courses
-- demo_enrollment_count is a demonstration figure (a class of 200).
-- Only the real accounts listed in role_assignments can sign in.
-- ---------------------------------------------------------------------
insert into public.courses
  (id, code, title, term, description, current_week, total_weeks, demo_enrollment_count, is_empty_demo)
values
  ('c0000000-0000-4000-8000-000000000301', 'CS301', 'Database Management Systems', 'Autumn 2026',
   'Relational databases from design to distributed systems. Demonstration course.', 14, 15, 200, false),
  ('c0000000-0000-4000-8000-000000000000', 'DEMO-EMPTY', 'Empty Course (demonstration)', 'Autumn 2026',
   'A new course with no content yet. Used to demonstrate the empty-course state.', 1, 15, 0, true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Memberships for the two real demo accounts (matched by email)
-- ---------------------------------------------------------------------
insert into public.course_members (course_id, user_id, member_role)
select c.id, p.id, p.role
from public.profiles p
cross join public.courses c
where p.email in ('professor@example.com', 'student@example.com')
  and c.id in ('c0000000-0000-4000-8000-000000000301', 'c0000000-0000-4000-8000-000000000000')
on conflict (course_id, user_id) do nothing;

-- ---------------------------------------------------------------------
-- 15 modules. Weeks 1-14 are published; week 15 is a draft.
-- Published dates are relative to "now" so week 14 always looks current.
-- ---------------------------------------------------------------------
insert into public.modules (id, course_id, week_number, title, description, status, published_at)
values
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000301', 1,  'Introduction to DBMS',      'What a database management system does, file systems versus DBMS, and the three-schema architecture.', 'published', now() - interval '91 days'),
  ('a0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000301', 2,  'Relational Model',          'Relations, tuples, keys and integrity constraints.',                                                    'published', now() - interval '84 days'),
  ('a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000301', 3,  'ER Diagrams',               'Entities, relationships, cardinality and mapping ER diagrams to tables.',                               'published', now() - interval '77 days'),
  ('a0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000301', 4,  'Relational Algebra',        'Selection, projection, set operations and join operators.',                                             'published', now() - interval '70 days'),
  ('a0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000301', 5,  'SQL Fundamentals',          'DDL, DML, filtering, sorting and aggregation.',                                                         'published', now() - interval '63 days'),
  ('a0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000301', 6,  'Advanced SQL',              'Views, window functions, common table expressions and stored routines.',                                'published', now() - interval '56 days'),
  ('a0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000301', 7,  'Joins and Subqueries',      'Inner, outer and self joins; correlated and uncorrelated subqueries.',                                  'published', now() - interval '49 days'),
  ('a0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000301', 8,  'Normalization',             'Functional dependencies, 1NF to BCNF and decomposition.',                                               'published', now() - interval '42 days'),
  ('a0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000301', 9,  'Transactions',              'ACID properties, schedules, serializability and recovery.',                                             'published', now() - interval '35 days'),
  ('a0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-000000000301', 10, 'Concurrency Control',       'Locking, two-phase locking, deadlocks, timestamps and MVCC.',                                           'published', now() - interval '28 days'),
  ('a0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000301', 11, 'Indexing',                  'B+ trees, hash indexes, clustered versus secondary indexes.',                                           'published', now() - interval '21 days'),
  ('a0000000-0000-4000-8000-000000000012', 'c0000000-0000-4000-8000-000000000301', 12, 'Query Optimization',       'Cost models, join ordering, reading execution plans.',                                                  'published', now() - interval '14 days'),
  ('a0000000-0000-4000-8000-000000000013', 'c0000000-0000-4000-8000-000000000301', 13, 'Distributed Databases',     'Replication, partitioning, CAP theorem and distributed commit.',                                        'published', now() - interval '8 days'),
  ('a0000000-0000-4000-8000-000000000014', 'c0000000-0000-4000-8000-000000000301', 14, 'Database Security',         'Authentication, authorisation, SQL injection and auditing. Current week.',                              'published', now() - interval '2 days'),
  ('a0000000-0000-4000-8000-000000000015', 'c0000000-0000-4000-8000-000000000301', 15, 'Final Revision',            'Revision guide, practice papers and exam-technique notes. Draft until the final lecture.',              'draft',     null)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Sample announcements (five published, one draft)
-- ---------------------------------------------------------------------
insert into public.announcements
  (id, course_id, module_id, title, body, status, published_at, created_by, created_at)
select v.id, 'c0000000-0000-4000-8000-000000000301', v.module_id, v.title, v.body, v.status, v.published_at,
       (select id from public.profiles where email = 'professor@example.com'), coalesce(v.published_at, now())
from (values
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'a0000000-0000-4000-8000-000000000014'::uuid,
   'Week 14 materials are available: Database Security',
   'The Database Security materials are now in the Modules page. Please read the SQL injection case study before Thursday''s lecture; we will work through it together in class.',
   'published', now() - interval '2 days'),
  ('d0000000-0000-4000-8000-000000000002'::uuid, null::uuid,
   'Final examination logistics',
   'The final examination covers weeks 1 to 14. A formula sheet is not provided, but relational algebra notation will be printed on the paper. Seating and venue details will follow from the department office.',
   'published', now() - interval '3 days'),
  ('d0000000-0000-4000-8000-000000000003'::uuid, 'a0000000-0000-4000-8000-000000000010'::uuid,
   'Corrected reading for Concurrency Control',
   'A numbering error in the two-phase locking handout has been fixed. If you downloaded it before this notice, please download the updated copy from week 10.',
   'published', now() - interval '12 days'),
  ('d0000000-0000-4000-8000-000000000004'::uuid, null::uuid,
   'Office hours this week',
   'Office hours move to Wednesday 14:00 to 16:00 this week only. Bring your query-optimisation questions and any execution plans you want to discuss.',
   'published', now() - interval '5 days'),
  ('d0000000-0000-4000-8000-000000000005'::uuid, 'a0000000-0000-4000-8000-000000000012'::uuid,
   'Project submission reminder',
   'Project reports are due at the end of week 14. Remember to include the execution plans from the query-optimisation lab in your appendix.',
   'published', now() - interval '8 days'),
  ('d0000000-0000-4000-8000-000000000006'::uuid, null::uuid,
   'Revision session plan (draft)',
   'Draft: outline of the final revision session. Topics to be confirmed after the week 14 lecture.',
   'draft', null::timestamptz)
) as v(id, module_id, title, body, status, published_at)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Show both read and unread states for the demo student
-- ---------------------------------------------------------------------
insert into public.read_receipts (announcement_id, user_id)
select a.id, p.id
from public.announcements a
join public.profiles p on p.email = 'student@example.com'
where a.id in ('d0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000005')
on conflict (announcement_id, user_id) do nothing;
