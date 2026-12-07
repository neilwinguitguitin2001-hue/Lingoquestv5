import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import type { DigitalBlock } from './digitalContent';
import { quizNoticeGraphic } from './quizNoticeGraphic';
import { barChart, lineChart, campusMap, flowChart } from './quizChartGraphics';

const levels: DifficultyLevel[] = ['easy','moderate','hard'];

type AidCase = [aid:string, title:string, text:string, goal:string, exact:string, other:string[], why:string, graphic?:(page:number)=>DigitalBlock];
const aids: AidCase[] = [
 ['bar graph','Books borrowed','Grade A: 10. Grade B: 20. Grade C: 30.','compare the totals of three groups','Grade C',['Grade A','Grade B','Equal totals'],'The longest bar represents the largest value.',page=>barChart(page,[10,20,30],['A','B','C'],40)],
 ['line graph','Visitors by day','Mon: 10. Tue: 20. Wed: 30.','show how daily visits change over time','Wednesday',['Monday','Tuesday','Friday'],'A line graph makes the change across days visible.',page=>lineChart(page,[10,20,30],['Mon','Tue','Wed'],40,[0,10,20,30,40])],
 ['map','Campus locations','Northwest: library. Northeast: clinic. Southwest: gate. Southeast: office.','locate buildings by their positions','Clinic',['Library','Gate','Office'],'A map shows spatial positions. The clinic is at the upper right.',page=>campusMap(page)],
 ['flowchart','Form submission','Get a form → Fill in details → Submit it.','understand the order of a short process','Fill in details',['Get a form','Submit it','Collect a receipt'],'An arrow leads from one action to the next.',page=>flowChart(page,['Get a form','Fill in details','Submit it'])],
 ['table','Room list','Room Cedar: 8 seats. Room Pine: 12 seats. Room Maple: 20 seats.','look up exact values for named rooms','Pine',['Cedar','Maple','Birch'],'Rows link a room with its exact number of seats.'],
 ['bar graph','Posters printed','Art: 16. Drama: 24. Music: 8.','compare totals across three clubs','Drama',['Art','Music','Equal totals'],'The tallest bar shows which category has the largest total.',page=>barChart(page,[16,24,8],['Art','Drama','Music'],32)],
 ['line graph','Seedling height','Week 1: 2 cm. Week 2: 4 cm. Week 3: 6 cm.','see a measurement change through the weeks','Six centimeters',['Two centimeters','Four centimeters','Eight centimeters'],'The final point gives the last measured height.',page=>lineChart(page,[2,4,6],['W1','W2','W3'],8,[0,2,4,6,8])],
 ['map','Visitor’s route','Northwest: library. Northeast: clinic. Southwest: gate. Southeast: office.','show how four campus places are arranged in space','Gate',['Office','Library','Clinic'],'The location below the library on the left is the gate.',page=>campusMap(page)],
 ['flowchart','Book borrowing','Find a title → Show a card → Take the book.','follow the sequence needed to borrow a book','Show a card',['Find a title','Take the book','Return the book'],'The middle box connects finding the title with borrowing it.',page=>flowChart(page,['Find a title','Show a card','Take the book'])],
 ['table','Workshop list','Clay: 6 slots. Paper: 10 slots. Wood: 4 slots.','look up remaining spaces for each workshop','Paper',['Clay','Wood','Glass'],'Align the row for the activity with the number of openings.'],
 ['bar graph','Bottles refilled','West: 10. North: 25. East: 20.','compare the number of refills at three stations','North',['West','East','All tied'],'The bar for North rises above the bars for East and West.',page=>barChart(page,[10,25,20],['West','North','East'],30)],
 ['line graph','Attendance trend','Week 1: 12. Week 2: 9. Week 3: 15.','show how attendance changes from week to week','Week two',['Week one','Week three','All weeks tied'],'The minimum comes at the lowest point on the line.',page=>lineChart(page,[12,9,15],['W1','W2','W3'],18,[0,3,6,9,12,15,18])],
];
const visualPrompts = [
 'Which group borrowed the most books?', 'Which day had the most visits?', 'Which location is above the office?',
 'What happens between getting and submitting the form?', 'Which room seats exactly twelve people?', 'Which club printed the most posters?',
 'How high was the seedling in Week 3?', 'Which location is below the library?', 'What happens just before you take the book?',
 'Which workshop has ten spaces?', 'Which station had the most refills?', 'Which week had the lowest attendance?',
];

