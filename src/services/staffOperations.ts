import { supabase } from '../lib/supabase';

export async function staffOperation<T>(name: string, params?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Staff services are unavailable.');
  const { data, error } = await supabase.rpc(name, params);
  if (error) throw new Error(error.message);
  return data as T;
}

export const setDivisionAccountStatus = (id: string, action: 'suspend' | 'restore' | 'archive', reason?: string) =>
  staffOperation<'approved' | 'suspended'>('division_set_account_status', { p_target: id, p_action: action, p_reason: reason ?? null });
export const setLearnerActivity = (id: string, active: boolean) =>
  staffOperation<boolean>('set_classroom_learner_activity', { p_student: id, p_active: active });
export const loadInactiveLearners = () => staffOperation<string[]>('classroom_inactive_learner_ids');
