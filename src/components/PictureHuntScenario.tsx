import type { HuntScenario } from '../data/curriculum/pictureHuntEvidence';
import { PictureHuntScene } from './PictureHuntScene';

const descriptions: Record<HuntScenario,string> = {
 wallet:'An open wallet with an owner card tucked into a pocket.',
 bus:'A bus at a community stop.',
 shop:'A stall displaying supplies and price tags.',
 club:'Students gathered around a posted club notice.',
 edits:'Two copies of a statement next to a pencil.',
 library:'A clock and books at a library window.',
 credit:'Two students beside a design on an easel.',
 paper:'A stack of paper beside a printer.',
 park:'Children near the entrance to a shared playground.',
 compass:'A compass resting beside a pocket.',
 scripts:'Two students comparing separate script pages.',
};

export function PictureHuntScenario({scene}: {scene:HuntScenario}) {
 return <figure data-hunt-scenario={scene} className="lq-hunt-art-tile mx-auto w-full max-w-52">
  <PictureHuntScene name={`Clue scene ${scene}`} description={descriptions[scene]}/>
 </figure>;
}
