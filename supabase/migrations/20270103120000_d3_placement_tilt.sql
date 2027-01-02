-- Amgo 3D: furniture turns on 3 axes and can sit above the floor (owner 3 Jan 2027, Move / rotate tool).
-- Adds columns to the module's own d3_placements table only; existing rows keep 0 = as before.
alter table public.d3_placements
  add column if not exists rot_x numeric(6,1) not null default 0,  -- degrees, tip forward / back
  add column if not exists rot_z numeric(6,1) not null default 0,  -- degrees, tip left / right
  add column if not exists lift  numeric(8,3) not null default 0;  -- metres above its floor
