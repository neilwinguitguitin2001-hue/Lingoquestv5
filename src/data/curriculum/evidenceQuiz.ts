import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type ReviewCase = [
 title:string, claim:string, records:string, detail:string, weak:string,
 supported:string, overreach:string, source:string, oldSource:string,
];
const cases: ReviewCase[] = [
 ['Library footfall','Later closing helped more students visit the library.','At one branch, 18 visits after 4 p.m. were logged on Thursday, up from 9 the Thursday before.','The branch repainted its signs.','One visitor liked the later closing time.','The branch recorded more late visits on the two Thursdays compared.','Late opening doubles visits at every branch.','The branch’s dated entry log','A timetable printed before the hours changed'],
 ['Bus route','The new route reduced waiting at Gate 2.','Ten timed waits at Gate 2 averaged 6 minutes this week, down from 11 last week.','The buses have new seat covers.','One rider said the bus felt faster.','Average waiting fell in the Gate 2 observations.','Every student now waits six minutes or less.','The route supervisor’s timed waiting records','A poster showing last term’s routes'],
 ['Garden trial','Mulch helped the school garden retain moisture.','In four matched planter pairs, the covered pots had moister soil the next morning.','The garden club had six new members.','A visitor said the covered beds looked nicer.','The measured covered pots stayed moister overnight.','Mulch always keeps every type of soil moist.','The dated moisture readings for the paired pots','The seed supplier’s old product brochure'],
 ['Hall practice','Shorter rehearsals helped this choir stay on task.','Over four sessions, the choir finished 9 of 10 tasks in short sessions and 7 of 10 in longer sessions.','The hall has three entrances.','A singer said short sessions felt easier.','This choir finished more tasks per ten in the short sessions observed.','Short rehearsals are better for all choirs.','The rehearsal lead’s checklists from the four sessions','Last year’s rehearsal calendar'],
 ['Bottle station','The new refill station saw heavy use during lunch.','The meter registered 42 refills during lunch on Wednesday and 39 on Thursday.','The station has green tiles.','Someone said the water tasted good.','The station registered dozens of refills at the two lunches counted.','All students used the new station.','The meter readings taken before and after lunch','A sketch drawn before the station opened'],
 ['Book return cart','Moving the cart near the door reduced late returns.','The library recorded 24 late returns in the week before the move and 15 the week after.','The cart has two shelves.','One reader said the cart was easier to spot.','Late returns decreased in the weeks compared.','The cart location alone caused every improvement.','The library’s dated late-return counts','An old floor plan showing the previous cart location'],
 ['Practice timer','The visible timer helped teams finish the trial tasks on time.','Eight of ten teams finished on time with the timer visible, compared with six of ten without it.','The charger was in a blue case.','One captain said the timer looked useful.','A larger share finished on time with the timer in this trial.','Every team will finish on time if it has a timer.','The event coordinator’s timed completion sheet','A supply order for the timer'],
 ['Fair signs','Large aisle signs helped visitors locate exhibits.','Twelve trial visitors found the exhibit in a median of 2 minutes with larger signs, versus 4 minutes with the old signs.','The exhibits opened at nine.','One visitor said the new signs were pretty.','Trial visitors found the exhibit faster with the larger signs.','The new signs eliminated delays for every visitor.','The organizer’s timed wayfinding trial','A program from a fair with a different layout'],
 ['Reading partners','Partners helped this group find main ideas more often.','The 20 learners found main ideas in 16 paired attempts, compared with 12 individual attempts.','All worksheets used black ink.','One learner enjoyed having a partner.','The group identified more main ideas in the paired attempts.','Pairs always outperform individuals on every reading task.','The lesson’s results sheet by activity type','A list of names from the previous class'],
 ['Paper reminder','A reminder coincided with fewer printing errors in the office.','Staff counted 14 mismatched prints last week and 8 this week after posting the reminder.','The paper tray was blue.','One worker liked the reminder font.','The office counted fewer mismatched prints this week.','The reminder guarantees error-free printing.','The office’s print-error counts for both weeks','A blank purchase order for the printer'],
 ['Quiet corner','Changing the layout coincided with fewer interruptions.','The same room recorded 12 interruptions in Monday study before the change and 7 the next Monday.','The new layout includes a white shelf.','A student preferred the new chair color.','The room registered fewer interruptions on the second Monday.','The layout prevents all interruptions.','The room monitor’s dated interruption log','The furniture catalog'],
 ['Map legend','The added map legend helped readers find the clinic.','Nine of 12 trial participants located the clinic with the legend, compared with five of 12 without it.','The map used cream-colored paper.','One reader liked the map border.','More participants in the version with a legend located the clinic.','A legend guarantees everyone will navigate any map correctly.','The trial’s results for both map versions','The invoice for the printed maps'],
];

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
type Skill = 'mainIdea' | 'relevance' | 'validity' | 'claim' | 'scope' | 'source';
type Lesson = [skill:Skill,page:number,evidence:string];
const lessons: Record<string, Lesson> = {
 'g7-q4-m3':['mainIdea',10,'You decide, from among everything that you are listening to, what is most important to attend to and remember.'],
 'g9-q3-w2':['mainIdea',4,'it is the essential piece of information the author wants you to know.'],
 'g9-q3-w4-5':['relevance',4,"the information's level of importance to a particular viewing purpose"],
 'g9-q3-w6':['relevance',5,'In what ways does this evidence support the assertion?'],
 'g9-q3-w7':['claim',4,'Note inferences and quotations from the passage that support the point or claim.'],
 'g9-q3-w8':['validity',5,'Is the evidence really about the claim the author wants to prove.'],
 'g9-q4-m8':['scope',9,'Often, generalizations are not completely true, because there are examples of situations wherein the generalization does not apply.'],
 'g10-q1-m5':['source',11,'Determining the knowledge and expertise of the author of information is an important aspect of evaluating the reliability of information.'],
};

