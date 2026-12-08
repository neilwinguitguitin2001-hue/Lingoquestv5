import { useId, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { missionPictures, missionScenarios, type MissionClueArt } from '../data/curriculum/visualVerbalMission';
import type { QuizQuestion } from '../types/lingoquest';
import { clozeSegments, completeClozeContext } from '../utils/quizResponses';

// The three-by-three atlas is ordered left to right, top to bottom.
const clueArtPositions: Record<MissionClueArt, string> = {
  vest: '0% 0%', boat: '50% 0%', clock: '100% 0%',
  drop: '0% 50%', book: '50% 50%', bell: '100% 50%',
  aid: '0% 100%', crossing: '50% 100%', clock9: '100% 100%',
};
const choiceClass = 'min-h-11 min-w-0 rounded-xl border-2 px-2 py-2 sm:px-3 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-default';
const submitClass = 'min-h-11 rounded-xl bg-sky-800 px-5 py-2 text-sm font-bold text-white hover:bg-sky-900 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700';

function Choice({ selected, children, onClick, disabled }: {
  selected: boolean; children: ReactNode; onClick: () => void; disabled: boolean;
}) {
  return <button type="button" aria-pressed={selected} disabled={disabled}
    onClick={onClick} className={`${choiceClass} ${selected ? 'border-sky-700 bg-sky-100 text-sky-950' : 'border-slate-200 bg-white text-slate-900 enabled:hover:border-sky-500'}`}>
    {children}
  </button>;
}

export function InteractiveQuestChallenge({ question, locked, onSubmit }: {
  question: QuizQuestion; locked: boolean; onSubmit: (value: string) => void;
}) {
  const [firstPick, setFirstPick] = useState('');
  const [secondPick, setSecondPick] = useState('');
  const picture = missionPictures[question.id];
  const scenario = missionScenarios[question.id];
  if (!picture && !scenario) return null;

  const layout = picture ? 'lg:grid-cols-[1.2fr_1fr]' : 'sm:grid-cols-2';

  return <div className={`grid gap-4 ${layout}`}>
    {picture ? <fieldset className="min-w-0 rounded-2xl border-2 border-teal-600 bg-teal-50 p-3 sm:p-4" disabled={locked}>
      <legend className="px-2 font-bold text-teal-950">1. Choose the illustrated clue</legend>
      <div className="lq-mission-noticeboard">
        <p className="mb-3 text-center font-display text-base font-bold">{picture.scene}</p>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {picture.labels.map((label, index) => (
            <button key={label} type="button" aria-pressed={firstPick === label} disabled={locked}
              onClick={() => setFirstPick(label)} className="lq-mission-clue">
              <span aria-hidden="true" className="lq-mission-clue-window">
                <span className="lq-mission-clue-art" style={{ backgroundPosition: clueArtPositions[picture.art[index]] }} />
                {firstPick === label && <span className="lq-mission-clue-marker"><Check size={13} strokeWidth={3} /></span>}
              </span>
              <span className="lq-mission-clue-label">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </fieldset> : scenario && <fieldset className="min-w-0 space-y-2 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4" disabled={locked}>
      <legend className="px-2 font-bold text-sky-950">1. Choose a conclusion</legend>
      <p className="mb-3 text-sm leading-relaxed text-slate-800">{scenario.scene}</p>
      {scenario.choices.map(choice => <div key={choice} className="grid"><Choice selected={firstPick === choice} disabled={locked} onClick={() => setFirstPick(choice)}>{choice}</Choice></div>)}
    </fieldset>}
    <fieldset className="min-w-0 space-y-2 rounded-2xl border-2 border-slate-200 p-4" disabled={locked}>
      <legend className="px-2 font-bold text-sky-950">{picture ? '2. Choose the caption' : '2. Choose the supporting clue'}</legend>
      {(picture?.choices ?? scenario?.clues ?? []).map(choice => <div key={choice} className="grid"><Choice selected={secondPick === choice} disabled={locked} onClick={() => setSecondPick(choice)}>{choice}</Choice></div>)}
      {!locked && <button type="button" disabled={!firstPick || !secondPick} onClick={() => onSubmit(`${firstPick} | ${secondPick}`)} className={submitClass}>Submit both choices</button>}
    </fieldset>
  </div>;
}

const patternTileColors = {
  red: 'border-rose-500 bg-rose-100 text-rose-950',
  blue: 'border-sky-500 bg-sky-100 text-sky-950',
  yellow: 'border-amber-500 bg-amber-100 text-amber-950',
  green: 'border-emerald-500 bg-emerald-100 text-emerald-950',
};

function ColorPattern({ context }: { context?: string }) {
  const sequence = context?.match(/tiles:\s*((?:(?:red|blue|yellow|green),?\s*){3,})/i)?.[1];
  if (!sequence) return null;
  const colors = sequence.toLowerCase().match(/red|blue|yellow|green/g) as (keyof typeof patternTileColors)[];
  return <ol className="flex flex-wrap gap-2" aria-label="Color pattern shown in the clue">
    {colors.map((color, index) => <li key={index} className={`rounded-lg border-2 px-2.5 py-1.5 text-sm font-bold capitalize ${patternTileColors[color]}`}>{color}</li>)}
  </ol>;
}

export function MissingPieceTiles({ question, locked, selection, removed, splitPairs = false,
  outcome, revealAnswer, onSelect, onSubmit }: {
  question: QuizQuestion; locked: boolean; selection: string; removed: readonly string[];
  splitPairs?: boolean; outcome?: 'correct' | 'incorrect' | 'timeout'; revealAnswer?: boolean;
  onSelect: (response: string) => void; onSubmit: (response: string) => void;
}) {
  const [slot, setSlot] = useState(0);
  const helpId = useId();
  const parts = clozeSegments(completeClozeContext(question.contextSentence), selection);
  const gaps = parts.filter(part => part.gap);
  const options = (question.options ?? []).filter(option => !removed.includes(option));
  const optionParts = options.map(option => option.split(/\s*\/\s*/));
  const separate = splitPairs && gaps.length > 1 && optionParts.every(option => option.length === gaps.length);
  const tileSets = separate
    ? gaps.map((_, index) => [...new Set(optionParts.map(option => option[index]))])
    : [options];
  const activeSlot = separate ? slot : 0;
  const picks = separate ? selection.split(/\s*\/\s*/) : [selection];
  const completed = tileSets.every((tiles, index) => tiles.includes(picks[index])) && !removed.includes(selection);

  function place(value: string, index: number) {
    if (locked || !tileSets[index]?.includes(value)) return;
    const next = tileSets.map((_, position) => position === index ? value : picks[position] ?? '');
    onSelect(next.join(' / '));
    setSlot(Math.min(index + 1, tileSets.length - 1));
  }

  return <div className="lq-piece-game space-y-4" aria-describedby={helpId}>
    <ColorPattern context={question.contextSentence}/>
    {parts.length > 0 && <div className="lq-piece-board text-base leading-loose sm:text-lg">
      {parts.map((part, index) => {
        if (!part.gap) return <span key={index}>{part.text}</span>;
        const blank = gaps.indexOf(part);
        const position = separate ? blank : 0;
        const value = separate ? picks[blank] : part.value;
        return <button key={index} type="button" disabled={locked} aria-pressed={activeSlot === position}
          aria-label={`Blank ${blank + 1}: ${value || 'empty'}`}
          onClick={() => setSlot(position)} onDragOver={event => { if (!locked) event.preventDefault(); }}
          onDrop={event => { event.preventDefault(); place(event.dataTransfer.getData('text/plain'), position); }}
          className="lq-piece-socket">
          {value ? <span key={value} className="lq-piece-inlay">{value}</span> : `Blank ${blank + 1}`}
        </button>;
      })}
    </div>}
    <div className="lq-piece-tray">
      <p id={helpId} className="text-sm font-medium text-slate-700">
        {separate ? `Choose a piece for blank ${activeSlot + 1}. Tap a blank to change it.`
          : gaps.length ? 'Tap a piece or drag it into the sentence.' : 'Choose a puzzle piece to complete the clue.'}
      </p>
      <div className="flex flex-wrap gap-3 pt-2" role="group" aria-label="Word puzzle pieces">
        {tileSets[activeSlot].map(tile => {
          const placed = picks[activeSlot] === tile;
          const fits = !separate && revealAnswer && tile.toLowerCase() === question.answer.toLowerCase();
          const result = fits ? 'correct' : placed && outcome !== 'timeout' && !separate ? outcome : undefined;
          return <button key={tile} type="button" className="lq-word-piece" data-quiz-outcome={result}
            aria-pressed={placed} disabled={locked} draggable={!locked && gaps.length > 0}
            onDragStart={event => event.dataTransfer.setData('text/plain', tile)}
            onClick={() => place(tile, activeSlot)}>
            {tile}
            {result && <span className="lq-word-piece-result">{result === 'correct' ? 'Fits' : 'Incorrect'}</span>}
          </button>;
        })}
      </div>
    </div>
    {!locked && <button type="button" disabled={!completed} onClick={() => onSubmit(selection)} className={submitClass}>Submit sentence</button>}
  </div>;
}
