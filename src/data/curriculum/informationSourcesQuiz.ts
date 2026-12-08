import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

const levels: DifficultyLevel[] = ['easy','moderate','hard'];

type SearchCase = [title:string, need:string, query:string, otherQueries:string[], direct:string, otherPages:string[]];
const searches: SearchCase[] = [
 ['Library hours','Find Saturday closing time for the fictional Mabini branch library.','Mabini branch library Saturday closing hours',['library','Mabini biography','Saturday meaning'],'Library office: Mabini branch hours, updated this week',['Library staff photos','Report about a different branch','Undated community comment']],
 ['School map','Find the entrance for visitors to Sampaguita School.','Sampaguita School visitor entrance map',['school photos','Sampaguita flowers','entrance meaning'],'Sampaguita School: current visitor map',['Student club poster','Map of a different school','Old school uniforms page']],
 ['Basketball schedule','Find Friday match times for the Alder School basketball club.','Alder School basketball Friday match schedule',['basketball rules','Friday weather','Alder tree'],'Athletic office: this Friday’s fixture list',['Old yearbook','Opponent roster only','Basketball history article']],
 ['Craft fair','Find the vendor application deadline for the March Pine Craft Fair.','Pine Craft Fair March vendor application deadline',['craft materials','pine tree care','fair food recipes'],'Fair organizer: March vendor application page',['Photos of last year’s fair','Article about pine furniture','Calendar for a different event']],
 ['Bus question','Find the weekend timetable for Route 19 to South Gate.','Route 19 South Gate weekend timetable',['bus','South Gate places to eat','Route 19 driver stories'],'Transit operator: current Route 19 timetable',['City’s old bus map','Article on bus seats','Timetable for Route 91']],
 ['School contest','Find the maximum poster size for the Riverside school contest.','Riverside school poster contest size rules',['poster inspiration','big poster sizes','Riverside weather'],'Contest committee: current poster rules',['Gallery of previous winners','General stationery price list','A classmate’s guess']],
 ['Swimming pool','Check the closing day for Cedar Community Pool maintenance.','Cedar Community Pool maintenance closure date',['pool safety tips','Cedar school schedule','pool photos'],'Pool operator: maintenance notice for this month',['Swim class advertisement','Undated discussion post','Maintenance schedule for a different pool']],
 ['Book request','Find the library’s instructions for requesting a sold-out copy of an assigned title.','library request unavailable book hold instructions',['best books','book shops','used paperbacks'],'Library help page: how to place a hold',['Book review','Author interview','List of sold-out tickets']],
 ['Train ticket','Find whether Metro Pine trains require printed tickets.','Metro Pine train printed ticket boarding rules',['rail history','how printers work','Metro Pine photos'],'Train operator: current boarding policy',['Travel blog from ten years ago','Restaurant menu near the station','Schedule without ticket rules']],
 ['Reuse program','Find the drop-off instructions for clean cardboard at Birch Center.','Birch Center cardboard recycling drop off rules',['cardboard crafts','Birch wood','trash statistics'],'Birch Center: this month’s accepted items and drop-off hours',['Toy craft video','Opinion post about rubbish fees','Brochure for a different recycling center']],
 ['Field guide','Find identification steps for tree leaves by leaf shape.','field guide identify trees leaf shape',['tree','leaves are pretty','forest vacation'],'Botanical garden: illustrated tree identification guide',['Poster advertising a holiday','Tree house rental ad','Page about tree names without identification tips']],
 ['School handbook','Find when visitors must sign in at Maple School.','Maple School handbook visitor sign in hours',['Maple recipes','best schools','handbook templates'],'Maple School: current visitor section in handbook',['Outdated staff timetable','Student sports notice','News about other school policies']],
];

