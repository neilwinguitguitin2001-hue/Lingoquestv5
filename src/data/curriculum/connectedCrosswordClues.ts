import type { DifficultyLevel, Module, QuizQuestion } from '../../types/lingoquest';
import data from './crosswordClues.json';

const modules = data.modules as unknown as Record<string,[page:number,evidence:string,group:number]>;

/** Supplemental clues used by the connected crossword. */
export function buildCrosswordClues(module: Module, difficulty: DifficultyLevel): QuizQuestion[] {
 const source = module.pdfLesson?.source;
 const profile = modules[module.id];
 if (!source || !profile) return [];
 const [page,evidence,group] = profile;
 return data.clues[group].map(([answer,definition,application],index) => {
  const id = `${module.id}-crossword-${difficulty}-${index+1}`;
  const prompt = difficulty === 'easy' ? definition : difficulty === 'moderate' ? `${application} Think of this meaning: ${definition}` : application;
  return {
   id,type:'crosswordGame',difficulty,prompt,answer,explanation:`${answer[0].toUpperCase()+answer.slice(1)} — ${definition}`,
   timeLimitSeconds:difficulty === 'hard' ? 90 : 60,learningTargetId:`${module.id}-crossword-${index+1}`,
   source:{fileId:source.fileId,pdfSha256:source.sha256,page,quote:evidence,answerQuote:answer,sourceId:id,kind:'pdf-example-application'},
  };
 });
}
