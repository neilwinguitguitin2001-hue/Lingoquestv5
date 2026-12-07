import type { DifficultyLevel } from '../../types/lingoquest';
import type { DigitalBlock } from './digitalContent';
import type { TenseItem } from './pastTenseQuiz';

type ConditionalType = 'zero' | 'first' | 'second' | 'third';
type Case = {
 situation:string; subject:string; verb:string; present:string; past:string; participle:string;
 object:string; resultSubject:string; resultPresent:string; resultBase:string; resultParticiple:string;
};

const c = (situation:string, subject:string, forms:[string,string,string,string], object:string,
 resultSubject:string, result:[string,string,string]): Case => ({
 situation,subject,verb:forms[0],present:forms[1],past:forms[2],participle:forms[3],object,resultSubject,
 resultPresent:result[0],resultBase:result[1],resultParticiple:result[2],
});

const cases:Record<ConditionalType,Case[]> = {
 zero:[
  c('The reading club follows this routine every week.','a member',['finish','finishes','finished','finished'],'a book','the member',['writes a review','write a review','written a review']),
  c('This is what usually happens during shop practice.','we',['mix','mix','mixed','mixed'],'blue and yellow paint','we',['get green paint','get green paint','got green paint']),
  c('This is the regular classroom routine.','the bell',['ring','rings','rang','rung'],'at noon','the class',['packs up','pack up','packed up']),
  c('This is a standing rule for library visitors.','a visitor',['return','returns','returned','returned'],'a book','the librarian',['scans its barcode','scan its barcode','scanned its barcode']),
  c('This copy machine is set up to follow this instruction each time.','you',['press','press','pressed','pressed'],'the green button','the machine',['makes a copy','make a copy','made a copy']),
  c('The music group uses this signal at every rehearsal.','the conductor',['raise','raises','raised','raised'],'both hands','the musicians',['stop playing','stop playing','stopped playing']),
  c('This is how the classroom timer works.','the timer',['reach','reaches','reached','reached'],'zero','the alarm',['sounds','sound','sounded']),
  c('The club repeats this check before each game.','the coach',['see','sees','saw','seen'],'a loose net','the coach',['tightens it','tighten it','tightened it']),
  c('The school kitchen uses this rule every day.','the cook',['find','finds','found','found'],'a cracked plate','the cook',['sets it aside','set it aside','set it aside']),
  c('This is the usual order for sharing displays.','the teacher',['turn','turns','turned','turned'],'on the projector','the screen',['lights up','light up','lit up']),
 ],
 first:[
  c('Tomorrow’s outdoor rehearsal may be moved.','it',['rain','rains','rained','rained'],'tomorrow','the group',['rehearses inside','rehearse inside','rehearsed inside']),
  c('Mia has a chance to complete the desk sign today.','Mia',['finish','finishes','finished','finished'],'the sign by noon','the teacher',['posts it','post it','posted it']),
  c('The travelers are deciding what to do if they arrive early.','they',['reach','reach','reached','reached'],'the station early','they',['wait in the lobby','wait in the lobby','waited in the lobby']),
  c('The coach may change tomorrow’s practice based on the forecast.','the weather',['improve','improves','improved','improved'],'overnight','the team',['practises outside','practise outside','practised outside']),
  c('Two students are planning a visit for later today.','Ben',['bring','brings','brought','brought'],'his card','he',['borrows a book','borrow a book','borrowed a book']),
  c('The club has an event next Friday if the hall is ready.','the caretaker',['open','opens','opened','opened'],'the hall on time','the club',['sets up the chairs','set up the chairs','set up the chairs']),
  c('The school can print the posters once the design is approved.','the principal',['approve','approves','approved','approved'],'the design tomorrow','the office',['prints the posters','print the posters','printed the posters']),
  c('Lia may get useful feedback this afternoon.','Lia',['send','sends','sent','sent'],'the draft at lunch','her partner',['checks it','check it','checked it']),
  c('Nico has time to practice if his session ends early.','the lesson',['end','ends','ended','ended'],'before four','Nico',['joins the practice','join the practice','joined the practice']),
  c('The pupils will make a plan after a delivery arrives.','the books',['arrive','arrive','arrived','arrived'],'on Monday','the pupils',['sort them','sort them','sorted them']),
 ],
 second:[
  c('There is no extra room, but the club is imagining one.','the club',['have','has','had','had'],'an extra room','the club',['opens a reading corner','open a reading corner','opened a reading corner']),
  c('Ben does not own a bicycle. Imagine that he does.','Ben',['own','owns','owned','owned'],'a bicycle','he',['rides to school','ride to school','ridden to school']),
  c('Lia cannot currently speak French. Imagine that she can.','Lia',['speak','speaks','spoke','spoken'],'French','she',['joins the exchange team','join the exchange team','joined the exchange team']),
  c('The library closes at five. Imagine a different schedule.','the library',['stay','stays','stayed','stayed'],'open until seven','we',['study there after practice','study there after practice','studied there after practice']),
  c('The team has no van. Imagine a way to move its equipment more easily.','the team',['have','has','had','had'],'a van','it',['carries the equipment in one trip','carry the equipment in one trip','carried the equipment in one trip']),
  c('The courtyard has no shelter from the sun. Imagine a new feature.','the school',['build','builds','built','built'],'a canopy','the pupils',['eat lunch outdoors','eat lunch outdoors','eaten lunch outdoors']),
  c('Mia has no free afternoon this week. Imagine that changing.','Mia',['get','gets','got','got'],'a free afternoon','she',['visits the exhibit','visit the exhibit','visited the exhibit']),
  c('Nico currently lives far from the gym. Imagine that he lives nearby.','Nico',['live','lives','lived','lived'],'near the gym','he',['walks to practice','walk to practice','walked to practice']),
  c('The class has only one computer. Imagine an upgrade.','the class',['have','has','had','had'],'more computers','the students',['work in smaller groups','work in smaller groups','worked in smaller groups']),
  c('The choir does not know the new song yet. Imagine that it does.','the choir',['know','knows','knew','known'],'the new song','it',['performs it at the program','perform it at the program','performed it at the program']),
 ],
 third:[
  c('Lia missed the bus yesterday and arrived late. Imagine a different outcome.','Lia',['catch','catches','caught','caught'],'the bus','she',['arrives on time','arrive on time','arrived on time']),
  c('Nico forgot his file and could not present it. Imagine a different outcome.','Nico',['bring','brings','brought','brought'],'the file','he',['presents it','present it','presented it']),
  c('The group left its map at school and got lost. Imagine a different past.','the group',['take','takes','took','taken'],'the map','it',['finds the trail','find the trail','found the trail']),
  c('Mina lost her edits because she closed the draft before saving. Imagine she saved it first.','Mina',['save','saves','saved','saved'],'the draft','she',['keeps her edits','keep her edits','kept her edits']),
  c('Ben did not check the schedule and missed rehearsal. Imagine that he checked it.','Ben',['check','checks','checked','checked'],'the schedule','he',['attends rehearsal','attend rehearsal','attended rehearsal']),
  c('The team left its equipment in the rain. Imagine it brought it inside.','the team',['carry','carries','carried','carried'],'the equipment inside','it',['keeps it dry','keep it dry','kept it dry']),
  c('Pia did not close the gate and the dog ran out. Imagine that she closed it.','Pia',['close','closes','closed','closed'],'the gate','the dog',['stays inside','stay inside','stayed inside']),
  c('Ana wrote the wrong time on her calendar and missed the meeting. Imagine that she entered the correct time.','Ana',['write','writes','wrote','written'],'the correct time','she',['attends the meeting','attend the meeting','attended the meeting']),
  c('The coach heard about the change too late to tell the players. Imagine that the coach heard it early.','the coach',['hear','hears','heard','heard'],'about the change early','the coach',['tells the players','tell the players','told the players']),
  c('The students did not turn on the recorder and lost the interview. Imagine they used it.','the students',['turn','turn','turned','turned'],'on the recorder','they',['record the interview','record the interview','recorded the interview']),
 ],
};

