import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LessonDiscussionGuide } from '../src/components/LessonPilotGuide';
import { LessonProse } from '../src/components/LessonProse';
import { SourceBlock } from '../src/components/SourceContent';
import { SourceLessonSections } from '../src/components/SourceLessonSections';
import { getReviewedLessonTable, LessonTable } from '../src/components/LessonTable';
import reviewedRepairs from '../src/data/curriculum/lessonTextRepairs.json';
import { loadDigitalContent } from '../src/data/curriculum/digitalContent';
import { discussionHeadings, getLessonDiscussion } from '../src/data/curriculum/lessonDiscussions';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { getDiscussionEntries } from '../src/utils/lessonLists';

test('every module has a complete discussion and a renderable source section', async () => {
  const objectives = new Set<string>();
  const repairs: Record<string, {headings?: string[]; text?: Record<string, string>}> = reviewedRepairs;
  for (const module of PDF_MODULES) {
    const guide = getLessonDiscussion(module.id);
    assert.ok(guide, module.id);
    assert.ok(guide.topic.trim() && guide.learningObjective.trim() && guide.exampleLabel.trim(), module.id);
    assert.equal(guide.steps.length, discussionHeadings.length, module.id);
    assert.ok(guide.steps[2].split(/\s+/).length >= 40, module.id);
    for (const step of guide.steps) {
      assert.ok(step.trim(), module.id);
      assert.doesNotMatch(step, /<\/?(?:p|br|div|li|span)\b/i, module.id);
    }
    assert.ok(!objectives.has(guide.learningObjective), module.id);
    objectives.add(guide.learningObjective);
    const html = renderToStaticMarkup(<LessonDiscussionGuide moduleId={module.id} discussion={guide} />);
    assert.ok(html.includes('Learning objective'), module.id);
    for (const heading of discussionHeadings) assert.ok(html.includes(heading), module.id);

    const content = await loadDigitalContent(module.pdfLesson!);
    for (const section of content.sourceSections?.filter(section => section.kind === 'discussion') ?? []) {
      const ids = section.entries.flatMap(entry => entry.blockIds);
      assert.ok(ids.every(id => content.blocks[id]), module.id);
      const entries = getDiscussionEntries(section.entries, content.blocks, module.id);
      const blocks = entries.flatMap(entry => entry.blocks);
      assert.ok(blocks.length > 0, module.id);
      assert.ok(blocks.filter(block => block.type === 'heading').every(block => repairs[module.id]?.headings?.includes(block.id)), module.id);
      assert.ok(Object.keys(repairs[module.id]?.text ?? {}).every(id => content.blocks[id]), module.id);
      assert.equal(new Set(blocks.map(block => block.id)).size, blocks.length, module.id);
      assert.ok(blocks.every(block => !/^[•●▪◦‣–—-]+$/.test(block.text ?? '')), module.id);
    }
  }
  assert.equal(objectives.size, PDF_MODULES.length);
});

test('every generated PDF completion actually hides its answer in a blank', () => {
  for (const module of PDF_MODULES) for (const question of module.quizQuestions) {
    const displayed = question.assessmentStyle === 'restore-excerpt' ? question.answer : question.contextSentence;
    assert.match(displayed ?? '', /________/, question.id);
    if (question.source?.answerSpans?.length === 2) {
      assert.match(displayed ?? '', /\[1\] ________/, question.id);
      assert.match(displayed ?? '', /\[2\] ________/, question.id);
    }
    if (question.assessmentStyle === 'restore-excerpt') {
      assert.ok(question.options?.every(option => option.includes('________')), question.id);
    }
  }
});


test('reviewed inline emphasis stays in the same paragraph and unexpected HTML stays inert', () => {
  const html = renderToStaticMarkup(<LessonProse text={'Mara said, <strong>“I will leave.”</strong> Later, Jo said <u>that Mara would leave</u> <em>soon</em>. <script>alert(1)</script>'} />);
  assert.match(html, /^<p>Mara said, <strong>.*<\/strong> Later, Jo said <u>.*<\/u> <em>soon<\/em>\./);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.endsWith('</p>'));
});

test('extracted heading styles cannot break a quote or turn wrapped prose into a section heading', () => {
  const entries = [{page: 1, blockIds: ['first', 'second', 'third']}];
  const blocks = getDiscussionEntries(entries, {
    first: {type: 'paragraph', page: 1, text: 'Jo explained, “She needs more prac-'},
    second: {type: 'heading', page: 1, text: 'tice before the show.”'},
    third: {type: 'heading', page: 1, text: 'A well-known example.'},
  }, 'sample')[0].blocks;
  assert.deepEqual(blocks.map(block => [block.type, block.text]), [
    ['paragraph', 'Jo explained, “She needs more practice before the show.”'],
    ['paragraph', 'A well-known example.'],
  ]);
  assert.match(renderToStaticMarkup(<SourceBlock block={{type: 'heading', page: 1, text: '“A quotation.”'}} />), /^<p\b/);
});

