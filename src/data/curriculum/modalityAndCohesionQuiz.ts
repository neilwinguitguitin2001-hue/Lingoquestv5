import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type ModalExample = [topic:string, assessment:string, example:string, clue:string, alternatives:string[], why:string];
const examples:ModalExample[] = [
 ['Outdoor practice','The weather forecast lists only a small chance of rain.','Rain might delay practice.','might',['must','will','does'],'Might gives a possibility and fits the limited evidence.'],
 ['Supply request','The print shop asks customers to include an order number.','Could you include your order number?','Could',['Must','Can’t','Shouldn’t'],'Could introduces a polite request here.'],
 ['Event advice','Two rehearsal rooms are available. The larger room has more space for the cast.','The cast should book the larger room.','should',['must not','could not','did'],'Should recommends an action without making it a rule.'],
 ['Trip report','There is no firm estimate for the arrival time.','The group may arrive before lunch.','may',['must','will','always'],'May expresses possibility without claiming a fixed time.'],
 ['Small sample','More visitors used the map in one brief trial. There were no trials at other sites.','The map could help visitors at this entrance.','could',['must','will','did'],'Could limits the claim to a possibility rather than promising a result.'],
 ['Ambiguous cause','The sensor had no reading after a power cut, but its battery may also be empty.','A low battery is one possibility.','possibility',['certainty','requirement','guarantee'],'Possibility is a noun naming one potential explanation.'],
 ['Service notice','Visitors need approval before using the back entrance.','Guests must have permission to use the back entrance.','permission',['possibility','confidence','promise'],'Permission names official approval to do something.'],
 ['Speaker prep','The newer microphone performed better in several trials, though the best placement depends on the room.','The newer microphone will probably improve the reading.','probably',['never','always','certainly'],'Probably describes a likely outcome without treating it as certain.'],
 ['Two-source claim','The article uses two cases, but a third writer presents a different finding.','The first claim is possibly too broad.','possibly',['undoubtedly','always','definitely'],'Possibly keeps the writer open to other explanations.'],
 ['Practice commitment','The coach agrees to open the gym before school.','The coach expressed a willingness to open early.','willingness',['uncertainty','obligation','chance'],'Willingness is a noun that names readiness to do something.'],
 ['Sports commentary','The score sheet confirms the winning team scored four goals.','The winners certainly scored four goals.','certainly',['possibly','seldom','perhaps'],'Certainly signals confidence, which the stated record supports.'],
 ['Report deadline','The handbook requires all reports to be sent in by noon.','Students must submit the report by noon.','must',['might','could','may'],'Must expresses an obligation under the stated requirement.'],
];

