import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { buildRevisedQuiz } from '../src/data/curriculum/revisedQuizQuestions';
import { clozeSegments, normalizeQuizResponse } from '../src/utils/quizResponses';
import { createSourceGameSession, SOURCE_GAME_MODES } from '../src/utils/sourceGameSession';

const pdfRoot = process.argv[2];
const levels = ['easy','moderate','hard'] as const;
const modes = [...SOURCE_GAME_MODES, 'all'] as const;
const csv = ['module,mode,difficulty,draft_questions,full_session'];
let total = 0;
let playable = 0;
let shortages = 0;
let evidenceMisses = 0;
let modulesWithDrafts = 0;
let completeModules = 0;
let validatedSessions = 0;
let pictureItems = 0;
let missingPieceItems = 0;
let picturePools = 0;
const seededRandom = (seed: number) => () => {
 seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
 return seed / 4294967296;
};
const normalizedEvidence = (value: string) => value.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
for (const module of PDF_MODULES) {
 const source = module.pdfLesson!.source;
 const pool = buildRevisedQuiz(module);
 const pages: Map<number, string> = pdfRoot ? new Map(JSON.parse(fs.readFileSync(path.join(pdfRoot, source.fileId + '.json'), 'utf8')).pages
  .map((page: {page: number; text: string}) => [page.page, normalizedEvidence(page.text)])) : new Map();
 if (pool.length) modulesWithDrafts++;
 assert.equal(new Set(pool.map(question => question.id)).size, pool.length);
 const displayed = new Set<string>();
 for (const question of pool) {
  assert.ok(question.source && question.answer && question.explanation);
  const stem = [question.prompt, question.contextSentence, question.sourceGraphic?.transcript].filter(Boolean).join(' ');
  assert.doesNotMatch(stem, /\uFFFD|<\/?(?:p|div|br)\b|\bexpress express\b/i, question.id);
  const signature = [question.difficulty,question.type,stem.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()].join('|');
  assert.ok(!displayed.has(signature), `Duplicate visible question ${question.id}`);
  displayed.add(signature);
  assert.equal(question.source.fileId, source.fileId);
  assert.equal(question.source.pdfSha256, source.sha256);
  assert.ok(question.source.page > 0 && question.source.page <= source.pageCount);
  if (pdfRoot && !pages.get(question.source.page)?.includes(normalizedEvidence(question.source.quote))) {
   evidenceMisses++;
   console.error(question.id, question.source.page, question.source.quote.slice(0, 100));
  }
  if (pdfRoot && question.source.answerKeyPage && question.source.answerKeyQuote) {
   assert.ok(pages.get(question.source.answerKeyPage)?.includes(normalizedEvidence(question.source.answerKeyQuote)), question.id);
  }
  if (question.options) {
   assert.ok(question.options.includes(question.answer));
   assert.equal(new Set(question.options.map(x => x.toLowerCase())).size, question.options.length);
  }
  if (question.type === 'missingPiece') {
   missingPieceItems++;
   const gaps = clozeSegments(question.contextSentence ?? '', question.answer).filter(part => part.gap);
   assert.ok(gaps.length && gaps.every(gap => gap.value), `Missing or unusable blank in ${question.id}`);
   const options = question.options?.map(normalizeQuizResponse) ?? [];
   assert.equal(new Set(options).size, options.length, `Duplicate tiles in ${question.id}`);
   assert.equal(options.filter(option => option === normalizeQuizResponse(question.answer)).length, 1, question.id);
   for (const option of question.options ?? []) {
    const filled = clozeSegments(question.contextSentence ?? '', option).filter(part => part.gap);
    assert.ok(filled.every(gap => gap.value), `A choice cannot fill every blank in ${question.id}`);
   }
   assert.doesNotMatch(question.prompt, /highlighted weakness|indicated feature/i, question.id);
   const title = question.contextSentence?.split('. ', 1)[0] ?? '';
   assert.notEqual(normalizeQuizResponse(title), normalizeQuizResponse(question.answer), `Title gives away the answer in ${question.id}`);
  }
  if (question.type === 'pictureHunt') {
   assert.ok(question.sourceGraphic || question.pictureOptions?.every(option=>option.sourceGraphic), `No visual evidence for ${question.id}`);
   pictureItems++;
  }
  if (question.pictureOptions) {
   assert.equal(question.pictureOptions.length, 4);
   assert.equal(new Set(question.pictureOptions.map(option => option.label.toLowerCase())).size, 4);
   assert.equal(question.pictureOptions.filter(option => option.id === question.answer).length, 1);
  }
  if (question.crosswordClue) assert.equal(question.crosswordClue.letterGrid?.map(cell => cell.letter).join(''), question.answer);
 }
 const startPlayable = playable;
 for (const mode of modes) for (const level of levels) {
  const matching = pool.filter(question => question.difficulty === level && (mode === 'all' || question.type === mode));
  const sessions = Array.from({length: 8}, (_, seed) =>
   createSourceGameSession(module, pool, mode, level, seededRandom(seed+1), new Set(), true));
  const complete = sessions.every(session=>session !== null);
  if (complete) {
   playable++;
   if (mode === 'pictureHunt') picturePools++;
   const size = mode === 'all' ? 10 : 5;
   for (const session of sessions) {
    assert.ok(session);
    assert.equal(session.length, size);
    assert.equal(new Set(session.map(question => question.id)).size, size);
    if (mode === 'all') {
     assert.equal(new Set(session.map(question => question.learningTargetId)).size, 10);
     for (const game of SOURCE_GAME_MODES) assert.equal(session.filter(question => question.type === game).length, 2);
    }
    validatedSessions++;
   }
  } else shortages++;
  csv.push(`${module.id},${mode},${level},${matching.length},${complete}`);
 }
 if (playable - startPlayable === modes.length * levels.length) completeModules++;
 total += pool.length;
}
assert.equal(PDF_MODULES.length, 106);
assert.equal(picturePools, PDF_MODULES.length * levels.length);
fs.writeFileSync('docs/quiz-review/revised-quiz-coverage.csv', csv.join('\n') + '\n');
console.log({ modules: PDF_MODULES.length, modulesWithDrafts, completeModules, total, playable, shortages, evidenceMisses, validatedSessions, pictureItems, picturePools, missingPieceItems });
if (evidenceMisses) process.exitCode = 1;
