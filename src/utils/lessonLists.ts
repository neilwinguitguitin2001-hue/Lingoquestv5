import type {DigitalBlock, DigitalContent, SourceSection} from '../data/curriculum/digitalContent';
import reviewed from '../data/curriculum/lessonTextRepairs.json';

// The extraction sometimes emits a list marker at the end of the preceding block.
const bullet = '[•●▪◦‣]';
const endingBullet = new RegExp('(?:\\s*' + bullet + ')+$');
const startingBullet = new RegExp('^' + bullet);
const startsNumber = /^\d{1,2}[.)](?:\s|(?=[A-Z]))/;

export function repairDiscussionMarkers<T extends { type: string; text?: string }>(blocks: T[]) {
  let pending = false;
  return blocks.map(block => {
    if (block.type !== 'paragraph' || !block.text) {
      pending = false;
      return block;
    }
    const text = block.text.trim();
    const trailing = endingBullet.test(text);
    const body = text.replace(endingBullet, '').trimEnd();
    const prefix = pending && body && !startingBullet.test(body) && !startsNumber.test(body) && !/^[A-Z][.)]\s/.test(body) ? '• ' : '';
    pending = trailing;
    return { ...block, text: prefix + body };
  });
}

type ListPart = { kind: 'text' | 'bullet' | 'number'; text: string; number?: number };

export function splitDiscussionList(text: string): ListPart[] {
  const marks = [...text.matchAll(/([•●▪◦‣])|(?:^|\s)(\d{1,2})([.)])(?:[ \t]+|(?=[A-Z]))/g)];
  const numbers = marks.filter(match => match[2]);
  const accepted = marks.filter(match => {
    if (match[1]) return true;
    const before = text.slice(0, match.index);
    if (!before.trim() || /\n[ \t]*$/.test(before + match[0].slice(0, 1))) return true;
    const index = numbers.indexOf(match);
    const n = Number(match[2]);
    const sequential = Number(numbers[index - 1]?.[2]) === n - 1 || Number(numbers[index + 1]?.[2]) === n + 1;
    return sequential && /[:.!?;]\s*$/.test(before);
  });
  if (!accepted.length) return [{ kind: 'text', text }];
  const parts: ListPart[] = [];
  const intro = text.slice(0, accepted[0].index).trim();
  if (intro) parts.push({ kind: 'text', text: intro });
  accepted.forEach((match, index) => {
    const body = text.slice(match.index! + match[0].length, accepted[index + 1]?.index).trim();
    if (body) parts.push(match[1] ? { kind: 'bullet', text: body } : { kind: 'number', text: body, number: Number(match[2]) });
  });
  return parts;
}

// These lists were extracted in column order, leaving some markers after their text.
export const discussionListRepairs: Record<string, Record<string, string>> = {
  'g10-q1-m5': {
    '989e34ec0b7206bb3d5d': '▪ date of copyright ▪ date of publication ▪ date of revision or edition ▪ dates of sources cited ▪ date of patent or trademark',
  },
  'g9-q2-m2': {
    '1623bc069e513aba3782': '▪ Stories',
    '2f79ddac498330846301': '▪ Dramas',
    'b5f97239bd44143da6a8': '▪ Expository Essays or Articles ▪ Instructions or Directions ▪ Encyclopedias or Other Reference Texts',
  },
};


