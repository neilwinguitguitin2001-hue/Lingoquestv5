import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type SentenceCase = {
 title: string;
 lead: string;
 frame: string;
 choices: [answer: string, ...wrong: string[]];
 rationale: string;
 page: number;
 evidence: string;
 focus: string;
};

const levels: DifficultyLevel[] = ['easy','moderate','hard'];

function sentenceItems(cases: SentenceCase[]): TenseItem[] {
 return levels.flatMap(difficulty => cases.flatMap((item,index) => {
  const {title,lead,frame,choices,rationale,page,evidence,focus} = item;
  const [answer, ...wrong] = choices;
  const completed = (value: string) => frame.replace('____', value);
  const prompt = difficulty==='easy'?'Complete the model sentence.':difficulty==='moderate'?'Which revision keeps the intended meaning and fits the pattern?':'Which revision meets the brief and keeps the intended meaning?';
  const context = difficulty==='easy'?lead:difficulty==='moderate'?`${lead} ${frame}`:`${lead} Draft: “${completed(wrong[0])}”`;
  const clue = `${lead} ${frame}`;
  const typedClue = `${clue} Use one of these forms: ${choices.join(' / ')}.`;
  const common = {difficulty,page,evidence,target:`sentence-${index+1}`,explanation:rationale};
  return [
   {...common,mode:'analogyMaster',prompt,context,answer:completed(answer),choices:choices.map(completed)},
   {...common,mode:'missingPiece',prompt:'Fill in the blank using the instruction or context.',context:clue,answer,choices},
   {...common,mode:'pictureHunt',prompt:'Use the editor’s card to choose the line that fits its instruction.',context:clue,
    clueGraphic:quizNoticeGraphic(page,title,clue),answer:completed(answer),choices:choices.map(completed)},
   {...common,mode:'typeHunter',prompt:`Type the missing ${focus}.`,context:typedClue,answer},
   {...common,mode:'crosswordGame',prompt:`Fill the crossword with the ${focus} needed in the sentence.`,context:typedClue,answer},
  ];
 }));
}

const parallelData = [
 ['Club poster','Keep the list in the -ing form.','The volunteers enjoy sorting books, stamping cards, and ____ posters.', ['printing','to print','print','printed']],
 ['Practice notes','Keep the three instructions in the same form.','Before practice, check the net, count the balls, and ____ the cones.', ['place','placing','to place','placed']],
 ['Audio checklist','Keep the listed tasks in the same form.','Her jobs included testing microphones, checking speakers, and ____ the script.', ['reading','read','reads','to read']],
 ['Class profile','Compare two activities using matching -ing forms.','Mina likes sketching better than ____.', ['painting','to paint','painted','paint']],
 ['Gallery planning','Keep both noun phrases parallel.','Bring both a name tag and a ____ for the photo display.', ['label','labeled','labeling','to label']],
 ['Garden plan','Use the same verb form after “to.”','They agreed to dig, water, and ____ the seedlings.', ['plant','planting','planted','plants']],
 ['Choir schedule','Match the -ing forms in the comparison.','Practicing is easier than ____ without preparation.', ['performing','perform','to perform','performed']],
 ['Workshop sign','Match the command forms in the list.','Pick up a form, write your name, and ____ it at the desk.', ['submit','submitting','submitted','submits']],
 ['School magazine','Keep the activities parallel after “either” and “or.”','Participants can either photograph the team or ____ the match.', ['describe','described','describing','describes']],
 ['Volunteer plan','Use the same form for the two alternatives.','Ana wants neither to fold the flyers nor to ____ them.', ['deliver','delivered','delivering','delivers']],
 ['Bus advice','Match the two -ing forms.','I prefer walking to ____ for a crowded bus.', ['waiting','wait','to wait','waited']],
 ['Lab rules','Use the same form for all three rules.','Wear glasses, keep the table dry, and ____ the test tubes.', ['rinse','rinsed','rinsing','rinses']],
] satisfies Array<[string,string,string,SentenceCase['choices']]>;
const parallel = parallelData.map(([title,lead,frame,choices]): SentenceCase => ({
 title,lead,frame,choices,page:10,evidence:'Parallel Structure means using the same construction for sentence elements that are the same in function.',
 focus:'verb or noun form',rationale:`“${choices[0]}” uses the form required by the other elements or by the matching part of the sentence.`,
}));

