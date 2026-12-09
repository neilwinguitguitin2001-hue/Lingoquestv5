import React from 'react';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnswerKeyList } from '../src/components/AnswerKeyCard';
import { PictureHuntBoard } from '../src/components/PictureHuntBoard';
import { pictureHuntChoiceArt, pictureHuntNoticeEvidence, pictureHuntPassageScene, pictureHuntScenario } from '../src/data/curriculum/pictureHuntEvidence';
import { pictureHuntScene, pictureHuntSetting } from '../src/data/curriculum/pictureHuntScenes';
import { pictureHuntPrompt } from '../src/data/curriculum/pictureHuntPrompt';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { buildRevisedQuiz } from '../src/data/curriculum/revisedQuizQuestions';
import { createSourceGameSession } from '../src/utils/sourceGameSession';

const module = PDF_MODULES.find(item => item.id === 'g7-q1-m1')!;
const bank = buildRevisedQuiz(module);
const question = bank.find(item => item.type === 'pictureHunt' && item.sourceGraphic?.quizVisual?.kind === 'pair'
 && item.sourceGraphic.quizVisual.items[0] === 'Wheel')!;
const props = {
 question, topic: module.title, removedIds:[], locked:false, busy:false, selectedId:'',
 onSelect:()=>{},onSubmit:()=>{},
};

test('the illustrated Grade 7 pilot supplies five distinct pairs at every level', () => {
 for (const level of ['easy','moderate','hard'] as const) {
  assert.equal(bank.filter(item=>item.type==='pictureHunt' && item.difficulty===level).length,8);
  const round = createSourceGameSession(module,bank,'pictureHunt',level,()=>.5,new Set(),true);
  assert.equal(round?.length,5);
  assert.equal(new Set(round?.map(item=>item.sourceGraphic?.transcript)).size,5);
  assert.ok(round?.every(item=>item.pictureOptions?.every(choice=>choice.sourceGraphic?.quizVisual?.kind==='pair')));
 }
});

test('picture choices remain editable until explicit submission and removed options cannot be submitted', () => {
 const html = renderToStaticMarkup(<PictureHuntBoard {...props}/>);
 assert.equal((html.match(/type="radio"/g) ?? []).length,4);
 assert.match(html,/<button type="submit" disabled=""/);
 assert.doesNotMatch(html,/> Correct/);
 const selected = renderToStaticMarkup(<PictureHuntBoard {...props} selectedId={question.answer}/>);
 assert.match(selected,/checked=""/);
 assert.doesNotMatch(selected,/<button type="submit" disabled=""/);
 const removed = renderToStaticMarkup(<PictureHuntBoard {...props} selectedId={question.answer} removedIds={[question.answer]}/>);
 assert.match(removed,/<button type="submit" disabled=""/);
 const locked = renderToStaticMarkup(<PictureHuntBoard {...props} selectedId={question.answer} locked/>);
 assert.doesNotMatch(locked,/> Correct/);
 assert.doesNotMatch(locked,/Submit Answer/);
 const educator = renderToStaticMarkup(<PictureHuntBoard {...props} selectedId={question.answer} locked showAnswer/>);
 assert.match(educator,/> Correct/);
});

test('changing a pick does not grade it and submitting sends only the last available choice', () => {
 type Control = {
  children?: React.ReactNode;
  type?: string;
  value?: string;
  onChange?: () => void;
  onSubmit?: (event: { preventDefault: () => void }) => void;
 };
 const controls = (node: React.ReactNode): React.ReactElement<Control>[] =>
  React.Children.toArray(node).flatMap(child => {
   if (!React.isValidElement<Control>(child)) return [];
   return [child,...controls(child.props.children)];
  });
 const submitted: string[] = [];
 let selection = '';
 const board = (removedIds: string[] = []) => PictureHuntBoard({
  ...props, removedIds, selectedId:selection,
  onSelect:id=>{ selection=id; },
  onSubmit:id=>{ submitted.push(id); },
 });
 const radios = controls(board()).filter(node=>node.props.type === 'radio');
 radios[0].props.onChange?.();
 radios[2].props.onChange?.();
 assert.equal(selection,radios[2].props.value);
 assert.deepEqual(submitted,[]);
 board([selection]).props.onSubmit({preventDefault(){}});
 assert.deepEqual(submitted,[]);
 board().props.onSubmit({preventDefault(){}});
 assert.deepEqual(submitted,[selection]);
});


