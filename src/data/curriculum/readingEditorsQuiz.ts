import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Pair = [title:string, first:string, second:string, synthesis:string, excess:string];
const pairs: Pair[] = [
 ['Late library hours','The library recorded 18 visits after four during the trial week.','A student survey said practice ends after four on two days.','The later hours may serve learners who finish practice after the usual closing time.','Every learner wants the library to stay open all evening.'],
 ['Display labels','Five visitors asked what an unmarked diagram showed.','The exhibit guide names the parts and explains each symbol.','Labels taken from the guide could answer some questions before visitors need to ask.','The guide proves visitors read no signs.'],
 ['Borrowed calculators','The sign-out sheet shows calculators are requested more often before assessments.','The club treasurer has funds to buy two replacements this term.','Demand around assessments could guide when the club adds the replacement calculators.','Two replacements will end all shortages.'],
 ['Workshop timing','Most early workshop seats filled within a day.','Feedback from some families says the later time is easier for transport.','Offering both times could serve people with different needs even though the early session filled faster.','The earlier session is better for everyone.'],
 ['School garden','The garden log shows the exposed beds dried more quickly.','The science guide says a layer of mulch can reduce evaporation.','The club could test whether mulch helps the exposed beds hold moisture longer.','Mulch prevents all garden beds from drying out.'],
 ['Poster pickup','Delivery workers report that the hallway is busiest at lunch.','The club can staff a poster desk for thirty minutes before class.','An earlier pickup slot could give students an option outside the busiest period.','The hallway will be empty every morning.'],
 ['Reading audio','Learners with copies followed the names more easily in the trial.','The editor says captions can be included with the audio file.','A captioned version may help learners match spoken names to their written forms.','Captions are enough to make every learner fluent.'],
 ['Lost property','The lost-and-found records show most unnamed bottles stay more than a week.','One teacher can print labels for new student equipment this term.','A labeling trial could test whether clearly named bottles return to owners sooner.','Every missing bottle belongs to the same class.'],
 ['Rainy pickup','The gate map shows a roof over the east waiting area.','Parents said the uncovered west line is hard to use during heavy rain.','A wet-weather plan could direct families to the east waiting area when space allows.','It never rains near the east gate.'],
 ['Project outline','A maintenance log lists two reasons the projector became unavailable.','The caretaker’s interview explains how staff responded to both faults.','An explanation can use the log for the faults and the interview for the response.','The caretaker caused both faults.'],
 ['Fair markers','The navigation test found that visitors missed a small arrow at the entrance.','The design note says the new map can use a larger arrow next to the directory.','The revised map could address the observed problem by making the entrance arrow more visible.','A bigger arrow makes all maps effortless to use.'],
 ['Book topics','A survey found strong interest in local history among three classes.','The librarian said most existing local-history titles are already on loan.','The survey and loan information together suggest a reason to add more local-history copies.','Every student prefers only local history.'],
];

type Lesson = [kind:'summarize'|'cite'|'synthesize'|'outline'|'academic',page:number,evidence:string];
const lessons: Record<string,Lesson> = {
 'g7-q2-m4':['summarize',9,'Summary is a shortened version of a text that highlights its key points.'],
 'g7-q3-m5':['cite',18,'CITE IT-give the source where you found your information.'],
 'g7-q4-m1':['academic',8,'evidence-based claims, precise word use, consistent logical organization, and formal tone and style'],
 'g8-q4-m2':['outline',11,'An outline is a tool used in improving and organizing written ideas about a topic into a logical order.'],
 'g8-q4-m3':['synthesize',12,'Synthesize by combining notes with what you already know about the topic.'],
};
const levels: DifficultyLevel[] = ['easy','moderate','hard'];

