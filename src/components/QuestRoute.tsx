import type { QuizGameType } from '../types/lingoquest';
import { IslandBoat } from './IslandBoat';

const tasks: Record<QuizGameType, string> = {
  pictureHunt: 'Inspect an illustration',
  missingPiece: 'Complete missing wording',
  analogyMaster: 'Check a conclusion',
  crosswordGame: 'Solve a route-marker clue',
  typeHunter: 'Name a key term',
};

type Stop = { mode: QuizGameType; correct: boolean };

export function QuestRoute({ total, stops, current, passed }: {
  total: number;
  stops: Stop[];
  current?: QuizGameType;
  passed?: boolean;
}) {
  const completed = stops.length;
  const position = 100 * Math.min(completed, total) / Math.max(1, total);
  return <section className="space-y-2 rounded-2xl border-2 border-sky-700 bg-[#0c2c44] px-4 py-3 text-white" aria-label="Full Quest Mix voyage">
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <h2 className="font-display font-bold">Repair the island signs</h2>
      <p>{completed} of {total} challenges completed{passed !== undefined ? passed ? ' · Bridge restored' : ' · Bridge awaiting repair' : ''}</p>
    </div>
    <p className="text-sm text-sky-100">{current && completed < total
      ? `Stop ${completed + 1}: ${tasks[current]}. Finish the route to see which signs are ready.`
      : 'Review the signs you checked and the clues that still need work.'}</p>
    <div className="relative mx-3 h-10" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-1.5 border-b-2 border-dashed border-sky-300" />
      {Array.from({ length: total + 1 }, (_, index) => {
        const stop = stops[index - 1];
        return <span key={index} style={{ left: `${100 * index / Math.max(1, total)}%` }}
          className={`absolute bottom-0 size-3.5 -translate-x-1/2 rounded-full border-2 border-[#0c2c44] ${stop ? stop.correct ? 'bg-teal-300' : 'bg-amber-300' : index === 0 ? 'bg-teal-300' : 'bg-sky-500'}`} />;
      })}
      <svg viewBox="-35 -40 70 50" style={{ left: `${position}%` }} className="absolute bottom-2 h-9 w-11 -translate-x-1/2 overflow-visible motion-safe:transition-[left] motion-safe:duration-500">
        <IslandBoat animate={false} />
      </svg>
    </div>
    {passed !== undefined && <ol aria-label="Route stop results" className="grid gap-2 pt-2 sm:grid-cols-2">
      {stops.map((stop, index) => <li key={index} className="flex flex-wrap items-center justify-between gap-x-2 rounded-lg bg-white/10 px-2.5 py-2 text-sm">
        <span>{index + 1}. {tasks[stop.mode]}</span>
        <strong className={stop.correct ? 'text-teal-200' : 'text-amber-200'}>{stop.correct ? 'Ready' : 'Review clue'}</strong>
      </li>)}
    </ol>}
  </section>;
}
