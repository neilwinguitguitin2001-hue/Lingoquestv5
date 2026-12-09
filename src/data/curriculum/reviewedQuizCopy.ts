import type { QuizQuestion } from '../../types/lingoquest';
import { pictureHuntPrompt } from './pictureHuntPrompt';

const masterVisualPrompts: Readonly<Record<string, string>> = {
 'g8-q2-m1-revised-edited-27-analogyMaster': 'How many Adventure books were borrowed? Use the vertical scale.',
 'g8-q2-m1-revised-edited-30-analogyMaster': 'Which place is directly above the gate on the map?',
 'g8-q2-m1-revised-edited-31-analogyMaster': 'What is the total enrollment for Section Rose?',
 'g8-q2-m1-revised-edited-33-analogyMaster': 'Which of these activities is connected to “School project” on the map?',
 'g8-q2-m1-revised-edited-34-analogyMaster': 'Which comparison is supported by the enrollment table shown?',
};

const modalPrefix = 'g9-q1-w1-revised-edited-application-';
const analogyPrefix = 'g7-q1-m1-revised-source-3-';
const libraryIds = new Set(['1-analogyMaster', '2-missingPiece', '3-pictureHunt']);
const sportsIds = new Set(['16-analogyMaster', '17-missingPiece', '18-pictureHunt', '76-analogyMaster', '77-missingPiece', '78-pictureHunt']);
const silentIds = new Set(['36-analogyMaster', '37-missingPiece', '38-pictureHunt']);

export function reviewedQuizText(questionId: string, value: string): string {
 if (questionId.startsWith(analogyPrefix)) {
  return value.replace(/the pairs show a similar relationship or have the same meaning because husband and spouse have the same meaning as well as the second paired words which are baby and infant\./gi,
   'Husband and spouse have related meanings. Husband names a particular kind of spouse. Baby and infant also have similar meanings in this example.');
 }
 if (/^g7-q1-m1-revised-worked-2-/.test(questionId) && value === 'The paired words have similar meanings in the example.') {
  return 'The paired words have similar meanings in context.';
 }
 if (!questionId.startsWith(modalPrefix)) return value;
 const suffix = questionId.slice(modalPrefix.length);
 if (libraryIds.has(suffix)) {
  return value.replace('You can drink at the water station.', 'You can drink only at the water station.')
   .replace('You ________ drink at the water station.', 'You ________ drink only at the water station.');
 }
 if (sportsIds.has(suffix)) {
  return value.replace(/You (can|must not|must|need not|________) practice after three\./g, 'Members $1 practice after 3 p.m.');
 }
 return value;
}

export function withReviewedQuizCopy(question: QuizQuestion): QuizQuestion {
 const { id, type, contextSentence, crosswordClue, explanation, pictureOptions } = question;
 let prompt = type === 'pictureHunt' ? pictureHuntPrompt(question) : masterVisualPrompts[id] ?? question.prompt;
 const suffix = id.startsWith(modalPrefix) ? id.slice(modalPrefix.length) : '';
 if (silentIds.has(suffix)) {
  prompt = type === 'missingPiece' ? 'Choose the modal that forbids the stated action.' : 'Which sentence states a prohibition implied by the sign?';
 }
 const context = contextSentence && reviewedQuizText(id, contextSentence);
 const cluePrompt = crosswordClue && reviewedQuizText(id, crosswordClue.cluePrompt);
 const feedback = explanation && reviewedQuizText(id, explanation);
 const adjustLabels = pictureOptions && (libraryIds.has(suffix) || sportsIds.has(suffix));
 if (prompt === question.prompt && context === contextSentence && cluePrompt === crosswordClue?.cluePrompt
     && feedback === explanation && !adjustLabels) return question;
 // Keep the published option values and picture IDs so old and new clients submit the same keys.
 return {
  ...question,
  prompt,
  contextSentence: context,
  explanation: feedback,
  crosswordClue: crosswordClue && cluePrompt !== undefined ? { ...crosswordClue, cluePrompt } : crosswordClue,
  pictureOptions: adjustLabels ? pictureOptions.map(option => ({ ...option, label: reviewedQuizText(id, option.label) })) : pictureOptions,
 };
}