function items([kind,page,evidence]:Lesson, difficulty:DifficultyLevel, [title,first,second,synthesis,excess]:Pair,index:number):TenseItem[] {
 const text = `${title}. Note A: ${first} Note B: ${second}`;
 const paired = `${first} Also, ${second[0].toLowerCase()+second.slice(1)}`;
 const cited = `According to Note A, ${first[0].toLowerCase()+first.slice(1)}`;
 const shortOutline = `${title} → first source detail → second source detail`;
 const formats = {
  summarize:{prompt:'Which version contains the two key ideas without adding a new conclusion?',answer:paired,choices:[paired, first, synthesis, excess],
   explanation:'A summary keeps both central ideas from the supplied notes and leaves out a new inference or exaggeration.'},
  cite:{prompt:'Which sentence supports its statement by naming the note it uses?',answer:cited,choices:[cited,first,second,excess],
   explanation:'The sentence names Note A and accurately reports the detail it provides.'},
  synthesize:{prompt:'Which new conclusion makes a defensible connection between both notes?',answer:synthesis,choices:[synthesis,paired,first,excess],
   explanation:'The conclusion goes beyond repeating the notes by drawing a limited inference from both.'},
  academic:{prompt:'Which closing line makes a precise, cautious claim based on the notes?',answer:synthesis,choices:[synthesis,excess,'Everyone already knows the outcome!','This was the greatest project in the world.'],
   explanation:'The line ties its claim to specific observations and gives the conclusion a reasonable scope.'},
  outline:{prompt:'Which plan places the main topic before the relevant details from the two notes?',answer:shortOutline,choices:[shortOutline,`${first} → ${title}`,
     'Unrelated topic → unrelated detail → main idea','Point of view → unsupported claim → judgment'],
   explanation:'An outline puts the topic first and places the supporting points beneath it in a logical order.'},
 }[kind];
 const vocabulary = {
  summarize:['summary','paraphrase','opinion','detail'],
  cite:['citation','quotation','paraphrase','opinion'],
  synthesize:['synthesis','summary','quotation','outline'],
  academic:['evidence','precision','objectivity','coherence'],
  outline:['topic outline','sentence outline','subtopic','supporting detail'],
 }[kind];
 const termPrompts = {
  summarize:['Condense the main points of both notes.','Rewrite one complete idea in new words with its meaning intact.','State your personal view of the subject.','Keep one specific fact that develops the main point.'],
  cite:['Name the source of the information.','Copy the author’s exact words and mark their boundaries.','Express the same source idea in different words.','State a personal judgment.'],
  synthesize:['Combine the notes to draw a new inference.','Condense the main points from each note.','Copy a line word for word.','Arrange the main point and supporting points in levels.'],
  academic:['Support the claim with an actual record.','Use a specific figure or name instead of a vague word.','State an observation without using personal enthusiasm as proof.','Make sure the ideas connect logically.'],
  outline:['List major points as short phrases.','Write each major point as a complete sentence.','Place a smaller heading beneath a major topic.','Add a specific example or fact under that heading.'],
 }[kind];
 const slot = (index+(difficulty==='easy'?0:difficulty==='moderate'?1:2))%vocabulary.length;
 const term = vocabulary[slot];
 const editor = termPrompts[slot];
 const wordContext = `${text} Editor’s direction: ${editor} Enter one term: ${vocabulary.join(' / ')}.`;
 const common = {difficulty,page,evidence,target:`editor-case-${index+1}`,explanation:`The direction describes ${term}. ${editor}`};
 return [
  {...common,mode:'analogyMaster',context:text,...formats},
  {...common,mode:'pictureHunt',context:text,...formats,clueGraphic:quizNoticeGraphic(page,title,`Note A: ${first} Note B: ${second}`)},
  {...common,mode:'missingPiece',prompt:'Which term fits the editor’s instruction?',context:`${text} ${editor} Term: ________.`,answer:term,choices:vocabulary},
  {...common,mode:'crosswordGame',prompt:'Enter the term that fits the editor’s instruction.',context:wordContext,answer:term},
  {...common,mode:'typeHunter',prompt:'Type the term that fits the editor’s instruction.',context:wordContext,answer:term},
 ];
}

export const readingEditorsQuiz: Record<string,TenseItem[]> = Object.fromEntries(Object.entries(lessons).map(([id,lesson])=>[
 id,levels.flatMap(level=>pairs.flatMap((item,index)=>items(lesson,level,item,index))),
]));