test('every illustrated analogy label resolves to a packaged WebP scene', () => {
 const sheets = new Set<string>();
 for (const item of bank.filter(q=>q.type==='pictureHunt')) {
  for (const graphic of [item.sourceGraphic,...item.pictureOptions!.map(option=>option.sourceGraphic)]) {
   assert.equal(graphic?.quizVisual?.kind,'pair');
   if (graphic?.quizVisual?.kind!=='pair') continue;
   for (const label of graphic.quizVisual.items) {
    const scene=pictureHuntScene(label);
    assert.ok(scene,label);
    assert.ok(scene.column>=0 && scene.column<4 && scene.row>=0 && scene.row<scene.rows,label);
    sheets.add(scene.sheet);
   }
  }
 }
 const setting=pictureHuntSetting('Library footfall', 'The library logged 18 visits.');
 assert.equal(setting,'School library');
 sheets.add(pictureHuntScene(setting!)!.sheet);
 assert.equal(pictureHuntSetting('Unmatched clue', 'The library loaned a book.'),undefined);
 for (const sheet of sheets) {
  const bytes=readFileSync(new URL(`../public/media/picture-hunt/${sheet}.webp`,import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'RIFF',sheet);
  assert.equal(bytes.toString('ascii',8,12),'WEBP',sheet);
 }
});


test('notice illustrations require a matching setting in the clue text', () => {
 assert.equal(pictureHuntSetting('Sports report','The clip shows one goal.'),undefined);
 assert.equal(pictureHuntSetting('Workshop fee','One parent wants a smaller fee.'),undefined);
 assert.equal(pictureHuntSetting('Library cover','The title is pale yellow on white.'),undefined);
 assert.equal(pictureHuntSetting('Basketball schedule','Find the basketball match times.'),'Sports court');
 assert.equal(pictureHuntSetting('Borrowing reminder','Laptops go to the front desk. Library books go in the cart.'),'Library front desk');
 assert.notDeepEqual(pictureHuntScene('Smile'),pictureHuntScene('Happy'));
});

test('legacy labels without authored artwork render as readable answer choices', () => {
 const option = {id:'legacy',sceneId:'ancient_scroll' as const,label:'Edited statement',
  caption:'',conceptVisual:{tokens:['Edited statement'],variant:0}};
 const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={{
  ...question,sourceGraphic:undefined,contextSentence:'Read this caption.',pictureOptions:[option],
 }}/>);
 assert.match(html,/Edited statement/);
 assert.doesNotMatch(html,/data-hunt-question-art="format"/);
 assert.doesNotMatch(html.split("<fieldset")[1],/Inspect pictures|data-picture-scene/);
});

test('notice data becomes a chart only when the displayed evidence matches', () => {
 const notice = {kind:'notice' as const,title:'Library footfall',
  message:'At one branch, 18 visits after 4 p.m. were logged on Thursday, up from 9 the Thursday before.'};
 const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={{
  ...question,sourceGraphic:{type:'diagram',page:1,quizVisual:notice},
 }}/>);
 assert.match(html,/Visits after 4 p\.m\./);
 assert.match(html,/Previous Thursday/);
 assert.doesNotMatch(html,/> Correct/);
 assert.equal(pictureHuntNoticeEvidence(notice.title,'Later closing helped more students visit the library.'),undefined);
 const schedule = pictureHuntNoticeEvidence('Practice rooms','9 a.m. Choir — Birch. 10 a.m. Drama — Cedar. 1 p.m. Strings — Maple.');
 assert.equal(schedule?.kind,'schedule');
});

test('all visible answers have comparable artwork or remain text, regardless of the key', () => {
 const labels = ['Night','Day','Happy','Sad'];
 const options = labels.map((label,index) => ({
  id:String(index),sceneId:'ancient_scroll' as const,label,caption:'',
 }));
 const base = {...question,sourceGraphic:undefined,contextSentence:'Choose the matching word.',pictureOptions:options};
 const illustrate = (answer: string) => renderToStaticMarkup(<PictureHuntBoard {...props} question={{...base,answer}}/>);
 assert.match(illustrate('0'),/Inspect pictures/);
 assert.match(illustrate('0'),/media\/picture-hunt\/weather\.webp/);
 assert.equal(illustrate('0'),illustrate('2'));
 assert.equal(pictureHuntChoiceArt([...options.slice(0,3),{...options[3],label:'Unmapped'}]),undefined);
 assert.equal(pictureHuntPassageScene('If the children miss the bus, they will be late.',options),'Bus stop');
 assert.equal(pictureHuntPassageScene('If the children miss the bus, they will be late.',[{...options[0],label:'bus'}]),undefined);
});


