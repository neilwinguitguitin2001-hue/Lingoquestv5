import type { TenseItem } from './pastTenseQuiz';
import type { DigitalBlock } from './digitalContent';
import type { DifficultyLevel } from '../../types/lingoquest';

// Each case supplies two people or groups, the affected object, and the
// appropriate agreement and verb forms for an original sentence.
type Case = [actor:string, recipient:string, past:string, participle:string, be:'was'|'were', otherActor:string, present:string];
const cases: Case[] = [
 ['the librarian','the books','sorted','sorted','were','the volunteer','sorts'],
 ['Lia','the sign','painted','painted','was','Mina','paints'],
 ['the baker','the rolls','baked','baked','were','the cook','bakes'],
 ['the coach','the schedule','wrote','written','was','the captain','writes'],
 ['Ben','the folders','brought','brought','were','Nico','brings'],
 ['the guide','the gate','opened','opened','was','the guard','opens'],
 ['Ana','the photographs','took','taken','were','Pia','takes'],
 ['the clerk','the envelope','sent','sent','was','the courier','sends'],
 ['the carpenter','the benches','built','built','were','the caretaker','builds'],
 ['Mia','the winning design','chose','chosen','was','Nia','chooses'],
];
const sentence = (s:string) => s[0].toUpperCase()+s.slice(1)+'.';
const evidence = 'In the passive voice, the subject is the receiver of the action.';
const levels: DifficultyLevel[] = ['easy','moderate','hard'];

function toQuestions(item: Case, difficulty: DifficultyLevel, index: number): TenseItem[] {
 const [actor, receiver, past, participle, be, other, present] = item;
 const active = sentence(`${actor} ${past} ${receiver}`);
 const passive = sentence(`${receiver} ${be} ${participle} by ${actor}`);
 const presentBe = be === 'was' ? 'is' : 'are';
 const wrongBe = be === 'was' ? 'were' : 'was';
 const focusOnReceiver = index%2===0;
 const roleAnswer = focusOnReceiver ? receiver : actor;
 const rolePrompt = focusOnReceiver ? 'Which words name the subject of this passive sentence?' : 'Which words name the person performing the action in this passive sentence?';
 const pastPassive = [passive, sentence(`${receiver} ${presentBe} ${participle} by ${actor}`),
  sentence(`${receiver} ${be} ${participle} by ${other}`), sentence(`${receiver} ${wrongBe} ${participle} by ${actor}`)];
 const why = `The passive sentence starts with ${receiver}, the receiver. “${be} ${participle}” preserves the past tense and agrees with that subject. The by-phrase names ${actor} as the doer.`;
 const data = {difficulty,page:9,evidence,target:'voice-'+index,explanation:why};
 const roles: DigitalBlock = {
  type:'diagram',page:9,width:350,height:100,
  transcript:`The doer is ${actor}. The action is ${past}. The receiver is ${receiver}.`,
  quizVisual:{kind:'panels',layout:'sequence',panels:[
   {label:'Doer',text:actor},{label:'Completed action',text:past},{label:'Receiver',text:receiver},
  ],focus:[2]},
 };
 return [
  {...data,mode:'analogyMaster',prompt:difficulty==='easy'?rolePrompt:difficulty==='hard'?'Which rewrite changes to passive voice and keeps both the past tense and the original doer?':'Which is the passive form of the sentence?',
   context:difficulty==='easy'?passive:active,answer:difficulty==='easy'?roleAnswer:passive,
   choices:difficulty==='easy'?[roleAnswer,focusOnReceiver?actor:receiver,other,participle]:pastPassive},
  {...data,mode:'missingPiece',prompt:'Supply the verb phrase for a past passive sentence.',context:`${active} → ${receiver} ________ by ${actor}.`,
   answer:`${be} ${participle}`,choices:[`${be} ${participle}`,`${wrongBe} ${participle}`,`${presentBe} ${participle}`,present]},
  {...data,mode:'pictureHunt',
   prompt:difficulty==='easy'?'Which sentence puts the receiver first and describes the completed action?'
    :difficulty==='moderate'?'Which passive caption fits the action shown?'
    :'Which caption changes the voice while keeping the same doer, receiver, and time?',
   clueGraphic:roles,answer:passive,
   choices:difficulty==='hard'?pastPassive:[passive,active,sentence(`${receiver} ${presentBe} ${participle} by ${actor}`),sentence(`${receiver} ${be} ${participle} by ${other}`)]},
  {...data,mode:'crosswordGame',prompt:`Use one word after “${be}” to turn the action “${past}” into a passive phrase.`,
   context:`${receiver} ${be} ________ by ${actor}.`,answer:participle},
  {...data,mode:'typeHunter',prompt:'Type the two-word past passive verb phrase.',context:`${active} → ${receiver} ________ by ${actor}.`,answer:`${be} ${participle}`},
 ];
}
export const voiceQuiz = levels.flatMap(level=>cases.flatMap((item,index)=>toQuestions(item,level,index)));
