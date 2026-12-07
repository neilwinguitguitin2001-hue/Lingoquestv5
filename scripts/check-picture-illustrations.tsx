import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import targets from '../src/data/curriculum/quizLearningTargets.json';
import {PDF_LESSONS} from '../src/data/curriculum/pdfCurriculum';
import {loadDigitalContent} from '../src/data/curriculum/digitalContent';
import {pictureSceneFor} from '../src/data/curriculum/pictureIllustrations';
import {PictureHuntBoard} from '../src/components/PictureHuntBoard';
import {PictureHuntIllustration} from '../src/components/PictureHuntIllustration';
let anchors=0,questions=0,cards=0;
const scenes=new Set<string>();
for(const module of targets)for(const anchor of module.anchors){
 const scene=pictureSceneFor(anchor.term);assert.ok(scene,`${module.moduleId}: missing artwork for ${anchor.term}`);scenes.add(scene);
 const svg=renderToStaticMarkup(<PictureHuntIllustration term={anchor.term}/>);
 assert.ok(svg.includes(`data-picture-scene="${scene}"`));assert.ok(svg.includes('role="img"'));assert.ok(!/<image\b|https?:\/\//.test(svg.replace('http://www.w3.org/2000/svg','')));anchors++;
}
for (const module of PDF_LESSONS) {
 const data = await loadDigitalContent(module);
 const bank = data.games.filter(q => q.type === 'pictureHunt');
 for (const difficulty of ['easy', 'moderate', 'hard']) {
  assert.ok(bank.filter(q => q.difficulty === difficulty).length >= 5, `${module.id} ${difficulty}`);
 }
 for (const question of bank) {
  const options = question.pictureOptions ?? [];
  const ids = options.map(option => option.id);
  assert.ok(ids.includes(question.answer), question.id);
  assert.equal(new Set(ids).size, ids.length, question.id);
  const html = renderToStaticMarkup(<PictureHuntBoard question={question} selectedId="" removedIds={[]}
   locked={false} busy={false} onSelect={() => {}} onSubmit={() => {}} />);
  assert.equal((html.match(/data-hunt-question-art=/g) ?? []).length, 1, question.id);
  assert.equal((html.match(/type="radio"/g) ?? []).length, options.length, question.id);
  cards += options.length;
  questions++;
 }
}
assert.equal(targets.length, PDF_LESSONS.length);
console.log(`Verified ${targets.length} modules, ${anchors} source targets, ${scenes.size} illustration scenes, ${questions} Picture Hunt questions and ${cards} answer cards.`);
