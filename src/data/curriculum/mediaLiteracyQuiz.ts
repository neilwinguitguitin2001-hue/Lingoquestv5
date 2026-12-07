import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
type Message = [title:string, copy:string, background:string, technique:string, neutral:string, cue:string];
const messages: Message[] = [
 ['Lunch kiosk','The kiosk ad celebrates its low sandwich price.','The same ad leaves out the compulsory packaging fee.','card stacking','Post the price together with the required fee.','The copy presents the favorable price and leaves out an unavoidable extra charge.'],
 ['Sports club','“Only quitters choose the other club.”','No comparison of the two clubs’ activities is provided.','name calling','Compare the activities and schedules offered by both clubs.','The copy insults people who choose the other option.'],
 ['Family plan','“We’re an ordinary family, just like you. We use this plan every week.”','The cast is dressed and filmed to look like typical customers at home.','plain folks','Show how the plan works and report its price and limits.','The ad builds trust by identifying its characters as ordinary customers.'],
 ['Workshop poster','“A future of brilliance, excellence, and limitless success.”','No projects, lesson outcomes, or dates are listed.','glittering generalities','Name the skills the workshop teaches and the dates it runs.','Positive words create a favorable impression without telling readers what is offered.'],
 ['Bag shop','“You clearly have exceptional taste, so this expensive bag is perfect for you.”','The salesperson praises the shopper before pitching the bag.','soft soap','List the bag’s size, material, and price.','The salesperson flatters the customer to encourage a purchase.'],
 ['House vote','“Every other section has voted for the new uniform. Join them!”','The post gives no information about cost or comfort.','bandwagon','Compare the uniform proposals using the same price and comfort criteria.','The message treats the popularity of a choice as the reason to support it.'],
 ['Water bottle','A well-known runner says, “This bottle is the only one I take to training.”','The ad focuses on the athlete’s endorsement.','testimonial','Give the bottle’s capacity, size, and tested leak resistance.','A recognizable athlete recommends the product.'],
 ['Phone stand','“Our stand lasts 500 uses,” printed beside a photo of the stand upright.','The product test also showed that the joints slipped under a heavier phone.','card stacking','Report both the test duration and the weight limit.','The favorable durability result is included while a tested limitation is omitted.'],
 ['Coding camp','“Good students are already registered. Don’t be left out!”','The copy makes joining sound like what everyone else does.','bandwagon','Show the prerequisites, schedule, and number of available places.','The copy presses readers to act because other students have acted.'],
 ['Drawing set','A popular illustrator appears beside the set and says, “I recommend these pencils.”','The illustrator’s recommendation is the main message.','testimonial','List the pencil grades and show results of a line test.','A famous or seemingly knowledgeable person vouches for the product.'],
 ['Class trip','“Smart travelers like you recognize the best deal instantly.”','The salesperson praises each visitor before showing the price.','soft soap','State the trip price and what it includes.','The message flatters the reader to gain agreement.'],
 ['School planners','“For ordinary busy households like ours, we keep this planner on the fridge.”','A non-celebrity family acts out its daily routine.','plain folks','Show the planner’s layout and the months included.','The performers are presented as regular people the audience can relate to.'],
];

const propagandaEvidence: Record<string,[number,string]> = {
 'card stacking':[11,'This is a technique that shows the product’s best features, tells half-truths, and omits its potential problems.'],
 'name calling':[12,'The name-calling technique links a person or idea, to a negative symbol.'],
 'plain folks':[12,'This is the use of common people to sell or to promote a product or service.'],
 'glittering generalities':[13,'This is the use of words or ideas that evoke a positive emotional response from an audience.'],
 'soft soap':[13,'This is the use of flattery or insincere compliments designed to get the audience on the side of the speaker.'],
 bandwagon:[14,'This is a technique that persuades people by showing them that everyone else are doing the same thing.'],
 testimonial:[14,'a famous or seemingly authoritative person recommends a product or service, and vouches for its value.'],
};
const techniques = Object.keys(propagandaEvidence);

