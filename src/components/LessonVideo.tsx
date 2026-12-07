import React, { useState } from 'react';
import { ExternalLink, Play, Tv } from 'lucide-react';
import { InabelStrip } from './InabelStrip';

const heForShe = {
  id: 'gkjW9PZBRfk',
  title: 'Emma Watson at the HeForShe launch',
  provider: 'United Nations',
  transcript: 'https://www.un.int/iapr/sites/www.un.int/files/IAPR/full-transcript-of-emma-watson.pdf',
  summary: 'Watson opens the campaign by inviting more people to take part in ending gender inequality. Later, she uses experiences from her own life to illustrate how stereotypes affect people.',
};

const speechGestures = {
  id: 'Yh9B6mHqvug',
  title: 'How to use gestures and body language',
  provider: 'Toastmasters International',
  supplementary: true,
  writtenGuide: 'https://toastmasters.org/resources/public-speaking-tips/How-to-Write-and-Deliver-a-Speech',
};

type LessonVideoData = {
  id: string;
  title: string;
  provider: string;
  prompt: string;
  summary: string;
  transcript?: string;
  writtenGuide?: string;
  start?: number;
  end?: number;
  supplementary?: boolean;
  sourceReading?: { title: string; text: string };
};

const videos: Partial<Record<string, LessonVideoData>> = {
  'g7-q1-m2': {
    id: 'P_crrjX_5Uk',
    title: 'ActNow: A climate action announcement',
    provider: 'United Nations',
    supplementary: true,
    prompt: 'Notice how the characters, message, and call to action show what this public service announcement wants viewers to do.',
    summary: 'This alternative clip uses familiar animated characters to encourage viewers to try everyday climate actions.',
    sourceReading: {
      title: 'Read the lesson’s original viewing example',
      text: 'In “Heal the Earth, Heal the Future,” the campaign says people already have tools to help the planet and urges them to act together. Which parts of the message show what response the campaign wants?',
    },
  },
  'g8-q1-m2': {
    id: 'wWs-m1Gr7M0',
    title: 'Chicago 17th edition: Notes and bibliography',
    provider: 'California State University, Dominguez Hills Library',
    supplementary: true,
    prompt: 'Focus on the notes and bibliography example. Which details help a reader locate the journal article?',
    summary: 'In Chicago’s notes and bibliography system, a note identifies the work at the point of use. The bibliography lists the works with enough detail for readers to find them. For a journal article, look for the author, article title, journal title, issue details, and pages.',
  },
  // G7 Q2 Module 4, PDF p. 38.
  'g7-q2-m4': {
    id: 'oiM0x0ApVL8',
    title: 'How to paraphrase in five steps',
    provider: 'Scribbr',
    prompt: 'Watch the before-and-after example. What changes in the wording and sentence structure, and what meaning stays the same?',
    summary: 'Read the passage for meaning first. Restate it in your own words and sentence structure, compare both versions for accuracy, and credit the original source.',
  },
  'g7-q3-m2': {
    ...speechGestures,
    prompt: 'Watch Ramona Smith’s gesture demonstrations. Which movement helps the audience follow an idea?',
    summary: 'Use a movement that matches what you are saying. In a talk about two choices, point to one side for the first choice and the other side for the second. Return your hands to rest between the points.',
  },
  // G8 Q3 Module 6, PDF p. 9.
  'g8-q3-m6': {
    id: 'P8ymgFyzbDo',
    title: 'Far Over the Misty Mountains Cold',
    provider: 'Clamavi De Profundis',
    prompt: 'Listen for a conjunction joining two phrases. Notice whether the joined phrases follow the same grammatical pattern.',
    summary: 'The song gives you an opportunity to hear phrases joined in a sequence. Try the same comparison with an original example: “We came to read the story and to discuss its ending.” Both phrases begin with to plus a verb.',
  },
  'g8-q4-m6': {
    ...speechGestures,
    prompt: 'Watch how the speaker uses her hands to make a point visible. Where could one purposeful gesture help in your own speech?',
    summary: 'Choose a moment in your outline where a gesture can help the audience understand. For example, hold up two fingers before introducing two reasons, then use your words and a short pause to mark each reason.',
  },
  // G9 Q3 Week 7, PDF p. 5.
  'g9-q3-w7': {
    id: 'iCwKM6uB71I',
    title: 'Priyanka Chopra on gender inequality',
    provider: 'Variety',
    start: 171,
    end: 254,
    prompt: 'Listen to the selected excerpt. Which details come from the speaker’s experience, and what would you need to check a broader claim?',
    summary: 'Chopra describes unequal treatment she saw while growing up. An account of what someone saw is anecdotal evidence. It can illustrate a claim, while a broader claim needs evidence from more than one experience.',
  },
  // G9 Q4 Module 13, PDF pp. 8, 21.
  'g9-q4-m13': {
    id: 'b_qcAuHhJIc',
    title: 'Learn the IPA: American English consonants',
    provider: 'Rachel’s English',
    prompt: 'Watch how the speaker moves her lips and tongue when modeling different consonants.',
    summary: 'The International Phonetic Alphabet uses symbols for speech sounds. Compare /p/ and /b/: both start with the lips together, but /b/ uses voice while /p/ does not.',
  },
  // G10 Q1 Module 3, PDF p. 22.
  'g10-q1-m3': {
    id: 'Kh3peFzN3D8',
    title: 'Kwentong Jollibee: Parangal (Tribute)',
    provider: 'Jollibee Studios',
    prompt: 'Notice how dialogue, framing, and the final message suggest what the makers want viewers to feel or do.',
    summary: 'To infer purpose, identify who made the clip, which details they emphasize, and how the ending addresses the audience. Support the interpretation with a specific moment.',
  },
  // Both PDFs refer to the same 2014 speech. Use the UN upload of the event.
  'g9-q3-w8': {
    ...heForShe,
    prompt: 'Listen for the examples Watson uses to support her point. What do her personal examples show, and what would require broader evidence?',
  },
  'g10-q1-m1': {
    ...heForShe,
    prompt: 'Listen to the opening and note the campaign’s goal, who the speaker invites to take part, and what she asks them to do.',
  },
  'g10-q2-m8': {
    ...speechGestures,
    prompt: 'Watch for a gesture you could rehearse in a prepared talk or use naturally in a short reply.',
    summary: 'A prepared talk gives you time to rehearse a meaningful movement. In an impromptu answer, focus on your point and your reason. Use a natural gesture if it helps the audience follow either one.',
  },
};

