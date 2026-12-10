-- =====================================================================
-- Scholera: Supabase Realtime migration (run AFTER schema.sql; safe to re-run)
--
-- Adds the tables the app listens to into the `supabase_realtime` publication.
-- Realtime applies each subscriber's Row Level Security policies to INSERT and
-- UPDATE events, so a student only receives changes to rows they may read
-- (published modules, their materials, published announcements, own receipts).
--
-- REPLICA IDENTITY FULL makes UPDATE/DELETE events carry the previous row, which
-- lets the app tell "draft -> published" from an edit to something already published.
-- =====================================================================

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['modules', 'materials', 'announcements', 'read_receipts'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end $$;

alter table public.modules       replica identity full;
alter table public.materials     replica identity full;
alter table public.announcements replica identity full;
alter table public.read_receipts replica identity full;
