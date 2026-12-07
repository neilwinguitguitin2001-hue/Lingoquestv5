import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type WordCase = [setting:string, word:string, line:string, meaning:string, wrong:string[], clue:string, type:string];
const cases: WordCase[] = [
 ['Borrowing notice','overdue','Books are overdue, or past their return date, if they are kept after Friday.','past the deadline',['needed by another reader','put on reserve','damaged'],'or past their return date','definition'],
 ['Sports report','brisk','The warm-up began at a brisk, quick pace before the players slowed down.','quick',['loud','uneven','gentle'],'quick pace','synonym'],
 ['Weather board','arid','Unlike the wet soil by the river, the arid field needed extra water.','dry',['crowded','steep','shaded'],'Unlike the wet soil','antonym'],
 ['Cooking note','fragrant','The fragrant bread smelled like fresh cinnamon as it came from the oven.','pleasant smelling',['freshly cut','overcooked','large'],'smelled like fresh cinnamon','comparison'],
 ['Tool shelf','utensils','Bring utensils such as a spoon, a whisk, or a pair of tongs to the workbench.','tools used to prepare food',['ingredients to measure','containers for leftovers','safety clothing'],'a spoon, a whisk, or a pair of tongs','example'],
 ['Clinic log','adjacent','The cabinet is adjacent to the desk. Their sides nearly touch.','next to',['below','behind a wall from','attached by a hook to'],'Their sides nearly touch.','explanation'],
 ['Rain report','inundated','Rain fell all night and inundated the yard. Water covered the steps and the path.','flooded',['blocked with soil','cooled','made slippery only'],'Water covered the steps and the path.','cause and effect'],
 ['Cleanup list','debris','Volunteers cleared debris: broken twigs, torn paper, and bits of plastic.','scattered waste',['clean tools','garden plants','repair supplies'],'broken twigs, torn paper, and bits of plastic','list'],
 ['Reader note','reluctant','Mina held the microphone but stepped back twice and said she would rather let someone else begin. She seemed reluctant.','unwilling',['excited','forgetful','curious'],'stepped back twice and let someone else begin','inference'],
 ['Study note','concise','Write a concise note, one that gives the point in very few words.','brief',['technical','polite','handwritten'],'one that gives the point in very few words','definition'],
 ['Workshop','sturdy','The first shelf wobbled, but the sturdy replacement held the books without bending.','strong',['narrow','slippery','temporary'],'The first shelf wobbled, but the replacement held.','antonym'],
 ['Garden article','dormant','The bulbs stay dormant in winter. They show no growth until the weather becomes warmer.','inactive',['missing','ready for harvest','damaged'],'They show no growth until the weather becomes warmer.','explanation'],
];

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
export const contextVocabularyQuiz: TenseItem[] = levels.flatMap(difficulty=>cases.flatMap(([setting,word,line,meaning,wrong,clue,type],index)=>{
 const page = ['explanation','cause and effect','list','inference'].includes(type)?12:11;
 const evidence = page===12?'to understand the meaning of the unknown word':'Context clues are words that appear in sentences to help understand the meanings of difficult words.';
 const focus = `${line} Focus word: ${word}.`;
 const explanations = [clue,...cases.filter(c=>c[3]!==meaning).slice(index%4,index%4+3).map(c=>c[5])];
 const typeOptions = [type,...new Set(cases.filter(c=>c[6]!==type).map(c=>c[6]))].slice(0,4);
 const normal = {prompt:`What does “${word}” mean here?`,answer:meaning,choices:[meaning,...wrong]};
 const selection = difficulty==='hard'?{prompt:`Which clue supports the intended meaning of “${word}”?`,answer:clue,choices:explanations}:normal;
 const wordContext = `${focus} Use one meaning: ${[meaning,...wrong].join(' / ')}.`;
 const crossContext = `${focus} Use one clue type: ${typeOptions.join(' / ')}.`;
 const common = {difficulty,page,evidence,target:`vocabulary-clue-${index+1}`,explanation:`“${word}” means “${meaning}” here. Look at the ${type} clue, “${clue}”.`};
 return [
  {...common,mode:'analogyMaster',context:focus,...selection},
  {...common,mode:'missingPiece',context:`${focus} In this sentence, ${word} means ________.`,...normal},
  {...common,mode:'pictureHunt',context:focus,...selection,clueGraphic:quizNoticeGraphic(page,setting,line)},
  {...common,mode:'typeHunter',prompt:'Type the meaning supported by the context.',context:wordContext,answer:meaning},
  {...common,mode:'crosswordGame',prompt:'Enter the kind of context clue the sentence uses.',context:crossContext,answer:type},
 ];
}));
