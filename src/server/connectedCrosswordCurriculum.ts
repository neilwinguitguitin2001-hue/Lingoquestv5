import { PDF_MODULES } from '../data/curriculum/pdfCurriculum';
import { buildCrosswordClues } from '../data/curriculum/connectedCrosswordClues';
import { buildRevisedQuiz } from '../data/curriculum/revisedQuizQuestions';
import { createConnectedCrossword } from '../utils/connectedCrossword';
import type { DifficultyLevel } from '../types/lingoquest';

export function createServerCrossword(moduleId: string, difficulty: DifficultyLevel) {
  const module = PDF_MODULES.find(candidate => candidate.id === moduleId);
  if (!module) return null;
  const supplemental = buildCrosswordClues(module, difficulty);
  const bank = supplemental.length ? supplemental : buildRevisedQuiz(module);
  return createConnectedCrossword(bank, difficulty) ?? createConnectedCrossword(bank, difficulty, () => 0);
}