const backshiftCases = [
 ['Weather comment','During a past conversation, Lea said, “I am cold.” The room is warm now.','Lea said that she ____ cold.', ['was','am','were','has'], 'Change I to she and am to was when reporting Lea’s past state.'],
 ['Sign at the booth','On Monday, Rico said, “I lost my ticket yesterday.” Report this a week later.','Rico said that he had ____ his ticket the day before.', ['lost','lose','losing','loses'], 'Lost is the past participle after had. Yesterday becomes the day before.'],
 ['Draft update','Last Thursday, Ana said, “I have finished the draft.” Report this on Monday.','Ana said that she ____ finished the draft.', ['had','has','have','having'], 'The present perfect have finished usually backshifts to had finished in this later report.'],
 ['Music rehearsal','Yesterday, Mina said, “I practiced before lunch.” Follow the tense shift modeled in the lesson.','Mina said that she ____ practiced before lunch.', ['had','has','have','was'], 'The model shifts a simple past action to had plus a past participle.'],
 ['Event message','On Tuesday, Ben said, “I finished my poster.” Follow the lesson’s tense shift.','Ben said that he had finished ____ poster.', ['his','her','my','your'], 'Ben spoke about his own poster. My becomes his when the narrator reports what he said.'],
 ['After class','Last Friday, Nina said, “I am waiting for my ride.” She left that day.','Nina said that she ____ waiting for her ride.', ['was','am','were','has'], 'The -ing form stays waiting. The auxiliary am changes to was to anchor the action in the past.'],
 ['Lunch notice','Yesterday, Pia said, “My class needs more time.” The task has ended.','Pia said that her class ____ more time.', ['needed','need','needing','was'], 'The class’s need was at the earlier time. Needs backshifts to needed.'],
 ['Hall booking','On Monday, the students said, “We have reserved the hall.” A reporter tells the story the following week.','The students said that ____ had reserved the hall.', ['they','we','he','you'], 'A narrator outside the group changes we to they.'],
 ['Library report','Lia said, “I had read the book before the discussion began.” Keep the original event order.','Lia said that she had ____ the book before the discussion began.', ['read','reading','reads','to read'], 'Past perfect had read stays past perfect. I becomes she.'],
 ['Camera note','Yesterday, Ira said, “I checked the camera last week.” Report this today using the lesson’s time shift.','Ira said that she had checked the camera the ____ week.', ['previous','next','coming','following'], 'Last week refers to the week before the time of speaking. Previous preserves that relationship.'],
 ['Camp story','Vera said, “I had packed the tent before Ben arrived.” Keep its past perfect meaning.','Vera said that ____ had packed the tent before Ben arrived.', ['she','he','I','you'], 'I referred to Vera. The new reporter uses she and keeps had packed.'],
 ['Shop sign','In July, Jo said, “I work at the shop.” Jo no longer works there.','Jo said that he ____ at the shop.', ['worked','working','works','work'], 'The quoted present tense expresses a past situation in the later report.'],
] satisfies Array<[string,string,string,SentenceCase['choices'],string]>;
const speech = backshiftCases.map(([title,lead,frame,choices,rationale]): SentenceCase => ({
 title,lead,frame,choices,rationale,page:10,evidence:'In reported speech, the pronoun often changes.',focus:'word for the reported version',
}));

