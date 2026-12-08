import type { DigitalBlock } from './digitalContent';
import { barChart, campusMap, conceptMap, enrollmentGrid, flowChart, lineChart, pieChart, posterLayout } from './quizChartGraphics';

type VisualDraft = {
 difficulty: 'easy' | 'moderate' | 'hard';
 prompt: string;
 context?: string;
 choices: string[];
 answer: string;
 explanation: string;
 page: number;
 evidence: string;
 clueGraphic?: DigitalBlock;
 choiceGraphics?: DigitalBlock[];
};

// Page numbers refer to the original Grade 8 Quarter 2 Module 1 PDF.
// New examples apply its rules and carry their own complete data.
const lineEvidence = 'a kind of graph that presents information trends using data dots connected by straight line segments';
const barEvidence = 'a kind of graph that characterizes categorical data with rectangular bars of equal width';
const tableEvidence = 'Table is an organized arrangement of data usually in rows and columns.';
const mapEvidence = 'Map is a diagram or visual representation that shows the relative position of the parts of something.';
const conceptEvidence = 'Concept map displays the organization and relationship of concepts and ideas.';
const pieEvidence = 'Pie Chart is circular in form that presents how a whole is sliced into parts.';
const flowEvidence = 'Flowchart is an illustration that shows a step-by-step process.';
const infographicEvidence = 'Infographic is a combination of visual images and text presentation of specific information.';

const enrollment = enrollmentGrid(14,[['Section','Male','Female','Total'],['Gumamela','20','30','50'],['Rose','25','20','45'],['Sampaguita','20','28','48']]);
const sequence = flowChart(16,['Get the form','Fill it out','Submit it']);
const trend = lineChart(13,[4,8,6,9],['1','2','3','4'],10,[0,2,4,6,8,10]);
const borrowing = barChart(13,[8,12,5],['Mystery','Adventure','Biography'],12);
const artShares = pieChart(15,[.5,.25,.25],['Paint','Brushes','Paper']);
const budgetParts = [artShares,pieChart(15,[1/3,1/3,1/3],['Paint','Brushes','Paper']),pieChart(15,[.25,.25,.5],['Paint','Brushes','Paper']),pieChart(15,[.5,.5,0],['Paint','Brushes','Paper'])];