test('repaired direct speech and conditional notes are standalone prose', async () => {
  for (const [id, expected] of [['g7-q1-m6', /shouted, <strong>“Ouch!/], ['g9-q1-w3', /<u>If it rains<\/u>, <strong>you will get wet<\/strong>\./]] as const) {
    const module = PDF_MODULES.find(module => module.id === id)!;
    const content = await loadDigitalContent(module.pdfLesson!);
    const blocks = getDiscussionEntries(content.sourceSections![0].entries, content.blocks, id).flatMap(entry => entry.blocks);
    const text = blocks.filter(block => block.type === 'paragraph').map(block => block.text).join(' ');
    assert.match(text, expected, id);
    assert.doesNotMatch(text, /sample comic strip|see the illustrations alongside|Sen- tences|ha- bitual/i, id);
  }
});


test('every extracted discussion table uses a complete reviewed layout', async () => {
  const inspected = new Set<string>();
  for (const module of PDF_MODULES) {
    const content = await loadDigitalContent(module.pdfLesson!);
    for (const section of content.sourceSections?.filter(section => section.kind === 'discussion') ?? []) {
      const blocks = getDiscussionEntries(section.entries, content.blocks, module.id).flatMap(entry => entry.blocks);
      for (const block of blocks.filter(block => block.type === 'table')) {
        const layout = getReviewedLessonTable(block.id);
        assert.ok(layout, `${module.id}: ${block.id}`);
        assert.ok(!inspected.has(block.id), block.id);
        inspected.add(block.id);
        const html = renderToStaticMarkup(<LessonTable blockId={block.id} />);
        assert.doesNotMatch(html, /Tehloew|apffleec|lq-table-reading|�/i, block.id);
        if (layout.kind === 'table') {
          assert.ok(layout.headers.every(Boolean) && layout.rows.length > 0, block.id);
          assert.ok(layout.rows.every(row => row.length === layout.headers.length && row.every(Boolean)), block.id);
          assert.match(html, /<thead>.*scope="col"/, block.id);
        } else if (layout.kind === 'outline') {
          assert.match(html, /<ol[^>]*>.*<li>.*<ol[^>]*>.*<li>.*<ol/, block.id);
          assert.match(html, /library/i, block.id);
        }
      }
    }
  }
  assert.ok(inspected.has('b253d4a5822321c25e6c'));
  assert.ok(inspected.has('73875f1fd06c5d108057'));
});

test('a raw table cannot render without a reviewed layout', () => {
  const html = renderToStaticMarkup(
    <SourceBlock block={{type: 'table', page: 1, rows: [['Unknown cell']]}} blockId="unknown-table" />,
  );
  assert.equal(html, '');
});


test('all 106 lessons render the detailed discussion and every illustration target together', async () => {
  let checkedLinks = 0;
  for (const module of PDF_MODULES) {
    const content = await loadDigitalContent(module.pdfLesson!);
    const html = renderToStaticMarkup(<SourceLessonSections module={module} content={content} retry={() => {}} />);
    const reading = html.split('<aside')[0];
    assert.match(reading, /<h3[^>]+id="lesson-detailed-discussion"[^>]*>Detailed discussion and examples<\/h3><article/, module.id);
    assert.doesNotMatch(reading, /Source notes and examples|Show more illustrations|role="tablist"/, module.id);
    assert.equal((reading.match(/<details\b/g) ?? []).length, 1, module.id);
    assert.match(reading, /href="#lesson-worked-example"/, module.id);

    const destinations = [...html.matchAll(/\sid="(lesson-[^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(destinations).size, destinations.length, module.id);
    const links = [...html.matchAll(/href="#(lesson-[^"]+)"/g)].map(match => match[1]);
    for (const id of links) assert.ok(destinations.includes(id), `${module.id} has a missing destination for ${id}`);
    const illustrations = destinations.filter(id => id.startsWith('lesson-illustration-'));
    for (const id of illustrations) assert.ok(links.includes(id), `${module.id} has an illustration without a direct link`);
    if (module.id === 'g8-q2-m3') assert.ok(illustrations.length > 3, 'figures after the old display limit are mounted');
    checkedLinks += illustrations.length;
  }
  assert.equal(checkedLinks, 144);
});
