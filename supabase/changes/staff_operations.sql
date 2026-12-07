begin;

create or replace function public.division_set_account_status(p_target uuid,p_action text,p_reason text default null)
returns text language plpgsql security definer set search_path='' as $$
declare target public.profiles%rowtype; next_status text; school_scope uuid;
begin
  if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
  if p_action is null or p_action not in ('suspend','restore','archive') or
    (p_action<>'restore' and length(btrim(coalesce(p_reason,''))) not between 3 and 500)
  then raise exception 'Enter a reason of 3–500 characters'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select * into target from public.profiles where id=p_target for update;
  if target.id is null or target.id=auth.uid()
    or exists(select 1 from lq_private.division_admins d where d.account_id=p_target)
    or (target.role='student' and not lq_private.can_read_performance(target.id))
  then raise exception 'Account is unavailable for this action' using errcode='42501'; end if;
  if (p_action='restore' and target.status<>'suspended')
    or (p_action='suspend' and target.status<>'approved')
    or (p_action='archive' and target.status not in ('approved','suspended'))
  then raise exception 'The account status changed. Refresh before trying again.'; end if;
  next_status:=case when p_action='restore' then 'approved' else 'suspended' end;
  update public.profiles set status=next_status,updated_at=now(),
    profile_data=coalesce(profile_data,'{}'::jsonb) - 'divisionAccountHold' ||
      case when p_action='restore' then '{}'::jsonb
        else jsonb_build_object('divisionAccountHold',jsonb_build_object('action',p_action,'reason',btrim(p_reason),'at',now())) end
  where id=p_target;
  select id into school_scope from lq_private.schools where name=target.school_name;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
  values(school_scope,auth.uid(),p_target,
    target.role||'_'||case p_action when 'restore' then 'reactivated' when 'archive' then 'archived' else 'suspended' end,
    case when p_action='restore' then 'Account access restored' else btrim(p_reason) end);
  return next_status;
end $$;