test('issue-classification clues show their original source without inferred scenery', () => {
 const module = PDF_MODULES.find(item => item.id === 'g8-q3-m3')!;
 const bank = buildRevisedQuiz(module).filter(item => item.type === 'pictureHunt');
 for (const level of ['easy', 'moderate', 'hard']) {
  const pool = bank.filter(item => item.difficulty === level);
  assert.equal(pool.length, 10);
  for (const item of pool) {
   const notice = item.sourceGraphic?.quizVisual;
   assert.equal(notice?.kind, 'notice');
   if (notice?.kind !== 'notice') continue;
   const scene = pictureHuntScenario(notice.title, notice.message);
   assert.ok(scene, notice.title);
   const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={item} />);
   assert.doesNotMatch(html, /data-hunt-scenario|coastal-clue-scenes\.webp/);

   assert.doesNotMatch(html, /> Correct|The emphasis is on honesty/);
   if (notice.title === 'Found wallet') {
    assert.match(html, /wallet/i);
    assert.match(html, /Choose an answer/);
   }
  }
 }
 assert.equal(pictureHuntScenario('Found wallet', 'A speaker asks about a concert.'), undefined);
});

test('comparison sources retain their labels and wording and replace duplicate context', () => {
 const notice = {kind:'notice' as const, title:'Poster pickup',
  message:'Note A: The hallway is busiest at lunch. Note B: The club can staff a desk before class.'};
 const item = {...question, sourceGraphic:{type:'diagram' as const,page:1,quizVisual:notice},
  contextSentence:`${notice.title}. ${notice.message}`};
 const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={item}/>);
 assert.match(html, /data-hunt-clue-layout="sources"/);
 assert.match(html, />Note A</);
 assert.match(html, />Note B</);
 assert.equal(html.match(/The hallway is busiest at lunch/g)?.length,1);
 assert.match(html, /The club can staff a desk before class/);
});

test('student gap clues keep both blanks and do not use related art to distinguish an option', () => {
 const item = {...question, sourceGraphic:undefined,
  contextSentence:'Put a [1] ________ beside the [2] ________ in the hall. The ticket shows the time.',
  pictureOptions:[{id:'a',sceneId:'ancient_scroll' as const,label:'map / ticket',caption:''},
   {id:'b',sceneId:'ancient_scroll' as const,label:'photo / window',caption:''}]};
 const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={item}/>);
 assert.match(html,/data-hunt-clue-layout="editor"/);
 assert.equal(html.match(/aria-label="Blank"/g)?.length,2);
 assert.doesNotMatch(html,/data-hunt-objects/);
});

test('written observations supply actual proportional bars while claims on the same topic do not', () => {
 const evidence = pictureHuntNoticeEvidence('Book return cart',
  'The library recorded 24 late returns in the week before the move and 15 the week after.');
 assert.deepEqual(evidence, {kind:'comparison',unit:'Late returns',items:[['Week before move',24],['Week after move',15]]});
 assert.equal(pictureHuntNoticeEvidence('Book return cart','Moving the cart near the door reduced late returns.'),undefined);
});

test('prompt-only questions do not receive placeholder artwork', () => {
 const base = {...question, sourceGraphic:undefined, sourceImageUrl:undefined, contextSentence:undefined};
 for (const item of [base, {...base, sourceGraphic:{type:'diagram' as const, page:1}}]) {
  const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={item}/>);
  const evidence = html.split('<fieldset')[0];
  assert.doesNotMatch(evidence, /data-hunt-question-art|coastal-clue-formats/);

  assert.doesNotMatch(evidence, /Correct|<mark/);
 }
});