const questionCases = [
 ['Train schedule','Find the time of departure.','____ does the last train leave?', ['When','Where','Why','Who'], 'When asks for a time.'],
 ['Lost notebook','Identify the owner of the notebook.','____ notebook is this?', ['Whose','Who','When','Why'], 'Whose asks about ownership.'],
 ['Practice plan','Ask about the place for choir practice.','____ should we meet for choir practice?', ['Where','When','Who','What'], 'Where asks for a place.'],
 ['Camp supplies','Ask about the way to attach the tent cover.','____ should I attach the tent cover?', ['How','When','Why','Who'], 'How asks about the method.'],
 ['Team huddle','Find out which person performed the action of opening the gate.','____ opened the gate?', ['Who','Whose','Why','When'], 'Who is the subject and replaces the person who opened the gate.'],
 ['Lost glasses','Ask where the speaker’s glasses were placed.','____ did you put my glasses?', ['Where','When','Who','Which'], 'Where asks for the place. Did appears before the subject you.'],
 ['Gate signs','Choose from two entrances, the East Gate and the North Gate.','____ gate is open?', ['Which','Where','How','Whose'], 'Which asks for a choice from a known set.'],
 ['Club meeting','Find the reason for a postponement.','____ did the club postpone its meeting?', ['Why','How','Who','Whose'], 'Why asks for the reason or motivation.'],
 ['Morning noise','Ask what thing fell, rather than where the sound was heard.','____ fell from the shelf?', ['What','Where','How','Why'], 'What is the subject of fell, so no do or did is needed.'],
 ['Meeting follow-up','Ask who received the call after yesterday’s practice.','Who ____ the captain call after practice?', ['did','does','was','will'], 'The captain is the subject, so the past question uses did and the base verb call.'],
 ['Broken light','Ask about the subject of the action using a negative question.','Who ____ switch off the light yesterday?', ['did not','do not','has not','was not'], 'The negative past question uses did not plus the base form switch.'],
 ['Delivery slip','Ask how someone arranged the words on a label.','How ____ you arrange the words on this label yesterday?', ['did','do','does','have'], 'Did goes before the subject you, and arrange stays in the base form.'],
] satisfies Array<[string,string,string,SentenceCase['choices'],string]>;
const wh = questionCases.map(([title,lead,frame,choices,rationale],index): SentenceCase => ({
 title,lead,frame,choices,rationale,page:index===10?10:9,
 evidence:index===10?'we use the auxiliary verb do when there is no other auxiliary or modal verb':'We use them to ask for information.',
 focus:index>=9?'helping verb expression':'question word',
}));

const transitionCases = [
 ['Stall plan','Link the claims as a contrast.','The stall drew a crowd. ____, few people bought a ticket.', ['However','Therefore','Similarly','For example'], 'However signals a contrast between the crowd size and the sales.'],
 ['Safety notice','Show that the second event was a result of the first.','The floor became slippery. ____, the caretaker closed the room.', ['Therefore','However','Meanwhile','Similarly'], 'Therefore marks the closure as a result of the slippery floor.'],
 ['Planting diagram','Link the first action with the action that comes immediately after.','First, loosen the soil. ____, place the seed in a shallow hole.', ['Next','Previously','Nevertheless','Consequently'], 'Next marks the following step in the instructions.'],
 ['Reading display','Show that two groups did the same thing.','Group A put its title above the photograph. ____, Group B placed its title above the photograph.', ['Similarly','However','Otherwise','Therefore'], 'Similarly connects matching choices in the two displays.'],
 ['Library report','Provide an instance of a resource the library added.','The library added useful science resources. ____, it bought a field guide to local trees.', ['For example','In conclusion','Nevertheless','Meanwhile'], 'For example introduces a specific case of the more general statement.'],
 ['Practice notes','Add another point supporting the case for more rehearsal.','Extra rehearsal would make the transitions smoother. ____, it would give the actors time to practice their lines.', ['Moreover','Instead','On the contrary','Therefore'], 'Moreover adds support to the previous point.'],
 ['Quiz directions','Restate the first instruction in plain words.','Mark the option that does not fit. ____, choose the odd one out.', ['In other words','Consequently','Despite this','At first'], 'In other words restates the same instruction.'],
 ['Closing speech','Signal a summary after three main arguments.','____, the plan saves time, reduces printing, and costs less.', ['To summarize','On the contrary','For instance','Meanwhile'], 'To summarize presents the main points together after the explanation.'],
 ['Bus notice','Name the cause by using a signal that fits before a complete clause.','The game started late ____ the bus was delayed.', ['because','therefore','however','as a result'], 'Because introduces the clause giving the cause.'],
 ['Workshop timing','Show that two parts of the workshop happened at the same time.','One team set up the chairs. ____, the other team tested the microphones.', ['Meanwhile','Earlier','Finally','As a result'], 'Meanwhile signals overlapping actions.'],
 ['Student council','State a consequence in a new sentence.','The group received enough book donations. ____, it could open a second shelf.', ['As a result','In other words','On the other hand','In the same way'], 'As a result connects the donations to what they made possible.'],
 ['Poster design','Give a specific example of a readable layout choice.','Several design choices help readers find key details. ____, adding headings makes each section easier to find.', ['For example','Despite this','Earlier','Therefore'], 'For example introduces headings as one case of a helpful design choice.'],
] satisfies Array<[string,string,string,SentenceCase['choices'],string]>;

