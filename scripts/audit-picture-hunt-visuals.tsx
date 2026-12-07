import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PictureHuntBoard } from '../src/components/PictureHuntBoard';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { QUIZ_CATALOGUE } from '../src/data/curriculum/quizCatalogue';
import { buildRevisedQuiz } from '../src/data/curriculum/revisedQuizQuestions';
import type { QuizQuestion } from '../src/types/lingoquest';

const levels = ['easy','moderate','hard'] as const;
const catalogueTotals = { learner:[0,0,0], revised:[0,0,0] };
const rows: string[] = [];
const spriteFiles = new Set<string>();
const noop = () => {};

function count(bank: QuizQuestion[], catalogue: keyof typeof catalogueTotals, moduleId: string) {
 return levels.map(level=>{
  const totals = [0,0,0];
  const questions = bank.filter(question=>question.type==='pictureHunt' && question.difficulty===level);
  assert.ok(questions.length >= 5, `${catalogue} ${moduleId} ${level}`);
  for (const question of questions) {
   const html = renderToStaticMarkup(<PictureHuntBoard question={question} selectedId="" removedIds={[]}
    locked={false} busy={false} onSelect={noop} onSubmit={noop} />);
   assert.doesNotMatch(html, /> Correct|<mark|data-hunt-format=/,question.id);
   assert.equal((html.match(/type="radio"/g) ?? []).length,question.pictureOptions?.length,question.id);
   for (const match of html.matchAll(/\/media\/picture-hunt\/([a-z0-9-]+\.webp)/g)) spriteFiles.add(match[1]);
   const art = [...html.matchAll(/data-hunt-question-art="([^"]+)"/g)].map(match=>match[1]);
   assert.equal(art.length,1,'Expected one main illustration for ' + question.id);
   const category = art[0] === 'format' ? 2 : art[0] === 'objects' ? 1 : 0;
   totals[category]++;
   catalogueTotals[catalogue][category]++;
  }
  return totals.join(' + ');
 }).join(' / ');
}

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
 `| ${name === 'learner' ? 'Source-linked learner catalogue' : 'Revised admin simulation'} | ${visual+objects+formatted} | ${visual} | ${objects} | ${formatted} | 0 |`);
fs.writeFileSync('docs/quiz-review/picture-hunt-illustration-audit.md', [
 '# Picture Hunt visual evidence audit',
 '',
 'The audit rendered every Picture Hunt question in both repository banks across 106 modules and three difficulty levels. Picture Hunt rounds within Full Quest Mix use the same board. Signed-in learner rounds load their questions from Supabase, so the learner counts below describe the repository catalogue.',
 '',
 '| Catalogue | Total | Scene, diagram or picture | Clue-object illustration | Illustrated clue format | Missing artwork |',
 '|---|---:|---:|---:|---:|---:|',
 ...summary,
 '',
 'Every question has artwork in the evidence area. Existing pictures, scenes and charts take priority. When a clue explicitly names a drawable object, its illustration can accompany the original text. For text-based prompts, an illustration represents the kind of clue, such as a conversation, a pair of sources, a screen or a page being edited. The coastal comic artwork is shared across clue scenes, objects and formats. Original question text, chart values and answer choices are still rendered separately.',
 '',
 'Each level shows scene/diagram/picture + clue-object illustration + illustrated clue format. The levels appear as Easy / Moderate / Hard.',
 '',
 '| Module | Lesson | Learner E / M / H | Revised admin E / M / H |',
 '|---|---|---:|---:|',
 ...rows,'',
].join('\n'));
console.log({ modules:rows.length, catalogueTotals, verifiedSpriteSheets:spriteFiles.size });
