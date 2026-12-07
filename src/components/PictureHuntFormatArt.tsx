import type { HuntClueLayout } from '../data/curriculum/pictureHuntClue';
import { PictureHuntScene } from './PictureHuntScene';

// The blank documents and speech bubbles set the scene without adding evidence.
export function PictureHuntFormatArt({layout}: {layout:HuntClueLayout}) {
 return <div aria-hidden="true" data-hunt-question-art="format" data-hunt-art-format={layout}
  className="lq-hunt-art-tile mx-auto w-full max-w-44 sm:max-w-52">
  <PictureHuntScene name={`Clue format ${layout}`}/>
 </div>;
}
