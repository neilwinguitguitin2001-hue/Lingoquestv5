import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type ReadingCase = [title:string, extract:string, exactGoal:string, exactAnswer:string, distractors:string[], gist:string, connectors:string[], evidence:string];
const cases: ReadingCase[] = [
 ['Clinic hours','Walk-in hours: Monday morning. Thursday afternoon. For eye checks: Friday morning.','find the day for eye checks','Friday',['Monday','Thursday','Wednesday'],'When different clinic services are available',['How to check your eyesight','Why to exercise','What health forms cost'],'Look for the service label and read the day next to it.'],
 ['Practice rooms','9 a.m. Choir — Birch. 10 a.m. Drama — Cedar. 1 p.m. Strings — Maple.','find the room for Drama','Cedar',['Birch','Maple','Pine'],'Rooms and starting times for three rehearsals',['Rules for booking a room','Directions to the music shop','A list of musical instruments'],'Find the Drama entry and read its room name.'],
 ['Item prices','Folder — ₱15. Markers — ₱25. Notebook — ₱20. Divider — ₱10.','find the item priced at ₱20','Notebook',['Folder','Markers','Divider'],'Prices of school supplies',['How to make a notebook','Which shops are open','A list of school rules'],'Look for ₱20 and read its item name.'],
 ['Borrowing help','Choose an item. Bring it to the desk. Show a library card. Save the return slip.','find the document you must show','Library card',['Return slip','Receipt','Schedule'],'Steps for borrowing an item',['Rules for choosing a career','Why books have return dates','Which titles are on sale'],'Find “show” and read the noun phrase next to it.'],
 ['Route directory','East stop: Gate A. North stop: Gate B. River stop: Gate C.','find the gate at the River stop','Gate C',['Gate A','Gate B','Gate D'],'Which gates serve each stop',['Stories about river travel','Names of the drivers','Directions for repairing gates'],'Match River stop to its gate code.'],
 ['Plant care','Mint — partial shade. Basil — direct sun. Fern — indirect light.','find the plant listed under indirect light','Fern',['Mint','Basil','Rose'],'Light conditions for different plants',['How to cook with basil','Where the pots are stored','Which plants are in bloom'],'Locate “indirect light” and read its plant name.'],
 ['Class bulletin','Projects: Friday. Draft review: Tuesday. Feedback return: Wednesday.','find the day for draft review','Tuesday',['Friday','Wednesday','Monday'],'Dates for class project steps',['The list of final grades','How to use a reference book','Where the class is meeting'],'Scan for “Draft review” and read the paired weekday.'],
 ['Exhibit map','Ground floor: pottery. First floor: photos. Second floor: textiles.','find the exhibit on the first floor','Photos',['Pottery','Textiles','Drawings'],'Locations of three exhibits',['How photographs are printed','How many visitors came','Which exhibit is the oldest'],'Find “First floor” and take the corresponding exhibit.'],
 ['Club contacts','Chess — Beth. Music — Carlo. Tech — Dana. Sports — Enzo.','find the person who can answer a Tech question','Dana',['Beth','Carlo','Enzo'],'Contacts for different school clubs',['Rules for joining the Tech club','Results of sports matches','A list of classroom materials'],'Locate the Tech label and read the name next to it.'],
 ['Market signs','Bread: Stall D. Fish: Stall B. Fruit: Stall A. Rice: Stall C.','find the stall code for rice','Stall C',['Stall A','Stall B','Stall D'],'Where to find goods in the market',['How to prepare a rice dish','When the market closes','How many people work in the market'],'Search for rice and record its stall code.'],
 ['Travel bag','Front pocket: map. Inner sleeve: tablet. Side holder: bottle. Main section: jacket.','find what is stored in the inner sleeve','Tablet',['Map','Bottle','Jacket'],'Where items go inside a travel bag',['How to repair a tablet','What clothes cost','Why travel takes time'],'Look for “Inner sleeve” and read the item listed.'],
 ['Signup guide','Eligibility: Grade 7. Application: office form. Orientation: Wednesday. Fee: none.','find the day of orientation','Wednesday',['Monday','Tuesday','Friday'],'How to join and start the program',['The program’s complete attendance history','How to plan your own assembly','Names of the program volunteers'],'Find the orientation label and its weekday.'],
];

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
const scanning = 'When you look through a text very quickly to find specific details, it is called SCANNING.';
const skimming = 'take note of titles, subtitles, subheadings, and illustrations to get the general idea';

export const readingPurposeQuiz: TenseItem[] = levels.flatMap(difficulty=>cases.flatMap(([title,extract,target,answer,incorrect,gist,gistDistractors,rationale],index)=>{
 const scan = index%2===0;
 const goal = scan?target:'get a quick idea of the overall subject';
 const label = scan?'scanning':'skimming';
 const method = scan?'Search for the exact key word or label.':'Read the heading and scan the section headings for the general topic.';
 const proof = {page:scan?9:10,evidence:scan?scanning:skimming};
 const common = {difficulty,...proof,target:`reading-case-${index+1}`,explanation:scan?rationale:'Skimming uses headings and selected lines to understand the broad subject.'};
 const text = `${title}. ${extract}`;
 const purpose = `${text} Read to ${goal}.`;
 const chooseResult = scan
  ? {prompt:`Read to ${target}. Which detail answers your question?`,answer,choices:[answer,...incorrect],...{page:9,evidence:scanning,explanation:rationale}}
  : {prompt:'Skim the heading and entries. What is the overall topic?',answer:gist,choices:[gist,...gistDistractors],page:10,evidence:skimming,explanation:`The heading and entries are all about ${gist[0].toLowerCase()+gist.slice(1)}.`};
 const strategy = {prompt:`Which action helps you ${goal}?`,answer:method,choices:[
  method,scan?'Read the heading only to get a broad idea.':'Hunt for one isolated record or number.',
  'Read every character in reverse order.','Ignore the headings and read only a random line.',
 ]};
 const useDetail = difficulty !== 'easy' && scan;
 const wordContext = useDetail?`${text} Enter the exact listed answer to this goal: ${target}.`:
  `${purpose} Use the lesson term skimming or scanning.`;
 return [
  {...common,mode:'analogyMaster',context:difficulty==='easy'?purpose:text,...(difficulty==='easy'?strategy:chooseResult)},
  {...common,mode:'pictureHunt',context:text,clueGraphic:quizNoticeGraphic(chooseResult.page,title,extract),...chooseResult},
  {...common,mode:'missingPiece',prompt:`Complete the search plan for this goal: ${goal}.`,context:`${text} Reading method: ________.`,
   answer:label,choices:['skimming','scanning']},
  {...common,mode:'crosswordGame',prompt:useDetail?'Find the matching entry.':'Enter the reading method.',context:wordContext,answer:useDetail?answer:label},
  {...common,mode:'typeHunter',prompt:useDetail?'Type the matching entry.':'Type the reading method.',context:wordContext,answer:useDetail?answer:label},
 ];
}));
