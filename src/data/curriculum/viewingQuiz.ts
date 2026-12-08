import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Program = [label:string,title:string,preview:string,goal:string,likelyMistake:string,reason:string,page:number,evidence:string];
const programs: Program[] = [
 ['animation','Moon at the Window','Drawn shadows and paper puppets appear to move as the moon crosses a room.','Let viewers see a drawn world come to life.','trailer','The movement is created frame by frame, with drawings and puppets rather than filmed live action.',15,'Inanimate objects (such as puppets) or drawings appear to move'],
 ['trailer','At the Last Stop','A 45-second preview pairs highlights of an unreleased story with its opening date.','Make audiences want to return for the full feature.','movie clip','The preview uses selected highlights to promote the upcoming film.',15,'a preview that gives highlights of the film that will be exhibited in the future'],
 ['educational program','How the Wheel Works','The host models a wheel and axle, gives a step-by-step demo, and reviews what learners should remember.','Teach how a wheel and axle change the work needed.','infomercial','The demonstration has a learning goal and guides viewers through a concept.',15,'pre-determined learning objectives'],
 ['variety show','Saturday on Stage','A host introduces a dance group, a singer, and a comedy act. The performers change after each act.','Entertain with separate performances of different kinds.','sitcom','The show presents separate acts instead of following one recurring cast through a story.',15,'successive separate performances'],
 ['news flash','Route Change Tonight','An anchor interrupts the schedule to report a newly announced station closure and gives the updated route.','Update viewers quickly about something happening now.','documentary','The piece gives an immediate current update.',15,'bring relevant information on the current situation and updates'],
 ['sitcom','Floor Five','The same apartment neighbors turn up every week and get into a new funny misunderstanding.','Entertain with comedy built around recurring characters.','variety show','A continuing cast faces comic situations in a series.',16,'continuing cast of characters in a succession of comedic circumstances'],
 ['soap opera','Letters at Home','A weekly drama follows a family as an old letter brings several tense relationships into conflict.','Keep viewers following an ongoing emotional story.','sitcom','The ongoing dramatic relationships drive the serialized story.',16,'characterized by tangled interpersonal situations and melodramatic or sentimental treatment'],
 ['documentary','Where the Water Goes','Filmed interviews with actual pump operators and real footage follow the town’s water for several months.','Explore real events in depth using people and places involved.','news flash','It is a sustained nonfiction account, with people filmed as themselves.',16,'program or motion picture that documents real life events'],
 ['infomercial','Bright Desk Lamp','A twenty-minute program demonstrates a product, gives a price, and repeatedly tells viewers where to order.','Build interest in a product and encourage viewers to buy it.','educational program','The format demonstrates the lamp to promote sales.',16,'building awareness of a product'],
 ['movie clip','The Lost Key','An editor presents one uninterrupted scene from a two-hour film to illustrate a character’s decision.','Show a particular scene from a finished film.','trailer','The excerpt presents one part of a film without serving as a promotional preview.',16,'an excerpt from a longer film'],
 ['documentary','Train Crew','An episode follows actual crew members for a month and includes dated archives and firsthand accounts.','Give a nonfiction account of how crews work on the route.','soap opera','The production documents real people and real workplace events.',16,'filming ‘real people’ as themselves in actual locations'],
 ['educational program','See the Pattern','The presenter has learners arrange three colored tiles, predict the next tile, and explain why.','Teach learners to predict what comes next in a repeating pattern.','variety show','The episode is organized to teach a specific skill.',15,'specific set of educational tasks'],
];
const levels: DifficultyLevel[] = ['easy','moderate','hard'];
const tags = [...new Set(programs.map(row=>row[0]))];

export const viewingQuiz: TenseItem[] = levels.flatMap(difficulty=>programs.flatMap(([label,title,preview,goal,wrong,reason,page,evidence],index)=>{
 const labelChoices = [label,wrong,...tags.filter(tag=>tag!==label && tag!==wrong).slice(0,2)];
 const alternatives = programs.filter(row=>row[0]!==label && row[0]!==wrong).slice(0,2).map(row=>row[3]);
 const otherGoal = programs.find(row=>row[0]===wrong)![3];
 const caseText = `${title}. ${preview}`;
 const comparison = `${caseText} A viewer labels this “${wrong}.” Look at what the producer actually included.`;
 const context = difficulty==='hard'?comparison:caseText;
 const genreDescription = title === 'See the Pattern'
  ? 'In the episode “See the Pattern,” the presenter lays out six tiles: red, blue, yellow, red, blue, yellow. Learners predict that red comes next and explain that the three-color sequence repeats.'
  : caseText;
 const genreContext = difficulty === 'hard'
  ? `${genreDescription} A viewer suggests “${wrong}.” Use what the program was made to do to decide.`
  : genreDescription;
 const common = {difficulty,page,evidence,target:`viewing-case-${index+1}`,explanation:reason};
 const wordClue = `${context} Use one of these labels: ${labelChoices.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',context,prompt:difficulty==='easy'?'Which viewing genre best fits the description?':'Which purpose explains the production choices?',
   answer:difficulty==='easy'?label:goal,choices:difficulty==='easy'?labelChoices:[goal,otherGoal,...alternatives]},
  {...common,mode:'pictureHunt',context,prompt:'Which purpose matches the production notes on this program card?',
   clueGraphic:quizNoticeGraphic(page,title,preview),answer:goal,choices:[goal,otherGoal,...alternatives]},
  {...common,mode:'missingPiece',context:`${genreContext} Viewing genre: ________.`,prompt:'Choose the viewing genre that best fits the program.',
   answer:label,choices:labelChoices},
  {...common,mode:'crosswordGame',context:wordClue,prompt:'Use the program’s features to find its genre.',answer:label},
  {...common,mode:'typeHunter',context:wordClue,prompt:'Type the genre that fits the production description.',answer:label},
 ];
}));
