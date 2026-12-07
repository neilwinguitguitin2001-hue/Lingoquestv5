import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Clip = [title:string, transcript:string, focus:string, reported:string, other:string[], forecast:string, check:string];
const clips: Clip[] = [
 ['Library operations','The library used to close at five. It will now close at six on Fridays during a two-week trial. Closing times on the other days stay the same.','Which weekday has a new closing time?','Friday',['Monday','Thursday','Saturday'],'Someone arriving at half past five this Friday may still be able to visit.','Check the current Friday hours before traveling during the trial.'],
 ['Concert entry','The main entrance will be reserved for performers. Audience members will go through the East Gate. Doors open twenty minutes before the show.','Which gate should the audience use?','East Gate',['West Gate','South Gate','North Gate'],'Audience members who go to the main entrance will probably be redirected.','Compare the announcement with the organizer’s entry map and current notice.'],
 ['Maker workshop','Mina will lead the first session at nine. The second starts at eleven. Both will use Room Pine until the equipment is repaired in Room Cedar.','Which room will both sessions use?','Pine',['Cedar','Maple','Birch'],'Someone heading to Cedar will probably need to change rooms.','Check the current room notice from the workshop leader.'],
 ['Supply desk','We still have tape and pencils. The next delivery is on Wednesday. Rulers are the only item we have run out of.','Which item has run out?','Rulers',['Tape','Pencils','Folders'],'Anyone needing a ruler before the delivery may have to borrow one.','Compare the desk’s stock count with Wednesday’s delivery list.'],
 ['Station update','Parts of the pathway are wet. Use the covered passage between the station and the office until the ground dries. The bus times have not changed.','Which route should walkers use?','Covered passage',['Main pathway','Bus lane','Coach area'],'The uncovered pathway is likely to be less busy while it remains wet.','Check the transport desk’s current walkway directions.'],
 ['Borrowing reminder','Laptops must be returned at the front desk today. The side desk has no scanner. Library books can still go in the return cart.','What must be returned at the front desk?','Laptops',['Library books','Maps','Receipts'],'A laptop taken to the side desk may need to be carried to the front desk.','Ask the staff which desk currently has the scanner.'],
 ['Practice rooms','The gym is being painted. The older group will meet in the courtyard, and the younger group will use the hall. The start time remains three.','Where does the younger group meet?','Hall',['Gym','Courtyard','Office'],'A player going to the gym at three will likely find the group elsewhere.','Check the coach’s notice for the assigned location for each group.'],
 ['Market table','The first vouchers go out at ten. Visitors can exchange them at Stall B until noon. The booth at the gate only gives directions.','At which stall are vouchers exchanged?','Stall B',['Stall A','Stall C','Stall D'],'Visitors bringing a voucher after noon may need to ask about a later exchange.','Ask organizers to confirm the voucher deadline and exchange location.'],
 ['Morning repairs','Water will be off in Block A between nine and ten. The gym’s bottle station is open. Block B will have water all morning.','Which block will have a water interruption?','Block A',['Block B','Block C','Block D'],'Visitors to Block A may need to use the gym’s refill station during the interruption.','Consult the dated maintenance notice for the affected block and hours.'],
 ['Class display','Place finished drafts on the blue table. Unfinished pages go in the green basket. The teacher will return feedback on Monday.','What goes in the green basket?','Unfinished pages',['Finished drafts','Grade cards','Supply lists'],'A finished draft in the green basket may be mistaken for unfinished work.','Confirm the sorting categories with the teacher’s written directions.'],
 ['Contest deadline','Entries close on Thursday at three. The office will post the list of entries on Friday. The contest itself takes place next month.','On which day do entries close?','Thursday',['Friday','Monday','Tuesday'],'An entry submitted after three on Thursday may miss the contest deadline.','Check the current entry notice for the time and date.'],
 ['Food pickup','Guests with blue cards should start at Desk One. Guests with yellow cards start at Desk Two. Both groups will receive the same meal.','Which card starts at Desk Two?','Yellow card',['Blue card','Red card','Green card'],'A guest taking a yellow card to Desk One may need to switch queues.','Compare the card color with the instructions posted at both desks.'],
];

