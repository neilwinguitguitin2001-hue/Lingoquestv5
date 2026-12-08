import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PictureHuntBoard } from '../src/components/PictureHuntBoard';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { QUIZ_CATALOGUE } from '../src/data/curriculum/quizCatalogue';
import { buildRevisedQuiz } from '../src/data/curriculum/revisedQuizQuestions';
import { visualVerbalQuiz } from '../src/data/curriculum/visualVerbalQuiz';
import type { QuizQuestion } from '../src/types/lingoquest';

const levels = ['easy','moderate','hard'] as const;
const catalogueTotals = { learner:[0,0,0], revised:[0,0,0] };
const rows: string[] = [];
const directCounts = { learner: 0, revised: 0 };
const interactiveCounts = { learner: 0, revised: 0 };
const spriteFiles = new Set<string>();
const noop = () => {};

function count(bank: QuizQuestion[], catalogue: keyof typeof catalogueTotals, moduleId: string) {
 return levels.map(level=>{
  const totals = [0,0,0];
  const questions = bank.filter(question=>question.type==='pictureHunt' && question.difficulty===level);
  assert.ok(questions.length >= 5, `${catalogue} ${moduleId} ${level}`);
  for (const question of questions) {
   const options = question.pictureOptions ?? [];
   assert.ok(question.prompt.trim(), question.id);
   assert.ok(options.length >= 2, question.id);
   assert.equal(new Set(options.map(option => option.id)).size, options.length, question.id);
   assert.equal(options.filter(option => option.id === question.answer).length, 1, question.id);
   const html = renderToStaticMarkup(<PictureHuntBoard question={question} selectedId="" removedIds={[]}
    locked={false} busy={false} onSelect={noop} onSubmit={noop} />);
   assert.doesNotMatch(html, /> Correct|<mark|data-hunt-format=/,question.id);
   const direct = html.includes('data-hunt-direct-answer');
   if (direct) directCounts[catalogue]++;
   assert.equal((html.match(/type="radio"/g) ?? []).length, direct ? 0 : question.pictureOptions?.length, question.id);
   for (const match of html.matchAll(/\/media\/picture-hunt\/([a-z0-9-]+\.webp)/g)) spriteFiles.add(match[1]);
   if (html.split('<fieldset')[0].includes('aria-pressed="false"')) interactiveCounts[catalogue]++;
   if (!direct) assert.doesNotMatch(html.split('<fieldset')[0], /aria-pressed="false"/, question.id);
   const art = [...html.matchAll(/data-hunt-question-art="([^"]+)"/g)].map(match=>match[1]);
   assert.ok(art.length <= 1, 'Multiple evidence visuals for ' + question.id);
   assert.doesNotMatch(html, /data-hunt-scenario|coastal-clue-(?:formats|objects)\.webp/, question.id);
   const category = !art.length ? 2 : art[0] === 'panels' ? 1 : 0;
   totals[category]++;
   catalogueTotals[catalogue][category]++;
  }
  return totals.join(' + ');
 }).join(' / ');
}

// Independently read the visible source labels for the reported examples.
const adventure = visualVerbalQuiz.find(item => item.prompt.startsWith('How many Adventure books'))!;
const rose = visualVerbalQuiz.find(item => item.prompt.includes('Section Rose?'))!;
const campus = visualVerbalQuiz.find(item => item.prompt.startsWith('Select the place directly above'))!;
assert.equal(adventure.answer, '12');
assert.match(adventure.clueGraphic?.transcript ?? '', /Adventure 12/);
const tableLabels = rose.clueGraphic?.labels ?? [];
const totalColumn = tableLabels.find(label => label.text === 'Total')?.x;
const roseRow = tableLabels.find(label => label.text === 'Rose')?.y;
assert.equal(tableLabels.find(label => label.x === totalColumn && label.y === roseRow)?.text, rose.answer);
const gate = campus.clueGraphic?.labels?.find(label => label.text === 'Gate');
const above = campus.clueGraphic?.labels?.find(label => label.x === gate?.x && label.y < (gate?.y ?? 0));
assert.equal(above?.text, campus.answer);

for (const module of PDF_MODULES) {
 const learner = count(QUIZ_CATALOGUE[module.id].questions,'learner',module.id);
 const revised = count(buildRevisedQuiz(module),'revised',module.id);
 rows.push(`| ${module.id} | ${module.title.replace(/\|/g,'\\|')} | ${learner} | ${revised} |`);
}
assert.equal(rows.length,106);
for (const name of spriteFiles) {
 const file = fs.readFileSync(`public/media/picture-hunt/${name}`);
 assert.equal(file.toString('ascii', 8, 12), 'WEBP', name);
}
const summary = Object.entries(catalogueTotals).map(([name, [visual,objects,formatted]]) =>
 `| ${name === 'learner' ? 'Source-linked learner catalogue' : 'Revised admin simulation'} | ${visual+objects+formatted} | ${visual} | ${objects} | ${formatted} |`);
console.log([
 '# Picture Hunt visual evidence audit',
 '',
 'The audit rendered every Picture Hunt question in both repository banks across 106 modules and three difficulty levels. Picture Hunt rounds within Full Quest Mix use the same board. Signed-in learner rounds load their questions from Supabase, so the learner counts below describe the repository catalogue.',
 '',
 '| Catalogue | Total | Source illustration or data | Evidence panels | Text or answer choices |',
 '|---|---:|---:|---:|---:|',
 ...summary,
 '',
 'The evidence area keeps source images, diagrams, exact data comparisons, and authored panels. Text clues use the source wording without stock pictures or inferred scenes. Exact matching illustrations can still appear on answer cards when the options have comparable art.',
 '',
 'Each level shows source illustration/data + evidence panels + text or answer choices. The levels appear as Easy / Moderate / Hard.',
 '',
 `Direct diagram answers appear on ${directCounts.learner} learner-catalogue questions and ${directCounts.revised} revised-catalogue questions.`,
 `Selectable evidence controls appear on ${interactiveCounts.learner} learner-catalogue questions and ${interactiveCounts.revised} revised-catalogue questions. Other items can use text, picture choices, or source images without selectable details.`,
 '',
 'Every rendered question was checked for a nonempty prompt, unique option IDs, one keyed answer, a single evidence panel at most, and no selectable evidence for questions that require choices.',
 '',
 'Grade 8 Quarter 2 Module 1 received a content review against the authored diagrams. The Adventure bar reaches 12 and Rose’s Total cell reads 45. Both use answer choices. The campus map asks the learner to select the Library directly above the Gate.',
 '',
 '| Module | Lesson | Learner E / M / H | Revised admin E / M / H |',
 '|---|---|---:|---:|',
 ...rows,'',
].join('\n'));
console.log({ modules:rows.length, catalogueTotals, interactiveCounts, directCounts, verifiedSpriteSheets:spriteFiles.size });
