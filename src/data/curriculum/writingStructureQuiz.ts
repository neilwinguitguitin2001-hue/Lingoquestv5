import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Draft = [title:string, focus:string, evidence:string, close:string, distraction:string, recommendation:string, objection:string, response:string];
const drafts: Draft[] = [
 ['Library return desk','The return desk uses three steps to record a returned item.','The librarian scans the barcode, checks the due date, and places the item on the sorting cart.','Scanning, date-checking, and sorting complete the return process.','The library’s front wall was painted in May.','The library should post the three return steps beside the desk.','Readers may miss the sign when the desk is crowded.','Placing the same sign at the entrance would let readers see it before they reach the desk.'],
 ['Water stations','Refill stations serve students in two parts of the school.','One station is near the gym and the other is outside the library.','The two stations make refills available near study and recreation areas.','The gym was built in 2001.','The school should keep the stations open after club meetings.','After-hours opening requires a staff member to check the units.','The existing closing checklist could include a station check without requiring a separate shift.'],
 ['Seedling trial','The class compared soil moisture in covered and uncovered pots.','After one night, the four covered pots were still moister than their uncovered matches.','The paired observations showed a difference after one night.','The class also designed a new school flag.','The club should repeat the mulch trial in a second garden.','The first trial already suggests that mulch helped in these pots.','A second garden would show whether the same pattern appears in different soil.'],
 ['Map legend','A map legend helps visitors interpret symbols around the school.','The legend identifies the star as the office and the cross as the clinic.','The map becomes easier to use when each symbol has a clear label in the legend.','School holidays begin in December.','The new map should keep its legend visible at every entrance.','A full legend might crowd the handout.','An entrance poster can include a full legend while the handout uses a smaller version.'],
 ['Book donation','The book drive sorts donations by age range and condition.','Volunteers set aside damaged books and label the remaining books by reading level.','The sorting procedure turns mixed donations into groups readers can use.','The sports club colors are blue and yellow.','The organizers should sort the books before opening the swap.','Sorting in advance takes volunteer time.','A short sorting shift during collection would spread out the work.'],
 ['Paper ledger','A monthly ledger tracks the school office’s paper use.','The ledger lists reams used and returned each week, with a final monthly total.','Weekly entries give the office a record it can compare across months.','The office table is two meters long.','The office should include a reuse column in the ledger.','The extra field could slow staff down during busy weeks.','The field only needs a weekly total, which can be copied during the existing review.'],
 ['Art exhibit','The exhibit labels identify the work and give short context.','Each label gives the artist, title, date, and two sentences on the materials used.','The labels help visitors connect names and dates with what they can see in each piece.','Many students play sports after class.','The exhibit should offer an optional large-print label sheet.','Printing extra copies may increase the exhibit cost.','A few reusable large-print copies can be loaned at the entrance and returned on exit.'],
 ['Savings chart','The club uses a chart to track its progress toward a shared goal.','At the end of each week, members record their total savings next to the target.','Comparing weekly totals with the target helps members track progress.','The group also has a choir rehearsal on Tuesday.','The club should update the chart after every Friday meeting.','Recording totals every week takes time.','One weekly total is already calculated for the club’s records, so the chart can use the same number.'],
 ['Workshop booking','The booking form asks for details needed to reserve a room.','Teams list the expected number of participants, the requested date, and equipment needs.','These fields let the office choose an appropriate room and prepare equipment.','The hall’s windows face a garden.','The office should allow groups to submit the form online.','Some groups may not have reliable internet access.','Keeping a paper form would let both online and offline applicants reserve rooms.'],
 ['Delivery route','The school delivery plan separates morning and afternoon stops.','Morning deliveries go to classrooms. Afternoon deliveries serve clubs and offices.','Both rounds together cover the classroom and after-school delivery needs.','There are twelve tables in the science room.','The school should add one spare delivery slot at the end of the afternoon.','An open slot could make the schedule longer than necessary.','The driver could leave at the usual time when no late package needs the slot.'],
 ['Practice script','The stage script marks changes that the actors must follow.','Scene headings give the entrance order, and margin notes identify props.','Scene headings and margin notes help performers prepare for changes on stage.','The courtyard plants need watering.','The director should give stage crew annotated copies of the script.','Different revisions could cause confusion.','Dating every copy and collecting the older revision would keep the crew on the same version.'],
 ['Library computer','The library uses a sign-in sheet for shared computer sessions.','Each user writes a start time and checks the time limit printed on the desk.','The sign-in times and posted limit help the librarian schedule the shared computer.','The shelves were repaired during summer break.','The library should display a clock next to the sign-in sheet.','Most users can check the time on the computer already.','A nearby clock also helps waiting users check when the next session begins.'],
];

