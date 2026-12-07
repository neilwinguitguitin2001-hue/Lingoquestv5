import { useState } from 'react';
import { pictureHuntClue } from '../data/curriculum/pictureHuntClue';
import { PictureHuntFormatArt } from './PictureHuntFormatArt';

export function PictureHuntQuestionImage({src,description,clue}:{
 src:string; description:string; clue:string;
}) {
 const [failed, setFailed] = useState(false);
 if (failed) return <PictureHuntFormatArt layout={pictureHuntClue('',clue).layout}/>;
 return <img src={src} alt={description} data-hunt-question-art="image"
  onError={()=>setFailed(true)} className="lq-hunt-art-tile mx-auto max-h-80 w-full object-contain"/>;
}