function questions([skill,page,evidence]:Lesson, data:ReviewCase, difficulty:DifficultyLevel, index:number): TenseItem[] {
 const [title,claim,records,detail,weak,supported,overreach,source,oldSource] = data;
 const transcript = `${claim} ${records} ${detail}`;
 const terms = {
  mainIdea:[
   ['main idea',claim,'What role does the quoted sentence play in the full announcement?'],
   ['supporting detail',records,'What role does this measured result play in the announcement?'],
   ['topic',title,'What lesson term names the subject of the whole announcement?'],
   ['irrelevant detail',detail,'The color or background description does not explain the main result. Name its role.'],
  ],
  claim:[
   ['claim',claim,'What term names the central assertion that needs support?'],
   ['evidence',records,'What term names these recorded details used to support an assertion?'],
   ['irrelevant detail',detail,'What label describes this unrelated side detail?'],
   ['anecdote',weak,'What label describes this account of just one person’s experience?'],
  ],
  relevance:[
   ['relevant',records,'Is this information relevant or irrelevant to the stated claim?'],
   ['irrelevant',detail,'Is this detail relevant or irrelevant to the stated claim?'],
   ['anecdote',weak,'What label describes this account of just one person’s experience?'],
   ['evidence',records,'What is the role of these observations in the argument?'],
  ],
  validity:[
   ['representative',records,'What quality should a sample have if it is to reflect the wider group?'],
   ['anecdote',weak,'What is this account of just one person’s experience?'],
   ['relevant',records,'Use the lesson adjective for evidence that addresses the speaker’s exact claim.'],
   ['overgeneralization',overreach,'What kind of conclusion goes beyond the evidence’s sample?'],
  ],
  scope:[
   ['overgeneralization',overreach,'Identify the error in the conclusion based only on these observations.'],
   ['sample',records,'Name the set actually observed, as opposed to the larger population.'],
   ['evidence',records,'Name the information that a defensible generalization must use.'],
   ['counterexample',overreach,'What do we call one case that would disprove a claim about every member of a group?'],
  ],
  source:[
   ['authority',source,'Name the criterion about who collected or manages the relevant information.'],
   ['currency',oldSource,'Name the criterion used to check whether this source is up to date.'],
   ['accuracy',records,'Name the criterion about checking the numbers against the original record.'],
   ['relevance',detail,'Name the criterion used to check whether this detail answers the research question.'],
  ],
 }[skill];
 const [term,excerpt,termPrompt] = terms[(index+(difficulty==='hard'?2:difficulty==='moderate'?1:0))%terms.length];
 const labels = terms.map(choice=>choice[0]);
 const termContext = `${title}. ${transcript} Focus: “${excerpt}”`;
 const explanationOfTerm = `The best label is “${term}” for this part of the reviewer’s task.`;
  const selection = {
  mainIdea:{prompt:'Which line states the speaker’s main point?',answer:claim,choices:[claim,records,detail,weak],
    explanation:`“${claim}” states the overall message. The measurement gives an example and the other details are narrower.`},
  relevance:{prompt:'Which observation bears most directly on the claim?',answer:records,choices:[records,detail,weak,oldSource],
    explanation:`“${records}” measures the outcome in the claim. The surrounding details tell us less about that outcome.`},
  validity:{prompt:'Which conclusion fits the group actually observed?',answer:supported,choices:[supported,overreach,detail,weak],
    explanation:`The reported results describe this sample. “${supported}” stays within it.`},
  claim:{prompt:'Which statement is the speaker’s claim, as distinct from its evidence?',answer:claim,choices:[claim,records,detail,weak],
    explanation:`“${claim}” is the point being argued. The numbers are used to support it.`},
  scope:{prompt:'Which generalization stays within the limits of the evidence?',answer:supported,choices:[supported,overreach,detail,weak],
    explanation:`The evidence is limited to specific observations. It supports “${supported}” without supporting the sweeping conclusion.`},
  source:{prompt:'Which source is best positioned to verify the reported measurements?',answer:source,choices:[source,oldSource,weak,'An unsigned repost with no data table'],
    explanation:`Use ${source[0].toLowerCase()+source.slice(1)} to check the actual measurements. The older record or an opinion cannot verify those numbers.`},
 }[skill];
 const hardSelection = skill==='source' ? selection : {
  prompt:skill==='mainIdea'?'Which summary captures the key idea while keeping the scope of the observations?'
   :skill==='scope'||skill==='validity'?'Which conclusion is still defensible if only these observations are available?'
   :'Which conclusion uses the given evidence without overstating what it proves?',
  answer:supported,choices:[supported,overreach,detail,weak],
  explanation:`“${supported}” follows the recorded results. The available observations cannot support a universal claim.`,
 };
 const active = difficulty==='hard'?hardSelection:selection;
 const common = {difficulty,page,evidence,target:`review-case-${index+1}`,explanation:active.explanation};
 const assessmentContext = skill==='mainIdea'||skill==='claim'
  ? `${title}. ${transcript}`
  : skill==='relevance' && difficulty!=='hard' ? `${title}. Claim: ${claim}`
  : `${title}. ${records}`;
 const wordClue = `${termContext} Use one of these lesson terms: ${labels.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',context:assessmentContext,...active},
  {...common,mode:'pictureHunt',context:assessmentContext,clueGraphic:quizNoticeGraphic(page,title,
   skill==='relevance' && difficulty!=='hard'?claim:records),...active},
  {...common,mode:'missingPiece',prompt:termPrompt,context:termContext,choices:labels,answer:term,explanation:explanationOfTerm},
  {...common,mode:'crosswordGame',prompt:termPrompt,context:wordClue,answer:term,explanation:explanationOfTerm},
  {...common,mode:'typeHunter',prompt:termPrompt,context:wordClue,answer:term,explanation:explanationOfTerm},
 ];
}

export const evidenceQuiz = Object.fromEntries(Object.entries(lessons).map(([id,lesson])=>[
 id,levels.flatMap(level=>cases.flatMap((item,index)=>questions(lesson,item,level,index))),
]));