type Focus = 'details'|'strategies'|'evaluate'|'prediction'|'judgment';
type Lesson = [focus:Focus,page:number,evidence:string];
const lessons: Record<string,Lesson> = {
 'g10-q1-m1':['details',11,'Look for key ideas.'],
 'g7-q2-m1':['strategies',9,'Give the speaker your undivided attention and acknowledge the'],
 'g10-q1-m6':['evaluate',11,'listening to understand and listening to evaluate'],
 'g9-q4-m6':['prediction',5,'Formulate prediction base on the material viewed.'],
 'g9-q4-m5':['judgment',16,'Value judgment is an assessment of something as good or bad'],
};
const levels:DifficultyLevel[] = ['easy','moderate','hard'];

function questions([focus,page,evidence]:Lesson, difficulty:DifficultyLevel, [title,transcript,detailPrompt,reported,other,forecast,check]:Clip,index:number):TenseItem[] {
 const base = {difficulty,page,evidence,target:`listening-case-${index+1}`};
 const transcriptContext = `${title}. Transcript: “${transcript}”`;
 const detail = {prompt:detailPrompt,answer:reported,choices:[reported,...other],explanation:`The announcement gives “${reported}” as the detail that answers this question.`};
 const prediction = {prompt:'Which prediction is supported by the announcement?',answer:forecast,
  choices:[forecast,'The speaker will reverse all of these instructions tomorrow.','The notice guarantees nobody will need help.','Everyone in the area will follow exactly the same schedule.'],
  explanation:`“${forecast}” follows from the stated change. The announcement only supports a likely result within these conditions.`};
 const validate = {prompt:'Which follow-up would best check the part of the announcement in question?',answer:check,
  choices:[check,'Accept the announcement because it sounds confident.','Use a schedule for another place.','Count how many people share a recording of the announcement.'],
  explanation:'Check the responsible office or its current records for the specific information before acting.'};
 const response = {prompt:focus==='judgment'?'Which response weighs the impact of the announcement before taking action?':'Which listening response helps you use this announcement accurately?',
  answer:`Note the detail about “${reported}” and ask whether it applies to your situation.`,
  choices:[`Note the detail about “${reported}” and ask whether it applies to your situation.`,'Ignore the conditions and repeat the first line only.','Stop listening once you hear a familiar word.','Judge the instruction by whether you like the speaker.'],
  explanation:'Taking note of the relevant detail and checking its conditions helps you choose an informed action.'};
 const pick = focus==='prediction'?prediction:focus==='evaluate'?validate:focus==='details'?detail:
  difficulty==='hard'&&focus==='judgment'?validate:response;
 const applied = difficulty==='easy'&&focus!=='prediction' && index%3===2 ? detail : pick;
 const typed = difficulty!=='easy'&&index%4===0&&focus!=='details';
 const labels = ['clarification','prediction','evaluation','paraphrase'];
 const term = focus==='prediction'?'prediction':focus==='evaluate'||focus==='judgment'?'evaluation':focus==='strategies'?'clarification':'paraphrase';
 const step = focus==='prediction'?forecast:focus==='strategies'?'Ask a question to make sure the instruction applies here.':check;
 const word = typed?{prompt:'Which listening term describes the proposed next step?',context:`${transcriptContext} Proposed step: ${step} Enter one of: ${labels.join(' / ')}.`,answer:term,
  explanation:`The proposed step uses ${term} to work with the announcement.`}:{...detail,context:transcriptContext};
 return [
  {...base,mode:'analogyMaster',context:transcriptContext,...applied},
  {...base,mode:'pictureHunt',context:transcriptContext,...pick,clueGraphic:quizNoticeGraphic(page,title,transcript)},
  {...base,mode:'missingPiece',...detail,context:`${transcriptContext} Answer in the listener’s notes: ________.`},
  {...base,mode:'crosswordGame',prompt:word.prompt,context:word.context,answer:word.answer,explanation:word.explanation},
  {...base,mode:'typeHunter',prompt:word.prompt,context:word.context,answer:word.answer,explanation:word.explanation},
 ];
}

export const listeningQuiz: Record<string,TenseItem[]> = Object.fromEntries(Object.entries(lessons).map(([id,lesson])=>[
 id, levels.flatMap(level=>clips.flatMap((item,index)=>questions(lesson,level,item,index))),
]));