export const visualVerbalQuiz: VisualDraft[] = [
 {
  difficulty:'easy',prompt:'How many Adventure books were borrowed? Use the vertical scale.',
  clueGraphic:{...borrowing,evidenceLabels:['Adventure']},
  choices:['12','8','5','10'],answer:'12',explanation:'The Adventure bar reaches 12 on the vertical scale.',page:13,evidence:barEvidence,
 },
 {
  difficulty:'easy',prompt:'Which category has the largest share in the budget?',
  clueGraphic:{...artShares,evidenceLabels:['Paint']},
  choices:['Paint','Brushes','Paper','All shares are equal'],answer:'Paint',
  explanation:'Paint matches the largest slice in the legend.',page:15,evidence:pieEvidence,
 },
 {
  difficulty:'easy',prompt:'Follow the arrows. Which instruction appears last?',
  clueGraphic:{...sequence,evidenceLabels:['Submit it']},
  choices:['Submit it','Get the form','Fill it out','Find the office'],answer:'Submit it',
  explanation:'The final arrow ends at “Submit it.”',page:16,evidence:flowEvidence,
 },
 {
  difficulty:'easy',prompt:'Select the place directly above the gate on the map.',
  clueGraphic:{...campusMap(14),evidenceLabels:['Gate','Library']},
  choices:['Library','Clinic','Office','Gate'],answer:'Library',
  explanation:'The library is on the map’s left side, above the gate.',page:14,evidence:mapEvidence,
 },
 {
  difficulty:'easy',prompt:'What is the total enrollment for Section Rose?',
  clueGraphic:{...enrollment,evidenceLabels:['Rose','45']},
  choices:['45','48','50','25'],answer:'45',
  explanation:'The Total column in Rose’s row shows 45.',page:14,evidence:tableEvidence,
 },
 {
  difficulty:'easy',prompt:'What value is plotted at reading 1?',
  clueGraphic:{...trend,evidenceLabels:['1','4']},
  choices:['4','6','8','9'],answer:'4',
  explanation:'The first point lines up with 4 on the vertical scale.',page:13,evidence:lineEvidence,
 },
 {
  difficulty:'easy',prompt:'Which of these activities is connected to “School project” on the map?',
  clueGraphic:{...conceptMap(15,'School project',['Recycling','Cleanup','Planting']),evidenceLabels:['School project','Planting']},
  choices:['Planting','Attendance','Budget','Rehearsal'],answer:'Planting',
  explanation:'A branch leads directly from “School project” to “Planting.”',page:15,evidence:conceptEvidence,
 },

 {
  difficulty:'hard', prompt:'Which visual lets the student council see how attendance changed from Monday through Friday?',
  context:'Attendance: Monday 20, Tuesday 25, Wednesday 22, Thursday 26, Friday 30.',
  choices:['Line graph by day','Pie chart of attendance shares','Sign-in flowchart','Campus map'], answer:'Line graph by day',
  choiceGraphics:[lineChart(13,[20,25,22,26,30],['Mon','Tue','Wed','Thu','Fri'],30,[0,10,20,30]),
   pieChart(13,[20/67,25/67,22/67],['Monday','Tuesday','Wednesday']),flowChart(13,['Arrive','Sign in','Enter']),campusMap(13)],
  explanation:'The ordered points and line show the change from day to day, including the midweek dip.',page:13,evidence:lineEvidence,
 },
 {
  difficulty:'hard', prompt:'Which visual accurately compares the number of books borrowed in each category?',
  context:'The library recorded 8 mystery, 12 adventure, and 5 biography loans.',
  choices:['Borrowing chart A','Borrowing chart B','Borrowing chart C','Borrowing chart D'], answer:'Borrowing chart A',
  choiceGraphics:[borrowing,barChart(13,[12,8,5],['Mystery','Adventure','Biography'],12),
   barChart(13,[8,5,12],['Mystery','Adventure','Biography'],12),barChart(13,[5,12,8],['Mystery','Adventure','Biography'],12)],
  explanation:'Correct bars match the stated counts: mystery 8, adventure 12, biography 5.',page:13,evidence:barEvidence,
 },
 {
  difficulty:'hard', prompt:'Which comparison is supported by the enrollment table shown?',
  clueGraphic:{...enrollment,evidenceLabels:['Gumamela','Rose','50','45']},
  choices:['Gumamela leads Rose by five students.','Rose leads Sampaguita by three students.','Sampaguita and Gumamela have equal totals.','Gumamela leads Sampaguita by five students.'],
  answer:'Gumamela leads Rose by five students.',explanation:'Subtract Rose’s 45 from Gumamela’s 50 to get five.',page:14,evidence:tableEvidence,
 },
 {
  difficulty:'hard', prompt:'A visitor needs to locate the clinic relative to the gate and library. Which resource answers that question directly?',
  choices:['Campus map','Visits by day','Clinic check-in steps','School services concept map'],answer:'Campus map',
  choiceGraphics:[campusMap(14),lineChart(14,[5,7,6],['Mon','Tue','Wed'],10,[0,5,10]),flowChart(14,['Enter','Sign in','Wait']),conceptMap(14,'School services',['Office','Clinic','Library'])],
  explanation:'A map shows how the clinic is positioned relative to the other locations.',page:14,evidence:mapEvidence,
 },
 {
  difficulty:'hard', prompt:'Which layout makes it easiest to explain how recycling, cleanup, and planting connect to one school project?',
  choices:['Connected project map','Budget share chart','Steps for one task','Count by category chart'], answer:'Connected project map',
  choiceGraphics:[conceptMap(15,'School project',['Recycling','Cleanup','Planting']),pieChart(15,[.5,.25,.25],['Recycling','Cleanup','Planting']),
   flowChart(15,['Get tools','Prepare soil','Plant']),barChart(15,[8,12,5],['Recycling','Cleanup','Planting'],12)],
  explanation:'The concept map visually links the main idea with its three related activities.',page:15,evidence:conceptEvidence,
 },
 {
  difficulty:'hard', prompt:'Which pie chart shows the class art budget accurately?',
  context:'Half is for paint, one quarter for brushes, and one quarter for paper.',
  choices:['Budget chart A','Budget chart B','Budget chart C','Budget chart D'],answer:'Budget chart A',choiceGraphics:budgetParts,
  explanation:'The paint slice must cover half the circle. Both remaining slices must be equal quarters.',page:15,evidence:pieEvidence,
 },
 {
  difficulty:'hard', prompt:'Which diagram preserves the order of the enrollment process?',
  context:'Students first get the form, fill it out, then submit it.',
  choices:['Process A','Process B','Process C','Process D'],answer:'Process A',
  choiceGraphics:[sequence,flowChart(16,['Fill it out','Get the form','Submit it']),flowChart(16,['Submit it','Get the form','Fill it out']),flowChart(16,['Get the form','Submit it','Fill it out'])],
  explanation:'The direction of the arrows must show getting, completing, and submitting in that order.',page:16,evidence:flowEvidence,
 },
 {
  difficulty:'hard', prompt:'Which design best pairs a short reminder with a relevant image for each action?',
  choices:['Infographic layout','Number trend graph','Location map','Sequence of labels only'],answer:'Infographic layout',
  choiceGraphics:[posterLayout(16),lineChart(16,[5,8,9],['1','2','3'],10,[0,5,10]),campusMap(16),flowChart(16,['Reminder 1','Reminder 2','Reminder 3'])],
  explanation:'The infographic gives both a visual and a text explanation for each reminder.',page:16,evidence:infographicEvidence,
 },
 {
  difficulty:'hard', prompt:'Which caption makes a claim the enrollment figures alone cannot verify?',
  context:'The table reports the enrollment counts for three sections.',clueGraphic:enrollment,
  choices:['Students chose Gumamela because they preferred its teacher.','Gumamela enrolled 50 students.','Rose enrolled 45 students.','Gumamela enrolled more students than Rose.'],
  answer:'Students chose Gumamela because they preferred its teacher.',
  explanation:'The table gives counts. It does not give the reasons behind enrollment choices.',page:14,evidence:tableEvidence,
 },
 {
  difficulty:'hard', prompt:'A student writes “The readings rise at every step.” Which revised caption describes the graph accurately?',
  clueGraphic:{...trend,evidenceLabels:['2','3','8','6']},
  choices:['The readings rise overall but dip between readings 2 and 3.','The readings rise at every step.','The readings stay the same after reading 2.','The readings fall at every step.'],
  answer:'The readings rise overall but dip between readings 2 and 3.',
  explanation:'The last reading is higher than the first, but the line falls from 8 to 6 before rising again.',page:13,evidence:lineEvidence,
 },
 {
  difficulty:'moderate', prompt:'Which book category has the fewest loans in the illustrated library chart?',clueGraphic:{...borrowing,evidenceLabels:['Biography']},
  choices:['Biography','Mystery','Adventure','Two categories are tied'],answer:'Biography',
  explanation:'The biography bar stops at 5, the lowest value.',page:13,evidence:barEvidence,
 },
 {
  difficulty:'moderate', prompt:'Which art supply takes half the budget?',clueGraphic:{...artShares,evidenceLabels:['Paint']},
  choices:['Paint','Brushes','Paper','All three take equal shares'],answer:'Paint',
  explanation:'Paint is assigned the largest slice at one half.',page:15,evidence:pieEvidence,
 },
 {
  difficulty:'moderate', prompt:'Which step comes immediately before submitting the enrollment form?',context:'The process begins by getting the form.',clueGraphic:sequence,
  choices:['Fill it out','Get the form','Submit the form','Check the schedule'],answer:'Fill it out',
  explanation:'The second box says to fill out the form, and its arrow points to submission.',page:16,evidence:flowEvidence,
 },
 {
  difficulty:'moderate', prompt:'Which location is directly north of the office on this campus map?',context:'The top of the map is north. Office is in the lower right.',clueGraphic:campusMap(14),
  choices:['Clinic','Gate','Library','Office'],answer:'Clinic',
  explanation:'The clinic is above the office in the same column of the map.',page:14,evidence:mapEvidence,
 },
 {
  difficulty:'moderate', prompt:'Which idea is the center of this concept map?',context:'The map connects Recycling, Cleanup, and Planting to one shared idea.',
  clueGraphic:conceptMap(15,'School project',['Recycling','Cleanup','Planting']),
  choices:['School project','Planting','Cleanup','Recycling'],answer:'School project',
  explanation:'The central label connects the three related ideas.',page:15,evidence:conceptEvidence,
 },
 {
  difficulty:'moderate', prompt:'Between which two readings does the graph show a decrease?',clueGraphic:{...trend,evidenceLabels:['2','3','8','6']},
  choices:['Readings 2 and 3','Readings 1 and 2','Readings 3 and 4','There is no decrease'],answer:'Readings 2 and 3',
  explanation:'The second reading is 8 and the third is 6, so that segment slopes down.',page:13,evidence:lineEvidence,
 },
 {
  difficulty:'moderate', prompt:'Use the enrollment table. Which two sections recorded the same number of male students?',
  clueGraphic:{...enrollment,evidenceLabels:['Male','Gumamela','Sampaguita','20']},
  choices:['Gumamela and Sampaguita','Gumamela and Rose','Rose and Sampaguita','All three sections'],answer:'Gumamela and Sampaguita',
  explanation:'Their entries in the Male column both show 20.',page:14,evidence:tableEvidence,
 },
 {
  difficulty:'moderate', prompt:'Which visual layout uses a picture and short text together to explain each idea?',
  choices:['Paired image and text','Locations and paths','Line plotted on axes','Unconnected bars'],answer:'Paired image and text',
  choiceGraphics:[posterLayout(16),campusMap(16),trend,borrowing],explanation:'The paired layout shows a picture beside each text block, the structure of an infographic.',page:16,evidence:infographicEvidence,
 },
 {
  difficulty:'moderate', prompt:'A student wants to compare gumamela, rose, and sampaguita sales on one scale. Which chart layout should the student use?',
  context:'Counts: 12, 8, and 4, respectively.',
  choices:['Equal-width bars with a shared scale','Boxes joined by arrows','A map of shop locations','A diagram connecting related ideas'],
  answer:'Equal-width bars with a shared scale',choiceGraphics:[barChart(13,[12,8,4],['Gumamela','Rose','Sampaguita'],12),
   sequence,campusMap(13),conceptMap(13,'Flowers',['Gumamela','Rose','Sampaguita'])],
  explanation:'A bar graph compares categorical values by the heights of bars on one scale.',page:13,evidence:barEvidence,
 },
];
