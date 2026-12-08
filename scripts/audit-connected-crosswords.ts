import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { buildCrosswordClues } from '../src/data/curriculum/connectedCrosswordClues';
import { buildRevisedQuiz } from '../src/data/curriculum/revisedQuizQuestions';
import { createCrosswordTutorial } from '../src/data/curriculum/crosswordTutorial';
import { createConnectedCrossword, crosswordCell, crosswordLetters, scoreCrossword, CROSSWORD_TIME_LIMITS } from '../src/utils/connectedCrossword';

const levels = ['easy','moderate','hard'] as const;
const sourceRoot = process.argv[2];
const normalized = (text:string) => text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const csv = ['module,level,added_clues,verified_boards,time_seconds'];
const failures:string[] = [];
const tutorial=createCrosswordTutorial();
assert.ok(tutorial,'Learn to Play needs a connected board');
const tutorialAnswers=new Set(tutorial.entries.map(entry=>entry.letters));
assert.equal(tutorialAnswers.size,5);
assert.deepEqual(createCrosswordTutorial(),tutorial,'The tutorial board should be reusable');

let count = 0;
let repairedPools = 0;
let supplement = 0;

for (const module of PDF_MODULES) {
 const bank=buildRevisedQuiz(module);
 const source=module.pdfLesson!.source;
 const sourcePages:Map<number,string>=sourceRoot?new Map(JSON.parse(fs.readFileSync(path.join(sourceRoot,source.fileId+'.json'),'utf8')).pages
  .map((page:{page:number;text:string})=>[page.page,normalized(page.text)])):new Map();
 for (const level of levels) {
  const added=buildCrosswordClues(module,level);
  supplement+=added.length;
  for (const question of [...added,...bank.filter(question=>question.difficulty===level)]) {
   assert.ok(!tutorialAnswers.has(crosswordLetters(question.answer)),`Tutorial answer overlaps ${question.id}`);
  }
  for (const question of added) {
   assert.equal(question.source?.pdfSha256,source.sha256);
   const evidence=question.source!;
   assert.ok(!sourceRoot || sourcePages.get(evidence.page)?.includes(normalized(evidence.quote)),question.id);
   assert.ok(!new RegExp(`\\b${question.answer}\\b`,'i').test(question.prompt),question.id);
  }
  let verified=0;
  for (let seed=1;seed<=8;seed++) {
   let state=seed;
   const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/2**32);
   const board=createConnectedCrossword(added.length?added:bank,level,random);
   if (!board) continue;
   assert.equal(board.entries.length,5);
   assert.equal(new Set(board.entries.map(entry=>entry.letters)).size,5);
   assert.ok(board.rows<=12 && board.columns<=12);
   assert.ok(board.entries.some(entry=>entry.direction==='Across') && board.entries.some(entry=>entry.direction==='Down'));
   for (const [index,entry] of board.entries.entries()) {
    assert.equal(entry.question.difficulty,level);
    assert.equal(entry.question.source?.fileId,source.fileId);
    assert.equal(entry.question.source?.pdfSha256,source.sha256);
    assert.ok(entry.question.source.page>0);
    assert.ok(entry.cells.some(key=>board.cells[key].entries.length>1));
    for (const [offset,key] of entry.cells.entries()) {
     assert.ok(board.cells[key].entries.includes(index));
     assert.equal(key,crosswordCell(entry.row+(entry.direction==='Down'?offset:0),entry.column+(entry.direction==='Across'?offset:0)));
    }
   }
   const values:Record<string,string>={};
   for (const entry of board.entries) entry.cells.forEach((key,i)=>{
    assert.ok(!values[key]||values[key]===entry.letters[i]);
    values[key]=entry.letters[i];
   });
   const start=board.entries[0].cells[0];
   assert.equal(scoreCrossword(board,{},75).score,0);
   assert.ok(!scoreCrossword(board,{},75).passed);
   assert.equal(scoreCrossword(board,values,75).score,5);
   assert.equal(scoreCrossword(board,values,75).percentage,100);
   const partial=scoreCrossword(board,{...values,[start]:''},75);
   assert.equal(partial.score,5-board.cells[start].entries.length);
   assert.equal(partial.passed,partial.score>=4);
   verified++;
  }
  if (verified===8) count++;
  else failures.push(`${module.id} ${level}: ${verified}/8 boards`);
  if (added.length) repairedPools++;
  csv.push(`${module.id},${level},${added.length},${verified},${CROSSWORD_TIME_LIMITS[level]}`);
 }
}

fs.writeFileSync('docs/quiz-review/connected-crossword-coverage.csv',csv.join('\n')+'\n');
console.log({tutorialAnswers:tutorialAnswers.size,modules:PDF_MODULES.length,verifiedPools:count,poolsWithNewClues:repairedPools,newClues:supplement,failures});
assert.equal(count,318);