function propaganda(difficulty:DifficultyLevel, [title,copy,background,technique,neutral,cue]:Message, index:number): TenseItem[] {
 const [page,evidence] = propagandaEvidence[technique];
 const common = {difficulty,page,evidence,target:`advert-${index+1}`,explanation:cue};
 const stem = difficulty==='easy'?`${title}. ${copy}`:`${title}. ${copy} ${background}`;
 const choices = [technique,...techniques.filter(value=>value!==technique).slice(index%3,index%3+3)];
 const reasons = [cue,...messages.filter(entry=>entry[3]!==technique).slice(index%3,index%3+3).map(entry=>entry[5])];
 const revisionChoices = [neutral,...messages.filter(entry=>entry[3]!==technique).slice(index%3,index%3+3).map(entry=>entry[4])];
 const wordClue = `${stem} Use one of these labels: ${choices.join(' / ')}.`;
 const interpretation = difficulty==='easy'?{prompt:'Which persuasion technique does the ad use?',answer:technique,choices}
  :{prompt:difficulty==='hard'?'Which explanation identifies how this wording steers the audience?':'Which reason points to the technique used?',answer:cue,choices:reasons};
 return [
  {...common,mode:'analogyMaster',context:stem,...interpretation},
  {...common,mode:'missingPiece',prompt:'Name the technique that explains the ad’s wording.',context:`${stem} The technique is ________.`,answer:technique,choices},
  {...common,mode:'pictureHunt',context:stem,clueGraphic:quizNoticeGraphic(page,title,copy),
   ...(difficulty==='hard'?{prompt:'Which addition would give the audience usable facts about this ad?',answer:neutral,choices:revisionChoices}:interpretation)},
  {...common,mode:'typeHunter',prompt:'Type the lesson’s label for the technique used in the ad.',context:wordClue,answer:technique},
  {...common,mode:'crosswordGame',prompt:'Enter the label for the ad’s technique.',context:wordClue,answer:technique},
 ];
}

type Judgment = [title:string,copy:string,label:'bias'|'prejudice'|'fair comparison',why:string,revision:string,clue:string];
const judgments: Judgment[] = [
 ['Tryout picks','A coach gives an extra trial to members of her old club, though every applicant has the same official limit.','bias','The coach favors her former club by giving its members an advantage.','Apply the same number of trials to each applicant.','exception'],
 ['Poster judging','A reviewer says pupils from one school cannot make creative posters before looking at their work.','prejudice','The reviewer assumes what people can do from their school membership before assessing them.','Score each poster using the same published criteria.','assumption'],
 ['Bus coverage','A report compares both routes by cost and recorded wait time for the same five days.','fair comparison','The report uses the same evidence and period for both routes.','Keep these criteria, and say where the routes were observed.','criteria'],
 ['Club notice','A newsletter highlights five successes of the editor’s club and ignores equivalent successes of the other club.','bias','The selection of evidence makes one club look better without a fair comparison.','Give both clubs equivalent space and use comparable outcomes.','omission'],
 ['Design contest','A judge assumes a participant will be careless just because the participant is in the youngest group.','prejudice','The judgment is made about group membership before seeing the person’s work.','Judge each design using its materials, purpose, and construction.','age'],
 ['Desk review','A school review shows both desks’ costs, wide and narrow measurements, and the test procedure.','fair comparison','The comparison presents the same kinds of information for both desks.','Keep the test method visible and note any measurement error.','method'],
 ['Sports report','The writer calls figures from his favorite team “players” but calls figures on the other team “pretenders.”','bias','The loaded wording favors one team before any evidence is considered.','Use the same neutral label for both teams.','diction'],
 ['Book selection','A student says no member of the science club can enjoy poetry without asking them.','prejudice','A fixed opinion about people is formed from their club membership without evidence.','Ask individuals about their reading preferences.','membership'],
 ['Room choices','A report includes capacity, opening hours, and accessibility limits for both meeting rooms.','fair comparison','The report includes comparable strengths and limitations for both rooms.','Keep the same fields when describing each room.','balance'],
 ['Fair review','A reporter gives the hall’s canceled events for the rival club and all successful events for her own club.','bias','The reporter compares different kinds of outcomes to favor one group.','Report successful and canceled events for each club.','selection'],
 ['Debate selection','A judge rules out every newcomer on the assumption that none can argue well, before hearing any speeches.','prejudice','The expectation is applied to all newcomers before individual evidence is seen.','Give each speaker the same time and rubric.','prejudgment'],
 ['Shop comparison','The flyer compares products using the same unit size and records the date of the prices for each shop.','fair comparison','The flyer standardizes quantity and date to make the prices comparable.','Retain the unit and date for all listed prices.','unit'],
];

