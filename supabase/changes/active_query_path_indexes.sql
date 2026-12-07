-- Support roster, school activity, and reporting lookups, as well as their foreign keys.
create index if not exists teacher_assignments_by_teacher
  on lq_private.teacher_assignments (teacher_id, student_id);

create index if not exists school_governance_audit_by_school_recent
  on lq_private.school_governance_audit (school_id, occurred_at desc);

create index if not exists principal_corrections_by_school_recent
  on lq_private.principal_correction_requests (school_id, requested_at desc);

create index if not exists individual_access_grants_by_student
  on lq_private.individual_access_grants (student_id);

create index if not exists quest_answers_by_question
  on public.quest_answers (question_id);

-- The public registration flow uses an exact, case-insensitive lookup.
create index if not exists profiles_approved_teacher_class_code
  on public.profiles (upper(class_code))
  where role='teacher' and status='approved';