test('paired notes keep the original text visible without fallback artwork', () => {
 const message = 'Note A: The event starts at nine. Note B: Volunteers should arrive before eight.';
 const item = {...question, contextSentence:undefined, sourceGraphic:{
  type:'diagram' as const, page:1, quizVisual:{kind:'notice' as const,title:'Event notices',message},
 }};
 const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={item}/>);
 assert.doesNotMatch(html,/data-hunt-question-art="format"/);
 assert.match(html, /The event starts at nine/);
 assert.match(html, /Volunteers should arrive before eight/);
});

test('a question image takes priority over fallback artwork and keeps the clue text', () => {
 const item = {...question, sourceGraphic:undefined, sourceImageUrl:'/media/picture-hunt/weather.webp',contextSentence:'Read the sky.'};
 const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={item}/>);
 assert.match(html, /data-hunt-question-art="image"/);
 assert.match(html, /Read the sky/);
 assert.doesNotMatch(html,/data-hunt-question-art="format"/);
});

test('numeric chart answers use choices and location questions use diagram targets', () => {
 const module = PDF_MODULES.find(item => item.id === 'g8-q2-m1')!;
 const questions = buildRevisedQuiz(module).filter(item => item.type === 'pictureHunt');
 const chart = questions.find(item => item.prompt.startsWith('How many Adventure books'));
 assert.ok(chart);
 const chartMarkup = renderToStaticMarkup(<PictureHuntBoard {...props} question={chart}/>);
 assert.match(chartMarkup, /type="radio" aria-label="12"/);
 assert.doesNotMatch(chartMarkup, /data-hunt-direct-answer|aria-label="Adventure"/);
 const location = questions.find(item => item.prompt.startsWith('Select the place directly above'));
 assert.ok(location);
 const mapMarkup = renderToStaticMarkup(<PictureHuntBoard {...props} question={location}/>);
 assert.match(mapMarkup, /data-hunt-direct-answer/);
 assert.match(mapMarkup, /aria-label="Library"/);
 assert.doesNotMatch(mapMarkup, /type="radio"/);
});

test('the published text-only Picture Hunt prompts describe the evidence students receive', () => {
 const corrected = PDF_MODULES.flatMap(module => buildRevisedQuiz(module))
  .filter(item => pictureHuntPrompt(item) !== item.prompt);
 assert.equal(corrected.filter(item => item.id.startsWith('g7-q3-m6-')).length, 12);
 assert.equal(corrected.filter(item => item.id.startsWith('g8-q2-m3-')).length, 20);
 for (const item of corrected) {
  assert.equal(item.sourceGraphic?.quizVisual?.kind, 'notice');
  assert.doesNotMatch(pictureHuntPrompt(item), /pictured|is shown/i);
  const masked = { ...item, answer: '•••', explanation: '' };
  assert.equal(pictureHuntPrompt(masked), pictureHuntPrompt(item));
  const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={masked}/>);
  assert.match(html, /Read the clue/);
  assert.equal((html.match(/type="radio"/g) ?? []).length, item.pictureOptions?.length);
 }
});

test('answer-only concepts have no empty evidence panel', () => {
 const html = renderToStaticMarkup(<PictureHuntBoard {...props} question={{
  ...question, sourceGraphic: undefined, contextSentence: undefined, sourceImageUrl: undefined,
 }}/>);
 assert.doesNotMatch(html, /aria-label="Question evidence"/);
 assert.match(html, /Choose a picture/);
});

test('published enrollment evidence uses real column headings and retains every value', () => {
 const module = PDF_MODULES.find(item => item.id === 'g8-q2-m1')!;
 const question = buildRevisedQuiz(module).find(item => item.id.endsWith('edited-10-pictureHunt'))!;
 const student = renderToStaticMarkup(<PictureHuntBoard {...props} question={question}/>);
 const staff = renderToStaticMarkup(<AnswerKeyList moduleTitle={module.title} questions={[question]}/>);
 for (const markup of [student, staff]) {
  assert.match(markup, /<table aria-label="Grade 8 enrollment by section"/);
  assert.equal((markup.match(/scope="col"/g) ?? []).length, 4);
  assert.equal((markup.match(/scope="row"/g) ?? []).length, 3);
  assert.match(markup, /Rose<\/th><td[^>]*>25<\/td><td[^>]*>20<\/td><td[^>]*>45<\/td>/);
 }
});
