import { supabase } from '../lib/supabase';
import type { GradeLevel } from '../types/lingoquest';

export type YearClass = { teacherId: string; grade: GradeLevel; section: string };
export type YearLearner = { id: string; name: string; grade: GradeLevel; section: string; teacher_id: string };
export type YearPlacement = { studentId: string; status: 'placed' | 'complete' | 'transfer' | 'unplaced'; teacherId?: string; grade?: GradeLevel; section?: string };
export type YearDraft = { id?: string; start_year: number; effective_date: string; revision: number; classes: YearClass[]; placements: YearPlacement[] };
export type YearHistory = { year: number; effective: string; activated: string; previousClasses: YearClass[]; placements: number };
export type SchoolYearData = {
  teachers: { id: string; name: string }[];
  roster: YearLearner[];
  classes: YearClass[];
  draft: YearDraft | null;
  draft_requires_review: boolean;
  history: YearHistory[];
  pending: number;
};
type DivisionYear = { school: string; year: number; effective: string; activated: string | null; classes: number; placements: number };
type TeacherYear = { year: number; effective: string; activated: string | null; classes: YearClass[]; learners: Pick<YearLearner, 'id' | 'name' | 'grade' | 'section'>[] };
export type ArchivedLearner = Pick<YearLearner, 'id' | 'name' | 'grade' | 'section'> & { teacher: string | null };

async function request<T>(name: string, args?: Record<string, unknown>) {
  if (!supabase) throw new Error('School year tools are unavailable.');
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export function loadSchoolYear() { return request<SchoolYearData>('school_year_dashboard'); }
export function loadDivisionYears(school: string) { return request<DivisionYear[]>('school_year_dashboard', { p_school: school }); }
export function loadArchivedRoster(year: number) {
  return request<ArchivedLearner[]>('school_year_archived_roster', { p_year: year });
}
export function loadTeacherYear() { return request<TeacherYear | null>('school_year_dashboard'); }
export function saveSchoolYear(draft: YearDraft) {
  return request<number>('save_school_year', {
    p_year: draft.start_year, p_effective: draft.effective_date, p_classes: draft.classes,
    p_placements: draft.placements, p_revision: draft.revision,
  });
}
export function activateSchoolYear(revision: number) {
  return request<void>('activate_school_year', { p_revision: revision });
}
export function discardSchoolYearDraft(id: string, revision: number) {
  return request<void>('discard_school_year_draft', { p_draft: id, p_revision: revision });
}
export function yearLabel(year: number) { return `${year}–${year + 1}`; }
