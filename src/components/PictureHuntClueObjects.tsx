import type { HuntClueLayout } from '../data/curriculum/pictureHuntClue';
import type { PictureOption } from '../types/lingoquest';
import { PictureHuntFormatArt } from './PictureHuntFormatArt';
import { PictureHuntIllustration } from './PictureHuntIllustration';
import { PictureHuntScene } from './PictureHuntScene';

// Draw only visible clue objects and suppress pictures that could single out a choice.
const objects = [
 {label:'Bus', scene:'Clue scene bus', match:/\b(?:bus|buses)\b/i},
 {label:'Train', scene:'Clue object train', match:/\btrains?\b/i},
 {label:'Bicycle', scene:'Bicycle', match:/\b(?:bicycle|bike)s?\b/i},
 {label:'Map', scene:null, match:/\bmaps?\b/i},
 {label:'Book', scene:'Book', match:/\bbooks?\b/i},
 {label:'Notebook', scene:'Clue object notebook', match:/\bnotebooks?\b/i},
 {label:'Clock', scene:'Clue object clock', match:/\bclocks?\b/i},
 {label:'Ticket', scene:'Clue object ticket', match:/\btickets?\b/i},
 {label:'Backpack', scene:'Clue object bag', match:/\bbackpacks?\b/i},
 {label:'Rain', scene:'Rain', match:/\b(?:rain|rainfall|raining)\b/i},
 {label:'Water', scene:'Clue object water', match:/\b(?:water|refills?)\b/i},
 {label:'Door', scene:'Door', match:/\b(?:doors?|doorways?)\b/i},
 {label:'Lamp', scene:'Clue object lamp', match:/\blamps?\b/i},
 {label:'Laptop', scene:'Clue object laptop', match:/\blaptops?\b/i},
 {label:'Microphone', scene:'Clue object microphone', match:/\b(?:microphones?|mic)\b/i},
 {label:'Form', scene:'Clue object form', match:/\b(?:signup|registration|application) forms?\b/i},
 {label:'Letter', scene:'Clue object letter', match:/\b(?:signed|printed|handwritten) letters?\b/i},
 {label:'Shopping basket', scene:'Clue object basket', match:/\bshopping baskets?\b/i},
];

export function PictureHuntClueObjects({message, choices, fallback}: {
 message:string; choices:readonly PictureOption[]; fallback?:HuntClueLayout;
}) {
 const found = objects.filter(({match})=>match.test(message) && !choices.some(choice=>match.test(choice.label))).slice(0,2);
 if (!found.length) return fallback ? <PictureHuntFormatArt layout={fallback}/> : null;
 return <div aria-hidden="true" data-hunt-objects="" data-hunt-question-art={fallback ? 'objects' : undefined}
  className="mx-auto flex w-full max-w-80 justify-center gap-3 pb-1 pr-1">
  {found.map(({label,scene})=><figure key={label} className="lq-hunt-art-tile w-full min-w-0 max-w-36">
   {scene ? <PictureHuntScene name={scene}/> : <PictureHuntIllustration term={label} coastal className="block aspect-square w-full"/>}
   <figcaption className="lq-hunt-art-caption">{label}</figcaption>
  </figure>)}
 </div>;
}
