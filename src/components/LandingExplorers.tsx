function ExplorerExpression({ noseColor }: { noseColor: string }) {
  return (
    <g>
      <rect x="54" y="68" width="16" height="21" rx="8" fill="#fff5e8" />
      <rect x="83" y="68" width="16" height="21" rx="8" fill="#fff5e8" />
      <rect x="59" y="73" width="7" height="13" rx="3.5" fill="#242f49" />
      <rect x="87" y="73" width="7" height="13" rx="3.5" fill="#242f49" />
      <circle cx="77" cy="86" r="3.5" fill={noseColor} />
      <path d="M68 94q9 7 18-1" fill="none" stroke="#79483f" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  );
}

/** Original LingoQuest landing characters. Flat fills and rounded silhouettes keep the poses legible at phone size. */
export function LandingExplorers() {
  return (
    <>
      <svg className="lq-landing-explorer lq-landing-explorer--navigator" viewBox="0 0 148 162" aria-hidden="true" focusable="false">
        {/* An island explorer with a field satchel and folded trail map. */}
        <path d="M35 102h45l15 56H19v-33c0-13 6-21 16-23Z" fill="#614132" />
        <path d="M39 108h59c17 0 29 11 29 27v18c0 5-4 8-9 8H34c-5 0-9-3-9-8v-19c0-11 5-21 14-26Z" fill="#e3a33f" />
        <path d="M83 111c-6 16-20 34-39 50H34v-8c18-14 31-29 36-43Z" fill="#82513d" />
        <path d="M45 117 37 137m65-18 9 16" stroke="#b67131" strokeWidth="3" strokeLinecap="round" />
        <path d="M63 90h26v20c0 8-5 12-13 12-7 0-13-4-13-12Z" fill="#a55d46" />
        <circle cx="47" cy="76" r="8" fill="#bf7956" />
        <circle cx="106" cy="76" r="8" fill="#bf7956" />
        <path d="M47 54h59v26c0 18-12 30-29 30S47 98 47 80Z" fill="#d48e62" />
        <path d="M47 72c-9-8-12-25-5-36 5-8 12-12 20-12 13-10 34-6 44 3 10 8 12 26 3 41l-7-7-2-11c-13 5-28 4-38-2-3 8-8 14-13 16Z" fill="#292e41" />
        <path d="M40 47c2-20 16-34 35-35 21-2 34 10 38 26Z" fill="#365b82" />
        <path d="M40 47c18-10 43-14 69-12 13 1 19 7 22 13-18-3-35-3-49 2-15 5-29 6-42-3Z" fill="#527da5" />
        <path d="M52 35c3-9 9-14 18-16" fill="none" stroke="#7fa5c4" strokeWidth="2.5" strokeLinecap="round" />
        <ExplorerExpression noseColor="#a55d46" />
        <path d="m49 132 21-9 22 5 22-8-2 26-22 10-22-4-22 7Z" fill="#fff0bf" />
        <path d="m70 123-2 29 22 4 2-28Z" fill="#f4d58a" />
        <path d="M58 146c7-8 13-7 20-5 8 3 15-1 21-9" fill="none" stroke="#3f8a79" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 4" />
        <circle cx="99" cy="132" r="3.4" fill="#a9504e" />
        <path d="M32 144c5-7 13-8 20-4l6 5c4 4 0 9-5 10l-13 2-8-4Zm79-16c7-4 13-2 14 3 0 6-5 11-11 12l-5-3c-3-4-2-9 2-12Z" fill="#d48e62" />
      </svg>

      <svg className="lq-landing-explorer lq-landing-explorer--writer" viewBox="0 0 148 162" aria-hidden="true" focusable="false">
        {/* Coral jacket, gold clips and sea-glass notebook */}
        <path d="M37 54c0-27 18-44 42-44 27 0 45 18 45 43l-3 51c0 9-6 14-16 14H51c-11 0-18-6-18-15Z" fill="#27334f" />
        <circle cx="109" cy="28" r="15" fill="#27334f" />
        <path d="M51 102h50a28 28 0 0 1 28 28v22a8 8 0 0 1-8 8H31a8 8 0 0 1-8-8v-22a28 28 0 0 1 28-28Z" fill="#d7656f" />
        <path d="M61 87h32v21c0 8-8 13-16 13s-16-5-16-13Z" fill="#ac5f4c" />
        <circle cx="45" cy="76" r="9" fill="#ce825e" />
        <circle cx="111" cy="76" r="8" fill="#ce825e" />
        <path d="M44 51h66v28c0 18-14 30-33 30S44 97 44 79Z" fill="#ce825e" />
        <path d="M40 72c-5-10-6-27 3-39 9-13 25-18 37-15 19-3 34 6 39 17 5 11 4 24-3 34l-8-9-2-12c-9 3-17 0-22-8-9 14-28 18-39 15l-1 18Z" fill="#364664" />
        <path d="m107 44 12-5m-11 12 11-5" fill="none" stroke="#ffd773" strokeWidth="4" strokeLinecap="round" />
        <ExplorerExpression noseColor="#ac5f4c" />
        <path d="m53 106 22 15 22-16-1 15-13 9H66l-14-9Z" fill="#ffe3ca" />
        <path d="M37 126c14-5 29-2 42 6 14-9 27-13 41-11l5 26c-15 1-30 5-46 14-14-7-31-11-47-11Z" fill="#26827e" />
        <path d="M40 123c15-4 28-1 39 8 13-9 26-13 38-12l6 24c-16 2-30 7-44 14-13-7-29-11-43-10Z" fill="#e2f7ee" />
        <path d="M79 131v26m-30-25c7-1 14 1 20 4m-21 2c7 0 14 1 20 4m22-7c6-4 12-6 19-7m-18 13c6-4 12-6 19-7" fill="none" stroke="#71b9a7" strokeWidth="2" strokeLinecap="round" />
        <path d="M32 136c6-4 13-3 17 1l4 4c3 4 0 9-4 10l-10-1-8-5Zm91-2c4-2 8 0 9 4 0 7-6 11-12 12l-5-1c-5-2-5-7 0-10Z" fill="#ce825e" />
      </svg>
    </>
  );
}
