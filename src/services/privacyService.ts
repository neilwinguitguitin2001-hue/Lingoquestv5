import {supabase} from '../lib/supabase';
import type {StudentAccount,UserAccount} from '../types/lingoquest';
export interface GradeBoard {grade:7|8|9|10;visible:boolean;my_alias:string;entries:{alias:string;activity_points:number}[]}
export async function privateRequest<T>(body:Record<string,unknown>,expectedUserId?:string):Promise<T>{
 const {data}=await supabase!.auth.getSession();if(!data.session)throw Error('Please sign in to view this information.');
 if(expectedUserId && data.session.user.id!==expectedUserId)throw Error('Your account changed. Please reopen this page.');
 const r=await fetch('/api/privacy',{method:'POST',headers:{Authorization:`Bearer ${data.session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('This information is not available for your account. Contact the study coordinator if you need access.');
 return r.json();
}
export function profileAccount(p:any):UserAccount{
 const base={id:p.id,name:p.display_name||'',email:p.email||'',username:p.username||'',status:p.status,isActive:p.status==='approved',joinedDate:p.created_at||'',schoolName:p.school_name||''};
 if(p.role==='student')return {...base,role:'student',learnerId:p.lrn||'',lrn:p.lrn||'',gradeLevel:p.grade_level,section:p.section||'',enrollmentStatus:p.status==='pending'?'pending_review':p.status==='rejected'?'rejected':undefined,enrollmentReviewNote:p.review_note||p.profile_data?.registrationReviewNote,classCode:p.class_code||'',teacherId:p.teacher_id||'',points:0,badges:[],completedModules:[],progressByModule:{},personalizationHistory:[],writingSubmissions:[]};
 if(p.role==='teacher')return {...base,role:'teacher',department:p.department||p.profile_data?.department||'',employeeId:p.employee_id||p.profile_data?.employeeId||'',rejectionReason:p.review_note||p.profile_data?.registrationReviewNote,depEdEmail:p.email||'',emailConfirmed:typeof p.email_confirmed==='boolean'?p.email_confirmed:undefined,classCode:p.class_code||''};
 const adminScope=p.admin_scope==='division'||p.admin_scope==='principal'?p.admin_scope:'unassigned';
 const isMainAdmin=adminScope==='division';
 return {...base,role:'admin',adminScope,assignedSchool:p.assigned_school||p.school_name||undefined,
  adminTitle:isMainAdmin?'Division Administrator':'School Principal',employeeId:p.profile_data?.employeeId||'',
  reviewNote:p.profile_data?.registrationReviewNote,isMainAdmin,adminLevel:isMainAdmin?'main':'sub',
  permissions:{canApproveTeachers:adminScope!=='unassigned',canManageModules:isMainAdmin,canViewStudentProgress:false,canManageSubAdmins:isMainAdmin}};
}
export function reportStudent(r:any):StudentAccount{
 return {...profileAccount({id:r.student.id,display_name:r.student.name,role:'student',status:'approved',grade_level:r.student.grade}) as StudentAccount,
 teacherId:r.student.teacher_id||'',points:r.progress?.xp||0,badges:r.progress?.badges||[],completedModules:r.progress?.completed_quests||[],progressByModule:r.progress?.progress_by_module||{}};
}
export async function privateBootstrap(){
 const data=await privateRequest<any>({action:'bootstrap'}).catch(async error=>{
  const {data:{session}}=await supabase!.auth.getSession();
  if(!session) throw error;
  const result=await supabase!.from('profiles').select('id,email,display_name,role,status,grade_level,school_name,section,lrn,username,class_code,teacher_id,created_at,profile_data').eq('id',session.user.id).in('role',['teacher','student','admin']).in('status',['pending','rejected']).maybeSingle();
  if(!result.data || result.error) throw error;
  if(result.data.role==='admin' && result.data.profile_data?.adminLevel!=='principal-applicant') throw error;
  return {profile:result.data,students:[]};
 });
 const own=profileAccount(data.profile),students=(data.students||[]).map(reportStudent) as StudentAccount[];
 if(own.role==='teacher') for(const s of students) if(s.teacherId===own.id) s.classCode=own.classCode;
 if(own.role==='admin' && own.permissions) own.permissions.canViewStudentProgress=students.length>0;
 const ownStudent=students.find(s=>s.id===own.id);
 const users:UserAccount[]=[ownStudent?{...own,points:ownStudent.points,badges:ownStudent.badges,completedModules:ownStudent.completedModules,progressByModule:ownStudent.progressByModule} as StudentAccount:own,...students.filter(s=>s.id!==own.id)];
 return {users,customModules:[],auditLogs:[],emailNotifications:[],systemFeedback:[]};
}
export class EmailConfirmationRequired extends Error {}

export async function privateLogin(identifier:string,password:string,role:string){
 if(!supabase)throw Error('Private account access is not configured.');
 const r=await fetch('/api/account-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier,password,role})});
 const data=await r.json();
 if(!r.ok){
  if(data.code==='email_not_confirmed')throw new EmailConfirmationRequired(data.error);
  throw Error(data.error||'Unable to sign in.');
 }
 const {error}=await supabase.auth.setSession(data.session);if(error)throw error;
 const boot=await privateBootstrap();const {data:session}=await supabase.auth.getUser();
 const own=boot.users.find(u=>u.id===session.user?.id);if(!own)throw Error('Account not available.');return own;
}
