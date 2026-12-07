import { useId, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { IslandBoat } from './IslandBoat';

type Outcome = 'perfect' | 'passed' | 'practice';

const pennants = [
  { x: 285, y: 44, color: '#ffe18a' }, { x: 315, y: 35, color: '#5de3b6' },
  { x: 349, y: 31, color: '#ff8270' }, { x: 382, y: 33, color: '#ffe18a' },
  { x: 416, y: 40, color: '#7ae0ff' }, { x: 447, y: 51, color: '#ff8270' },
] as const;

const perfectSparkles = [[249,44],[297,89],[344,74],[405,90],[470,35],[493,68]] as const;

const confettiFlights = [
  { x: -76, rise: 42, drop: 43, turn: -120 },
  { x: 38, rise: 79, drop: 38, turn: 170 },
  { x: 108, rise: 58, drop: 72, turn: 210 },
  { x: -43, rise: 67, drop: 76, turn: -190 },
  { x: 87, rise: 33, drop: 36, turn: 125 },
  { x: -106, rise: 26, drop: 86, turn: -150 },
  { x: 128, rise: 46, drop: 94, turn: 230 },
  { x: 7, rise: 57, drop: 65, turn: -130 },
  { x: -19, rise: 88, drop: 43, turn: -215 },
  { x: 62, rise: 96, drop: 90, turn: 185 },
  { x: -128, rise: 46, drop: 70, turn: -235 },
  { x: 151, rise: 60, drop: 63, turn: 260 },
  { x: -67, rise: 83, drop: 58, turn: -165 },
  { x: 109, rise: 83, drop: 39, turn: 155 },
] as const;

function QuizFinishConfetti({ perfect }: { perfect: boolean }) {
  const flights = perfect ? confettiFlights : confettiFlights.slice(0, 8);
  return (
    <g className="lq-quiz-finish-confetti" stroke="#174c60" strokeWidth=".55" strokeLinejoin="round">
      {[198, 522].map((origin, side) => (
        <g key={origin} transform={`translate(${origin} 132)`}>
          {flights.map(({ x, rise, drop, turn }, index) => {
            const direction = side === 0 ? 1 : -1;
            return (
              <path
                key={x}
                className="lq-quiz-finish-confetti-piece"
                d={index % 3 === 0 ? 'M-4-3h8L0 5Z' : 'M-2.5-4.5h5v9h-5Z'}
                fill={pennants[(index + side * 2) % pennants.length].color}
                style={{
                  '--confetti-x': `${x * direction}px`,
                  '--confetti-rise': `${-rise}px`,
                  '--confetti-drop': `${drop}px`,
                  '--confetti-turn': `${turn * direction}deg`,
                  '--confetti-delay': `${420 + index * 21 + side * 50}ms`,
                } as CSSProperties}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
}

function Palm({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-3 2Q3-27 18-48" fill="none" stroke="#573f2c" strokeWidth="7" />
      <path d="M-2 0Q4-27 18-47" fill="none" stroke="#bc8e51" strokeWidth="3" />
      <path d="M17-48C9-68-10-67-21-57C-4-60 7-54 17-48ZM17-48C-1-56-19-45-23-32C-10-42 2-44 17-48ZM17-48C20-65 37-70 50-61C34-62 25-53 17-48ZM17-48C36-58 53-49 57-34C45-43 34-46 17-48ZM17-48C28-48 38-32 31-18C27-32 24-39 17-48Z"
        fill="#3cc684" stroke="#165e55" strokeWidth="1.8" />
    </g>
  );
}

/** A one-shot arrival followed by gentle ambient motion. */
export function QuizFinishScene({ outcome }: { outcome: Outcome }) {
  const id = useId();
  const passed = outcome !== 'practice';
  const [paused, setPaused] = useState(false);
  const motionLabel = paused ? 'Resume scene motion' : 'Pause scene motion';

  return (
    <div className="lq-quiz-finish-scene relative" data-quiz-outcome={outcome} data-paused={paused}>
      <svg viewBox="0 0 720 252" className="block w-full" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`${id}-sky`} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#07598f" />
            <stop offset="1" stopColor="#96e5ea" />
          </linearGradient>
          <linearGradient id={`${id}-sea`} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#159bbc" />
            <stop offset="1" stopColor="#07536d" />
          </linearGradient>
          <path id={`${id}-far-waves`} d="M10 139q15-3 30 0m39 21q18-5 36 0m18-26q14-2 28 0m-13 41q15-4 30 0" />
          <path id={`${id}-near-waves`} d="M-8 221c22-6 47-6 68 0m37 14c22-5 49-5 67 0m18-31c18-5 37-5 54 0M40 196q18-4 35 0m55-12q16-4 32 0m17 59q23-5 46 0" />
        </defs>
        <path d="M0 0H720V252H0Z" fill={`url(#${id}-sky)`} />
        <circle cx="566" cy="60" r="31" fill={passed ? '#ffe393' : '#fff3cf'} />
        <path d="M0 123L68 90Q93 74 122 94L166 119 217 100 295 135H0ZM720 128L655 91Q634 78 610 93L536 132H720Z" fill="#237ea0" opacity=".65" />
        <path d="M73 54c3-10 13-13 24-9 6-13 25-12 30 0 14-2 22 4 25 9ZM466 87c8-11 17-12 27-8 4-11 24-12 31-1 16-2 22 1 27 9Z" fill="#ddf8f5" opacity=".7" />
        <path d="M0 121H720V252H0Z" fill={`url(#${id}-sea)`} />
        <g fill="none" stroke="#a1eedf" strokeLinecap="round">
          <g className="lq-quiz-finish-far-waves" strokeOpacity=".33" strokeWidth="1.6">
            {[0, 180, 360, 540, 720].map(x => <use key={x} href={`#${id}-far-waves`} x={x} />)}
          </g>
          <g className="lq-quiz-finish-near-waves" strokeOpacity=".55" strokeWidth="2.5">
            {[0, 240, 480, 720].map(x => <use key={x} href={`#${id}-near-waves`} x={x} />)}
          </g>
        </g>

        <g stroke="#185b5d" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M0 135Q45 112 104 131L145 155Q170 163 214 168Q203 195 150 202Q70 211 0 184Z" fill="#efd397" />
          <path d="M0 137Q44 97 97 116Q124 124 149 150Q157 159 179 166Q116 188 60 167Q26 158 0 163Z" fill="#21966f" />
          <path d="M720 134Q657 111 606 132L572 155Q555 164 503 168Q521 199 579 201Q655 205 720 180Z" fill="#efd397" />
          <path d="M720 133Q669 94 624 113Q592 130 573 151Q562 160 537 168Q582 185 637 168Q674 155 720 160Z" fill="#21966f" />
        </g>
        <Palm x={98} y={146} />
        <Palm x={47} y={147} scale={.72} />
        <Palm x={622} y={145} />
        <Palm x={667} y={146} scale={.71} />

        <g className={passed ? 'lq-quiz-finish-bridge' : undefined} strokeLinecap="round" strokeLinejoin="round">
          <path d="M186 157L246 156M474 156L534 157" stroke="#523c27" strokeWidth="12" />
          <path d="M186 154L246 153M474 153L534 154" stroke="#dfad63" strokeWidth="5" />
          {passed && (
            <g className="lq-quiz-finish-span">
              <path d="M246 156Q357 170 474 156" fill="none" stroke="#543824" strokeWidth="13" />
              <path d="M246 153Q357 166 474 153" fill="none" stroke="#ffd77c" strokeWidth="6" />
              <path d="M224 137Q361 85 499 137M224 137v25m275-25v25M259 125v30m40-41v44m41-50v52m40-52v52m40-46v45m40-32v28" fill="none" stroke="#ffe6ae" strokeWidth="2.5" />
            </g>
          )}
          <path d="M204 140v30m312-30v30" stroke="#6d492c" strokeWidth="6" />
        </g>

        {outcome === 'perfect' && (
          <g className="lq-quiz-finish-pennants" stroke="#173c50" strokeWidth="1.5">
            <path d="M273 49Q360 11 459 56" fill="none" stroke="#fff2c7" strokeWidth="2" />
            {pennants.map(({ x, y, color }) => (
              <path key={x} d={`M${x - 7} ${y}l15-2-6 14z`} fill={color} />
            ))}
          </g>
        )}
        {outcome === 'perfect' && (
          <g className="lq-quiz-finish-sparkles" fill="#fff1a9">
            {perfectSparkles.map(([x, y]) => (
              <path key={x} d={`M${x} ${y - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z`} />
            ))}
          </g>
        )}

        <g transform={`translate(${passed ? 559 : 166} 218)`}>
          <g className="lq-quiz-finish-arrival">
            <path className="lq-quiz-finish-wake" d="M-55 8q32 10 70 4m-62 4q20 6 41 4" stroke="#b3eee3" strokeWidth="2" fill="none" strokeLinecap="round" />
            <g transform="scale(1.12)"><IslandBoat /></g>
          </g>
        </g>
        {passed && <QuizFinishConfetti perfect={outcome === 'perfect'} />}
      </svg>
      <button
        type="button"
        onClick={() => setPaused(value => !value)}
        aria-label={motionLabel}
        title={motionLabel}
        className="absolute right-2 top-2 hidden size-11 place-items-center rounded-full border border-sky-200/70 bg-sky-950/85 text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:grid sm:right-3 sm:top-3"
      >
        {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}
