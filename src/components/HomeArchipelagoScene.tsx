import { IslandPalm } from './IslandPalm';
import { IslandBoat } from './IslandBoat';
import React, {useId} from 'react';

/** Decorative scene using the selector's original vector paths/palettes.
 * No route controls, island labels or geographic/curriculum claims are added.
 * IDs are local to this SVG so it can coexist with the full selector.
 */
export function HomeArchipelagoScene({quarter = 1, routeOverlay, bridgeScene = false}: {quarter?: number; routeOverlay?: React.ReactNode; bridgeScene?: boolean}) {
 const wide = Boolean(routeOverlay);
 const width = wide ? 720 : 480;
 const height = wide ? 250 : 320;
 const horizon = wide ? 78 : 100;
 const activeQuarter = [1,2,3,4].includes(quarter) ? quarter : 1;
 const islandName = ["San Victor Island", "Oak Island", "Waniban Island", "Pujada Island"][activeQuarter - 1];
 const id=useId().replace(/[^a-zA-Z0-9]/g,'');
 const island = (sceneQuarter: number) => <>
{sceneQuarter === 1 && <g data-quarter="1" transform="translate(285 178) scale(1.45)">
<ellipse rx="118" ry="60" fill={`url(#${id}-glow)`} />
<ellipse rx="96" ry="48" fill={`url(#${id}-shallow)`} opacity=".85" />
<ellipse rx="78" ry="38" fill="#5eead4" opacity=".25" />
<path
d="M-82 12 C-88 -12 -54 -38 0 -40 C56 -42 90 -16 84 14 C76 36 28 44 -12 42 C-52 40 -76 30 -82 12Z"
fill="none"
stroke="#ffffff"
strokeWidth="1.4"
strokeOpacity=".45"
strokeDasharray="4 3"
/>
<g transform="translate(-86, 18) scale(0.85)">
<ellipse cx="0" cy="4" rx="6" ry="2.5" fill="#0284c7" opacity=".4" />
<rect x="-3" y="-1" width="6" height="5" fill="#f8fafc" rx="1" />
<polygon points="-4,-1 4,-1 0,-6" fill="#ef4444" />
<line x1="0" y1="-6" x2="0" y2="-10" stroke="#f8fafc" strokeWidth="1" />
<circle cx="0" cy="-10" r="1.5" fill="#f59e0b" />
</g>
<g transform="translate(56, 26) scale(0.68) rotate(-14)">
<ellipse cx="0" cy="3" rx="14" ry="4" fill="#0f766e" opacity=".35" />
<line x1="-15" y1="-8" x2="15" y2="-8" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
<line x1="-15" y1="8" x2="15" y2="8" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
<line x1="-6" y1="-8" x2="-6" y2="8" stroke="#78350f" strokeWidth="1.2" />
<line x1="6" y1="-8" x2="6" y2="8" stroke="#78350f" strokeWidth="1.2" />
<path d="M-16 0 C-12 -3 12 -3 16 0 C12 3 -12 3 -16 0Z" fill="#f8fafc" stroke="#334155" strokeWidth="0.8" />
<rect x="-8" y="-2.5" width="16" height="5" rx="1.5" fill="#0284c7" />
</g>
<g transform="translate(-48, 28) scale(0.55)">
<path d="M 0,0 Q 5,-7 10,0 Q 15,-7 20,0 Q 10,9 0,0 Z" fill="#0d9488" stroke="#5eead4" strokeWidth="1.2" />
<circle cx="10" cy="0" r="2" fill="#6ee7b7" />
</g>
<path
d="M-64 16 C-68 -10 -38 -30 4 -32 C48 -34 68 -12 66 12 C64 28 36 34 0 34 C-36 34 -60 28 -64 16Z"
fill={`url(#${id}-sand)`}
/>
<path
d="M-52 14 C-55 -4 -28 -20 2 -22 C36 -24 54 -6 52 10 C50 22 26 27 -2 27 C-30 27 -48 22 -52 14Z"
fill="#fff8e7"
opacity=".75"
/>
<g transform="translate(-32, 6)">
<rect x="-4" y="-2" width="8" height="5" fill="#f8fafc" rx="0.8" />
<polygon points="-5,-2 5,-2 0,-6" fill="#b45309" />
</g>
<g transform="translate(-18, 10)">
<rect x="-3.5" y="-2" width="7" height="4.5" fill="#f8fafc" rx="0.8" />
<polygon points="-4.5,-2 4.5,-2 0,-5" fill="#b45309" />
</g>
<path
d="M-44 8 C-46 -14 -24 -36 6 -36 C34 -36 50 -16 46 6 C42 16 18 20 -4 20 C-26 20 -42 16 -44 8Z"
fill={`url(#${id}-forest)`}
/>
<g fill="#166534" opacity=".8">
<ellipse cx="-28" cy="2" rx="11" ry="8" />
<ellipse cx="-12" cy="-12" rx="13" ry="9" />
<ellipse cx="6" cy="-18" rx="14" ry="10" />
<ellipse cx="26" cy="-8" rx="12" ry="8" />
<ellipse cx="34" cy="4" rx="10" ry="7" />
<ellipse cx="14" cy="6" rx="13" ry="8" />
<ellipse cx="-8" cy="8" rx="12" ry="7" />
</g>
<g fill="#22c55e" opacity=".7">
<ellipse cx="-18" cy="-6" rx="8" ry="6" />
<ellipse cx="2" cy="-16" rx="10" ry="7" />
<ellipse cx="20" cy="-12" rx="8" ry="6" />
<ellipse cx="8" cy="-2" rx="9" ry="6" />
</g>
<g fill="#86efac" opacity=".4">
<ellipse cx="0" cy="-20" rx="6" ry="3.5" />
<ellipse cx="16" cy="-15" rx="5" ry="3" />
</g>
<IslandPalm transform="translate(6, -19) scale(.86, 1.17)" />
<IslandPalm transform="translate(-24, -14) scale(0.9)" />
<IslandPalm transform="translate(28, -6) scale(-.75, .75)" />
<path
d="M-58 18 C-36 28 0 28 36 24 C54 22 62 14 62 10"
stroke="#ffffff"
strokeWidth="1.5"
fill="none"
strokeLinecap="round"
opacity=".7"
/>
 </g>}
{sceneQuarter === 2 && <g data-quarter="2" transform="translate(285 178) scale(1.45)"><ellipse rx="104" ry="48" fill={`url(#${id}-glow)`} opacity=".7" />
<ellipse rx="82" ry="36" fill={`url(#${id}-shallow)`} />
<ellipse rx="62" ry="25" fill="#9bf0f4" opacity=".28" />
<g className={wide ? "lq-quiz-panorama-surf" : undefined} fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.2">
<ellipse rx="72" ry="30" />
<ellipse rx="52" ry="21" />
</g>
<path
d="M-52 6 C-46 -12 -6 -18 32 -9 C58 -4 62 9 44 16 C12 24 -42 22 -52 6Z"
fill={`url(#${id}-sand)`}
/>
<path
d="M-40 4 C-35 -7 -4 -12 26 -6 C46 -2 48 6 34 11 C10 17 -32 16 -40 4Z"
fill="#fff8e7"
opacity=".7"
/>
<path
d="M-28 6 C-14 3 6 4 20 8 M-15 11 C-4 9 10 10 18 13"
stroke="#dfc08b"
strokeWidth="1.2"
strokeLinecap="round"
fill="none"
opacity=".55"
/></g>}
{sceneQuarter === 3 && <g data-quarter="3" transform="translate(285 178) scale(1.2)"><ellipse rx="120" ry="50" fill={`url(#${id}-glow)`} />
<path
d="M-84 6 C-82 -22 -30 -34 24 -30 C74 -26 112 -4 120 10 C100 30 -50 40 -84 6Z"
fill={`url(#${id}-shallow)`}
opacity=".8"
/>
<g fill="#1d7fa6" opacity=".38">
<ellipse cx="-50" cy="15" rx="10" ry="4" />
<ellipse cx="30" cy="22" rx="12" ry="4" />
<ellipse cx="72" cy="15" rx="9" ry="3" />
<ellipse cx="-8" cy="-18" rx="8" ry="3" />
<ellipse cx="-72" cy="2" rx="6" ry="3" />
</g>
<path
d="M-62 6 C-58 -8 -20 -14 14 -12 C40 -10 66 -2 110 8 C78 8 56 14 30 14 C-6 20 -52 18 -62 6Z"
fill={`url(#${id}-sand)`}
/>
<path
d="M-54 4 C-54 -12 -36 -22 -20 -16 C-6 -14 0 -4 -2 4 C-20 10 -44 10 -54 4Z"
fill={`url(#${id}-forest)`}
/>
<g fill="#1d6a3a" opacity=".5">
<circle cx="-38" cy="-2" r="4" />
<circle cx="-18" cy="-4" r="4" />
</g>
<IslandPalm transform="translate(-34,-4) scale(.9)" />
<IslandPalm transform="translate(-14,-2) scale(-.65,.72)" /></g>}
{sceneQuarter === 4 && <g data-quarter="4" transform="translate(285 178) scale(1.2)"><ellipse rx="135" ry="64" fill={`url(#${id}-glow)`} />
<path
d="M-100 12 C-98 -30 -30 -46 40 -38 C98 -30 118 6 96 32 C60 56 -64 58 -100 12Z"
fill={`url(#${id}-shallow)`}
opacity=".7"
/>
<path
d="M-84 12 C-82 -14 -30 -24 22 -20 C72 -16 96 -2 92 16 C72 36 -52 40 -84 12Z"
fill={`url(#${id}-sand)`}
/>
<path
d="M-72 8 C-68 -22 -46 -40 -16 -38 C-2 -50 28 -46 40 -26 C62 -24 76 -8 68 10 C40 22 -42 24 -72 8Z"
fill={`url(#${id}-forest)`}
/>
<path
d="M-52 -8 C-42 -28 -22 -34 -8 -30 C-22 -22 -36 -14 -52 -8Z"
fill="#8be08b"
opacity=".45"
/>
<path
d="M10 -32 C24 -42 42 -34 46 -22 C34 -22 20 -24 10 -32Z"
fill="#8be08b"
opacity=".35"
/>
<g fill="#1d6a3a" opacity=".5">
<circle cx="-44" cy="-4" r="5" />
<circle cx="-20" cy="-14" r="6" />
<circle cx="14" cy="-12" r="6" />
<circle cx="46" cy="-4" r="5" />
<circle cx="-4" cy="2" r="5" />
</g>
<path
d="M-76 14 C-44 34 34 36 74 14"
stroke="#fffdf0"
strokeWidth="3.5"
fill="none"
strokeLinecap="round"
opacity=".9"
/>
<IslandPalm transform="translate(-26,-26) scale(1.1)" />
<IslandPalm transform="translate(12,-32) scale(-.94,1)" />
<IslandPalm transform="translate(40,-14) scale(.8)" /></g>}
 </>;
 return <div className="lq-home-scene">
 <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio={wide ? 'xMidYMid slice' : undefined}
  className={wide ? 'lq-quiz-route-art' : 'block w-full rounded-2xl border border-sky-300/30'}
  aria-hidden="true" focusable="false">
 <defs>
<linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#0b548b" />
<stop offset="22%" stopColor="#084270" />
<stop offset="50%" stopColor="#062e52" />
<stop offset="80%" stopColor="#041f39" />
<stop offset="100%" stopColor="#021120" />
</linearGradient>
<linearGradient id={`${id}-davaoSkyGrad`} x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#1e5cb3" />
<stop offset="30%" stopColor="#3b82f6" />
<stop offset="60%" stopColor="#60a5fa" />
<stop offset="82%" stopColor="#93c5fd" />
<stop offset="94%" stopColor="#fed7aa" />
<stop offset="100%" stopColor="#fef08a" />
</linearGradient>
<radialGradient id={`${id}-morningSunGlow`} cx="50%" cy="50%" r="50%">
<stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
<stop offset="25%" stopColor="#FEF08A" stopOpacity="0.9" />
<stop offset="55%" stopColor="#FDE047" stopOpacity="0.5" />
<stop offset="80%" stopColor="#FBBF24" stopOpacity="0.2" />
<stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
</radialGradient>
<radialGradient id={`${id}-cloudPuffGrad`} cx="50%" cy="32%" r="68%">
<stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
<stop offset="35%" stopColor="#FEF9C3" stopOpacity="0.85" />
<stop offset="68%" stopColor="#FED7AA" stopOpacity="0.55" />
<stop offset="88%" stopColor="#BAE6FD" stopOpacity="0.25" />
<stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
</radialGradient>
<pattern id={`${id}-causticPattern`} width="48" height="22" patternUnits="userSpaceOnUse">
<path
d="M0 11 Q12 5 24 11 T48 11"
fill="none"
stroke="#7dd3fc"
strokeWidth="1.1"
opacity="0.38"
/>
<path
d="M12 17 Q24 9 36 17 T60 17"
fill="none"
stroke="#fef08a"
strokeWidth="0.8"
opacity="0.26"
/>
</pattern>
<linearGradient id={`${id}-forest`} x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#63c066" />
<stop offset=".55" stopColor="#2f8a4a" />
<stop offset="1" stopColor="#16553a" />
</linearGradient>
<linearGradient id={`${id}-sand`} x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#fffbe6" />
<stop offset="1" stopColor="#efd696" />
</linearGradient>
<radialGradient id={`${id}-glow`}>
<stop offset="0" stopColor="#5aa8ff" stopOpacity=".42" />
<stop offset="1" stopColor="#5aa8ff" stopOpacity="0" />
</radialGradient>
<radialGradient id={`${id}-shallow`}>
<stop offset="0" stopColor="#8ceaf0" stopOpacity=".95" />
<stop offset=".7" stopColor="#43b2d4" stopOpacity=".8" />
<stop offset="1" stopColor="#2b86b3" stopOpacity="0" />
</radialGradient>
<linearGradient id={`${id}-cloudBaseGradient`} x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
<stop offset="50%" stopColor="#FED7AA" stopOpacity="0.45" />
<stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.65" />
</linearGradient>
<linearGradient id={`${id}-cirrusWispGrad`} x1="0" y1="0" x2="1" y2="0">
<stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
<stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.45" />
<stop offset="48%" stopColor="#FEF08A" stopOpacity="0.65" />
<stop offset="82%" stopColor="#FFFFFF" stopOpacity="0.4" />
<stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
</linearGradient>
<filter id={`${id}-cloudBlur`} x="-20%" y="-40%" width="140%" height="180%">
<feGaussianBlur stdDeviation="4.5" />
</filter>
<filter id={`${id}-cirrusBlur`} x="-10%" y="-30%" width="120%" height="160%">
<feGaussianBlur stdDeviation="1.8" />
</filter>
 </defs>
 <rect width={width} height={horizon + 10} fill={`url(#${id}-davaoSkyGrad)`}/>
 <rect y={horizon} width={width} height={height - horizon} fill={`url(#${id}-sea)`}/>
 <defs><clipPath id={`${id}-waterClip`}><rect y={horizon + 3} width={width} height={height - horizon - 3}/></clipPath></defs>
 <g clipPath={`url(#${id}-waterClip)`}><rect className="lq-home-caustics" x="-48" y={horizon} width={width + 96} height={height - horizon + 20} fill={`url(#${id}-causticPattern)`} opacity=".6"/></g>
 <g transform={wide ? "scale(.6 .8)" : "scale(.4 .9)"}><g className="lq-home-cirrus" filter={`url(#${id}-cirrusBlur)`} pointerEvents="none">
<path
d="M 60,18 Q 180,12 310,17 Q 440,22 560,15"
fill="none"
stroke={`url(#${id}-cirrusWispGrad)`}
strokeWidth="3.2"
strokeLinecap="round"
opacity="0.6"
/>
<path
d="M 220,24 Q 340,19 460,25 Q 580,31 700,22"
fill="none"
stroke={`url(#${id}-cirrusWispGrad)`}
strokeWidth="2.4"
strokeLinecap="round"
opacity="0.5"
/>
<path
d="M 680,16 Q 800,10 930,15 Q 1060,20 1160,14"
fill="none"
stroke={`url(#${id}-cirrusWispGrad)`}
strokeWidth="3.0"
strokeLinecap="round"
opacity="0.65"
/>
</g>
<g className="lq-home-cloud-1" filter={`url(#${id}-cloudBlur)`} pointerEvents="none">
<g>
<path
d="M 30,62 C 45,64 120,65 240,62 C 260,54 270,44 260,36 C 240,22 210,24 195,32 C 180,18 145,16 125,28 C 105,22 80,26 65,38 C 45,36 30,46 30,62 Z"
fill={`url(#${id}-cloudBaseGradient)`}
/>
<ellipse cx="75" cy="46" rx="42" ry="18" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="120" cy="36" rx="52" ry="22" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="170" cy="40" rx="48" ry="20" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="215" cy="48" rx="40" ry="17" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="128" cy="30" rx="36" ry="14" fill="#FFFFFF" opacity="0.6" />
</g>
<g>
<path
d="M 520,60 C 560,63 680,63 760,59 C 775,50 780,40 765,32 C 745,20 715,22 700,30 C 680,16 645,14 625,26 C 605,18 575,22 560,34 C 540,32 525,42 520,60 Z"
fill={`url(#${id}-cloudBaseGradient)`}
/>
<ellipse cx="565" cy="44" rx="45" ry="18" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="625" cy="34" rx="55" ry="22" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="685" cy="38" rx="50" ry="20" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="735" cy="46" rx="38" ry="16" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="632" cy="28" rx="38" ry="14" fill="#FFFFFF" opacity="0.6" />
</g>
<g opacity="0.85">
<path
d="M 1040,60 C 1070,62 1150,62 1195,58 C 1200,48 1195,38 1180,32 C 1160,20 1130,22 1115,28 C 1095,16 1065,18 1050,30 C 1035,36 1030,48 1040,60 Z"
fill={`url(#${id}-cloudBaseGradient)`}
/>
<ellipse cx="1080" cy="42" rx="46" ry="18" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="1135" cy="34" rx="52" ry="20" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="1175" cy="42" rx="36" ry="16" fill={`url(#${id}-cloudPuffGrad)`} />
</g>
</g>
<g className="lq-home-cloud-2" filter={`url(#${id}-cloudBlur)`} opacity="0.68" pointerEvents="none">
<g>
<ellipse cx="360" cy="56" rx="65" ry="18" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="410" cy="48" rx="50" ry="16" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="460" cy="54" rx="58" ry="17" fill={`url(#${id}-cloudPuffGrad)`} />
</g>
<g>
<ellipse cx="880" cy="52" rx="72" ry="19" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="935" cy="45" rx="55" ry="17" fill={`url(#${id}-cloudPuffGrad)`} />
<ellipse cx="985" cy="53" rx="48" ry="16" fill={`url(#${id}-cloudPuffGrad)`} />
</g>
</g></g>
 <circle cx={wide ? 545 : 402} cy={wide ? 37 : 49} r="48" fill={`url(#${id}-morningSunGlow)`}/><circle cx={wide ? 545 : 402} cy={wide ? 37 : 49} r="10" fill="#fffbeb"/>
 <path d={`M0 ${horizon}h${width}`} stroke="#fef08a" strokeWidth="3" opacity=".3"/>
 <g clipPath={`url(#${id}-waterClip)`}><g className="lq-home-waves" fill="none" stroke="#7dd3fc" strokeWidth="1.2" opacity=".38">
  {(wide ? [110, 149, 191, 235] : [130, 180, 232, 284]).map(y => (
   <path key={y} d={`M0 ${y}q40-12 80 0t${"80 0 ".repeat(wide ? 9 : 6)}`}/>
  ))}
 </g></g>
 {wide ? (
  <g transform="translate(120)">
   {bridgeScene ? <>
    <g className="lq-results-water" fill="none" stroke="#8ee9f6" strokeLinecap="round">
     <path d="M-104 204q36-4 71 0t71 0m49 17q40-6 78 0t68 0m31-19q37-4 70 0t66 0m33 23q41-6 78 0t72 0" opacity=".46"/>
     <path d="M-40 233q39-7 82-1t76 0m74 8q42-7 83-1t76-1m38-36q40-5 78 0t84 0" opacity=".26" strokeWidth="2"/>
    </g>
    {[false, true].map(right => <g key={String(right)} transform={right ? 'translate(480) scale(-1 1)' : undefined}>
     <path d="M-120 114Q-40 87 9 100C50 93 72 115 92 127Q116 142 142 147Q169 155 157 169Q135 190 87 193L-120 210Z" fill="#349cae" opacity=".62"/>
     <path d="M-120 110Q-43 89 9 102C51 96 68 112 91 128Q117 143 143 148Q160 154 151 165Q128 181 87 184L-120 200Z" fill={`url(#${id}-sand)`}/>
     <path d="M-120 98Q-39 72 9 92Q46 85 70 108Q89 123 115 137Q91 148 58 142Q20 148-7 138Q-41 133-120 151Z" fill={`url(#${id}-forest)`}/>
     <path d="M-120 105Q-38 75 5 94Q35 87 66 109Q40 105 22 119Q-4 118-20 127Q-75 123-120 138Z" fill="#58ae66" opacity=".5"/>
     <path d="M37 151q39 9 61 3m-60 17q49 6 76-3m-22 12q24-2 38-9" fill="none" stroke="#fff1c6" strokeWidth="1.5" opacity=".78"/>
     <path d="M92 140l8-6 11 5-4 5Zm29 30 6-3 5 2-3 4Z" fill="#927f66" opacity=".7"/>
     <IslandPalm transform={right ? 'translate(6 132) scale(2.05)' : 'translate(16 128) scale(2.18)'}/>
     <IslandPalm transform={right ? 'translate(61 137) scale(-1.38 1.38)' : 'translate(65 135) scale(1.46)'}/>
    </g>)}
   </> : <g transform="translate(345 139) scale(.84) translate(-285 -178)">{island(activeQuarter)}</g>}
   {routeOverlay}
  </g>
 ) : <><path d="M92 275C166 301 194 264 239 221" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 8" opacity=".7"/>
 {island(activeQuarter)}
 <g transform="translate(123 263) scale(1.8)"><g className="lq-home-boat">
<ellipse
rx="30"
ry="8"
fill="none"
stroke="#bfe3ff"
strokeOpacity=".6"
strokeWidth="1.5"
/>
<circle r="24" fill="#ffd45a" opacity=".1" />
<IslandBoat />
 </g></g></>}
 </svg>
 {!wide && <div className="mt-2 flex items-center justify-between gap-3 text-xs text-sky-100"><span>Quarter {activeQuarter} · {islandName}</span></div>}
 </div>;
}