type DiscussionBlock = DigitalBlock & {id: string};
type ReviewedText = {headings?: string[]; text?: Record<string, string>};
const repairs: Record<string, ReviewedText> = reviewed;
// Source labels embedded in extracted teaching paragraphs. Keep the surrounding lesson text.
const embeddedCredits: Record<string, RegExp> = {
  'fa90c434236fd32b284e': /Photo was\s+taken from DOH website\.\s*Source:[\s\S]*$/,
  'a3fb04448a1a0e1af4ee': /\(Source:\s*"Mine Boy Quizzes"[^)]*\)/g,
  '1308e9fff43a123236c8': /(?:Source:\s*https:\/\/\S+|Source:\s*Eastwood, John\.[\s\S]*$)/g,
  '67c693e6a5188a30f655': /\(source:[^)]*\)/i,
  'a671943f9e7e1dc733d8': /Source:[\s\S]*$/,
  'a170879ec5f96a31eece': /\(Source:[^)]*\)/i,
  '120ed7bad707f577cf1d': /\(Source:[^)]*\)/i,
  'a84fd28ebc12238090de': /\(Source:[^)]*\)/i,
  '62219de2ea740a01f14a': /[\s\S]+/,
  'fbbd413d0cfcefa93439': /[\s\S]+/,
  '755ccd311f8fedea3260': /\(\s*Source:[^)]*\)/,
  'd50cd85f7514aafea788': /\(Source:[^)]*\)/,
  '8521676a25f60efff736': /\(Source:[^)]*\)/,
  'c3a316a33c5bea8114c7': /Source:[\s\S]*$/,
};

const figureCredits: Partial<Record<string, readonly string[]>> = {
  'g7-q1-m6': ['Reported speech handout, Ingles Carmelitas.', 'Eastwood, John. Oxford Guide to English Grammar.'],
  'g7-q1-m7': ['Softschools. “Phrases Examples.”'],
  'g7-q4-m1': ['Scribbr. “What Is Academic Writing? | Dos and Don’ts for Students.”', 'Abstract examples, npsri.net.'],
  'g8-q3-m3': ['Maps of India, “Drug Abuse: Causes and Solutions.”', 'TES, lesson cited in the module.', 'Richmond Vale Academy, “6 Main Causes of Poverty in the World.”'],
  'g9-q1-w2': ['EF English Resources. “Zero Conditional.”'],
  'g9-q1-w3': ['EF English Resources. “Type 1 Conditional.”'],
  'g9-q3-w7': ['PubMed Central, PMC3026599.', 'Speech excerpt cited in the module, 2:51–4:14.'],
  'g9-q3-w8': ['Emma Watson, HeForShe speech. The module cites the excerpt at 5:12–7:21 in its linked recording.'],
  'g10-q1-m2': ['SkillsYouNeed.com. Pie graph explanation, 2020.', 'Google Sites. Pictograph definition cited in the module.'],
  'g10-q1-m4': ['My Reading Desk. “Summary: The Gorgon’s Head.” 2016.'],
  'g10-q4-m1': ['GradeSaver. “Mine Boy Quizzes.” 2021.'],
  'g8-q1-m2': ['DepEd Caraga, caraga.deped.gov.ph.', 'Philippine Journal of Science, philjournalsci.dost.gov.ph.'],
  'g8-q4-m2': [
    'UNSW Sydney Library. “Primary and Secondary Sources.”',
    'World Health Organization. “COVID-19 Emergency Committee Highlights Need for Response Efforts Over Long Term.”',
    'Banerjee, D. “The COVID-19 Outbreak: The Crucial Role Psychiatrists Can Play.” Asian Journal of Psychiatry, 2020.',
  ],
  'g10-q1-m5': ['Philippines Department of Health, www.doh.gov.ph.', 'World Health Organization, covid19.who.int.', 'ClipartMax, www.clipartmax.com.'],
};

export function getLessonFigureCredits(moduleId: string) {
  return figureCredits[moduleId];
}

const standaloneMarker = /^(?:[•●▪◦‣–—-]+|(?:\d{1,2}|[A-Z])[.)])$/;
const activityHeading = /^(?:activity(?:\s+\d+)?|answer key|assessment|what i (?:know|have learned|can do))\s*[.:]?$/i;
const wrappedWords = [
  'prac-tice', 'ex-press', 'some-thing', 'equip-ment', 'stu-dents', 'sen-tences',
  'ha-bitual', 'extra-ordinary', 'sub-topic',
];
const wordJoin = new RegExp(`\\b(${wrappedWords.map(word => word.replace('-', '-\\s*')).join('|')})\\b`, 'gi');
const printOnly = /^(?:sample comic strip\s*:?|see the illustrations alongside\.?|(?:see|study|refer to) the (?:illustration|figure|picture|diagram) (?:above|below)(?: to [^.?!]*)?[.!]?|take a look at the pictures below[.!]?)$/i;

