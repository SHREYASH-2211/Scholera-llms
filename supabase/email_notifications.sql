-- Server-only delivery state for course email notifications.
-- Recipient addresses are read from profiles only while sending; they are not copied here.
create table if not exists public.email_notification_deliveries (
  id            uuid primary key default gen_random_uuid(),
  event_key     text not null,
  course_id     uuid not null references public.courses (id) on delete cascade,
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed', 'cancelled')),
  error_message text,
  sent_at       timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (event_key, recipient_id)
);

create index if not exists idx_email_notification_deliveries_event
  on public.email_notification_deliveries (event_key, status);

alter table public.email_notification_deliveries enable row level security;
revoke all on public.email_notification_deliveries from public, anon, authenticated;
grant select, insert, update on public.email_notification_deliveries to service_role;
