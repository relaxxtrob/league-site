-- Paste this whole file into Supabase: SQL Editor > New query > Run.
-- It is safe to run more than once.

create table if not exists managers (
  user_id text primary key,              -- Sleeper user id
  pin_hash text,                         -- scrypt hash, never the PIN itself
  failed_attempts int not null default 0,
  locked_until timestamptz
);

create table if not exists bracket_picks (
  season text not null,
  user_id text not null,
  picks jsonb not null default '{}'::jsonb,  -- { "game id": roster_id }
  tiebreaker int,
  updated_at timestamptz not null default now(),
  primary key (season, user_id)
);

create table if not exists award_votes (
  season text not null,
  user_id text not null,
  category text not null,
  nominee_id text not null,
  updated_at timestamptz not null default now(),
  primary key (season, user_id, category)
);

create table if not exists settings (
  key text primary key,
  value text not null
);

-- Lock the tables down. Row Level Security with no policies means the public
-- (anon) key can't read or write anything. Only the website's server, which uses
-- the secret service_role key, can reach the data.
alter table managers enable row level security;
alter table bracket_picks enable row level security;
alter table award_votes enable row level security;
alter table settings enable row level security;
