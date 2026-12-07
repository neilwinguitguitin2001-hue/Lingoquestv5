import type { QuizGameType } from '../../types/lingoquest';

export type QuizApplication = {
 mode: QuizGameType;
 difficulty: 'hard';
 prompt: string;
 context?: string;
 answer: string;
 choices?: string[];
 explanation: string;
 page: number;
 evidence: string;
 target: string;
};

type AnalogyApplication = {
 label: string; first: string; second: string; third: string; last: string;
 wrong: [string, string, string]; clue: string; transfer: string; direction: string;
 why: string; page: number; evidence: string;
};

// Original practice scenarios applying the five PDF relationship types.
const analogyApplications: AnalogyApplication[] = [
 {label:'Antonyms',first:'open',second:'closed',third:'full',last:'empty',wrong:['filled','packed','crowded'],
  clue:'Opposite of “full” in the sign about available lockers.',
  transfer:'One sign changes from OPEN to CLOSED and another goes from FULL to EMPTY.',
  direction:'Look for a change to the opposite state in each pair.',
  why:'Closed reverses the state open, and empty reverses the state full.',page:10,evidence:'And that type of analogy is called Antonyms.'},
 {label:'Synonyms',first:'start',second:'begin',third:'end',last:'finish',wrong:['restart','continue','pause'],
  clue:'Replace “end” in “We will end the rehearsal at noon” with another verb of similar meaning.',
  transfer:'A note says “Start the timer and end the rehearsal.” Another says “Begin the timer and finish the rehearsal.”',
  direction:'The replacement should keep the action’s meaning in both pairs.',
  why:'Start and begin name the same action here, as do end and finish.',page:10,evidence:'the pairs show a similar relationship or have the same meaning'},
 {label:'Cause and Effect',first:'heavy rain',second:'puddles',third:'a strong gust',last:'fallen leaves',wrong:['wind forecast','weather report','cloud picture'],
  clue:'Type the relationship from a gust to leaves falling after it blows through a tree.',
  transfer:'Heavy rain leaves puddles on the path. A gust shakes leaves off a tree.',
  direction:'Keep the event that produces the change first.',
  why:'The rain and gust are causes. Puddles and fallen leaves are possible effects.',page:10,evidence:'And that type is called Cause and Effect.'},
 {label:'Part to Whole',first:'key',second:'keyboard',third:'page',last:'book',wrong:['library','reader','shelf'],
  clue:'Name the whole object that includes pages, a spine, and a cover.',
  transfer:'A key belongs to a keyboard as an individual piece. A page belongs to a book in the same way.',
  direction:'Both pairs should go from a component to the object it makes up.',
  why:'A key is part of a keyboard, and a page is part of a book.',page:11,evidence:'And we call this type of analogy as Part to Whole.'},
 {label:'Location',first:'librarian',second:'library',third:'lifeguard',last:'pool',wrong:['whistle','swimmer','rescue ring'],
  clue:'Name the place where a lifeguard watches swimmers in this example.',
  transfer:'A librarian works in the library. At the swimming lesson, a lifeguard watches the pool.',
  direction:'The second word should name the place associated with the first.',
  why:'Library and pool name locations, while librarian and lifeguard name people associated with them.',page:11,evidence:'that is called Location as a type of analogy.'},
];

function analogyItems(): QuizApplication[] {
 const labels = analogyApplications.map(item => item.label);
 return analogyApplications.flatMap(item => {
  const {label,first,second,third,last,wrong,clue,transfer,direction,why,page,evidence} = item;
  const common = {difficulty:'hard',page,evidence,explanation:why,target:'analogy-' + label} as const;
  const relationChoices = [label, ...labels.filter(other => other !== label)].slice(0,4);
  const completion = `${first} : ${second} :: ${third} : ________`;
  return [
   {...common,mode:'analogyMaster',prompt:'Which relationship explains both parts of this new example?',context:transfer,answer:label,choices:relationChoices},
   {...common,mode:'missingPiece',prompt:direction,context:completion,answer:last,choices:[last,...wrong]},
   {...common,mode:'pictureHunt',prompt:'Choose the card that keeps the same relationship and direction.',context:`Use ${first} : ${second} as your model. The second pair must start with “${third}”.`,
    answer:`${third} : ${last}`,choices:[`${third} : ${last}`,`${last} : ${third}`,`${third} : ${wrong[0]}`,`${third} : ${wrong[1]}`]},
   {...common,mode:'crosswordGame',prompt:clue,answer:label === 'Cause and Effect' ? label : last},
   {...common,mode:'typeHunter',prompt:'Name the relationship after checking the order of both pairs.',context:`${first} → ${second}. ${third} → ${last}.`,answer:label},
  ] satisfies QuizApplication[];
 });
}

