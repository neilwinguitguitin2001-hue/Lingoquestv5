import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Scene = [title:string, extract:string, feature:string, concern:string, inference:string, next:string, detail:string];
const scenes: Scene[] = [
 ['The ramp','The main character sees that only the stairs are open on exhibition day. She asks to check the side ramp and helps move the door sign.','setting','access to shared spaces','Small changes can make a shared event easier for more people to enter.','Ask visitors and staff whether the new route is usable.','Only the stairs are open until she directs people to the side ramp.'],
 ['Two scripts','Sam wants his line to stay unchanged. Jo argues that the new version explains the ending better. They read both aloud before deciding.','conflict','listening to opposing views','A decision can improve when both sides try each other’s ideas.','Use the reading to agree on wording the audience understands.','The two actors disagree, then use a reading to compare both versions.'],
 ['The family notebook','A narrator recalls a grandparent keeping recipes in two languages. At school the narrator uses both names when sharing a family dish.','point of view','language and identity','The narrator can keep a family connection while sharing it with new classmates.','Invite people to explain what the names mean to them.','The narrator tells their own memory of the notebook and uses both names.'],
 ['A light on the quay','At the start of the play, a lamp glows whenever a boat is expected. On the last night, the character leaves it on even after being told the boat cannot return.','symbolism','grief and remembrance','The lamp comes to represent keeping someone’s memory alive.','Reflect on why the character keeps the light burning.','The lamp stays lit even after there is no boat to guide.'],
 ['Loan day','With one cart for three classrooms, Iya makes a schedule. Two neighbors volunteer to push it while she checks each list.','characterization','cooperation in sharing resources','A shared task can work when each person accepts a clear responsibility.','Ask each group to choose a task and confirm the handover time.','Iya plans the schedule and the neighbors volunteer different help.'],
 ['The open door','The dusty room is silent except for the hinge scraping. A student stops at the threshold as the light under the door disappears.','imagery','fear of an unfamiliar place','The room’s sensory details create an uneasy atmosphere.','Compare how a calm sound would change the atmosphere.','The dust, scraping hinge, and disappearing light support an uneasy reading.'],
 ['Practice first','Leo wants to play his solo immediately but knows he has not learned the ending. He decides to ask for one more practice round.','internal conflict','knowing one’s limits','Confidence can include admitting that preparation is still needed.','Ask the group to make space for one focused rehearsal.','Leo struggles with his own wish to perform and his awareness that he needs practice.'],
 ['The market bell','At the family stall the bell rings every time the awning needs to be folded. Years later, a child starts the same routine at a new stall.','repetition','shared family traditions','A repeated routine can carry a memory between generations.','Invite family members to describe how the routine began.','The bell and folding routine appear in both generations.'],
 ['The first entry','After a locked door delays the group, the caretaker returns, opens it, and invites the group to help prepare the room.','plot','responding to unexpected delays','People can change an obstacle into cooperation when they share responsibility.','Plan a process for contacting the caretaker when the room is locked.','The delay leads to a request for help and then a shared response.'],
 ['Last bench','Pia wants to join a group, but the club rule says only previous members can sit on its bench. She asks the club to discuss a fair invitation process.','external conflict','exclusion through rules','Belonging is affected by rules that decide who gets included.','Ask the club to use a clear, open invitation.','The obstacle comes from the club rule and Pia asks to discuss it.'],
 ['Pocket compass','The young traveler says the memory of her grandfather is “a compass in my pocket” during a difficult choice.','metaphor','guidance from family experience','The compass image presents a remembered lesson as a guide for decisions.','Explain what guidance the traveler recalls as she decides.','The remembered lesson is directly compared with a compass without like or as.'],
 ['Free afternoon','At the beginning the narrator treats free time as a chance to leave work behind. At the end they use it to help a friend finish the display.','theme','responsibility to other people','Freely choosing to help can make time more meaningful.','Consider what changed in the narrator’s view of the afternoon.','The change between the opening and ending connects free time with helping.'],
];

