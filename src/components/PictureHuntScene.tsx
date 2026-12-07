import { pictureHuntScene } from '../data/curriculum/pictureHuntScenes';

const ambientScenes: Record<string, 'stars' | 'drift' | 'rain'> = {
 Night: 'stars',
 Day: 'drift',
 Cloud: 'drift',
 Wind: 'drift',
 Rain: 'rain',
};

export function PictureHuntScene({name,description,focus,animate=false}:{
 name:string;
 description?:string;
 focus?:'wheel'|'page';
 animate?:boolean;
}) {
 const scene = pictureHuntScene(name);
 if (!scene) return null;
 const ambient = animate ? ambientScenes[name] : undefined;

 return <span className="relative block aspect-square w-full overflow-hidden bg-sky-100 bg-no-repeat"
  role={description ? "img" : undefined} aria-label={description} aria-hidden={description ? undefined : true}
  style={{
   backgroundImage: `url(/media/picture-hunt/${scene.sheet}.webp)`,
   backgroundSize: `400% ${scene.rows * 100}%`,
   backgroundPosition: `${scene.column * 100 / 3}% ${scene.row * 100 / (scene.rows - 1)}%`,
  }}>
  {ambient && <span className={`lq-hunt-motion lq-hunt-motion--${ambient}`}/>}
  {focus && <span className={`absolute rounded-full border-2 border-emerald-300 shadow-[0_0_0_2px_#0c333d] motion-safe:animate-[lq-hunt-evidence_450ms_ease-out] ${focus==='wheel'
   ? 'left-[8%] top-[49%] h-[36%] w-[35%]' : 'left-[54%] top-[26%] h-[48%] w-[30%]'}`}/>}
 </span>;
}
