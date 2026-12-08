import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';
import profiles from './curriculumApplicationCases.json';

type Profile = {
 page:number;
 evidence:string;
 task:string;
 labels:Record<string,string>;
 cases:string[][];
};

const levels:DifficultyLevel[] = ['easy','moderate','hard'];

function questions(profile:Profile, difficulty:DifficultyLevel):TenseItem[] {
 const entries = Object.entries(profile.labels);
 return profile.cases.flatMap(([title,scenario,key,choice,why],index)=>{
  if (!title || !scenario || !choice || !why || !Object.hasOwn(profile.labels,key)) {
   throw new Error(`Invalid application case: ${title}`);
  }
  const {page,evidence,task} = profile;
  const available = entries.filter(([label])=>key!==label);
  const offset = index % Math.max(1,available.length-2);
  const distractors = available.slice(offset,offset+3);
  const labels = [key,...distractors.map(([label])=>label)];
  const definitions = [profile.labels[key],...distractors.map(([,meaning])=>meaning)].filter(Boolean);
  const otherActions = profile.cases.filter((row)=>row[2]!==key).slice(index%3,index%3+3).map(row=>row[3]);
  const context = `${title}. ${scenario}`;
  const common = {difficulty,page,evidence,target:`application-case-${index+1}`,explanation:why};
  const skill = difficulty==='easy'
   ? {prompt:task,context,answer:key,choices:labels}
   : difficulty==='moderate'
   ? {prompt:`${task} Read the descriptions and choose the best fit.`,context,answer:profile.labels[key],choices:definitions}
   : {prompt:'Which response applies the lesson skill to this situation?',context,answer:choice,choices:[choice,...otherActions]};
  const missingPiecePrompt = title === 'Sample error' && task.includes('highlighted weakness')
   ? 'Which argument criterion checks whether the writer collected enough responses from the group?'
   : task.replace('highlighted weakness', 'weakness described');
  const vocabulary = `${context} ${task} Enter a term from ${labels.join(' / ')}.`;
  return [
   {...common,mode:'analogyMaster',...skill},
   {...common,mode:'pictureHunt',...skill,
    clueGraphic:quizNoticeGraphic(page,title,scenario),
    choices:skill.choices.length===3?[...skill.choices,difficulty==='easy'?'unrelated detail':'Focus only on the appearance of the card.']:skill.choices},
   {...common,mode:'missingPiece',prompt:missingPiecePrompt,context:`${context} Answer: ________.`,choices:labels,answer:key},
   {...common,mode:'crosswordGame',prompt:task,context:vocabulary,answer:key},
   {...common,mode:'typeHunter',prompt:task,context:vocabulary,answer:key},
  ];
 });
}

export const curriculumApplicationQuiz:Record<string,TenseItem[]> = Object.fromEntries(
 Object.entries(profiles as Record<string,Profile>).map(([id,profile])=>[id,levels.flatMap(level=>questions(profile,level))]),
);