function search(level:DifficultyLevel,[title,need,query,otherQueries,direct,otherPages]:SearchCase,index:number): TenseItem[] {
 const proof = {page:19,evidence:'Combine keywords to focus your search.'};
 const common = {difficulty:level,...proof,target:`search-${index+1}`,
  explanation:`Focus the search on the place or topic, then the exact detail. “${query}” does both.`};
 const choices = [query,...otherQueries];
 const select = level==='easy'?{prompt:'Which search query is focused on what the reader needs?',answer:query,choices}
  :{prompt:'Which result should the reader open first to verify the information?',answer:direct,choices:[direct,...otherPages],
    evidence:'Look for sites that list their references and source materials',explanation:`${direct} is controlled by the organization responsible for the current information.`};
 const wordOptions = ['keywords','result','source','bookmark'];
 const answer = level==='hard'?'source':level==='moderate'?'result':'keywords';
 const wordFrame = level==='hard'?`${title}. The official notice is the original ____ the reader should check.`
  :level==='moderate'?`${title}. “${direct}” is a search ____ the reader can open.`
  :`${title}. The words entered to locate a page are called ____.`;
 const wordContext = `${wordFrame} Choose from ${wordOptions.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',context:need,...select},
  {...common,mode:'pictureHunt',context:need,...select,clueGraphic:quizNoticeGraphic(19,title,need)},
  {...common,mode:'missingPiece',context:wordFrame,prompt:'Complete the search plan with a lesson term.',answer,choices:wordOptions},
  {...common,mode:'crosswordGame',context:wordContext,prompt:'Enter the lesson term that completes the plan.',answer},
  {...common,mode:'typeHunter',context:wordContext,prompt:'Type the lesson term that completes the plan.',answer},
 ];
}

type SourceCase = [title:string, need:string, source:string, item:string, comparison:string, why:string];
const sources: SourceCase[] = [
 ['First overview','Get a short overview of how glaciers form.','encyclopedia','A signed entry on glaciers with a brief definition.','A reference list with no overview.','An encyclopedia entry provides background explanations.'],
 ['Finding the book','Check whether the school library has a copy of a specific novel.','library catalog','The school’s searchable list of its copies.','A magazine review of the novel.','The catalog lists what the library owns.'],
 ['Experiment report','Read the detailed method and results of a published gardening study.','journal','A scholarly article with its sample, methods, and results.','A brief advertisement for gardening tools.','Scholarly journals publish research findings with methods and sources.'],
 ['Topic search','Find several scholarly article records on school reading programs.','database','A searchable collection of research article citations.','The page for one unrelated chapter in a printed book.','A database helps locate multiple references by topic.'],
 ['Local event','Find reporting on yesterday’s fair opening.','newspaper','Today’s local news report of the opening.','A textbook chapter about fairs in general.','A current newspaper reports recent local events.'],
 ['Long introduction','Use a chapter-by-chapter explanation of a subject for a project.','book','A published introduction to bridge design with twelve chapters.','An index entry with no chapter content.','A book can offer sustained background on a topic.'],
 ['Popular audience','Find an illustrated article about current fashion written for the general public.','magazine','A monthly culture issue with photographs and an accessible fashion article.','A technical register of fabric patents.','A magazine covers popular topics for non-specialists.'],
 ['Finding an atlas','Check whether the library owns a current world atlas and where to find it.','library catalog','A holdings entry giving the atlas’s call number.','A general web article about map projections.','The holding record tells where the library keeps the item.'],
 ['Term definition','Look up a short, structured description of an unfamiliar landmark.','encyclopedia','An arranged collection of reference entries with a landmark entry.','A reader’s opinion about visiting the landmark.','A reference entry gives useful background facts.'],
 ['Finding print stories','Locate several articles about school fairs, from different publications.','database','A search service listing article titles, sources, and dates.','A folder with one undated carnival photo.','Citation records help locate articles from multiple publications.'],
 ['Research methods','Read an original study showing how investigators timed a bus route.','journal','A research article giving the timing protocol and outcomes.','A commuter’s text saying the trip felt short.','The scholarly article describes how the researchers collected their data.'],
 ['New announcement','Read a verified report that the council voted yesterday.','newspaper','A current local report naming the date and vote.','An old booklet about how voting works.','The report covers the recent event rather than background alone.'],
];

function useSource(level:DifficultyLevel,[title,need,source,item,comparison,why]:SourceCase,index:number): TenseItem[] {
 const page=11;
 const evidence='TYPES OF INFORMATION SOURCES';
 const common={difficulty:level,page,evidence,target:`source-choice-${index+1}`,explanation:why};
 const similar = sources.filter(s=>s[2]!==source && s[0]!==title).slice(index%4,index%4+2);
 const labels = [source,...new Set(sources.filter(x=>x[2]!==source).map(x=>x[2]))].slice(0,4);
 const choiceText = [item,comparison,...similar.map(x=>x[3])];
 const context = `${title}. Your goal: ${need}`;
 const pick = level==='easy'?{prompt:'Which type of source would meet this goal?',answer:source,choices:labels}
  :{prompt:level==='hard'?'Which item meets the information need and provides the right level of detail?':'Which item should you look at first?',
    answer:item,choices:choiceText};
 const wordContext = `${context} Use the source label from ${labels.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',context,...pick},
  {...common,mode:'pictureHunt',context,clueGraphic:quizNoticeGraphic(page,title,need),...pick},
  {...common,mode:'missingPiece',prompt:'Enter the source type that belongs in the search plan.',
   context:`${context} Best source type: ________.`,choices:labels,answer:source},
  {...common,mode:'crosswordGame',prompt:'Enter the source type.',context:wordContext,answer:source},
  {...common,mode:'typeHunter',prompt:'Type the source type that best meets the goal.',context:wordContext,answer:source},
 ];
}

export const informationSourcesQuiz: Record<string,TenseItem[]> = {
 'g7-q2-m2':levels.flatMap(level=>searches.flatMap((item,index)=>search(level,item,index))),
 'g7-q2-m3':levels.flatMap(level=>sources.flatMap((item,index)=>useSource(level,item,index))),
};