type Role = 'topic sentence'|'thesis'|'supporting detail'|'conclusion'|'claim'|'evidence'|'counterargument'|'rebuttal';
type Lesson = [kind:'paragraph'|'informative'|'argument',page:number,evidence:string];
const lessons: Record<string,Lesson> = {
 'g7-q4-m8':['informative',11,'The thesis statement is one-sentence statement that expresses the main idea of an essay or text.'],
 'g8-q4-m4':['paragraph',11,'This is where you elaborate your topic by including specific details or evidences.'],
 'g10-q3-m1':['argument',12,'Evidence can be FACTS, STATISTICS, and EXAMPLES'],
 'g10-q3-m2a':['informative',9,'Just like any type of writing, informative texts follow a structure'],
 'g10-q3-m2b':['argument',13,'taking side or making a stand, which he will have to support by giving proof or evidence.'],
};
const levels: DifficultyLevel[] = ['easy','moderate','hard'];

function writing([kind,page,evidence]:Lesson,difficulty:DifficultyLevel,[title,focus,support,close,distraction,claim,objection,rebuttal]:Draft,index:number):TenseItem[] {
 const structure: Partial<Record<Role,[string,string]>> = kind==='argument' ? {
  claim:[claim,'states the writer’s position'],
  evidence:[support,'provides a concrete detail relevant to the position'],
  counterargument:[objection,'gives a reason someone might oppose the position'],
  rebuttal:[rebuttal,'answers the reason given for opposing the position'],
 } : {
  [kind==='paragraph'?'topic sentence':'thesis']:[focus,'states the main point the other lines develop'],
  'supporting detail':[support,'gives a concrete detail about the main point'],
  conclusion:[close,'brings the discussion back to the main point'],
 };
 const roles = Object.keys(structure) as Role[];
 const role = roles[(index+(difficulty==='easy'?0:difficulty==='moderate'?1:2))%roles.length];
 const [line,reason] = structure[role]!;
 const choices = roles.length===3 ? [...roles,'unrelated detail'] : roles;
 const previous = kind==='argument'?claim:focus;
 const hardContext = role==='rebuttal' ? `A reader objects: “${objection}”` : `Draft topic: ${title.toLowerCase()}.`;
 const focusContext = `${title}. Proposed line: “${line}”`;
 const choiceLines = [...Object.values(structure).map(([entry])=>entry),...(roles.length===3?[distraction]:[])];
 const identification = difficulty==='easy'?{prompt:'What role does the proposed line have?',context:focusContext,answer:role,choices}
  :{prompt:difficulty==='hard'?`Which line ${reason}?`:`Which line is the draft’s ${role}?`,
    context:difficulty==='hard'?hardContext:`Draft topic: ${title.toLowerCase()}.`,answer:line,choices:choiceLines};
 const common = {difficulty,page,evidence,target:`writing-draft-${index+1}`,explanation:`“${line}” ${reason}.`};
 const termClue = `${focusContext} Select one role: ${choices.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',...identification},
  {...common,mode:'missingPiece',prompt:'Complete the editor’s note by labeling the proposed line.',context:`${focusContext} Role: ________.`,answer:role,choices},
  {...common,mode:'pictureHunt',...identification,clueGraphic:quizNoticeGraphic(page,'Editor’s draft',difficulty==='easy'?focusContext:
   `${title}. ${role==='rebuttal'?objection:previous}`)},
  {...common,mode:'typeHunter',prompt:'Type the lesson term for the part of the draft shown.',context:termClue,answer:role},
  {...common,mode:'crosswordGame',prompt:'Enter the name of this part of the draft.',context:termClue,answer:role},
 ];
}

export const writingStructureQuiz: Record<string,TenseItem[]> = Object.fromEntries(Object.entries(lessons).map(([id,lesson])=>[
 id,levels.flatMap(level=>drafts.flatMap((item,index)=>writing(lesson,level,item,index))),
]));
