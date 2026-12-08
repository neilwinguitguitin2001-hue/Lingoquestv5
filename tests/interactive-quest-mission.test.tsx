import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { InteractiveQuestChallenge, MissingPieceTiles } from '../src/components/InteractiveQuestChallenge';
import { QuestRoute } from '../src/components/QuestRoute';
import { missionPictures, missionScenarios, visualVerbalMission } from '../src/data/curriculum/visualVerbalMission';
import { clozeSegments, isQuizAnswerCorrect, maskQuizQuestionForPlay } from '../src/utils/quizResponses';

test('the mission has five solo challenges and two distinct challenges per mixed mode', () => {
  for (const mode of ['pictureHunt', 'analogyMaster', 'missingPiece'] as const) {
    assert.equal(visualVerbalMission(mode).length, 5);
  }
  const mix = visualVerbalMission('all');
  assert.equal(new Set(mix.map(question => question.id)).size, 10);
  for (const mode of new Set(mix.map(question => question.type))) {
    assert.equal(mix.filter(question => question.type === mode).length, 2);
  }
  assert.equal(new Set(mix.map(question => question.type)).size, 5);
});

test('paired challenges require the correct detail and claim together', () => {
  for (const mode of ['pictureHunt', 'analogyMaster'] as const) {
    for (const question of visualVerbalMission(mode)) {
      const picture = missionPictures[question.id];
      const scenario = missionScenarios[question.id];
      const first = picture?.labels ?? scenario.choices;
      const second = picture?.choices ?? scenario.clues;
      const responses = first.flatMap(detail => second.map(clue => `${detail} | ${clue}`));
      assert.deepEqual(responses.filter(response => isQuizAnswerCorrect(question, response)), [question.answer]);
      const html = renderToStaticMarkup(<InteractiveQuestChallenge question={question} locked={false} onSubmit={() => {}} />);
      assert.match(html, /<fieldset/);
      if (picture) {
        assert.equal(picture.art.length, picture.labels.length);
        assert.equal([...html.matchAll(/class="lq-mission-clue-art" style="background-position:[^"]+"/g)].length, picture.labels.length);
      }
      assert.match(html, /disabled=""[^>]*>Submit both choices/);
    }
  }
});

test('word tiles expose editable blanks and the voyage reflects round progress and result', () => {
  const question = visualVerbalMission('missingPiece')[4];
  assert.equal(clozeSegments(question.contextSentence!).filter(part => part.gap).length, 2);
  const html = renderToStaticMarkup(<MissingPieceTiles question={question} locked={false} splitPairs selection="direction / "
    removed={[]} onSelect={() => {}} onSubmit={() => {}} />);
  assert.match(html, /Blank 1: direction/);
  assert.match(html, /Blank 2: empty/);
  assert.match(html, /disabled=""[^>]*>Submit sentence/);
  assert.match(renderToStaticMarkup(<QuestRoute stops={Array.from({ length: 3 }, () => ({ mode: 'missingPiece', correct: true }))} total={10} />), /3 of 10 challenges completed/);
  assert.match(renderToStaticMarkup(<QuestRoute stops={[]} total={10} passed />), /Bridge restored/);
  assert.match(renderToStaticMarkup(<QuestRoute stops={[]} total={10} passed={false} />), /Bridge awaiting repair/);
});

test('regular missing-piece rounds render a whole paired answer as one draggable piece', () => {
  const question = visualVerbalMission('missingPiece')[4];
  const html = renderToStaticMarkup(<MissingPieceTiles question={question} locked={false}
    selection="direction / an image" removed={['size / a sound']} onSelect={() => {}} onSubmit={() => {}} />);
  assert.match(html, /Blank 1: direction/);
  assert.match(html, /Blank 2: an image/);
  assert.match(html, /class="lq-word-piece" aria-pressed="true" draggable="true"/);
  assert.doesNotMatch(html, /size \/ a sound|disabled=""[^>]*>Submit sentence/);
});

test('Missing Piece renders a usable socket for short and missing blanks in stored questions', () => {
  const question = visualVerbalMission('missingPiece')[0];
  const selected = question.options![0];
  for (const contextSentence of ['Choose this word: ____.', 'Read the description and choose a word.']) {
    const html = renderToStaticMarkup(<MissingPieceTiles question={{ ...question, contextSentence }}
      locked={false} selection={selected} removed={[]} onSelect={() => {}} onSubmit={() => {}} />);
    assert.match(html, /aria-label="Blank 1: /);
    assert.match(html, /draggable="true"/);
    assert.doesNotMatch(html, /disabled=""[^>]*>Submit sentence/);
  }
});

test('staff practice hides the key while preserving the shapes used by student inputs', () => {
  const question = visualVerbalMission('missingPiece')[0];
  const original = { ...question, answer: 'Café / Blue-7', hint: 'Private clue' };
  const display = maskQuizQuestionForPlay(original);
  assert.equal(display.answer, '•••• / ••••-•');
  assert.equal(display.hint, undefined);
  assert.equal(display.explanation, '');
  assert.deepEqual(display.options, original.options);
  assert.equal(display.timeLimitSeconds, original.timeLimitSeconds);
  assert.ok(isQuizAnswerCorrect(original, 'café/blue-7'));
});