create or replace function public.set_classroom_learner_activity(p_student uuid,p_active boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare faculty public.profiles%rowtype; school_scope uuid;
begin
  if p_active is null then raise exception 'Choose a classroom status'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select * into faculty from public.profiles where id=auth.uid() and role='teacher' and status='approved';
  update public.profiles p set updated_at=now(),
    profile_data=coalesce(p.profile_data,'{}'::jsonb) || jsonb_build_object('classroomInactive',not p_active)
  where p.id=p_student and p.role='student' and p.status='approved' and p.teacher_id=faculty.id::text
    and exists(select 1 from lq_private.teacher_assignments a where a.student_id=p.id and a.teacher_id=faculty.id);
  if not found then raise exception 'Learner is unavailable for this classroom' using errcode='42501'; end if;
  select id into school_scope from lq_private.schools where name=faculty.school_name;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
  values(school_scope,faculty.id,p_student,'classroom_status_changed',case when p_active then 'Active' else 'Inactive' end);
  return p_active;
end $$;

create or replace function public.classroom_inactive_learner_ids()
returns uuid[] language sql stable security definer set search_path='' as $$
  select coalesce(array_agg(p.id),'{}'::uuid[])
  from public.profiles p join lq_private.teacher_assignments a on a.student_id=p.id
  join public.profiles t on t.id=a.teacher_id
  where a.teacher_id=auth.uid() and t.role='teacher' and t.status='approved'
    and p.role='student' and p.profile_data->'classroomInactive'='true'::jsonb;
$$;

create table if not exists lq_private.support_feedback (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null,
  author_name text not null,
  author_role text not null check(author_role in ('student','teacher')),
  school_name text,
  category text not null,
  priority text not null,
  area text not null,
  subject text not null,
  message text not null,
  status text not null default 'open' check(status in ('open','in_review','resolved')),
  response text,
  responder text,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
alter table lq_private.support_feedback enable row level security;
revoke all on lq_private.support_feedback from public,anon,authenticated;
create index if not exists support_feedback_author on lq_private.support_feedback(author_id,created_at);

create or replace function lq_private.support_record(f lq_private.support_feedback)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_strip_nulls(jsonb_build_object('id',f.id,'userId',f.author_id,'userName',f.author_name,
    'userRole',f.author_role,'userEmail','','schoolName',f.school_name,'category',f.category,'priority',f.priority,
    'targetArea',f.area,'subject',f.subject,'message',f.message,'status',f.status,'adminResponse',f.response,
    'respondedBy',f.responder,'respondedAt',f.responded_at,'createdAt',f.created_at));
$$;
revoke all on function lq_private.support_record(lq_private.support_feedback) from public,anon,authenticated;

create or replace function public.submit_support_feedback(p_feedback jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare author public.profiles%rowtype; ticket lq_private.support_feedback%rowtype;
begin
  select * into author from public.profiles where id=auth.uid() and status='approved' and role in ('student','teacher');
  if author.id is null then raise exception 'Student or teacher access required' using errcode='42501'; end if;
  if coalesce(p_feedback->>'category','') not in ('bug_report','feature_request','general_comment','help_inquiry')
    or coalesce(p_feedback->>'priority','') not in ('low','medium','high')
    or length(btrim(coalesce(p_feedback->>'subject',''))) not between 3 and 150
    or length(btrim(coalesce(p_feedback->>'message',''))) not between 3 and 3000
    or length(btrim(coalesce(p_feedback->>'targetArea',''))) not between 1 and 100
  then raise exception 'Check the feedback subject, message, and category'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-support:'||author.id::text,0));
  if (select count(*) from lq_private.support_feedback where author_id=author.id and created_at>now()-interval '1 day')>=20
  then raise exception 'Daily feedback limit reached'; end if;
  insert into lq_private.support_feedback(author_id,author_name,author_role,school_name,category,priority,area,subject,message)
  values(author.id,author.display_name,author.role,author.school_name,p_feedback->>'category',p_feedback->>'priority',
    btrim(p_feedback->>'targetArea'),btrim(p_feedback->>'subject'),btrim(p_feedback->>'message')) returning * into ticket;
  return lq_private.support_record(ticket);
end $$;

create or replace function public.division_support_feedback()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(lq_private.support_record(f) order by f.created_at desc) from (
    select * from lq_private.support_feedback where archived_at is null
    order by (status='resolved'),created_at desc limit 500
  ) f),'[]'::jsonb);
end $$;

create or replace function public.division_update_feedback(p_id uuid,p_status text,p_response text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ticket lq_private.support_feedback%rowtype; actor_name text;
begin
  if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
  if p_status is null or p_status not in ('open','in_review','resolved','archive') or length(coalesce(p_response,''))>1500
  then raise exception 'Invalid feedback update'; end if;
  select display_name into actor_name from public.profiles where id=auth.uid();
  update lq_private.support_feedback
  set archived_at=case when p_status='archive' then now() else archived_at end,
    status=case when p_status='archive' then status else p_status end,
    response=coalesce(p_response,response),responder=actor_name,responded_at=now()
  where id=p_id and archived_at is null returning * into ticket;
  if not found then raise exception 'Feedback is unavailable'; end if;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
  values((select id from lq_private.schools where name=ticket.school_name),auth.uid(),ticket.author_id,
    case when p_status='archive' then 'feedback_archived' else 'feedback_status_updated' end,p_status);
  return lq_private.support_record(ticket);
end $$;

create or replace function public.division_learner_grant_details()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
  return coalesce((select jsonb_object_agg(g.student_id,jsonb_build_object('purpose',g.purpose,'expires_at',g.expires_at))
    from lq_private.individual_access_grants g where g.viewer_id=auth.uid() and g.expires_at>now()),'{}'::jsonb);
end $$;

create or replace function public.division_activity_log(p_before bigint default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.id desc) from (
    select a.id,a.action,a.note,a.occurred_at,s.name school,p.display_name actor
    from lq_private.school_governance_audit a left join lq_private.schools s on s.id=a.school_id
    left join public.profiles p on p.id=a.actor_id
    where p_before is null or a.id<p_before order by a.id desc limit 100
  ) r),'[]'::jsonb);
end $$;

revoke all on function public.division_set_account_status(uuid,text,text),
  public.set_classroom_learner_activity(uuid,boolean),public.classroom_inactive_learner_ids(),
  public.division_activity_log(bigint),public.submit_support_feedback(jsonb),public.division_support_feedback(),
  public.division_update_feedback(uuid,text,text),public.division_learner_grant_details() from public,anon,authenticated;
grant execute on function public.division_set_account_status(uuid,text,text),
  public.set_classroom_learner_activity(uuid,boolean),public.classroom_inactive_learner_ids(),
  public.division_activity_log(bigint),public.submit_support_feedback(jsonb),public.division_support_feedback(),
  public.division_update_feedback(uuid,text,text),public.division_learner_grant_details() to authenticated;

commit;