const transition = transitionCases.map(([title,lead,frame,choices,rationale]): SentenceCase => ({
 title,lead,frame,choices,rationale,page:10,evidence:'Transition signals are words and phrases that connect ideas of sentences and paragraphs for coherence.',
 focus:'transition signal',
}));

const conjunctionCases = [
 ['Stall plan','Join two contrasting statements in one sentence.','The stall drew a crowd, ____ few people bought a ticket.', ['but','so','and','or'], 'But coordinates two independent clauses and signals contrast.'],
 ['Safety notice','Join the closure to its cause.','The floor became slippery, ____ the caretaker closed the room.', ['so','but','or','yet'], 'So coordinates the clauses and marks closing the room as a result.'],
 ['Plan objection','Acknowledge a drawback before giving the benefit.','____ the plan takes longer, it gives every group a turn.', ['Although','Because','Whenever','Unless'], 'Although introduces a dependent clause giving a concession, a point granted even though it weighs against the plan.'],
 ['Library proposal','Give readers a choice between two alternatives.','The club can reserve ____ the reading room or the art room.', ['either','neither','both','whether'], 'Either pairs with or to present two alternatives.'],
 ['Practice notes','State the condition under which the group will cancel.','The group will cancel ____ the hall is unavailable.', ['if','so that','although','after'], 'If introduces a condition. The cancellation depends on whether the hall is available.'],
 ['Accessibility plan','Add two benefits and link them as a pair.','The ramp helps ____ wheelchair users and families with strollers.', ['both','either','neither','whether'], 'Both pairs with and to include the two groups.'],
 ['Workshop notes','State the only condition that would prevent the event.','We will run the workshop ____ the venue closes.', ['unless','because','when','so that'], 'Unless introduces the exception. The workshop goes ahead if the venue stays open.'],
 ['Bus notice','Introduce the reason the game started late.','The game started late ____ the bus was delayed.', ['because','until','although','unless'], 'Because introduces the dependent clause giving the reason.'],
 ] satisfies Array<[string,string,string,SentenceCase['choices'],string]>;

const arguing = [
 ...conjunctionCases.map(([title,lead,frame,choices,rationale]): SentenceCase => ({
  title,lead,frame,choices,rationale,page:7,evidence:'There are three different kinds of conjunctions',
  focus:'conjunction',
 })),
 ...[transitionCases[0], transitionCases[10]].map(([title,lead,frame,choices,rationale]): SentenceCase => ({
  title,lead,frame,choices,rationale,page:9,evidence:'They signal to the reader the relationship between ideas in a paragraph or even between paragraphs.',
  focus:'transition',
 })),
];

export const sentencePracticeQuiz: Record<string,TenseItem[]> = {
 'g8-q3-m6':sentenceItems(parallel),
 'g7-q3-m7':sentenceItems(wh),
 'g7-q1-m6':sentenceItems(speech),
 'g8-q1-m4':sentenceItems(transition),
 'g10-q2-m2':sentenceItems(arguing),
};