const biasLessons = {
 'g8-q3-m1':{page:10,evidence:'To determine the author’s biases and to understand his/her underlying purpose, you must look at the use of evidence and diction.'},
 'g9-q3-w1':{page:5,evidence:'Prejudice is an irrational or incorrect attitude towards an individual or a person based solely on their social group membership.'},
 'g9-q4-m7':{page:7,evidence:'means a tendency to favor a person, group or thing or point of view over another'},
 'g9-q4-m9':{page:9,evidence:'it could be positive one in favor of a certain person and negative for the other one.'},
};

function bias(lesson:{page:number;evidence:string},difficulty:DifficultyLevel,entry:Judgment,index:number):TenseItem[] {
 const [title,copy,label,why,revision,cue] = entry;
 const common = {...lesson,difficulty,target:`judgment-${index+1}`,explanation:why};
 const distractors = judgments.filter(row=>row[2]!==label).slice(index%4,index%4+3);
 const labels = ['bias','prejudice','fair comparison'];
 const options = difficulty==='easy'?labels:difficulty==='moderate'?[why,...distractors.map(row=>row[3])]:[revision,...distractors.map(row=>row[4])];
 const answer = difficulty==='easy'?label:difficulty==='moderate'?why:revision;
 const context = `${title}. ${copy}`;
 const clueChoices = [cue,...distractors.map(row=>row[5])];
 const clue = difficulty==='hard'?{answer:cue,prompt:'Which key word identifies the main signal to focus on?',context:`${context} Choose a clue word to type: ${clueChoices.join(' / ')}.`}
  :{answer:label,prompt:'Enter the strongest label for this treatment of the evidence.',context:`${context} Use one label: ${labels.join(' / ')}.`};
 const prompt = difficulty==='easy'?'Which label fits the way this judgment was made?':difficulty==='moderate'?'Which feature of the message supports its classification?':'Which review step best addresses the issue raised by this example?';
 return [
  {...common,mode:'analogyMaster',prompt,context,answer,choices:options},
  {...common,mode:'missingPiece',prompt:'Complete the reviewer’s label from the evidence.',context:`${context} This is best classified as ________.`,answer:label,choices:labels},
  {...common,mode:'pictureHunt',prompt,context,clueGraphic:quizNoticeGraphic(lesson.page,title,copy),answer,choices:difficulty==='easy'?[...options,'missing information alone']:options},
  {...common,mode:'typeHunter',...clue},
  {...common,mode:'crosswordGame',...clue},
 ];
}

export const mediaLiteracyQuiz: Record<string,TenseItem[]> = {
 'g8-q3-m2':levels.flatMap(difficulty=>messages.flatMap((message,index)=>propaganda(difficulty,message,index))),
 ...Object.fromEntries(Object.entries(biasLessons).map(([id,lesson])=>[
  id,levels.flatMap(difficulty=>judgments.flatMap((entry,index)=>bias(lesson,difficulty,entry,index))),
 ])),
};
