import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getModuleVideoExplainer } from '../src/components/ModuleVideoExplainer';
import { SourceLessonSections } from '../src/components/SourceLessonSections';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';

test('the four videos appear only in their matching PDF lessons with packaged captions', () => {
  const expected = new Set(['g7-q1-m5', 'g8-q2-m1', 'g9-q1-w5', 'g10-q1-m4']);
  const ids = [];
  for (const module of PDF_MODULES) {
    const explainer = getModuleVideoExplainer(module.id, module.pdfLesson!.source.sha256);
    if (!explainer) continue;
    ids.push(module.id);
    assert.equal(getModuleVideoExplainer(module.id, 'replaced-source'), undefined);
    const html = renderToStaticMarkup(<SourceLessonSections module={module} retry={() => {}} />);
    const path = `/video/lessons/${module.id}-explainer`;
    assert.ok(html.includes(`src="${path}.mp4"`), module.id);
    assert.ok(html.includes(`src="${path}.en.vtt"`), module.id);
    assert.match(html, /Read the video transcript/);
    assert.doesNotMatch(html, /<video[^>]*\b(?:autoplay|controls)=/i);
    assert.match(html, /does not affect your score or lesson completion/);
    const media = new URL(`../public${path}`, import.meta.url);
    assert.equal(readFileSync(new URL(media.href + '.mp4')).toString('ascii', 4, 8), 'ftyp');
    assert.ok(readFileSync(new URL(media.href + '.jpg')).length > 1000);
    const captions = readFileSync(new URL(media.href + '.en.vtt'), 'utf8');
    assert.match(captions, /^WEBVTT\n/);
    assert.equal(captions.match(/ --> /g)?.length, 16, module.id);
  }
  assert.deepEqual(new Set(ids), expected);
});
