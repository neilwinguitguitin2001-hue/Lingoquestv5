import { useEffect, useState } from 'react';
import { loadStaffQuizBank } from '../services/questGameService';
import type { QuizQuestion } from '../types/lingoquest';

export function useStaffQuizBank(moduleId?: string) {
  const [result, setResult] = useState<{ moduleId: string; questions?: QuizQuestion[]; error?: string }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!moduleId) return;
    const controller = new AbortController();
    loadStaffQuizBank(moduleId, controller.signal).then(questions => {
      if (!controller.signal.aborted) setResult({ moduleId, questions });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({
        moduleId, error: error instanceof Error ? error.message : 'The published answers could not be loaded.',
      });
    });
    return () => controller.abort();
  }, [moduleId, attempt]);

  const state = result?.moduleId === moduleId ? result : undefined;
  return {
    questions: state?.questions,
    error: state?.error,
    retry: () => { setResult(undefined); setAttempt(current => current + 1); },
  };
}
