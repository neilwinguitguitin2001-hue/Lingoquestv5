import type { DifficultyLevel } from '../../types/lingoquest';
import type { DigitalBlock } from './digitalContent';
import type { QuizApplication } from './quizApplications';

export type TenseItem = Omit<QuizApplication, 'difficulty'> & { difficulty: DifficultyLevel; clueGraphic?: DigitalBlock };

type VerbCase = [base:string, past:string, participle:string, distractor:string, actor:string, object:string, later:string];
const cases: VerbCase[] = [
 ['write','wrote','written','writed','Lia','a note','the bell rang'],
 ['take','took','taken','taked','Ben','the last seat','the program began'],
 ['choose','chose','chosen','choosed','Nia','a sketch','the exhibit opened'],
 ['drive','drove','driven','drived','Rui','the van back','the repair shop closed'],
 ['eat','ate','eaten','eated','Ana','breakfast','the bus arrived'],
 ['bring','brought','brought','bringed','Leo','the equipment','the coach came in'],
 ['carry','carried','carried','carryed','Mia','the books inside','the rain began'],
 ['stop','stopped','stopped','stoped','Sam','the recording','the battery ran out'],
 ['bake','baked','baked','bakeed','Kai','the rolls','the guests arrived'],
 ['open','opened','opened','openned','Pia','the gate','the visitors reached it'],
];

function timeline(page: number, first: string, later: string): DigitalBlock {
 return {
  type:'diagram',page,transcript:`Yesterday at 8:00: ${first} At 8:15: ${later}.`,
  quizVisual:{kind:'panels',layout:'sequence',panels:[
   {label:'Yesterday · 8:00',text:first},
   {label:'Yesterday · 8:15',text:later},
  ],focus:[0]},
 };
}

function pastSimple(c: VerbCase, difficulty: DifficultyLevel): TenseItem[] {
 const [base,past,participle,wrong,actor,object,later] = c;
 const common = { difficulty, page:11, evidence:'The simple past is a verb tense that is used to talk about something that happened or existed before now.', target:'simple-past-'+base };
 const irregular = participle !== past;
 const distractor = irregular ? participle : base.endsWith('e') ? base.slice(0,-1)+'ing' : base === 'stop' ? 'stopping' : base+'ing';
 const options = [past,base,wrong,distractor];
 const completed = `Yesterday, ${actor} ${past} ${object}.`;
 const progress = `Yesterday, ${actor} ________ ${object}.`;
 const errorContext = `A note reads “Yesterday, ${actor} ${wrong} ${object}.” The action is finished.`;
 const shortClue = `Past-tense form of “${base}” in a completed action yesterday.`;
 const context = difficulty === 'hard' ? errorContext : progress;
 const why = `Use “${past}” to describe the completed past action. “${base}” is the base form, and “${wrong}” is not the correct past form.`;
 const prompt = difficulty === 'hard' ? 'Which revision uses the correct verb for the finished action?' : 'Which sentence places the action in the finished past?';
 return [
  {...common,mode:'analogyMaster',prompt,context: difficulty==='hard' ? errorContext : `Action: ${base} ${object}. Time: yesterday.`,
   answer:completed,choices:options.map(form=>`Yesterday, ${actor} ${form} ${object}.`),explanation:why},
  {...common,mode:'missingPiece',prompt:'Complete the sentence with the simple past form.',context:`${progress} (Verb: ${base})`,answer:past,choices:options,explanation:why},
  {...common,mode:'pictureHunt',
   prompt:difficulty==='easy' ? 'Which caption uses the past tense for the 8:00 event?'
    : difficulty==='moderate' ? 'Which caption reports the first event and keeps it in the past?'
    : 'Which caption accurately reports both events in order using past-tense verbs?',
   clueGraphic:timeline(11,`${actor} · ${base} ${object}`,later),
   answer:difficulty==='hard' ? `${actor} ${past} ${object} before ${later}.` : `${actor} ${past} ${object}.`,
   choices:difficulty==='hard'
    ? [`${actor} ${past} ${object} before ${later}.`,`${actor} ${past} ${object} after ${later}.`,
       `${actor} ${wrong} ${object} before ${later}.`,`${actor} ${base} ${object} after ${later}.`]
    : options.map(form=>`${actor} ${form} ${object}.`),explanation:why},
  {...common,mode:'crosswordGame',prompt: difficulty==='hard' ? `Correct the nonstandard form “${wrong}” in the diary note.` : shortClue,context:difficulty==='hard' ? progress : undefined,answer:past,explanation:why},
  {...common,mode:'typeHunter',prompt: difficulty==='hard' ? 'Replace the incorrect verb with one simple past word.' : 'Type the simple past form of the verb in parentheses.', context:difficulty==='hard'?context:`${progress} (${base})`,answer:past,explanation:why},
 ];
}

function pastPerfect(c: VerbCase, difficulty: DifficultyLevel): TenseItem[] {
 const [base,past,participle,wrong,actor,object,later] = c;
 const common = { difficulty, page:9, evidence:'The past perfect tense tells about a past action that was completed before another past action started.', target:'past-perfect-'+base };
 const key = `had ${participle}`;
 const choices = [key,`has ${participle}`,`will have ${participle}`,`had ${participle===past ? base : past}`];
 const why = `“${key}” uses had plus a past participle. It marks the action completed before the later event.`;
 const earlier = `${actor} ${past} ${object} at 8:00. At 8:15, ${later}.`;
 const sentence = `By the time ${later}, ${actor} ________ ${object}.`;
 const full = `By the time ${later}, ${actor} ${key} ${object}.`;
 const sentences = choices.map(form=>`By the time ${later}, ${actor} ${form} ${object}.`);
 if (difficulty === 'hard') {
  sentences[1] = `${actor} ${key} ${object} after ${later}.`;
 }
 return [
  {...common,mode:'analogyMaster',prompt:difficulty==='hard'?'Which rewrite preserves the event order and uses the past perfect for the earlier action?':'Which sentence uses the past perfect for the first event?',
   context:earlier,answer:full,choices:sentences,explanation:why},
  {...common,mode:'missingPiece',prompt:'Mark the first completed action with the past perfect.',context:`${earlier} ${sentence}`,answer:key,choices,explanation:why},
  {...common,mode:'pictureHunt',
   prompt:difficulty==='easy' ? 'Which caption uses the past perfect for the event at 8:00?'
    : difficulty==='moderate' ? 'Which caption shows that the first event was already finished?'
    : 'Which caption uses the past perfect and preserves the order of both events?',
   clueGraphic:timeline(9,`${actor} ${past} ${object}.`,later),
   answer:full,choices:sentences,explanation:why},
  {...common,mode:'crosswordGame',prompt:`Past participle to place after “had” for the action “${base} ${object}”.`,answer:participle,explanation:why},
  {...common,mode:'typeHunter',prompt:difficulty==='hard'?'Type the two-word verb phrase that makes the earlier action past perfect.':'Type “had” and the past participle for the earlier action.',
   context:`${earlier} ${sentence}`,answer:key,explanation:why},
 ];
}

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
export const pastTenseQuiz: Record<string,TenseItem[]> = {
 'g7-q1-m4': levels.flatMap(level=>cases.flatMap(c=>pastSimple(c,level))),
 'g7-q1-m5': levels.flatMap(level=>cases.flatMap(c=>pastPerfect(c,level))),
};
