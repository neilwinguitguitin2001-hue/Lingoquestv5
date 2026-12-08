/** The walk and greeting use separate poses so the explorer can turn toward the player at the landing. */
export function QuizFinishExplorer({ crossed }: { crossed: boolean }) {
  return (
    <g transform={`translate(${crossed ? 357 : 123} 149)`}>
      <g className={crossed ? 'lq-quiz-finish-crossing' : undefined}>
        <ellipse cy="1" rx="7" ry="1.6" fill="#173346" opacity=".29"/>
        {crossed && <g className="lq-explorer-profile">
          <g transform="translate(-2 -15)">
            <g className="lq-explorer-stride lq-explorer-stride-back">
              <path d="M0 0l1 7-1 6" fill="none" stroke="#28536a" strokeWidth="3.7" strokeLinecap="round"/>
              <path d="M-1 13h4" stroke="#623d2b" strokeWidth="3.4" strokeLinecap="round"/>
            </g>
          </g>
          <g transform="translate(2 -15)">
            <g className="lq-explorer-stride">
              <path d="M0 0l2 7-2 6" fill="none" stroke="#417590" strokeWidth="3.8" strokeLinecap="round"/>
              <path d="M-1 13h4" stroke="#754931" strokeWidth="3.4" strokeLinecap="round"/>
            </g>
          </g>
          <rect x="-12" y="-28" width="10" height="14" rx="4" fill="#bd693d"/>
          <rect x="-12" y="-23" width="6" height="7" rx="2" fill="#e58950"/>
          <path d="M-10-25h5m-4 4h2" stroke="#ffd07c" strokeWidth="1.1" strokeLinecap="round"/>
          <path d="M-5-24q4-5 9-1l2 10q-5 4-11 0Z" fill="#2ea48c"/>
          <g transform="translate(1 -23)">
            <path className="lq-explorer-stride lq-explorer-stride-back" d="M0 0l1 4 4 3" fill="none" stroke="#d79369" strokeWidth="3" strokeLinecap="round"/>
          </g>
          <path d="M-4-32q1-6 8-4l3 5 2 1-2 2q-3 6-8 2-4-1-3-6Z" fill="#e9a67a"/>
          <path d="M-5-31q-1-6 6-6l2 2-4 2-1 4Z" fill="#393232"/>
          <circle cx="5" cy="-31" r=".8" fill="#282737"/>
          <path d="M-6-36q0-7 7-7 6 0 7 5l4 1q0 2-5 2H-7Z" fill="#ffd269"/>
          <path d="M-5-37l12-2" stroke="#c28a36" strokeWidth="1.2"/>
        </g>}
        <g className={crossed ? 'lq-explorer-greeting lq-explorer-arrived' : 'lq-explorer-greeting'}>
          <g className="lq-explorer-idle">
          <path d="M-11-24q0-5 5-5h12q5 0 5 5v11H-11Z" fill="#bd693d"/>
          <path d="M-11-22h4v7h-4m18-7h4v7H7" fill="#e58950"/>
          <path d="M-3-15v12m6-12v12" stroke="#3b6a82" strokeWidth="3.6" strokeLinecap="round"/>
          <path d="M-5-2h3m4 0h3" stroke="#754931" strokeWidth="3.4" strokeLinecap="round"/>
          <path d="M-6-24q6-5 12 0l1 10q-7 3-14 0Z" fill="#2ea48c"/>
          <path d="M-5-24l2 7m8-7-2 7" stroke="#ffd07c" strokeWidth="1.4" strokeLinecap="round"/>
          <path d="M-5-23l-3 5 1 3" fill="none" stroke="#d79369" strokeWidth="3" strokeLinecap="round"/>
          <g transform="translate(5 -23)">
            <g className="lq-explorer-wave">
              <path d="M0 0l4 3 4-6" fill="none" stroke="#d79369" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M8-3l1-3m-1 3-1-3" stroke="#d79369" strokeWidth="1.5" strokeLinecap="round"/>
            </g>
          </g>
          <circle cx="-8" cy="-31" r="2" fill="#d99369"/>
          <circle cx="8" cy="-31" r="2" fill="#d99369"/>
          <rect x="-8" y="-39" width="16" height="15" rx="6.7" fill="#e9a67a"/>
          <path d="M-7-31q-2-6 5-8l6 1 3 4q-4 1-7-2-2 4-7 5Z" fill="#393232"/>
          <path d="M-8-36q0-7 8-7 7 0 8 7l3 1q-3 2-11 1-8 1-11-1Z" fill="#ffd269"/>
          <path d="M-7-36h14" stroke="#bd8437" strokeWidth="1.2"/>
          <g className="lq-explorer-eyes">
            <ellipse cx="-3" cy="-32" rx="1.45" ry="1.9" fill="#fff7e3"/>
            <ellipse cx="3" cy="-32" rx="1.45" ry="1.9" fill="#fff7e3"/>
            <path d="M-3-32.4v.8m6-.8v.8" stroke="#282737" strokeWidth="1.3" strokeLinecap="round"/>
          </g>
          <path d="M-5.4-29h.8m9.2 0h.8" stroke="#d97868" strokeWidth="1.35" strokeLinecap="round"/>
          <path d="M-3-28h6q-1 3.9-3 3.9T-3-28Z" fill="#773e34"/>
          <path d="M-2.5-28h5l-.65 1.15h-3.7Z" fill="#fff8e4"/>
          </g>
        </g>
      </g>
    </g>
  );
}
