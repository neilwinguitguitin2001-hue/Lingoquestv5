import React from 'react';
import reviewed from '../data/curriculum/reviewedLessonTables.json';
import { LessonProse } from './LessonProse';

type ReviewedTable =
 | { kind: 'table'; headers: string[]; rows: string[][]; title?: string }
 | { kind: 'notes'; title: string; paragraphs: string[] }
 | {
     kind: 'outline';
     title: string;
     thesis?: string;
     topic?: string;
     sections: { topic: string; subtopic: string; details: string[] }[];
   };

const tables = reviewed as Record<string, ReviewedTable>;

export function getReviewedLessonTable(blockId: string) {
 return Object.hasOwn(tables, blockId) ? tables[blockId] : undefined;
}

export function LessonTable({blockId}: {blockId: string}) {
 const layout = getReviewedLessonTable(blockId);
 if (!layout) return null;
 if (layout.kind === 'notes') return (
  <section className="lq-reviewed-note rounded-xl border border-sky-100 bg-sky-50/50 p-4">
   <h4 className="font-semibold text-sky-950">{layout.title}</h4>
   {layout.paragraphs.map(paragraph => <LessonProse key={paragraph} text={paragraph} />)}
  </section>
 );
 if (layout.kind === 'outline') return (
  <section className="lq-reviewed-note rounded-xl border border-sky-100 bg-sky-50/50 p-4">
   <h4 className="font-semibold text-sky-950">{layout.title}</h4>
   {layout.thesis && <p><strong>Thesis.</strong> {layout.thesis}</p>}
   {layout.topic && <p><strong>Topic.</strong> {layout.topic}</p>}
   <ol className="list-[upper-roman] space-y-3 pl-6">
    {layout.sections.map(section => (
     <li key={section.topic}>
      <strong>{section.topic}</strong>
      <ol className="list-[upper-alpha] pl-5">
       <li>
        {section.subtopic}
        <ol className="list-decimal pl-5">
         {section.details.map(detail => <li key={detail}>{detail}</li>)}
        </ol>
       </li>
      </ol>
     </li>
    ))}
   </ol>
  </section>
 );
 return (
  <div className="lq-lesson-table" tabIndex={0} role="region" aria-label={layout.title || 'Lesson table'}>
   <table>
    {layout.title && <caption>{layout.title}</caption>}
    <thead><tr>{layout.headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
    <tbody>{layout.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
   </table>
  </div>
 );
}
