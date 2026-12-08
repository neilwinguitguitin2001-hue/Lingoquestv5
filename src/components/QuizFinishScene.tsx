import { QuizFinishExplorer } from './QuizFinishExplorer';
import { useEffect, useRef, type CSSProperties } from 'react';
import { HomeArchipelagoScene } from './HomeArchipelagoScene';
import { soundFX } from '../utils/soundEffects';

type Outcome = 'perfect' | 'passed' | 'practice';

const confettiColors = ['#ffe18a', '#5de3b6', '#ff8270', '#7ae0ff', '#bca7ff'];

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
  const flights = perfect ? confettiFlights : confettiFlights.slice(0, 11);
  return (
    <g className="lq-quiz-finish-confetti" stroke="#174c60" strokeWidth=".55" strokeLinejoin="round">
      {[145, 335].map((origin, side) => (
        <g key={origin} transform={`translate(${origin} 132)`}>
          {flights.map(({ x, rise, drop, turn }, index) => {
            const direction = side === 0 ? 1 : -1;
            return (
              <path
                key={x}
                className="lq-quiz-finish-confetti-piece"
                d={index % 3 === 0 ? 'M-4-3h8L0 5Z' : 'M-2.5-4.5h5v9h-5Z'}
                fill={confettiColors[(index + side * 2) % confettiColors.length]}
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

export function QuizFinishScene({ outcome, quarter = 1 }: { outcome: Outcome; quarter?: number }) {
  const playedOutcome = useRef<Outcome | null>(null);

  useEffect(() => {
    if (playedOutcome.current === outcome) return;
    playedOutcome.current = outcome;
    soundFX.playQuizFinish(outcome);
  }, [outcome]);

  return (
    <div className="lq-quiz-finish-scene" data-quiz-outcome={outcome}>
      <QuizFinishArtwork outcome={outcome} quarter={quarter} />
    </div>
  );
}

export function QuizFinishArtwork({ outcome, quarter = 1, confetti = true }: { outcome: Outcome; quarter?: number; confetti?: boolean }) {
  const passed = outcome !== 'practice';

  return (
    <HomeArchipelagoScene quarter={quarter} bridgeScene routeOverlay={
      <>
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M123 152l50 7m134 0 50-7" stroke="#613d29" strokeWidth="12"/>
          <path d="M123 149l50 7m134 0 50-7" stroke="#deb173" strokeWidth="7"/>
          <path d="M143 151v22m194-22v22" stroke="#704a30" strokeWidth="6"/>
          {passed && <g className="lq-quiz-finish-span">
            <path d="M168 161Q240 179 312 161" fill="none" stroke="#573929" strokeWidth="13"/>
            <path d="M168 155Q240 173 312 155" fill="none" stroke="#e1ad6d" strokeWidth="8"/>
            {Array.from({length: 17}, (_, i) => {
              const x = 172 + i * 8.5;
              const y = 156 + 9 * (1 - ((x - 240) / 72) ** 2);
              return <path key={x} d={`M${x} ${y - 3}l-2 6`} stroke="#916036" strokeWidth="1.2"/>;
            })}
            {[166, 203, 240, 277, 314].map(x => {
              const y = 140 + 8 * (1 - ((x - 240) / 74) ** 2);
              return <g key={x}>
                <path d={`M${x} ${y}v24`} stroke="#805434" strokeWidth="4"/>
                <path d={`M${x - 1} ${y + 2}v18`} stroke="#c78c51" strokeWidth="1"/>
              </g>;
            })}
            <path d="M166 141q17 13 37 5q17 12 37 1q20 10 37-1q20 8 37-5" fill="none" stroke="#805434" strokeWidth="3.5"/>
            <path d="M166 140q17 13 37 5q17 12 37 1q20 10 37-1q20 8 37-5" fill="none" stroke="#ffdfa2" strokeWidth="1.8"/>
          </g>}
        </g>
        <QuizFinishExplorer crossed={passed}/>
        {confetti && passed && <QuizFinishConfetti perfect={outcome === 'perfect'}/>}
      </>
    }/>
  );
}