function textAid(level:DifficultyLevel,[aid,title,content,goal,exact,others,why,visual]:AidCase,index:number,linearLesson:boolean):TenseItem[] {
 const label = linearLesson?(index%2===0?'nonlinear':'linear'):aid;
 const common={difficulty:level,page:linearLesson?9:8,
  evidence:linearLesson?'Linear text refers to traditional text that needs to be read from beginning to end.':'Non-textual elements include illustrations, maps, tables, graphs and charts.',
  target:`text-aid-${index+1}`,explanation:why};
 const graphic = visual?.(common.page) ?? quizNoticeGraphic(common.page,title,content);
 const full = `${title}. ${content}`;
 const aids = ['bar graph','line graph','flowchart','table','map'];
 const aidOptions = [aid,...aids.filter(value=>value!==aid).slice(index%2,index%2+3)];
 const textTypeContext = index%2===0
  ? `${title}: A reader can jump straight to a row or plotted point without following the other entries in order.`
  : `${title}: A written article explains the result and then its cause. The reader follows the paragraphs from beginning to end.`;
 const typeChoices = ['linear','nonlinear'];
 const baseContext = linearLesson?textTypeContext:`${title}. The writer wants to ${goal}.`;
 const labels = linearLesson?typeChoices:aidOptions;
 const identify = {prompt:linearLesson?'Which kind of text fits this suggested reading path?':'Which textual aid fits this purpose?',
  context:baseContext,answer:label,choices:labels};
 const read = {prompt:visualPrompts[index],context:full,answer:exact,choices:[exact,...others]};
 const wordContext = `${baseContext} Enter one of these labels: ${labels.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',...(level==='easy'?identify:read),explanation:level==='easy'&&linearLesson?`The task uses a ${label} reading path.`:why},
  {...common,mode:'missingPiece',...identify,prompt:'Complete the editor’s description of the format.',
   context:`${baseContext} Format: ________.`,explanation:linearLesson?`The task uses a ${label} reading path.`:why},
  {...common,mode:'pictureHunt',...read,clueGraphic:graphic},
  {...common,mode:'crosswordGame',prompt:'Enter the label for the format.',context:wordContext,answer:label,
   explanation:linearLesson?`The task uses a ${label} reading path.`:why},
  {...common,mode:'typeHunter',prompt:'Type the label for the format.',context:wordContext,answer:label,
   explanation:linearLesson?`The task uses a ${label} reading path.`:why},
 ];
}

type ModeCase = [title:string,media:string,focused:string,mode:string,reason:string];
const media: ModeCase[] = [
 ['Warning poster','A poster places a crossed-out bicycle over a line of written text.','the crossed-out bicycle','visual','The icon communicates through shape and image.'],
 ['Quiet sign','A library sign shows a finger held near lips and the sentence “Please keep voices down.”','the written sentence','linguistic','The request is communicated through written words.'],
 ['Scene change','A film cuts to an empty hallway. Soft footsteps can be heard.','the sound of footsteps','aural','The audience receives this cue through sound.'],
 ['Start signal','A dance team hears music. The leader raises a hand to signal the first move.','the raised hand','gestural','The hand movement communicates the signal.'],
 ['Class poster','Three charts occupy one poster, separated by white space. The largest chart sits at the top.','the arrangement and spacing of the charts','spatial','The layout directs the order and importance in which viewers notice the parts.'],
 ['Video invitation','A narrator says where to meet while the audience sees a moving map.','the narrator’s word choice telling people where to meet','linguistic','The location information comes from the spoken words.'],
 ['Play recording','The audience sees a dark doorway and hears a low rumble.','the low rumble','aural','The rumble carries meaning through sound rather than a word or image.'],
 ['Stage rehearsal','An actor turns away, pulls their shoulders in, and keeps their head low during a silent exchange.','the actor’s posture and movements','gestural','The actor’s body communicates the response.'],
 ['Museum layout','Labels are grouped beside their objects so visitors can see which description belongs to each object.','where the labels are placed relative to the objects','spatial','Placement shows which items belong together.'],
 ['Bus display','A sign uses a red no-entry symbol next to an annotated station map.','the no-entry symbol itself','visual','Color and shape show the restriction visually.'],
 ['Audio story','A voice reads a story, and three bell sounds mark the divisions between scenes.','the repeated bell sounds','aural','The bells mark transitions through sound.'],
 ['Silent film','A character waves to signal that a friend should come closer. An intertitle stores the scene date.','the motion of the waving hand','gestural','The hand gesture carries the instruction without words.'],
];
function identifyMode(level:DifficultyLevel,[title,description,focus,mode,why]:ModeCase,index:number):TenseItem[] {
 const page = 7;
 const evidence = 'Modes include written language, spoken language, and patterns of meaning that are visual, audio, gestural, tactile and spatial.';
 const categories = ['visual','linguistic','aural','gestural','spatial'];
 const choices = [mode,...categories.filter(x=>x!==mode).slice(index%2,index%2+3)];
 const common={difficulty:level,page,evidence,target:`media-mode-${index+1}`,explanation:why};
 const context = `${title}. ${description} Focus on ${focus}.`;
 const signals = {
  visual:'Uses image, color, or shape.',linguistic:'Uses the meaning of written or spoken words.',aural:'Uses sound as the main cue.',
  gestural:'Uses expressive movement or posture.',spatial:'Uses where elements are positioned in relation to one another.',
 };
 const selection = level==='easy'?{prompt:'Which mode communicates the focus detail?',answer:mode,choices}
  :{prompt:'How does the selected element convey meaning in this multimodal text?',answer:signals[mode as keyof typeof signals],
    choices:choices.map(choice=>signals[choice as keyof typeof signals])};
 const words = `${context} Enter one mode: ${choices.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',context,...selection},
  {...common,mode:'missingPiece',prompt:'Use a lesson term to label the mode of the focus detail.',context:`${context} Mode: ________.`,answer:mode,choices},
  {...common,mode:'pictureHunt',context,...selection,clueGraphic:quizNoticeGraphic(page,title,description)},
  {...common,mode:'crosswordGame',prompt:'Enter the mode of the focus detail.',context:words,answer:mode},
  {...common,mode:'typeHunter',prompt:'Type the mode used to carry this part of the message.',context:words,answer:mode},
 ];
}

export const textFormatQuiz: Record<string,TenseItem[]> = {
 'g7-q2-m7':levels.flatMap(level=>aids.flatMap((item,index)=>textAid(level,item,index,true))),
 'g10-q1-m2':levels.flatMap(level=>aids.flatMap((item,index)=>textAid(level,item,index,false))),
 'g10-q2-m7':levels.flatMap(level=>media.flatMap((item,index)=>identifyMode(level,item,index))),
};
