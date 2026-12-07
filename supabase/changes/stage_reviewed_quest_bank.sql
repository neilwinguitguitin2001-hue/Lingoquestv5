-- Per-module import staging keeps the existing question selector isolated during upload.
create table if not exists lq_private.quest_reviewed_import (
  module_id text primary key,
  bank jsonb not null check (jsonb_typeof(bank) = 'array'),
  rounds jsonb not null check (jsonb_typeof(rounds) = 'array')
);
alter table lq_private.quest_reviewed_import enable row level security;
revoke all on table lq_private.quest_reviewed_import from public, anon, authenticated, service_role;
