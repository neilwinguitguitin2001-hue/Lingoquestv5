-- The reviewed baseline has no non-partial index starting with these columns.
create index if not exists individual_access_grants_by_grantor on lq_private.individual_access_grants (granted_by);
create index if not exists principal_corrections_by_principal on lq_private.principal_correction_requests (principal_id);
create index if not exists principal_corrections_by_responder on lq_private.principal_correction_requests (responded_by);
create index if not exists audit_logs_by_admin on public.audit_logs (admin_id);
create index if not exists audit_logs_by_archiver on public.audit_logs (archived_by);
create index if not exists custom_modules_by_updater on public.custom_modules (updated_by);
create index if not exists email_notifications_by_recipient on public.email_notifications (recipient_user_id);
create index if not exists quiz_results_by_user on public.quiz_results (user_id);
create index if not exists system_feedback_by_user on public.system_feedback (user_id);

-- Preserve the existing timestamp values used to determine reward eligibility.
alter table lq_private.quiz_reward_rollout
  add column id bigint generated always as identity primary key;