type Kind = 'strength'|'conflict'|'identity'|'cooperation'|'heritage'|'connection'|'devices'|'story'|'play'|'critique'|'formalist';
type Lesson = [kind:Kind,page:number,evidence:string];
const lessons:Record<string,Lesson> = {
 'g7-q3-m3':['strength',8,'their experiences, wisdom, and values'],
 'g7-q4-m5':['conflict',10,'a struggle between two opposing forces'],
 'g7-q4-m6':['identity',14,'Who are the'],
 'g7-q4-m7':['cooperation',9,'Theme is the main idea, lesson, or message in the short story.'],
 'g8-q3-m4':['heritage',12,'reflects the background of a certain culture.'],
 'g9-q2-m1':['connection',12,'Tone– the attitude of the writer about a subject.'],
 'g9-q2-m2':['devices',13,'a technique a writer uses to produce a special effect in his writing'],
 'g9-q4-m2':['connection',12,'A very important thing for families to teach their children is how to make good decisions.'],
 'g9-q4-m3':['story',10,'A metaphor is an implicit comparison of one thing to another'],
 'g9-q4-m11':['play',13,'Recognizing when his characters are speaking figuratively helps to understand what they are saying.'],
 'g10-q3-m3':['critique',9,'A critique is an in-depth evaluation of a story, novel, film, or other reading/viewing materials'],
 'g10-q3-m4':['formalist',11,'It emphasizes the value of the text as an entity in itself.'],
};

const questions:Record<Kind,string> = {
 strength:'Which inference about the scene’s strength or lesson is supported by the character’s response?',
 conflict:'Which next action would address the obstacle in the scene without using force?',
 identity:'Which interpretation connects the character’s experience with how the character understands themself or others?',
 cooperation:'Which next step puts shared responsibility into practice?',
 heritage:'Which interpretation connects the people’s choices and routines to values that could be shared in a community?',
 connection:'Which issue or concern beyond the story does this scene most clearly raise?',
 devices:'Which wording or structural detail should a reader analyze for its effect?',
 story:'Which detail best supports an interpretation of how the story is constructed?',
 play:'Which interpretation connects a scene detail to a larger idea the drama could develop?',
 critique:'Which claim about the passage could a critic defend by referring to a scene detail?',
 formalist:'Which detail provides evidence from inside the work for a formalist reading?',
};
const levels:DifficultyLevel[] = ['easy','moderate','hard'];

function questionsFor([kind,page,evidence]:Lesson,difficulty:DifficultyLevel,[title,extract,feature,concern,inference,next,detail]:Scene,index:number):TenseItem[] {
 const answerGroup = ['conflict','cooperation'].includes(kind)?'next':kind==='connection'?'concern':
  ['devices','story','formalist'].includes(kind)?'detail':'inference';
 const texts = {next,concern,detail,inference};
 const slots = {next:5,concern:3,detail:6,inference:4} as const;
 const answer = texts[answerGroup];
 const alternatives = scenes.filter(item=>item[0]!==title && item[2]!==feature).slice(index%5,index%5+3);
 const choices = [answer,...alternatives.map(item=>item[slots[answerGroup]])];
 const revision = difficulty==='hard'?'Choose the interpretation or response that can be supported with the words in the scene.':'';
 const context = `${title}. Original practice excerpt: ${extract}`;
 const labelChoices = [feature,...new Set(alternatives.map(item=>item[2]))].slice(0,4);
 const featurePrompt = 'Name the story feature brought to the fore by the quoted detail.';
 const focus = `${context} Focus: ${detail}`;
 const common = {difficulty,page,evidence,target:`literary-scene-${index+1}`,explanation:`${detail} ${inference}`};
 const selection = {prompt:questions[kind],context:`${context} ${revision}`.trim(),answer,choices};
 const featureTask = kind==='conflict'?'Identify the feature at the source of the tension.':featurePrompt;
 const wordContext = `${focus} Use one label: ${labelChoices.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',...selection},
  {...common,mode:'pictureHunt',...selection,clueGraphic:quizNoticeGraphic(page,title,extract)},
  {...common,mode:'missingPiece',prompt:featureTask,context:`${focus} The feature is ________.`,answer:feature,choices:labelChoices},
  {...common,mode:'crosswordGame',prompt:featureTask,context:wordContext,answer:feature},
  {...common,mode:'typeHunter',prompt:featureTask,context:wordContext,answer:feature},
 ];
}

export const literatureQuiz:Record<string,TenseItem[]> = Object.fromEntries(Object.entries(lessons).map(([id,lesson])=>[
 id,levels.flatMap(level=>scenes.flatMap((scene,index)=> {
  // Start the identity module with a character navigating two languages.
  const example = lesson[0] === 'identity' && index === 0 ? scenes[2]
   : lesson[0] === 'identity' && index === 2 ? scenes[0] : scene;
  return questionsFor(lesson,level,example,index);
 })),
]));
