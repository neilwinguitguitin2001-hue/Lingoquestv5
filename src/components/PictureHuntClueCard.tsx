import { BookOpen, ClipboardList, Film, MessageCircle, Pin, ScanText, SplitSquareHorizontal } from 'lucide-react';
import type { PictureOption } from '../types/lingoquest';
import { PictureHuntClueObjects } from './PictureHuntClueObjects';
import { pictureHuntClue, type HuntClueLayout } from '../data/curriculum/pictureHuntClue';

const frames = {
 sources: { icon:SplitSquareHorizontal, grid:'grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))]', panel:'border-sky-200 bg-[#f2faff]' },
 record: { icon:ClipboardList, grid:'min-[440px]:grid-cols-2', panel:'border-teal-200 bg-white' },
 dialogue: { icon:MessageCircle, grid:'grid-cols-1', panel:'rounded-tl-none border-teal-200 bg-white' },
 screen: { icon:Film, grid:'grid-cols-1', panel:'border-slate-600 bg-[#152f49] text-white' },
 poster: { icon:Pin, grid:'grid-cols-1', panel:'border-amber-200 bg-[#fffae7]' },
 editor: { icon:ScanText, grid:'grid-cols-1', panel:'border-sky-200 bg-white' },
 story: { icon:BookOpen, grid:'grid-cols-1', panel:'border-sky-100 bg-white' },
} satisfies Record<HuntClueLayout, {icon:typeof BookOpen;grid:string;panel:string}>;

export function PictureHuntClueCard({title, message, highlight, illustrateWith}: {
 title: string; message: string; highlight?: string; illustrateWith?: readonly PictureOption[];
}) {
 const {layout, panels} = pictureHuntClue(title, message);
 const {icon:Icon, grid, panel} = frames[layout];
 const hasLabels = panels.some(part=>part.label);
 return <div data-hunt-clue-layout={layout}
  className={`lq-hunt-art-tile ${layout === 'screen' ? '[--lq-hunt-paper:#0e2437]' : '[--lq-hunt-paper:#edf8f1]'}`}>
  <div className="lq-hunt-data-heading flex items-center gap-2.5">
   <Icon size={18} className="shrink-0 text-teal-200" aria-hidden="true"/>
   <h4 className="min-w-0 break-words text-sm font-bold">{title}</h4>
   {layout === 'screen' && <span className="ml-auto inline-flex gap-1" aria-hidden="true">
    {[0,1,2].map(i=><span key={i} className="size-1.5 rounded-sm bg-sky-200/60"/>)}
   </span>}
  </div>
  {illustrateWith && <div className="px-2.5 pb-1 pt-3 sm:px-3">
   <PictureHuntClueObjects message={message} choices={illustrateWith} fallback={layout}/>
  </div>}
  <div className={`grid gap-2 p-2.5 sm:p-3 ${grid}`}>
   {panels.map(({label,text}, index)=>{
    const start = highlight ? text.toLowerCase().indexOf(highlight.toLowerCase()) : -1;
    const end = start + (highlight?.length ?? 0);
    const fullWidth = (layout === 'sources' || layout === 'record') && !label && hasLabels;
    const narrow = layout === 'dialogue' && /^[“‘"]/.test(text);
    return <div key={index} className={`min-w-0 rounded-lg border p-2.5 sm:p-3 ${panel}
     ${fullWidth ? 'col-span-full' : ''} ${narrow && index % 2 ? 'ml-4 rounded-tl-lg rounded-tr-none' : ''}`}>
     {label && <span className="mb-2 inline-flex rounded-md bg-[#deeff8] px-2 py-1 text-xs font-bold text-[#123b55]">{label}</span>}
     <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
      {start < 0 ? text.split(/(_{2,})/).map((segment,i)=>/^_{2,}$/.test(segment)
       ? <span key={i} className="inline-flex items-center rounded border border-dashed border-sky-600 bg-sky-50 px-2 font-mono text-sky-950" aria-label="Blank">{segment}</span>
       : segment) : <>{text.slice(0,start)}<mark className="rounded bg-emerald-100 text-emerald-950">{text.slice(start,end)}</mark>{text.slice(end)}</>}
     </p>
    </div>;
   })}
  </div>
 </div>;
}
