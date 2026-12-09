import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getLessonVisualCorrection, getLessonVisualKey, getRestoredLessonFigures } from '../src/components/RestoredLessonFigures';
import { SourceLessonSections } from '../src/components/SourceLessonSections';
import { loadDigitalContent } from '../src/data/curriculum/digitalContent';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { getDiscussionEntries } from '../src/utils/lessonLists';

const gradeTotals = new Map<number, number>();
let illustratedModules = 0;
let inlineIllustrations = 0;

const editorialChecks: Partial<Record<string, { corrected: RegExp; old: RegExp }>> = {
  'g7-q1-m3': { corrected: /Move the object of the active sentence into the subject position/, old: /doer of the action or subject becomes the receiver|Put ‘by’ before the direct object/ },
  'g7-q1-m4': { corrected: /often show when a simple past action happened/, old: /a year ago are used with verbs/ },
  'g7-q1-m5': { corrected: /he had eaten spaghetti/, old: /he had spaghetti for lunch/ },
  'g7-q1-m8': { corrected: /A monkey, a dog, and a carabao/, old: /A monkey a dog/ },
  'g7-q2-m7': { corrected: /The remaining 5% goes to recreation/, old: />The<\/p>/ },
  'g8-q2-m4': { corrected: /Look for the phrases that signal a similarity or a difference/, old: /found on page 6 of this module|>ideas as guided by evidence\?<\/p>/ },
  'g8-q3-m1': { corrected: /The writer stresses the mountain’s risks and the beach’s benefits/, old: /danger of falling positive evidences/ },
  'g8-q3-m6': { corrected: /Compare the locations of the two apartments/, old: />apartment\.<\/p>|neither\/nor not\/but/ },
  'g8-q4-m2': { corrected: /Group the main points, add subpoints with evidence/, old: />list of your (?:major topics|subtopics)\.<\/p>/ },
  'g8-q4-m3': { corrected: /the lives of others/, old: /the lives others/ },
  'g9-q3-w6': { corrected: /Suppose a class survey finds that 18 of 30 students/, old: /20201|smelly and snobbish/ },
  'g9-q4-m7': { corrected: /That is an example of favoritism/, old: /contest because he was because|because she had a visible/ },
  'g10-q1-m3': { corrected: /Stephen Chbosky wrote <em>The Perks of Being a Wallflower<\/em>/, old: /Perks of Being he does not|for a the purposes of the writer/ },
  'g10-q3-m1': { corrected: /A <strong>counterargument<\/strong> presents a serious objection/, old: />be defended\.<\/p>|restates argument or assertion argument/ },
  'g10-q3-m2a': { corrected: /with other nonlinear elements/, old: /with and with/ },
};

