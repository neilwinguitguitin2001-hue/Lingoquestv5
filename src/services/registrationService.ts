import { NOTICE_VERSION } from '../data/legalNotices';
import { createSignupClient, supabase } from '../lib/supabase';
import { profileAccount } from './privacyService';

type StudentRegistration = {
  role: 'student';
  lrn: string;
  gradeLevel: number;
  section?: string;
  classCode: string;
};
type StaffRegistration = { role: 'teacher' | 'principal'; employeeId: string };
type SignupDetails = { name: string; schoolName: string; username: string; email: string; password: string };

type NameDetails = { firstName: string; lastName: string; middleName?: string };
export type TeacherLearnerEnrollment = Omit<StudentRegistration & SignupDetails, 'role' | 'schoolName' | 'classCode' | 'name'> & NameDetails;

export async function submitTeacherEnrollment(input: TeacherLearnerEnrollment & Pick<SignupDetails, 'schoolName'> & { classCode: string }) {
  const { normalizeRegistrationIdentity } = await import('../utils/registrationIdentity');
  return sendSignup({ ...input, ...normalizeRegistrationIdentity(input), role: 'student' }, false);
}

export async function submitRegistration(input: (StudentRegistration | StaffRegistration) & SignupDetails & {
  firstName: string;
  lastName: string;
  middleName?: string;
  contactNumber?: string;
}) {
  const { normalizeRegistrationIdentity } = await import('../utils/registrationIdentity');
  return sendSignup({ ...input, ...normalizeRegistrationIdentity(input) }, true);
}

async function sendSignup(input: (StudentRegistration | StaffRegistration) & SignupDetails & NameDetails & { contactNumber?: string }, termsAccepted: boolean) {
  const { email, password, ...application } = input;
  if (password.length < 6) throw new Error('Use a password of at least 6 characters.');
  const { data, error } = await createSignupClient().auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      emailRedirectTo: window.location.origin,
      data: {
        full_name: application.name,
        lingoquest_registration: { ...application, noticeVersion: NOTICE_VERSION, termsAccepted },
      },
    },
  });
  if (error?.code === 'unexpected_failure') {
    throw new Error(input.role === 'student'
      ? 'Registration could not be saved. Check your class code, learner number, and username.'
      : 'Registration could not be saved. Check your details and try a different username.');
  }
  if (error) throw error;
  if (!data.user || data.user.identities?.length === 0) {
    throw new Error('If you have already registered, sign in or use Forgot Password.');
  }
  return { needsEmailConfirmation: !data.session };
}

export async function loadRegistrationQueue() {
  if (!supabase) throw new Error('The approval queue is unavailable.');
  const { data, error } = await supabase.rpc('registration_queue');
  if (error) throw new Error('Could not load the approval queue. Please try again.');
  return (data as Parameters<typeof profileAccount>[0][]).map(profileAccount);
}

export async function saveRegistrationReview(
  id: string,
  decision: 'approve' | 'reject',
  options: { classCode?: string; note?: string; edits?: object } = {},
) {
  if (!supabase) throw new Error('The approval queue is unavailable.');
  const { error } = await supabase.rpc('review_registration', {
    p_id: id,
    p_decision: decision,
    p_class_code: options.classCode ?? null,
    p_edits: options.edits ?? {},
    p_note: options.note ?? null,
  });
  if (error) {
    const friendly = ['Invalid class code', 'Class code unavailable', 'Invalid student details', 'Learner number unavailable', 'The teacher must verify their email first', 'The assigned school principal reviews this application'];
    throw new Error(friendly.includes(error.message) ? error.message : 'Could not save this review. Refresh the queue and try again.');
  }
}

export type GradeSection = { grade: 7 | 8 | 9 | 10; section: string };
export type TeachingClass = GradeSection & { id: string; learners: number };
export type TeachingAssignments = { configured: boolean; classes: TeachingClass[]; suggested: (GradeSection & { learners: number })[] };
export type EnrollmentChoices = { school: string; configured: boolean; classes: GradeSection[] };

async function registrationRpc<T>(name: string, parameters: object): Promise<T> {
  if (!supabase) throw new Error('Class assignments are temporarily unavailable.');
  const { data, error } = await supabase.rpc(name, parameters);
  if (error) throw new Error(error.message);
  return data as T;
}

export const loadTeachingAssignments = (teacher: string) =>
  registrationRpc<TeachingAssignments>('teaching_assignments', { p_teacher: teacher });
export async function lookupEnrollmentChoices(code: string): Promise<EnrollmentChoices | null> {
  const response = await fetch('/api/class-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
    signal: AbortSignal.timeout(12000),
  });
  if (response.status === 429) throw new Error('Too many class code checks. Wait a few minutes and try again.');
  if (!response.ok) throw new Error('Could not check the class code. Please try again.');
  return response.json();
}
export const saveTeachingAssignments = (teacher: string, classes: GradeSection[]) =>
  registrationRpc<void>('save_teaching_assignments', { p_teacher: teacher, p_classes: classes });
export const approveTeacherWithClasses = (teacher: string, note: string, classes: GradeSection[]) =>
  registrationRpc<void>('approve_teacher_with_classes', { p_teacher: teacher, p_note: note, p_classes: classes });
export const transferTeachingClass = (id: string, teacher: string, learners: number) =>
  registrationRpc<void>('transfer_teaching_class', { p_class: id, p_to: teacher, p_expected: learners });

export const loadSchoolTeachingAssignments = () =>
  registrationRpc<Record<string, TeachingAssignments>>('teaching_assignments', { p_teacher: null });

export async function saveClassroomStudent(student: string, edits: object) {
  const result = await registrationRpc<Parameters<typeof profileAccount>[0]>('save_classroom_student', {
    p_student: student,
    p_edits: edits,
  });
  const account = profileAccount(result);
  if (account.role !== 'student' || account.id !== student) throw new Error('The learner update could not be confirmed.');
  return account;
}
