export function IslandPalm({ transform }: { transform: string }) {
  return (
    <g className="davao_palm_instance" transform={transform}>
      <ellipse cx="0" cy="1" rx="7" ry="2.5" fill="#153c2a" opacity=".32" />
      <g className="davao_palm_bend">
        <path d="M-2.4 0 C.5 -10 -.8 -20 2.8 -31 L6 -30 C2 -19 4.4 -9 2 0Z" fill="#83512c" />
        <path d="M-.8 -1 C1.5 -10 .9 -22 4.3 -29" fill="none" stroke="#cf9a59" strokeWidth="1.2" />
        <path d="M0 -7 l2.8 .6 M.8 -13 l2.4 .6 M1.4 -19 l2.3 .5" fill="none" stroke="#643e29" strokeWidth=".9" opacity=".8" />
        <g className="davao_fronds">
          <path d="M4 -30 C-5 -44 -20 -42 -26 -27 C-15 -35 -7 -34 4 -30Z" fill="#207646" />
          <path d="M4 -30 C1 -44 11 -50 23 -44 C13 -44 8 -38 4 -30Z" fill="#4cad59" />
          <path d="M4 -30 C14 -43 28 -36 31 -23 C22 -32 14 -34 4 -30Z" fill="#258b4d" />
          <path d="M4 -30 C-9 -36 -24 -27 -26 -15 C-19 -22 -12 -24 -7 -24 L-8 -22 C-3 -25 1 -28 4 -30Z" fill="#3fa95b" />
          <path d="M4 -30 C17 -34 29 -27 29 -13 C25 -19 20 -23 15 -24 L16 -21 C11 -25 7 -28 4 -30Z" fill="#2e9951" />
          <path d="M4 -30 C11 -27 17 -20 15 -12 C11 -19 7 -21 4 -30Z" fill="#176d42" />
          <path d="M-21 -28 Q-10 -34 2 -30 M7 -31 Q18 -36 26 -28 M6 -29 Q17 -29 24 -21" fill="none" stroke="#85ca6d" strokeWidth="1" strokeLinecap="round" opacity=".78" />
          <circle cx="3" cy="-28" r="2.2" fill="#795039" />
          <circle cx="6.4" cy="-27.8" r="1.8" fill="#af7946" />
        </g>
      </g>
    </g>
  );
}
