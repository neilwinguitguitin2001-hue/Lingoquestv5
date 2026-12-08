import { HomeArchipelagoScene } from './HomeArchipelagoScene';
import { IslandBoat } from './IslandBoat';

const routes = {
  easy: {
    label: 'Sheltered bay',
    description: 'Follow the buoys through calm water.',
    path: 'M45 186 C140 169 252 197 345 186',
    boat: [119, 180],
    color: '#9aefdd',
  },
  moderate: {
    label: 'Reef passage',
    description: 'Sail around the reef before reaching shore.',
    path: 'M45 186 C110 173 121 213 176 217 C260 223 285 214 345 186',
    boat: [176, 217],
    color: '#ffdf89',
  },
  hard: {
    label: 'Open water',
    description: 'Cross the currents on the way to the island.',
    path: 'M45 186 C98 160 111 235 175 234 S230 217 270 223 S321 219 345 186',
    boat: [270, 223],
    color: '#ffc3bd',
  },
} as const;

export function QuizDifficultyScene({
  quarter,
  difficulty,
}: {
  quarter: number;
  difficulty: keyof typeof routes;
}) {
  const route = routes[difficulty];
  const [boatX, boatY] = route.boat;

  return (
    <figure className="lq-quiz-setup-route" data-level={difficulty}>
      <HomeArchipelagoScene quarter={quarter} routeOverlay={
        <>
          {difficulty === 'moderate' && (
            <g transform="translate(220 195)">
              <ellipse rx="35" ry="11" fill="#72dfd0" opacity=".34"/>
              <path d="M-28 3l9-10 9 9 10-15 13 12 7-5 10 9Z" fill="#326e82" stroke="#a1ded4" strokeWidth="1.4"/>
            </g>
          )}
          {difficulty === 'hard' && (
            <path className="lq-quiz-route-currents"
              d="M68 216q20-8 42 0t42 0m24-19q19-8 38 0t38 0m14 8q14-7 29-2t30-6m-113 45q16-6 33-1t35-3"
              fill="none" stroke="#94dfff" strokeWidth="2" strokeLinecap="round"/>
          )}
          <path d={route.path} fill="none" stroke="#05293f" strokeWidth="5" opacity=".67"/>
          <path d={route.path} fill="none" stroke={route.color} strokeWidth="2"
            strokeLinecap="round" strokeDasharray={difficulty === 'hard' ? '8 6' : '3 6'}/>
          {difficulty === 'easy' && (
            <path d="M52 183v-12m-4 13h8m139 2v-12m-4 13h8m92 3v-12m-4 13h8"
              stroke="#ffeeaa" strokeWidth="2" strokeLinecap="round"/>
          )}
          <circle cx="345" cy="186" r="5" fill="#09364a" stroke={route.color} strokeWidth="2"/>
          <g className="lq-quiz-setup-boat" style={{ transform: `translate(${boatX}px, ${boatY}px)` }}>
            <path className="lq-quiz-setup-wake"
              d={difficulty === 'hard'
                ? 'M-40 3q17 5 45 2m-49 4q17 4 39 1m-39 5q13 4 31 1'
                : 'M-30 7q14 4 31 2m-35 3q10 4 24 2'}
              fill="none" stroke="#e3fff4" strokeWidth="1.5" strokeLinecap="round"/>
            <IslandBoat/>
          </g>
        </>
      }/>
      <figcaption className="lq-quiz-route-caption">
        <strong>{route.label}</strong>
        <span>{route.description}</span>
      </figcaption>
    </figure>
  );
}
