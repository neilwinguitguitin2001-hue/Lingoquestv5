import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

const levels: DifficultyLevel[] = ['easy','moderate','hard'];

type Example = [sentence:string, focus:string, label:string, explanation:string, other:string, page:number];
const phrases: Example[] = [
 ['The blue canvas bag fell off the bench.','The blue canvas bag','noun phrase','The phrase names the thing that fell. Bag is the head noun.','fell off the bench',9],
 ['Three early buses left the station.','Three early buses','noun phrase','The phrase names what left. Buses is the head noun.','left the station',9],
 ['The speakers might be working again.','might be working','verb phrase','Might and be help the main verb working.','The speakers',9],
 ['The group has finished packing.','has finished','verb phrase','Has helps the main verb finished to show a completed action with present relevance.','The group',9],
 ['Collecting maps takes patience.','Collecting maps','gerund phrase','The -ing phrase names the activity that takes patience.','takes patience',9],
 ['Repairing bicycles takes practice.','Repairing bicycles','gerund phrase','The -ing phrase is the subject. It names the activity.','takes practice',9],
 ['Rico stopped to tie his shoe.','to tie his shoe','infinitive phrase','To plus the base verb tie introduces this phrase of purpose.','Rico stopped',10],
 ['Ana paused to read the sign.','to read the sign','infinitive phrase','To plus the base form read begins the phrase.','Ana paused',10],
 ['Mila, the team captain, led the warm-up.','the team captain','appositive phrase','The team captain renames Mila within the sentence.','led the warm-up',10],
 ['The pangolin, a scaly mammal, searches for insects.','a scaly mammal','appositive phrase','The phrase gives another name for the pangolin.','searches for insects',10],
 ['Smiling at the crowd, Bea waved from the stage.','Smiling at the crowd','participial phrase','Smiling begins a phrase describing Bea as she waved.','Bea waved',10],
 ['Wrapped in paper, the parcel lay on the desk.','Wrapped in paper','participial phrase','Wrapped begins a phrase describing the parcel.','lay on the desk',10],
];

const clauses: Example[] = [
 ['After Jo folded the poster, she placed it in the bag.','After Jo folded the poster','dependent','Jo is the subject and folded is the verb. After makes the group depend on the rest of the sentence.','she placed it in the bag',8],
 ['Ira checked the clock before the doors opened.','before the doors opened','dependent','The doors are the subject of opened. Before makes it dependent on the main clause.','Ira checked the clock',8],
 ['Because Lia brought a spare cable, the screen could be connected.','the screen could be connected','independent','This group has a subject and a complete predicate. It can stand as a full sentence.','Because Lia brought a spare cable',8],
 ['We ran a practice game after lunch.','after lunch','phrase','After lunch gives time information without a subject and predicate.','We ran a practice game',8],
 ['If the lights go out, stay beside your seat.','If the lights go out','dependent','The lights go out has both parts of a clause. If makes it a condition attached to an instruction.','stay beside your seat',8],
 ['The folder slipped from the top shelf.','from the top shelf','phrase','The group begins with a preposition and has no predicate.','The folder slipped',8],
 ['The kettle boiled while Dan set the table.','The kettle boiled','independent','The subject kettle and predicate boiled make a complete thought.','while Dan set the table',8],
 ['Unless Mia finds the key, we will use the side door.','Unless Mia finds the key','dependent','Unless leaves the clause incomplete as a standalone statement.','we will use the side door',8],
 ['The decision surprised Bea and her teammates.','Bea and her teammates','phrase','The group names two people or sets of people. It contains no predicate.','The decision surprised Bea and her teammates',8],
 ['Nico kept the map although he knew the way.','Nico kept the map','independent','Nico is the subject and kept the map is the predicate. The group stands on its own.','although he knew the way',8],
 ['At the desk beside the door, the receptionist kept a list.','At the desk beside the door','phrase','This prepositional phrase tells where. There is no subject doing an action within it.','the receptionist kept a list',8],
 ['We stayed indoors since the path was flooded.','since the path was flooded','dependent','The path was flooded has a subject and predicate, but since connects it to the main clause.','We stayed indoors',8],
];