const rules = {
 zero:{page:5,evidence:'is used to make statements about the real world',title:'usual or general result',why:'Use the simple present in both clauses for a routine or general result.'},
 first:{page:4,evidence:'a possible situation in the future',title:'possible future',why:'Use simple present in the if-clause and will plus the base form for a possible future result.'},
 second:{page:5,evidence:'If + subject + V2 (past form)',title:'imagined present or future',why:'Use simple past in the if-clause and would plus the base form for an imagined present or future.'},
 third:{page:6,evidence:'If + Past Perfect',title:'imagined past',why:'Use had plus a past participle in the if-clause and would have plus a past participle for the imagined past result.'},
};

function diagram(page: number, kind: ConditionalType, item: Case): DigitalBlock {
 const first = {
  zero:'Repeated situation',first:'Possible plan',second:'Current situation',third:'What actually happened',
 }[kind];
 const second = {
  zero:'If this happens',first:'If this happens later',second:'Imagine this instead',third:'Imagine a different past',
 }[kind];
 return {
  type:'diagram',page,transcript:`${first}: ${item.situation} ${second}: ${item.subject} · ${item.verb} ${item.object} → ${item.resultSubject} · ${item.resultBase}.`,
  quizVisual:{kind:'panels',layout:'comparison',panels:[
   {label:first,text:item.situation},
   {label:second,text:`${item.subject} · ${item.verb} ${item.object} → ${item.resultSubject} · ${item.resultBase}`},
  ],focus:[1]},
 };
}

