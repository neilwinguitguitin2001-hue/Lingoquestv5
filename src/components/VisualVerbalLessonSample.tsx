import { useState, type ReactNode } from 'react';
import { LibraryLoansChart } from './LessonPilotGuide';
import { barChart, campusMap, enrollmentGrid } from '../data/curriculum/quizChartGraphics';
import { SourceGraphic } from './SourceContent';

const enrollment = enrollmentGrid(14, [
 ['Section', 'Male', 'Female', 'Total'],
 ['Gumamela', '20', '30', '50'],
 ['Rose', '25', '20', '45'],
 ['Sampaguita', '20', '28', '48'],
]);
const books = barChart(13, [8, 12, 5], ['Mystery', 'Adventure', 'Biography'], 12);
const campus = campusMap(14);
const campusPlaces = ['Gate', 'Library', 'Clinic', 'Office'];
const practiceButton = 'min-h-11 rounded-lg border border-sky-300 bg-white px-3 py-2 text-sm font-semibold text-sky-950 hover:bg-sky-50 aria-pressed:border-sky-800 aria-pressed:bg-sky-100';

function PracticeChoices({ legend, choices, feedback }: {
 legend: string;
 choices: string[];
 feedback: Record<string, string>;
}) {
 const [choice, setChoice] = useState('');
 return <fieldset className="min-w-0 space-y-2">
  <legend className="mb-2 font-semibold text-slate-950">{legend}</legend>
  <div className="flex flex-wrap gap-2">
   {choices.map(value => <button key={value} type="button" aria-pressed={choice === value}
    className={practiceButton} onClick={() => setChoice(value)}>{value}</button>)}
  </div>
  <p role="status" className="text-sm leading-relaxed text-slate-700">{feedback[choice]}</p>
 </fieldset>;
}

export function VisualVerbalLessonSample({ staffPreview, children }: { staffPreview: boolean; children: ReactNode }) {
 const [place, setPlace] = useState('');
 return <section aria-labelledby="visual-verbal-example-title" className="lq-inline-visual-lesson min-w-0 space-y-5 rounded-xl border border-sky-200 bg-sky-50/50 p-4 sm:p-5">
  <header className="space-y-2">
   <h3 id="visual-verbal-example-title" className="font-display text-xl font-bold text-slate-950">Read the visual, then explain the evidence</h3>
   <p>A caption puts a visual into words. Before deciding what a visual tells you, check its title, labels, and units. Use a specific detail to support what you say.</p>
  </header>

  <section aria-labelledby="enrollment-example-title" className="lq-inline-visual-example space-y-3 rounded-xl border border-sky-200 bg-white p-3 sm:p-4">
   <h4 id="enrollment-example-title" className="font-display text-lg font-bold">Read the Grade 8 enrollment table</h4>
   <p>How many students are enrolled in Rose? Find Rose’s row and look under Total.</p>
   <SourceGraphic block={enrollment}/>
   <ol className="list-decimal space-y-1 pl-5">
    <li>Find the row labeled <strong>Rose</strong>.</li>
    <li>Follow the row to the <strong>Total</strong> column. The cell says <strong>45</strong>.</li>
    <li>Check the total using the same row. <strong>25 + 20 = 45</strong>.</li>
   </ol>
   <p>Reading 25 would give only the male enrollment. The written question tells you which column to use.</p>
   <PracticeChoices legend="How many more students are in Gumamela than in Rose?"
    choices={['2 students', '5 students', '20 students']}
    feedback={{
     '2 students': 'Try again. A difference of 2 compares Gumamela and Sampaguita. Use the Rose row instead.',
     '5 students': 'Correct. Compare the Total column for both sections. Gumamela has 50, Rose has 45, and 50 − 45 = 5.',
     '20 students': 'Try again. 20 is one entry in the table. Subtract Rose’s total from Gumamela’s total.',
    }}/>
  </section>

  <section aria-labelledby="library-loans-title" className="lq-inline-visual-example space-y-3 rounded-xl border border-sky-200 bg-white p-3 sm:p-4">
   <h4 id="library-loans-title" className="font-display text-lg font-bold">Write a caption the chart supports</h4>
   <p>On which day were the most books borrowed? Compare the three bars.</p>
   <LibraryLoansChart />
   <p><strong>Tuesday had the most loans of the three days.</strong> Tuesday shows 18, compared with 12 on Monday and 15 on Wednesday. These three days alone cannot tell us which day is busiest every week.</p>
  </section>

  {children}

  <section aria-labelledby="extra-visual-practice-title" className="lq-inline-visual-example space-y-4 rounded-xl border border-sky-200 bg-white p-3 sm:p-4">
   <div>
    <p className="text-sm font-semibold text-sky-800">LingoQuest extra practice · untimed</p>
    <h4 id="extra-visual-practice-title" className="font-display text-lg font-bold">Apply the same skill to a chart and map</h4>
   </div>
   <div className="space-y-2">
    <p>For a bar chart, find the named category and read its height against the vertical scale.</p>
    <SourceGraphic block={books}/>
    <PracticeChoices legend="How many Adventure books were borrowed?" choices={['5', '8', '12']}
     feedback={{
      '5': 'Try again. 5 is the Biography bar. Find Adventure and trace its top across to the scale.',
      '8': 'Try again. 8 is the Mystery bar. Read the bar labeled Adventure.',
      '12': 'Correct. The Adventure bar reaches 12 on the vertical scale.',
     }}/>
   </div>
   <div className="space-y-2 border-t border-sky-100 pt-3">
    <p className="font-semibold text-slate-950">Select the place directly above the Gate.</p>
    <SourceGraphic block={campus} selection={{ selected: place ? [place] : [], select: setPlace,
     targets: campusPlaces.map(label => ({ label })) }}/>
    <div role="group" aria-label="Choose a place by name" className="flex flex-wrap gap-2">
     {campusPlaces.map(name => <button key={name} type="button" className={practiceButton} aria-pressed={place === name} onClick={() => setPlace(name)}>{name}</button>)}
    </div>
    <p role="status" className="text-sm leading-relaxed text-slate-700">
     {place && (place === 'Library' ? 'Correct. The Library is directly above the Gate in the same column.' : 'Try again. Start at the Gate and move straight up without moving sideways.')}
    </p>
   </div>
  </section>
  {staffPreview && <details className="rounded-xl border border-sky-200 bg-white p-3 text-sm">
   <summary className="cursor-pointer font-semibold text-sky-950">Teacher note on the original answer key</summary>
   <p className="mt-2">The original sports chart shows basketball as the highest category. The printed key lists volleyball. Use the chart as the evidence when discussing the exercise.</p>
  </details>}
 </section>;
}
