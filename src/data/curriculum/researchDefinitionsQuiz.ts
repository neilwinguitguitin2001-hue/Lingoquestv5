import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

const levels: DifficultyLevel[] = ['easy','moderate','hard'];

type ResearchCase = [title:string, topic:string, group:string, sampled:string, changingMeasure:string, prediction:string];
const studies: ResearchCase[] = [
 ['Reading survey','weekly reading time','all students in the grade','twenty names drawn from the grade list','minutes of reading per week','Students who visit the library more often read for more minutes.'],
 ['Practice log','rehearsal attendance','all participants in the school play','two performers drawn from each scene group','rehearsals attended','A reminder before rehearsal increases attendance.'],
 ['Bus timing','travel time','all weekday trips on the route','five Monday trips and five Friday trips','minutes from Gate A to Gate C','Later trips take longer than morning trips.'],
 ['Garden trial','germination','all seeds in a package','a random handful of twenty seeds','number of seeds that sprout','Seeds with daily light sprout more often in this trial.'],
 ['Printing study','paper use by classes','all classrooms in one school','ten classrooms selected at random from the roster','sheets used per week','Classes using shared worksheets use fewer sheets.'],
 ['Noise log','reading-room noise','all recess periods in October','six recess periods chosen from the calendar','average sound level during recess','The reading room is quieter when the door is closed.'],
 ['Lost items','time before an item is collected','all items logged this term','every fifth entry in the lost-and-found log','days until collection','Items with a name label are collected sooner.'],
 ['Market guide','visitors’ use of a guide map','all visitors to the fair','every tenth visitor entering the gate','minutes to locate the information stall','A map with icons helps first-time visitors locate the stall faster.'],
 ['Water survey','refill station use','the four available refill stations','two stations selected by drawing slips','refills recorded per day','Stations near classrooms receive more refills.'],
 ['Study comparison','practice time and recognition of vocabulary','all learners in the review program','ten randomly selected learners from each group','correct vocabulary responses','Learners who review words in sentences recognize more words afterward.'],
 ['Queue trial','waiting time at a checkout','all patrons using a checkout desk','visits recorded during eight randomly selected hours','minutes until checkout','A second clerk reduces the time patrons wait.'],
 ['Bike count','bike rack occupancy','all school mornings this term','twelve mornings chosen in advance','number of parked bicycles','Fewer bicycles are parked on rainy mornings.'],
];

const proof = {
  population:[12,'The population is all 250 employees'],
  sample:[12,'each employee has an equal chance of being chosen'],
  variable:[12,'Variables are any quality of a person, group subject, event, condition or situation that varies or takes on different values.'],
  hypothesis:[12,'It provides a tentative explanation of a phenomenon under investigation.'],
  concept:[11,'Concept is a term that abstractly describes and names an object, a phenomenon, or an idea.'],
} as const;
type Label = keyof typeof proof;
const terms: Label[] = ['population','sample','variable','hypothesis','concept'];

