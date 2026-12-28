-- Small click log for "does anyone use this?" questions (owner 29 Dec 2569:
-- count taps on the "กล้องไม่ขึ้น? เปิด Chrome" help link). Written only by
-- /api/ui-events with the service key; nobody reads it from the browser.
create table if not exists ui_events (
  id           bigserial primary key,
  event        text not null,            -- e.g. camera_help_click
  source       text,                     -- where on screen, e.g. checkin_page / camera_modal
  auth_user_id uuid,                     -- auth.users id of who tapped (null = signed out)
  path         text,
  user_agent   text,
  created_at   timestamptz not null default now()
);
create index if not exists ui_events_event_time on ui_events (event, created_at desc);
alter table ui_events enable row level security;
-- no policies: browser roles cannot read or write; the API route uses the service role