export function getLessonVideo(moduleId: string) {
  return Object.hasOwn(videos, moduleId) ? videos[moduleId] : undefined;
}

export function LessonVideo({ video }: { video: NonNullable<ReturnType<typeof getLessonVideo>> }) {
  const [loaded, setLoaded] = useState(false);
  const params = new URLSearchParams({ cc_load_policy: '1', rel: '0' });
  if (video.start !== undefined) params.set('start', String(video.start));
  if (video.end !== undefined) params.set('end', String(video.end));
  return (
    <section id="lesson-watch-video" tabIndex={-1} className="lq-lesson-jump-target min-w-0 overflow-hidden rounded-xl border-2 border-[#231F20] bg-white linocut-card">
      <InabelStrip variant="emerald" label="Watch & Understand" />
      <div className="space-y-3 p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold text-slate-950">{video.title}</h2>
        <p className="text-xs font-semibold text-emerald-800">Optional · {video.supplementary ? 'Supplementary · ' : ''}{video.provider}</p>
        <p className="text-sm leading-relaxed text-slate-700">{video.prompt}</p>
        {loaded ? (
          <iframe
            className="aspect-video min-h-[200px] w-full rounded-xl bg-slate-950"
            src={`https://www.youtube-nocookie.com/embed/${video.id}?${params}`}
            title={video.title}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <div className="lq-lesson-video-poster">
            <Tv className="h-9 w-9 text-sky-200" aria-hidden="true" />
            <button type="button" onClick={() => setLoaded(true)} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-bold text-sky-950 transition-colors hover:bg-sky-100">
              <Play size={16} aria-hidden="true" /> Load YouTube player
            </button>
          </div>
        )}
        <details className="rounded-lg border border-slate-200 px-3 py-2.5">
          <summary className="cursor-pointer text-sm font-semibold text-sky-900">Read the summary</summary>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{video.summary}</p>
          {video.transcript && <a className="mt-2 inline-block text-sm font-semibold text-sky-800 underline" href={video.transcript} target="_blank" rel="noopener noreferrer">Open the transcript</a>}
          {video.writtenGuide && <a className="mt-2 inline-block text-sm font-semibold text-sky-800 underline" href={video.writtenGuide} target="_blank" rel="noopener noreferrer">Open the written guide</a>}
        </details>
        {video.sourceReading && (
          <details className="rounded-lg border border-slate-200 px-3 py-2.5">
            <summary className="cursor-pointer text-sm font-semibold text-sky-900">{video.sourceReading.title}</summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{video.sourceReading.text}</p>
          </details>
        )}
        <a className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-800 underline" href={`https://www.youtube.com/watch?v=${video.id}${video.start ? `&t=${video.start}s` : ''}`} target="_blank" rel="noopener noreferrer">
          Open on YouTube <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
