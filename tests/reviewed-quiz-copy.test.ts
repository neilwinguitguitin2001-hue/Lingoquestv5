import assert from 'node:assert/strict';
import test from 'node:test';
import { reviewedQuizText, withReviewedQuizCopy } from '../src/data/curriculum/reviewedQuizCopy';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { buildRevisedQuiz } from '../src/data/curriculum/revisedQuizQuestions';
import { isQuizAnswerCorrect, maskQuizQuestionForPlay } from '../src/utils/quizResponses';

const bank = (id: string) => buildRevisedQuiz(PDF_MODULES.find(module => module.id === id)!);

test('all approved modal variants preserve the published grading keys', () => {
 const original = bank('g9-q1-w1');
 const changed = original.filter(question => withReviewedQuizCopy(question) !== question);
 assert.equal(changed.length, 12);

 for (const question of changed) {
  const display = withReviewedQuizCopy(question);
  assert.equal(display.answer, question.answer);
  assert.equal(display.options, question.options);
  assert.deepEqual(display.pictureOptions?.map(option => option.id), question.pictureOptions?.map(option => option.id));
  assert.equal(isQuizAnswerCorrect(question, question.answer), true);
  const studentCopy = withReviewedQuizCopy(maskQuizQuestionForPlay(question));
  assert.notEqual(studentCopy.answer, question.answer);
  if (/water station/.test(question.contextSentence ?? '')) {
   assert.match(JSON.stringify(display), /drink only at the water station/);
  } else if (/Sports field/.test(question.contextSentence ?? '')) {
   assert.match(JSON.stringify(display), /Members (?:can|________) practice after 3 p\.m\./);
  } else {
   assert.match(display.prompt, /prohibition|forbids/);
  }
 }
 const master = original.find(question => question.id.endsWith('application-1-analogyMaster'))!;
 assert.equal(reviewedQuizText(master.id, master.answer), 'You can drink only at the water station.');
});

test('analogy wording changes leave the answer and original citation intact', () => {
 const original = bank('g7-q1-m1').filter(question => question.id.startsWith('g7-q1-m1-revised-source-3-'));
 assert.equal(original.length, 4);
 for (const question of original) {
  const display = withReviewedQuizCopy(question);
  assert.match(display.contextSentence ?? '', /particular kind of spouse/);
  assert.match(display.explanation ?? '', /similar meanings/);
  assert.equal(display.answer, question.answer);
  assert.equal(display.source, question.source);
 }
});

test('map instructions match the controls in each quiz mode', () => {
 const questions = bank('g8-q2-m1');
 const picture = questions.find(question => question.id.endsWith('edited-4-pictureHunt'))!;
 const master = questions.find(question => question.id.endsWith('edited-30-analogyMaster'))!;
 assert.match(withReviewedQuizCopy(picture).prompt, /^Select the place/);
 assert.match(withReviewedQuizCopy(master).prompt, /^Which place/);
 assert.equal(withReviewedQuizCopy(master).answer, 'Library');
});