const sentences: Example[] = [
 ['The bright desk lamp flickered twice.','lamp','simple subject','Lamp is the key noun. The bright desk describes it.','The bright desk lamp',9],
 ['The oldest tree in the yard lost a branch.','The oldest tree in the yard','complete subject','The noun tree and all its modifiers form the complete subject.','tree',9],
 ['Rico and Pia placed the markers on the table.','Rico and Pia','compound subject','Both Rico and Pia perform the same action.','placed the markers on the table',9],
 ['A cart filled with books rolled down the hall.','rolled','simple predicate','Rolled is the main verb. Down the hall gives more detail about the action.','rolled down the hall',10],
 ['The new student found the right classroom.','found the right classroom','complete predicate','The complete predicate includes found and the words that tell what was found.','found',10],
 ['Ana sorted the papers and packed the boxes.','sorted the papers and packed the boxes','compound predicate','The same subject Ana carries out two actions, sorted and packed.','Ana',10],
 ['A pale moon shone behind the clouds.','A pale moon shone behind the clouds.','simple sentence','The sentence has one independent clause. A pale moon is the subject, and shone behind the clouds is the predicate.','A pale moon',12],
 ['The bell rang, and the doors opened.','The bell rang, and the doors opened.','compound sentence','And joins two independent clauses without adding a dependent clause.','The bell rang',12],
 ['The coach and the referee inspected the field.','The coach and the referee','compound subject','Both nouns take the same predicate, inspected the field.','inspected the field',9],
 ['When the bus arrived, the students climbed aboard.','When the bus arrived, the students climbed aboard.','complex sentence','When the bus arrived is dependent. The students climbed aboard is independent.','When the bus arrived',12],
 ['The boat crossed the bay just before noon.','crossed the bay just before noon','complete predicate','The verb crossed and its object and time phrase make the complete predicate.','crossed',10],
 ['When Bea opened the folder, the room fell silent, and the teacher began.','When Bea opened the folder, the room fell silent, and the teacher began.','compound-complex sentence','The when-clause is dependent. The room fell silent and the teacher began are independent clauses.','When Bea opened the folder',13],
];

function items(examples:Example[], unit:'phrase'|'clause'|'sentence part'): TenseItem[] {
 const labels = [...new Set(examples.map(x=>x[2]))];
 return levels.flatMap(difficulty=>examples.flatMap(([sentence,focus,label,why,other,page],index)=>{
  const proof = unit==='phrase' ? 'Eight common types of phrases are'
   : unit==='clause'?'A clause contains both a subject and a predicate.'
   : page===9?'It contains the subject and any words related to it.'
   : page===10?'It includes not only the verb or verb phrase, but also all the words that give more information about it.'
   : page===12?'KINDS OF SENTENCES ACCORDING TO STRUCTURE'
   : 'It contains at least two independent clauses and at least one dependent clause.';
  const focusContext = `${sentence} Examine: “${focus}”`;
  const comparison = `${focusContext} Compare it with “${other}”.`;
  const clue = difficulty==='hard'?comparison:focusContext;
  const target = page >= 12 ? 'sentence' : unit;
  const comparableLabels = unit === 'sentence part'
   ? labels.filter(entry => entry.endsWith('sentence') === (target === 'sentence'))
   : labels;
  const options = [label,...comparableLabels.filter(entry=>entry!==label).slice(0,3)];
  const pictureOptions = options.length===3 ? [...options,'single word'] : options;
  const sourcePage = unit==='phrase'?9:page;
  const common = {difficulty,page:sourcePage,evidence:proof,target:`parts-${index+1}`,explanation:why};
  const wordClue = `${clue} Enter one of these labels: ${comparableLabels.join(' / ')}.`;
  const crossword = unit === 'phrase'
   ? {prompt: 'Name the phrase type in one word. Complete “_____ phrase”.', context: clue, answer: label.replace(/ phrase$/, '')}
   : {prompt: `Enter the label for the marked ${target}.`, context: wordClue, answer: label};
  return [
   {...common,mode:'analogyMaster',prompt:difficulty==='hard'?`Compare the parts. What is the label for the first ${target} examined?`:`How should the marked ${target} be labeled?`,
    context:clue,answer:label,choices:options},
   {...common,mode:'missingPiece',prompt:`Complete the editor’s label for the marked ${target}.`,context:`${clue} Label: ________.`,answer:label,choices:options},
   {...common,mode:'pictureHunt',prompt:'Which label belongs on the selection in this editor’s panel?',
    context:clue,clueGraphic:quizNoticeGraphic(page,'Sentence editor',clue),answer:label,choices:pictureOptions},
   {...common,mode:'crosswordGame',...crossword},
   {...common,mode:'typeHunter',prompt:`Type the label for the marked ${target}.`,context:wordClue,answer:label},
  ];
 }));
}

export const grammarPartsQuiz: Record<string,TenseItem[]> = {
 'g7-q1-m7':items(phrases,'phrase'),
 'g7-q1-m8':items(clauses,'clause'),
 'g7-q1-m9':items(sentences,'sentence part'),
};