assert.ok(PDF_MODULES.length > 0, 'Published curriculum is empty');
for (const module of PDF_MODULES) {
  assert.ok(module.pdfLesson, module.id);
  const content = await loadDigitalContent(module.pdfLesson);
  const markup = renderToStaticMarkup(<SourceLessonSections module={module} content={content} retry={() => {}} />);
  const discussion = markup.slice(markup.indexOf('class="lq-lesson-reading'), markup.lastIndexOf('<details', markup.indexOf('>References</summary>')));
  assert.ok(markup.includes('data-inline-visuals="true"'), module.id);
  assert.ok(markup.includes('id="lesson-discussion-title"'), module.id);
  assert.ok(!markup.includes('Loading the full discussion'), module.id);
  assert.ok(!markup.includes(`href="${module.pdfLesson.source.url}`) && !markup.includes("Open the original module"), module.id);
  assert.ok(!/>\s*(?:Image |Article )?Source:\s*|\bSource:\s*(?:https?:|www\.|ncbi\.)/i.test(discussion), module.id);

  assert.doesNotMatch(discussion, /[\uE000-\uF8FF]/u, `Unnormalized PDF symbol in ${module.id}`);
  assert.doesNotMatch(discussion, /<(?:img|image)\b[^>]*\b(?:alt|aria-label)="Lesson illustration"/, `Generic image description in ${module.id}`);
  assert.doesNotMatch(module.title, /for through|this conflicts|prepared or impromptu on an issue/i, module.id);
  const editorial = editorialChecks[module.id];
  if (editorial) {
    assert.match(discussion, editorial.corrected, module.id);
    assert.doesNotMatch(discussion, editorial.old, module.id);
  }
  if (module.id === 'g7-q4-m6') {
    assert.doesNotMatch(discussion, />(?:characters|happen)\?<\/p>/, module.id);
  }

  const illustrations = [...markup.matchAll(/id="(lesson-illustration-[^"]+)"/g)].map(match => match[1]);
  const actual = new Set(illustrations);
  assert.equal(actual.size, illustrations.length, `Duplicate illustration in ${module.id}`);
  for (const id of illustrations) {
    assert.ok(markup.indexOf(`id="${id}"`) < markup.indexOf('>References</summary>'), `Illustration is outside the discussion in ${module.id}`);
  }

  if (module.id === 'g10-q1-m2') {
    assert.match(discussion, /<h3[^>]*>Maps<\/h3>/);
    assert.match(discussion, /A physical map shows natural features/);
    assert.match(discussion, /A political map shows places and administrative boundaries/);
    assert.doesNotMatch(discussion, /s\/map\.html|asia\/maps-of-philippines\//);
  }

  if (module.id === 'g8-q2-m1') {
    assert.equal(illustrations.length, 7, 'Grade 8 sample illustrations');
    assert.ok(markup.includes('Enrollment flowchart') && markup.includes('Rainfall infographic'));
  } else {
    const sourceEntries = content.sourceSections?.filter(section => section.kind === 'discussion').flatMap(section => section.entries) ?? [];
    for (const { page, blocks } of getDiscussionEntries(sourceEntries, content.blocks, module.id)) {
      let shortParagraphs: string[] = [];
      for (const block of [...blocks, undefined]) {
        const text = block?.text?.trim();
        if (block?.type === 'paragraph' && text && text.split(/\s+/).length <= 5 && !/[.!?]$/.test(text)) {
          shortParagraphs.push(text);
          continue;
        }
        // A run of short paragraphs with sentence continuations suggests detached PDF words.
        const suspicious = shortParagraphs.length >= 3 &&
          shortParagraphs.some(fragment => !/\s/.test(fragment)) &&
          shortParagraphs.filter(fragment => /^[a-z]|^[>✓]/.test(fragment)).length >= 2;
        assert.ok(!suspicious, `Possible PDF fragments in ${module.id}, p. ${page}: ${shortParagraphs.join(' | ')}`);
        shortParagraphs = [];
      }
    }

    const expected: string[] = [];
    const seen = new Set<string>();
    for (const section of content.sourceSections?.filter(section => section.kind === 'discussion') ?? []) {
      for (const entry of section.entries) {
        for (const id of entry.blockIds) {
          const block = content.blocks[id];
          const key = getLessonVisualKey(module.id, id, block);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          const correction = getLessonVisualCorrection(module.id, id);
          const restored = correction && !('text' in correction) ? [correction] :
            !correction && block.type === 'figure' ? getRestoredLessonFigures(module.id, block.page) : undefined;
          const anchor = `lesson-illustration-${module.id}-${id}`;
          if (restored?.length) restored.forEach((_, index) => expected.push(`${anchor}-${index + 1}`));
          else expected.push(anchor);
        }
      }
    }
    assert.deepEqual(illustrations, expected, `Illustration placement differs from the discussion order in ${module.id}`);
  }

  for (const [, path] of markup.matchAll(/(?:src|href)="(\/assets\/curriculum\/[^"]+)"/g)) {
    assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), `Missing asset ${path} for ${module.id}`);
  }
  gradeTotals.set(module.gradeLevel, (gradeTotals.get(module.gradeLevel) ?? 0) + 1);
  if (illustrations.length) illustratedModules++;
  inlineIllustrations += illustrations.length;
}

console.log(`Checked ${PDF_MODULES.length} modules across Grades 7–10 (${[...gradeTotals].map(([grade, count]) => `Grade ${grade}: ${count}`).join(', ')}).`);
console.log(`Verified ${inlineIllustrations} inline illustration placements across ${illustratedModules} modules. Other modules use their existing text, tables, or worked examples.`);
