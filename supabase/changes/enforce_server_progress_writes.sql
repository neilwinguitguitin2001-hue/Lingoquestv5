-- Apply after the receipt-aware client is live. Active older quiz sessions remain
-- eligible because rewards are recorded at finish time for either client.
-- Rounds already finished by the old client cannot be claimed a second time.
-- Reward receipts issued by the new client during rollout remain readable.
update lq_private.quiz_reward_rollout set started_at=now();

create function lq_private.settle_finished_quiz()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform lq_private.settle_quiz_reward(new.user_id,new.id);
  return new;
end $$;
revoke all on function lq_private.settle_finished_quiz() from public, anon, authenticated;

-- The existing quest_finish function must award Quest Coins before new XP badges
-- are written. Run this trigger at transaction end, after that function returns.
create constraint trigger settle_finished_quiz after update on public.quest_sessions
deferrable initially deferred for each row
when (old.finished_at is null and new.finished_at is not null)
execute function lq_private.settle_finished_quiz();

revoke insert, update, delete on public.student_progress from public, anon, authenticated;
