import { supabase } from '../lib/supabase';
import type { QuizQuestion } from '../types/lingoquest';

export type QuestPowerUp = 'smart_hint' | 'time_freeze' | 'fifty_fifty' | 'extra_time' | 'second_chance' | 'lesson_peek';
export interface QuestMarketState {
  balance: number;
  inventory: Array<{ kind: QuestPowerUp; quantity: number }>;
  transactions: Array<{ event_key: string; amount: number; balance_after: number; created_at: string }>;
}
export interface QuestBuyResponse { balance: number; kind: QuestPowerUp; quantity: number; purchaseId: string }
export interface QuestQuestionResponse {
  sessionId: string;
  index: number;
  total?: number;
  question: QuizQuestion;
  deadline: string;
}
export interface QuestGradeResponse {
  correct: boolean;
  expired: boolean;
  explanation?: string;
  balance: number | null;
}
export interface QuestPurchaseResponse {
  balance: number;
  hint?: string;
  reminder?: string;
  remove?: string[];
  seconds?: number;
  retry?: boolean;
}

export async function questGame<T>(action: string, fields: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured for this preview.');
  const { data, error } = await supabase.functions.invoke('quest-game', { body: { action, ...fields } });
  if (error) {
    let message = error.message;
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try { message = (await context.json()).error || message; } catch { /* network response */ }
    }
    throw new Error(message);
  }
  const balance = (data as { balance?: unknown } | null)?.balance;
  if (typeof balance === 'number' && Number.isFinite(balance)) {
    window.dispatchEvent(new CustomEvent('lingoquest:quest-balance', { detail: { balance } }));
  }
  return data as T;
}

export async function connectedCrosswordGame<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Reconnect to LingoQuest to play a scored crossword.');
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in again to continue.');
  const response = await fetch('/api/connected-crossword', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'The crossword service is temporarily unavailable.');
  if (typeof data.balance === 'number') {
    window.dispatchEvent(new CustomEvent('lingoquest:quest-balance', { detail: { balance: data.balance } }));
  }
  return data as T;
}

export class QuizBankAccessError extends Error {
  constructor(readonly status: 401 | 403, message: string) {
    super(message);
  }
}

export async function loadStaffQuizBank(moduleId: string, signal?: AbortSignal): Promise<QuizQuestion[]> {
  const session = (await supabase?.auth.getSession())?.data.session;
  if (!session) throw new QuizBankAccessError(401, 'Sign in again to open the quiz preview.');
  const response = await fetch(`/api/staff-quiz-bank?module=${encodeURIComponent(moduleId)}`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
    signal,
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401) throw new QuizBankAccessError(401, 'Sign in again to open the quiz preview.');
  if (response.status === 403) throw new QuizBankAccessError(403,
    typeof data?.error === 'string' ? data.error : 'Your account cannot open this quiz preview.');
  if (!response.ok || !Array.isArray(data?.questions)) {
    throw new Error(data?.error || 'The student question bank is temporarily unavailable.');
  }
  return data.questions;
}