const formsFor = (item:Case,type:ConditionalType) => {
 switch(type){
  case 'zero': return [item.present,item.resultPresent];
  case 'first': return [item.present,`will ${item.resultBase}`];
  case 'second': return [item.past,`would ${item.resultBase}`];
  case 'third': return [`had ${item.participle}`,`would have ${item.resultParticiple}`];
 }
};
const conditionalTypes = Object.keys(rules) as ConditionalType[];
const levels: DifficultyLevel[] = ['easy','moderate','hard'];
function questions(type:ConditionalType,item:Case,level:DifficultyLevel,index:number):TenseItem[] {
 const rule=rules[type];
 const [condition,result]=formsFor(item,type);
 const complete = (t:ConditionalType) => {
  const [a,b]=formsFor(item,t);
  return `If ${item.subject} ${a} ${item.object}, ${item.resultSubject} ${b}.`;
 };
 const correct=complete(type);
 const all=conditionalTypes.map(complete);
 const otherConditions = [...new Set(conditionalTypes.map(t=>formsFor(item,t)[0]).filter(v=>v!==condition))];
 const conditionChoices = [condition,...otherConditions,`will ${item.verb}`,`would ${item.verb}`].slice(0,4);
 const resultChoices = conditionalTypes.map(t=>formsFor(item,t)[1]);
 const useResult = level==='hard' || (level==='moderate' && index%2===1);
 const blank = `If ${item.subject} ${useResult?condition:'________'} ${item.object}, ${item.resultSubject} ${useResult?'________':result}.`;
 const clue = `${item.situation} ${blank}`;
 const gridAnswer = type==='third' ? item.participle : type==='second'?item.past:item.present;
 const gridFrame = type==='third' ? `If ${item.subject} had ________ ${item.object}, ${item.resultSubject} ${result}.` : `If ${item.subject} ________ ${item.object}, ${item.resultSubject} ${result}.`;
 const common = {difficulty:level,page:rule.page,evidence:rule.evidence,target:`conditional-case-${index+1}`,
  explanation:`${rule.why} The completed example is “${correct}”`};
 return [
  {...common,mode:'analogyMaster',
   prompt:level==='easy'?'Which sentence fits the setting?':level==='moderate'?'Which sentence keeps the given condition and expresses the intended result?':'Which rewrite preserves both the time and the meaning in this situation?',
   context:item.situation,choices:all,answer:correct},
  {...common,mode:'missingPiece',prompt:useResult?'Complete the result clause to match the setting.':'Supply the verb form for the condition.',
   context:clue, choices:useResult?resultChoices:conditionChoices,answer:useResult?result:condition},
  {...common,mode:'pictureHunt',
   prompt:level==='easy'?'Which caption fits the two panels?'
    :level==='moderate'?'Compare the setting with the condition and result. Which caption fits both?'
    :'Which caption keeps the intended time, condition, and result?',
   clueGraphic:diagram(rule.page,type,item),choices:all,answer:correct},
  {...common,mode:'crosswordGame',prompt:`Use the form of “${item.verb}” that fits the if-clause in this ${rule.title} example.`,
   context:gridFrame,answer:gridAnswer},
  {...common,mode:'typeHunter',prompt:useResult?'Type the complete verb expression that gives the result.':'Type the complete verb form for the condition.',
   context:`${clue} Use the base ${useResult?'phrase':'verb'} “${useResult?item.resultBase:item.verb}”.`,
   answer:useResult?result:condition},
 ];
}
const reviewEvidence: Record<ConditionalType,string> = {
 zero:'We use the zero conditional to talk about things about general truth, especially for laws and rules.',
 first:'We use the first conditional when we talk about the future situation that is possible to happen or can happen in reality.',
 second:'The second conditional is used to express the present or future situation that is impossible or unlikely to happen in reality.',
 third:'The third conditional is used to refer to a time that is in the pastor unreal past condition and express its probable past result.',
};

export const conditionalQuiz: Record<string,TenseItem[]> = {
 ...Object.fromEntries(conditionalTypes.map((type,i)=>[
  `g9-q1-w${i+2}`, levels.flatMap(level=>cases[type].flatMap((item,index)=>questions(type,item,level,index))),
 ])),
 'g9-q1-w6': levels.flatMap(level=>conditionalTypes.flatMap((type,i)=>
  cases[type].slice(0,i<2?3:2).flatMap((item,index)=>questions(type,item,level,index).map(question=>({
   ...question,page:4,evidence:reviewEvidence[type],target:`${type}-${question.target}`,
   clueGraphic:question.clueGraphic ? {...question.clueGraphic,page:4} : undefined,
  }))),
 )),
};