export function normalizeLessonMarkers(text: string) {
  return text
    .replace(/[\uf0b7\uf0a7\uf076\uf0d8]/g, '•')
    .replace(/\uf0fc/g, '• ✓ ')
    .replace(/\uf0b4/g, '• ✗ ');
}

function cleanExtractedText(text: string) {
  return normalizeLessonMarkers(text)
    .replace(/\u00ad/g, '')
    .replace(wordJoin, word => word.replace(/-\s*/, ''))
    .replace(/\b(non|well|peer|real|off|paper|research|prejudice|turn|sure|all)-\s+(?=(?:fictional|verbal|developed|known|reviewed|life|topic|based|free|taking|fire|knowing)\b)/gi, '$1-')
    .replace(/\bIn the illustration (?:above|below),\s*/gi, 'In the story, ')
    .replace(/(?:^|(?<=[.!?])\s+)(?:See|Study|Refer to) the (?:illustration|picture|diagram|figure) (?:above|below)(?: to [^.!?]*)?[.!](?=\s|$)/gi, ' ')
    .trim();
}

function joinContinuation(previous: DiscussionBlock | undefined, text: string) {
  if (previous?.type !== 'paragraph' || !previous.text) return;
  const last = previous.text.trimEnd();
  if (last.endsWith('-')) {
    const combined = `${last} ${text}`;
    const repaired = cleanExtractedText(combined);
    if (combined !== repaired) return repaired;
  }
  const openQuote = (last.match(/“/g)?.length ?? 0) > (last.match(/”/g)?.length ?? 0);
  const midSentence = /^[a-z]/.test(text) && /\s/.test(last) && /[\p{L}\p{N},]$/u.test(last);
  if ((openQuote || midSentence) && !/^(?:example|note|sentence|step|lesson|figure|table)\s+[a-z0-9]+\s*:/i.test(text)) {
    return `${last} ${text}`;
  }
}

export function getDiscussionEntries(
  entries: SourceSection['entries'],
  blocks: DigitalContent['blocks'],
  moduleId: string,
) {
  const seenIds = new Set<string>();
  const seenParagraphs = new Set<string>();
  const repair = repairs[moduleId];
  const headings = new Set(repair?.headings);
  let activityPage: number | undefined;
  return entries.flatMap(entry => {
    const reading: DiscussionBlock[] = [];
    for (const id of entry.blockIds) {
      const block = blocks[id];
      if (!block || seenIds.has(id) || block.page === activityPage) continue;
      seenIds.add(id);
      if (block.type === 'figure' || block.type === 'diagram') continue;
      const editorialText = repair?.text?.[id];
      if (block.type === 'table' && editorialText === undefined) {
        if (block.rows?.some(row => row.some(cell => cell.trim()))) reading.push({...block, id});
        continue;
      }
      const sourceText = editorialText ?? discussionListRepairs[moduleId]?.[id] ?? block.text ?? '';
      const credit = embeddedCredits[id];
      const text = cleanExtractedText(credit ? sourceText.replace(credit, '') : sourceText);
      if (activityHeading.test(text)) {
        activityPage = block.page;
        continue;
      }
      if (!text || standaloneMarker.test(text) || printOnly.test(text)) continue;
      const type = headings.has(id) ? 'heading' : 'paragraph';
      const key = text.replace(/\s+/g, ' ').toLowerCase();
      if (type === 'paragraph' && key.length >= 80) {
        if (seenParagraphs.has(key)) continue;
        seenParagraphs.add(key);
      }
      const previous = reading.at(-1);
      const joined = type === 'paragraph' ? joinContinuation(previous, text) : undefined;
      if (joined && previous) {
        previous.text = joined;
      } else {
        reading.push({...block, id, type, text});
      }
    }
    const repaired = repairDiscussionMarkers(reading).filter(block => block.type === 'table' || block.text);
    return repaired.length ? [{page: entry.page, blocks: repaired}] : [];
  });
}