const notationEvidence = 'The single colon (:) represents the phrase';
const analogyChecks: QuizApplication[] = [
 {mode:'analogyMaster',difficulty:'hard',target:'analogy-reverse',page:11,evidence:'Part to Whole',
  prompt:'A learner writes “keyboard : key :: page : book.” What correction makes both pairs run from part to whole?',
  choices:['Reverse the first pair only.','Reverse the second pair only.','Reverse both pairs.','Keep both pairs as written.'],
  answer:'Reverse the first pair only.',explanation:'Keyboard to key goes from whole to part. Key to keyboard matches page to book.'},
 {mode:'missingPiece',difficulty:'hard',target:'analogy-pair-boundary',page:10,evidence:notationEvidence,
  prompt:'Restore the connector that separates the two pairs in the spoken analogy.',
  context:'A wing is to a bird ________ a tire is to a car.',choices:['as','and','because','from'],
  answer:'as',explanation:'The double colon is read as “as.” It connects the first relationship to the second.'},
 {mode:'pictureHunt',difficulty:'hard',target:'analogy-preserve-roles',page:11,evidence:'a greeting and a title page are parts of a letter and a book',
  prompt:'Which diagram description preserves the role of each word in “greeting : letter :: title page : book”?',
  choices:['Arrows go from each small part to its whole.','Arrows go from each whole to its small part.',
   'The two whole objects point to each other.','The two small parts point to each other.'],
  answer:'Arrows go from each small part to its whole.',explanation:'The greeting points to the letter, and the title page points to the book.'},
 {mode:'crosswordGame',difficulty:'hard',target:'analogy-effect-order',page:10,evidence:'the other words that are the effects',
  prompt:'In “cold : shiver :: heat : sweat,” shiver and sweat occupy this role. The words before them describe what produces them.',
  answer:'effect',explanation:'The second item in a cause-to-effect pair is the result, or effect.'},
 {mode:'typeHunter',difficulty:'hard',target:'analogy-read-notation',page:10,evidence:notationEvidence,
  prompt:'Read “page : book :: key : keyboard” aloud. Type only the two words that replace the first colon.',
  answer:'is to',explanation:'Read a single colon as “is to” and a double colon as “as.”'},
];

const pasts = [
 {actual:'Lia missed the bus and arrived late.',condition:'caught the bus',result:'arrived on time',who:'Lia',verb:'caught',base:'catch',past:'catches',wrong:'would catch'},
 {actual:'Nico forgot the file and could not present it.',condition:'brought the file',result:'presented it',who:'Nico',verb:'brought',base:'bring',past:'brings',wrong:'would bring'},
 {actual:'We left the map behind and took the wrong path.',condition:'taken the map',result:'stayed on the right path',who:'we',verb:'taken',base:'take',past:'take',wrong:'would take'},
 {actual:'Mina did not save the draft and lost her edits.',condition:'saved the draft',result:'kept her edits',who:'Mina',verb:'saved',base:'save',past:'saves',wrong:'would save'},
 {actual:'They skipped practice and missed the cue.',condition:'practised the scene',result:'remembered the cue',who:'they',verb:'practised',base:'practise',past:'practise',wrong:'would practise'},
];

function thirdConditionalItems(): QuizApplication[] {
 return pasts.flatMap(item => {
  const {actual, condition, result,who,verb,base,past,wrong} = item;
  const name = who[0].toUpperCase()+who.slice(1);
  const key = `If ${who} had ${condition}, ${who} might have ${result}.`;
  const common = {difficulty:'hard',page:6,evidence:'If + Past Perfect',target:'third-conditional-'+who,
   explanation:'The if-clause uses “had” plus a past participle. The result uses “might have” plus a past participle to show a possible alternative in the past.'} as const;
  return [
   {...common,mode:'analogyMaster',prompt:'Which sentence imagines a different outcome for an event that is already over?',context:actual,answer:key,
    choices:[key,`If ${who} ${past} the next time, the outcome may change.`,`${name} had already ${condition} before the event.`,`If ${who} ${wrong}, the outcome might change.`]},
   {...common,mode:'missingPiece',prompt:'Complete the imagined past condition. Use the past perfect rather than a present or future form.',
    context:`${actual} If ${who} ________ ${condition.slice(verb.length).trim()}, ${who} might have ${result}.`,answer:`had ${verb}`,choices:[`had ${verb}`,`will ${base}`,past,wrong]},
   {...common,mode:'typeHunter',prompt:'Type the two words that make the condition an unreal past condition.',
    context:`${actual} If ${who} ________ ${condition.slice(verb.length).trim()}, ${who} might have ${result}.`,answer:`had ${verb}`},
  ] satisfies QuizApplication[];
 });
}

export const quizApplications: Record<string, QuizApplication[]> = {
 'g7-q1-m1': [...analogyItems(), ...analogyChecks],
 'g9-q1-w5': thirdConditionalItems(),
};
