import { useState } from 'react';

export function PictureHuntQuestionImage({src,description}:{
 src:string; description:string;
}) {
 const [failed, setFailed] = useState(false);
 if (failed) return <p role="status" className="text-sm text-slate-700">The source image could not load. {description}</p>;
 return <img src={src} alt={description} data-hunt-question-art="image"
  onError={()=>setFailed(true)} className="lq-hunt-art-tile mx-auto max-h-80 w-full object-contain"/>;
}
