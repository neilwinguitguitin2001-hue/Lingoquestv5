import React, { useState } from 'react';
import type { PdfExcerpt, PdfLesson } from '../data/curriculum/pdfCurriculum';
import type { DigitalBlock, DigitalContent } from '../data/curriculum/digitalContent';
import { SourceIllustration } from './SourceIllustration';
import { InabelStrip } from './InabelStrip';
import { LessonInline, LessonProse } from './LessonProse';
import { LessonTable } from './LessonTable';
import { PictureHuntClueCard } from './PictureHuntClueCard';

// Source content inside the existing main-branch cards; no replacement page, CSS or theme.
function themeInk(colour:string,fill=false) {
 if(!/^#[0-9a-f]{6}$/i.test(colour))return colour;
 const rgb=[1,3,5].map(i=>parseInt(colour.slice(i,i+2),16));
 if(Math.max(...rgb)-Math.min(...rgb)>18)return colour;
 const light=rgb.reduce((a,b)=>a+b,0)/3;
 return fill?(light>240?'#f0fdfa':light>160?'#bae6fd':light>80?'#38bdf8':'#0369a1'):'#0369a1';
}
export type GraphicSelection = { selected: readonly string[]; select: (label: string) => void; targets?: readonly { label: string; shapeIndex?: number }[] };

function enrollmentRows(block: DigitalBlock): string[][] | undefined {
 // The published quiz stores this table as SVG labels in reading order.
 if (!block.transcript?.startsWith('Section, Male, Female, Total.') || !block.labels?.length) return;
 const rows = new Map<number, string[]>();
 for (const { y, text } of block.labels) {
  const row = rows.get(y) ?? [];
  row.push(text);
  rows.set(y, row);
 }
 const grid = [...rows.values()];
 return grid.length > 1 && grid.every(row => row.length === 4) ? grid : undefined;
}

function EnrollmentTable({ rows, evidenceLabels }: { rows: string[][]; evidenceLabels?: readonly string[] }) {
 const [headers, ...body] = rows;
 const cellStyle = (value: string) => `border border-sky-200 px-1.5 py-2 sm:px-3 ${evidenceLabels?.includes(value) ? 'bg-emerald-100 font-semibold' : ''}`;
 return <div className="mx-auto w-full max-w-xl overflow-hidden rounded-lg border border-sky-200">
  <table aria-label="Grade 8 enrollment by section" className="w-full table-fixed border-collapse text-center text-xs tabular-nums text-slate-900 sm:text-sm">
   <colgroup><col className="w-[40%]" /><col span={3} className="w-[20%]" /></colgroup>
   <thead className="bg-sky-100 text-sky-950">
    <tr>{headers.map((header, index) => <th key={header} scope="col" className={`${cellStyle(header)} break-words ${index === 0 ? 'text-left' : ''}`}>{header}</th>)}</tr>
   </thead>
   <tbody>{body.map((row, index) => <tr key={index} className="odd:bg-white even:bg-teal-50">
    <th scope="row" className={`${cellStyle(row[0])} break-words text-left font-medium`}>{row[0]}</th>
    {row.slice(1).map((value, column) => <td key={column} className={cellStyle(value)}>{value}</td>)}
   </tr>)}</tbody>
  </table>
 </div>;
}

export function SourceGraphic({block,interactive=false,themed=false,evidenceLabels,selection}:{block:DigitalBlock;interactive?:boolean;themed?:boolean;evidenceLabels?:readonly string[];selection?:GraphicSelection}) {
 const [label,setLabel]=useState('');
 const tableRows = !interactive && !selection ? enrollmentRows(block) : undefined;
 if (tableRows) return <EnrollmentTable rows={tableRows} evidenceLabels={evidenceLabels}/>;
 if (!themed && !interactive && !selection && block.quizVisual?.kind === 'notice') {
  return <PictureHuntClueCard title={block.quizVisual.title} message={block.quizVisual.message}/>;
 }
 const width = block.width || 400;
 const height = block.height || 180;
 const minimumLabelSize = Math.min(14, ...(block.labels || []).filter(item => item.size > 0).map(item => item.size));
 const readingWidth = block.labels?.length ? Math.min(1200, Math.ceil((width + 12) * 13 / minimumLabelSize)) : 0;
 const scrollable = themed && readingWidth > 0;

 const targetProps = (text: string) => ({
  tabIndex: 0, role: 'button' as const, 'aria-label': text,
  'aria-pressed': Boolean(selection?.selected.includes(text)),
  onClick: () => selection?.select(text),
  onKeyDown: (event: React.KeyboardEvent) => {
   if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selection?.select(text); }
  },
 });

 return <div className="min-w-0 space-y-2">
  <div className={scrollable ? 'lq-diagram-scroll' : undefined} tabIndex={scrollable ? 0 : undefined} role={scrollable ? 'region' : undefined} aria-label={scrollable ? 'Scrollable lesson diagram' : undefined}>
  <svg viewBox={`-6 -6 ${width + 12} ${height + 12}`} preserveAspectRatio="xMidYMid meet"
   style={scrollable ? { minWidth: readingWidth } : undefined}
   className={themed ? 'block h-auto w-full' : 'w-full h-auto max-h-96'} role={interactive || selection ? 'group' : 'img'} aria-label={block.transcript || "Lesson illustration"}>
  {block.shapes?.map((s,i)=>{
   const target = selection?.targets?.find(item => item.shapeIndex === i);
   return <path key={i} d={s.d} stroke={target && selection?.selected.includes(target.label) ? '#fbbf24' : themed?themeInk(s.stroke):s.stroke}
    fill={themed?themeInk(s.fill,true):s.fill} strokeWidth={target && selection?.selected.includes(target.label) ? 4 : s.width}
    className={target ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700' : undefined}
    {...(target ? targetProps(target.label) : {})}/>;
  })}
  {block.images?.map((s,i)=><image key={i} href={s.src} x={s.x} y={s.y} width={s.width} height={s.height} role="img" aria-label={s.alt||'Lesson illustration'}/>)}
  {block.labels?.map((item,index)=>{
   const selectable = selection && (!selection.targets || selection.targets.some(target => target.label === item.text && target.shapeIndex === undefined));
   const marked = selection?.selected.includes(item.text);
   const highlighted = evidenceLabels?.includes(item.text);
   const activate = selection ? () => selection.select(item.text) : () => setLabel(item.text);
   return <text key={index} x={item.x} y={item.y} fontSize={item.size} textAnchor={item.anchor} fill="#0f172a"
    className={selectable ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700' : highlighted ? 'font-bold' : undefined}
    stroke={highlighted ? '#a7f3d0' : marked ? '#fde68a' : undefined} strokeWidth={highlighted || marked ? 5 : undefined}
    paintOrder="stroke" strokeLinejoin="round" {...(interactive || selectable ? {
     tabIndex: 0, role: 'button', 'aria-label': item.text, 'aria-pressed': selection ? Boolean(marked) : undefined,
     onClick: activate,
     onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
     },
    } : {})}>{item.text}</text>;
  })}
 </svg></div>{interactive&&label&&<p className="p-3 bg-sky-50 border border-sky-100 rounded-lg text-sm text-slate-700" aria-live="polite">{label}</p>}</div>;
}
export function SourceBlock({block, blockId, asHeading = false}:{block:DigitalBlock; blockId?: string; asHeading?: boolean}) {
 if (block.type === 'table') return blockId ? <LessonTable blockId={blockId} /> : null;
 if(block.type==='diagram')return <SourceIllustration block={block}><SourceGraphic block={block} interactive themed/></SourceIllustration>;
 if(block.type==='figure')return <SourceIllustration block={block}/>;
 const text = block.text ?? '';
 if (asHeading && block.type === 'heading') return <h3 className="font-semibold text-slate-900"><LessonInline text={text} /></h3>;
 return <LessonProse text={text} className="text-sm leading-relaxed text-slate-700" />;
}
export function SourceExcerpt({lesson,excerpt,content,section,index}:{lesson:PdfLesson;excerpt:PdfExcerpt;content?:DigitalContent;section:string;index:number}) {
 const blocks=content?.excerptBlocks[`${section}:${index}`]?.flatMap(id=>content.blocks[id]?[{id,block:content.blocks[id]}]:[]);
 return <div className="space-y-3">{blocks?.length?blocks.map(({id,block})=><SourceBlock key={id} blockId={id} block={block}/>):<LessonProse text={excerpt.text} className="text-sm leading-relaxed text-slate-700" />}</div>;
}
export function SourceActivity({ready,title,children}:{ready:boolean;title:string;children:React.ReactNode}) {
 if(ready)return <>{children}</>;
 return <section className="bg-white border-2 border-[#231F20] linocut-card rounded-xl overflow-hidden"><InabelStrip variant="royal" label={title}/><p role="status" className="p-5 text-xs sm:text-sm text-slate-600">This activity needs content review and is currently unavailable.</p></section>;
}