function research(difficulty:DifficultyLevel, [title,topic,group,sampled,measure,prediction]:ResearchCase,index:number): TenseItem[] {
 const values:Record<Label,string> = {population:group,sample:sampled,variable:measure,hypothesis:prediction,concept:topic};
 const roles:Record<Label,string> = {population:'the whole group the study is about',sample:'the subset chosen to observe',variable:'a characteristic that can take different values',
  hypothesis:'a tentative, testable prediction',concept:'the broad idea named by the study'};
 const label = terms[(index+(difficulty==='hard'?2:difficulty==='moderate'?1:0))%terms.length];
 const [page,evidence] = proof[label];
 const clues = terms.filter(term=>term!==label);
 const choices = [label,...clues.slice(index%2,index%2+3)];
 const row = values[label];
 const outline = `${title}. Scope: ${group}. Selected: ${sampled}. Record: ${measure}. Prediction: ${prediction}`;
 const context = `${outline} Focus: “${row}”`;
 const common = {difficulty,page,evidence,target:`research-${index+1}`,explanation:`“${row}” is ${roles[label]} in this study.`};
 const assessment = difficulty==='easy'?{prompt:'What is the role of the focus phrase in the study?',context,answer:label,choices}
  :{prompt:`Which part of the plan serves as ${roles[label]}?`,context:outline,answer:row,choices:choices.map(value=>values[value])};
 const wordClue = `${context} Choose a research term from ${terms.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',...assessment},
  {...common,mode:'missingPiece',prompt:'Enter the research label for the focus phrase.',context:`${context} Research term: ________.`,answer:label,choices},
  {...common,mode:'pictureHunt',...assessment,clueGraphic:quizNoticeGraphic(page,title,`Scope: ${group}. Selected: ${sampled}. Record: ${measure}. Prediction: ${prediction}`)},
  {...common,mode:'crosswordGame',prompt:'Enter the research term for the focus phrase.',context:wordClue,answer:label},
  {...common,mode:'typeHunter',prompt:'Type the term identifying the focus phrase.',context:wordClue,answer:label},
 ];
}

type Gloss = [concept:string,technical:string,use:string,example:string,contrast:string,process:string];
const glosses: Gloss[] = [
 ['compost','Decomposed organic material used to improve soil.','Gardeners mix it into beds to help loosen the soil.','A gardener adds the dark material formed from rotted leaves and fruit peels to a tomato bed.','Unlike fresh scraps, finished compost has already broken down.','Collect leaves and peels, let them break down, then mix the finished material into soil.'],
 ['barcode','A series of printed marks that encode information for a scanner.','A librarian scans it to identify which copy leaves the library.','A strip printed inside a library book can encode that particular copy’s number.','Unlike a handwritten title, it lets a scanner read a specific code.','The scanner reads the marks and uses their pattern to look up an item.'],
 ['legend','A key that explains the symbols on a map or diagram.','A visitor uses it to discover which shape marks an exit.','A box below a museum map shows that a blue star means the ticket desk.','Unlike the scale, the legend explains symbols instead of distance.','Find a symbol on the map, match it to the same symbol in the key, and read its label.'],
 ['timetable','A list of scheduled times for a set of recurring events or services.','A commuter uses it to decide when to reach the stop.','A table at Gate B lists the departure times for three buses.','Unlike a map, it shows when a service runs rather than where the route goes.','Find a destination, read its row, then choose the departure time that suits your trip.'],
 ['thermometer','An instrument that measures temperature.','A cook checks whether food has reached the desired temperature.','A digital probe displays the temperature of a sample of water.','Unlike a timer, it measures temperature rather than elapsed time.','Place the sensor in the sample, wait for the reading to settle, then record the displayed value.'],
 ['invoice','A document itemizing goods or services and the amounts owed.','A buyer checks it to see the charge and when payment is due.','A printing shop sends a list of twenty posters and the total amount still owed.','An invoice lists payment due, while a receipt records payment made.','The seller lists the items and prices, calculates the total, and sends a payment request.'],
 ['caption','Text that identifies or explains an accompanying image or figure.','A newspaper reader uses it to learn who appears in a photo.','Text beneath a photo can give the place and date of the event pictured.','Unlike a page heading, it explains a particular image rather than introducing a whole section.','Identify the image’s subject, select the key facts, and place the brief explanation beside the image.'],
 ['rehearsal','A practice session in preparation for a performance.','Actors use it to test their entrances and learn their cues.','A choir sings the program in order before concert night.','A rehearsal lets performers repeat difficult parts, while an audience attends the performance itself.','Performers review cues, practice sections, and then run the whole piece.'],
 ['glossary','A list of specialized terms and their meanings in a particular text or subject.','A reader checks it to understand an unfamiliar term in the lesson.','A module ends with brief explanations of terms printed in bold.','Unlike an index, it gives meanings rather than just the pages where terms appear.','Select important terms, arrange them for lookup, and write a short definition for each one.'],
 ['stopwatch','An instrument used to measure the time elapsed between two events.','A coach uses it to time one lap of the track.','A runner’s coach starts a handheld timer at the whistle and stops it at the finish.','Unlike a clock showing time of day, it tracks the duration of an event.','Start it when the event begins, stop it at the end, then read the elapsed time.'],
 ['checklist','An ordered or grouped list used to verify that tasks or requirements have been covered.','A class leader uses it to make sure all equipment has been returned.','A club posts a table with boxes to mark each room-closing task.','A checklist records which tasks are done, while a general description only explains them.','List the tasks, confirm each one as it is completed, and review any unmarked items.'],
 ['microscope','An instrument that magnifies objects too small to see clearly with the unaided eye.','A learner uses it to observe the outline of plant cells.','A lab group uses a lens and light source to see details on a specimen slide.','Unlike a telescope for distant objects, it reveals small details of a nearby specimen.','Place the slide on the stage, adjust the light, and focus until the specimen is clear.'],
];

function definitions(difficulty:DifficultyLevel,[concept,technical,use,example,contrast,process]:Gloss,index:number,extended:boolean): TenseItem[] {
 const kinds = extended?['example','comparison','process']:['technical','operational'];
 const slot = (index+(difficulty==='easy'?0:difficulty==='moderate'?1:2))%kinds.length;
 const category = kinds[slot];
 const role = extended?['gives one instance','shows a similarity or difference','explains ordered steps'][slot]:
  ['gives a precise meaning in the field','shows how the term is used in a particular situation'][slot];
 const correct = (extended?[example,contrast,process]:[technical,use])[slot];
 const source = extended?{page:8,evidence:'Expanded definition is used to define technical terms with a very detailed explanation, sometimes, with the use of examples and visuals.'}:
  {page:10,evidence:'A technical definition is a definition in the technical sense, while an operational definition includes information from the real world.'};
 const optionValues = extended?[example,contrast,process,`${concept} is an important word.`]:
  [technical,use,`I think every ${concept} is wonderful.`,`Where can you find ${concept}?`];
 const definitionsContext = `${concept}. Proposed line: “${correct}”`;
 const common = {difficulty,...source,target:`definition-${index+1}`,explanation:`The line ${role}.`};
 const choices = `Choose a label from ${kinds.join(' / ')}.`;
 const pick = difficulty==='easy'
  ? {prompt:`Which line ${role}?`,context:`Term: ${concept}`,answer:correct,choices:optionValues}
  : {prompt:extended ? 'What is the purpose of this part of the expanded definition?' : 'Is this the technical meaning or an operational definition based on practical use?',context:definitionsContext,answer:category,choices:[...kinds,'opinion','question'].slice(0,4)};
 return [
  {...common,mode:'analogyMaster',...pick},
  {...common,mode:'missingPiece',prompt:'Complete the editor’s label for the proposed line.',context:`${definitionsContext} Label: ________.`,answer:category,choices:kinds},
  {...common,mode:'pictureHunt',...pick,clueGraphic:quizNoticeGraphic(source.page,'Definition draft',difficulty==='easy'?`Term: ${concept}`:definitionsContext)},
  {...common,mode:'crosswordGame',prompt:'Identify the kind of definition or expansion.',context:`${definitionsContext} ${choices}`,answer:category},
  {...common,mode:'typeHunter',prompt:'Type the label that fits the proposed line.',context:`${definitionsContext} ${choices}`,answer:category},
 ];
}

export const researchDefinitionsQuiz: Record<string,TenseItem[]> = {
 'g10-q4-m1':levels.flatMap(level=>studies.flatMap((item,index)=>research(level,item,index))),
 'g10-q4-m2':levels.flatMap(level=>glosses.flatMap((item,index)=>definitions(level,item,index,false))),
 'g10-q4-m3':levels.flatMap(level=>glosses.flatMap((item,index)=>definitions(level,item,index,true))),
};