type Profile = [page:number,evidence:string,kind:'forms'|'evaluate'|'argument'];
const profiles: Record<string,Profile> = {
 'g8-q1-m3':[18,'These nouns, that express modality, are called modal nouns.','forms'],
 'g9-q4-m1':[9,'They are used with other verbs to express ability, obligation, possibility, and so on.','evaluate'],
 'g10-q2-m4':[22,"Modal verbs are often used to make the writer's claims more or less tentative",'argument'],
};

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
function modal([page,evidence,kind]:Profile,difficulty:DifficultyLevel,[topic,assessment,example,clue,alternatives,why]:ModalExample,index:number): TenseItem[] {
 const label = ['possibility','permission','willingness'].includes(clue)?'modal noun':
  ['probably','possibly','certainly'].includes(clue)?'modal adverb':'modal verb';
 const which = `${topic}. ${assessment}`;
 const line = `${which} Draft: “${example}”`;
 const value = difficulty==='hard' && kind==='forms' ? label : clue;
 const choices = value===label?['modal verb','modal noun','modal adverb','main verb']:[clue,...alternatives];
 const sentence = example.replace(new RegExp(`\\b${clue}\\b`,'i'),'________');
 const word = `${which} ${sentence} Choose from ${[clue,...alternatives].join(' / ')}.`;
 const common={difficulty,page,evidence,target:`modality-${index+1}`,explanation:value===label?`“${clue}” functions as a ${label}. ${why}`:why};
 const choiceContext = value===label?line:`${which} Draft: “${sentence}”`;
 const prompt = value===label?`How does “${clue}” function in the draft?`:
  difficulty==='hard'?'Which form keeps the writer’s level of certainty or obligation appropriate to the situation?':'Which word keeps the intended meaning?';
 return [
  {...common,mode:'analogyMaster',prompt,context:choiceContext,answer:value,choices},
  {...common,mode:'pictureHunt',prompt,context:choiceContext,answer:value,choices,clueGraphic:quizNoticeGraphic(page,topic,value===label?example:sentence)},
  {...common,mode:'missingPiece',prompt:'Choose the form that fits the context.',context:word,answer:clue,choices:[clue,...alternatives]},
  {...common,mode:'crosswordGame',prompt:'Enter the form that completes the draft.',context:word,answer:clue},
  {...common,mode:'typeHunter',prompt:'Type the form that completes the draft.',context:word,answer:clue},
 ];
}
type Cohesion = [title:string, first:string, second:string, answer:string, wrong:string[], type:string, why:string];
const links: Cohesion[] = [
 ['Club tickets','Pia handed Mina the paper tickets.','Mina kept ____ in a folder.','them',['it','him','her'],'pronoun','Them refers back to the plural tickets.'],
 ['Reading notes','The librarian had ordered three novels.','____ books would arrive on Friday.','These',['This','That','It'],'determiner','These points back to the three novels.'],
 ['School repair','The floor tiles came loose.','____, the caretaker closed the hall.','As a result',['For example','Similarly','In contrast'],'cause and effect','As a result explicitly connects a consequence with its cause.'],
 ['Garden paragraph','The class planted several herbs.','____, the pupils added mint.','For example',['In conclusion','On the other hand','As a result'],'general to particular','For example moves from the broad category to one case.'],
 ['Map proposal','Some want a smaller map to save space.','____, the designer argues that the larger map is easier to read.','However',['For instance','Therefore','Likewise'],'claim and counterclaim','However introduces the writer’s contrasting position.'],
 ['Storage problem','The boxes block the walkway.','____, the team proposes putting a shelf in the storage room.','To solve this problem',['Similarly','For example','In the past'],'problem and solution','The expression introduces a remedy for the problem described.'],
 ['Club appeal','A second refill station would shorten the lunch queue.','____, the council should support the proposal.','For this reason',['For instance','On the other hand','Likewise'],'persuasion','The writer moves from a reason to a call for action.'],
 ['Matching descriptions','The first team was glad its poster was chosen.','The team was still ____ after the event.','happy',['worried','silent','tall'],'synonym','Happy keeps the same meaning as glad.'],
 ['Library paragraph','The new shelf holds books at a height younger readers can reach.','The ____ is already in use.','shelf',['door','hall','board'],'repetition','Repeating shelf keeps the same object in focus.'],
 ['Event routine','First, check the equipment.','____, test the microphone before opening the doors.','Next',['Previously','However','Meanwhile'],'sequence','Next signals the later action in the procedure.'],
 ['Report edit','Thirty people attended the first session.','____, ten joined the second one.','In contrast',['In the same way','As a cause','In other words'],'contrast','The marker directs attention to the difference in numbers.'],
 ['Similar plans','Room A offers printed maps beside its door.','____, Room B provides copies at its entrance.','Similarly',['However','Instead','As a result'],'comparison','Similarly shows that both rooms make maps available near the entrance.'],
];

function cohesion(difficulty:DifficultyLevel,[title,first,second,answer,wrong,type,why]:Cohesion,index:number,patterns:boolean):TenseItem[] {
 const page = patterns?11:13;
 const evidence = patterns?'Five of the commonly used patterns of idea development are discussed in this module.':
  'Cohesion in writing may be achieved through the following means';
 const choices = [answer,...wrong];
 const completed = second.replace('____',answer);
 const context = `${title}. ${first} ${second}`;
 const filled = `${title}. ${first} ${completed}`;
 const types = patterns?['cause and effect','general to particular','claim and counterclaim','problem and solution','persuasion']:
  ['pronoun','determiner','synonym','repetition','contrast','comparison','sequence','cause and effect','general to particular','claim and counterclaim','problem and solution','persuasion'];
 const assessType = difficulty==='hard';
 const values = [type,...types.filter(t=>t!==type).slice(0,3)];
 const pick = assessType?{prompt:'What relationship or device connects the ideas?',context:filled,answer:type,choices:values}:
  {prompt:'Which word or phrase makes the two statements fit together?',context,answer,choices};
 const common = {difficulty,page,evidence,target:`cohesion-${index+1}`,explanation:why};
 const word = `${context} Choose one of these forms: ${choices.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',...pick},
  {...common,mode:'pictureHunt',...pick,clueGraphic:quizNoticeGraphic(page,title,assessType?`${first} ${completed}`:`${first} ${second}`)},
  {...common,mode:'missingPiece',prompt:'Complete the statement so the ideas connect.',context,answer,choices},
  {...common,mode:'crosswordGame',prompt:'Enter the word or phrase that connects the ideas.',context:word,answer},
  {...common,mode:'typeHunter',prompt:'Type the word or phrase that connects the ideas.',context:word,answer},
 ];
}

export const modalityAndCohesionQuiz:Record<string,TenseItem[]> = {
 ...Object.fromEntries(Object.entries(profiles).map(([id,profile])=>[
  id,levels.flatMap(level=>examples.flatMap((item,index)=>modal(profile,level,item,index))),
 ])),
 'g8-q3-m5':levels.flatMap(level=>links.flatMap((item,index)=>cohesion(level,item,index,false))),
 'g8-q4-m1':levels.flatMap(level=>links.filter((_,index)=>index>=2).flatMap((item,index)=>cohesion(level,item,index,true))),
};
