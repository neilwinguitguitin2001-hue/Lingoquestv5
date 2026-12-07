import type { QuizApplication } from './quizApplications';

const graph = 'a kind of graph that presents information trends using data dots connected by straight line segments';
const bars = 'a kind of graph that characterizes categorical data with rectangular bars of equal width';
const table = 'Table is an organized arrangement of data usually in rows and columns.';
const map = 'Map is a diagram or visual representation that shows the relative position of the parts of something.';
const concept = 'Concept map displays the organization and relationship of concepts and ideas.';
const pie = 'Pie Chart is circular in form that presents how a whole is sliced into parts.';
const flow = 'Flowchart is an illustration that shows a step-by-step process.';
const infographic = 'Infographic is a combination of visual images and text presentation of specific information.';

export const visualVerbalHardQuiz: QuizApplication[] = [
 {mode:'analogyMaster',difficulty:'hard',target:'share-vs-count',page:15,evidence:pie,
  prompt:'Two clubs spend 40% of their budgets on books. Club A’s total budget is 1,000 pesos and Club B’s is 2,000 pesos. What do the equal pie slices tell you?',
  choices:['The shares are equal, but Club B spends more pesos on books.','Both clubs spend the same number of pesos on books.','Club A spends more pesos on books.','The slices show how the budgets changed over time.'],
  answer:'The shares are equal, but Club B spends more pesos on books.',explanation:'The pies show shares of different wholes. Forty percent of 2,000 is 800, compared with 400 for Club A.'},
 {mode:'missingPiece',difficulty:'hard',target:'disambiguate-rate-total',page:14,evidence:table,
  prompt:'Complete the caption using the labels in the table.',context:'Class A: 12 of 20 submitted. Class B: 15 of 30 submitted. Class B had more submissions, but Class A had a higher ________.',
  choices:['submission rate','submission count','class size','number of missing submissions'],answer:'submission rate',explanation:'Class A submitted 60% and Class B submitted 50%. Class B still had more submissions by count.'},
 {mode:'missingPiece',difficulty:'hard',target:'retain-exception',page:13,evidence:graph,
  prompt:'Complete the caption so it accounts for all four readings.',context:'Day 1: 3, Day 2: 7, Day 3: 5, Day 4: 9. The readings increased overall, ________.',
  choices:['with a drop between Days 2 and 3','without any decline','with a peak on Day 2','with equal values on Days 1 and 4'],answer:'with a drop between Days 2 and 3',
  explanation:'The readings end higher than they start, but 7 to 5 is a decrease.'},
 {mode:'missingPiece',difficulty:'hard',target:'separate-compare-categories',page:13,evidence:bars,
  prompt:'Finish the description without claiming a trend over time.',context:'The graph shows 7 notebooks, 11 pens, and 4 rulers sold on one day. Its horizontal labels are ________.',
  choices:['product categories','consecutive dates','steps in a process','shares of a circle'],answer:'product categories',explanation:'Notebooks, pens, and rulers identify groups in a categorical comparison. They do not represent time.'},
 {mode:'missingPiece',difficulty:'hard',target:'validate-branch-order',page:16,evidence:flow,
  prompt:'Complete the missing step in the instructions.',context:'If a form is complete, submit it. If it is incomplete, ________, then submit it.',
  choices:['complete the missing fields','file it as already submitted','skip the form entirely','submit it without checking'],answer:'complete the missing fields',
  explanation:'On the incomplete branch, the missing information must be supplied before the final submission step.'},
 {mode:'missingPiece',difficulty:'hard',target:'avoid-geographic-inference',page:14,evidence:map,
  prompt:'Select the ending that stays within the evidence.',context:'The diagram marks a gate and a clinic, but has no scale. It shows their relative position, ________.',
  choices:['but not the exact distance between them','and proves the route takes five minutes','and gives the exact distance in meters','but does not show where either place is'],answer:'but not the exact distance between them',
  explanation:'The locations can be compared visually, but an exact distance needs a scale or a labeled measurement.'},
 {mode:'crosswordGame',difficulty:'hard',target:'rows-columns-lookup',page:14,evidence:table,
  prompt:'A scientist needs readers to look up an exact number where a day label meets a location label. Name the one-word visual that organizes these values in rows and columns.',answer:'table',
  explanation:'A table identifies each value by its row and column labels.'},
 {mode:'crosswordGame',difficulty:'hard',target:'map-relational-location',page:14,evidence:map,
  prompt:'A visitor can find a clinic by seeing that it lies east of the library and north of the gate. Name this one-word type of visual.',answer:'map',
  explanation:'A map shows the relative positions of named places.'},
 {mode:'crosswordGame',difficulty:'hard',target:'match-whole-geometry',page:15,evidence:pie,
  prompt:'A budget designer needs slices whose areas represent portions of one total. Fill the two-word name of that chart.',answer:'pie chart',
  explanation:'A pie chart divides one circle into parts that represent shares of a whole.'},
 {mode:'crosswordGame',difficulty:'hard',target:'link-ideas-rather-than-stages',page:15,evidence:concept,
  prompt:'A diagram links “school fair” to food, games, and publicity without putting them in time order. Supply the two-word name of this visual.',answer:'concept map',
  explanation:'The labeled links connect related ideas rather than sequencing actions.'},
 {mode:'crosswordGame',difficulty:'hard',target:'action-path',page:16,evidence:flow,
  prompt:'This visual can use arrows and a decision branch to show where to go next if a form is incomplete. Give its one-word name.',answer:'flowchart',
  explanation:'A flowchart shows an ordered process, including alternate paths when a decision changes the next step.'},
 {mode:'typeHunter',difficulty:'hard',target:'choose-categorical-bars',page:13,evidence:bars,
  prompt:'A shop compares notebooks, markers, and pencils sold on Friday. Type the two-word name of the visual that uses equal-width rectangles and a shared scale.',answer:'bar graph',
  explanation:'A bar graph compares categories by the heights of equally wide bars.'},
 {mode:'typeHunter',difficulty:'hard',target:'select-trend-visual',page:13,evidence:graph,
  prompt:'You need to show when water use rose or fell during seven consecutive days. Type the two-word name of the visual that connects points in time order.',answer:'line graph',
  explanation:'A line graph makes change between consecutive readings visible.'},
 {mode:'typeHunter',difficulty:'hard',target:'calculate-table-remainder',page:14,evidence:table,
  prompt:'An enrollment table shows 48 total students and 28 female students in one section. The two enrollment columns are male and female. Type the missing male count as digits.',answer:'20',
  explanation:'Subtract the female count from the section total: 48 − 28 = 20.'},
 {mode:'typeHunter',difficulty:'hard',target:'combine-visual-and-verbal',page:16,evidence:infographic,
  prompt:'A science poster uses small diagrams and concise text together to explain the same process. Type the one-word name of this combined visual and verbal format.',answer:'infographic',
  explanation:'An infographic communicates specific information by combining visuals and text.'},
 {mode:'typeHunter',difficulty:'hard',target:'compare-line-intervals',page:13,evidence:graph,
  prompt:'A line graph records 6, 14, 12, and 16. Find the largest increase between consecutive readings. Type the amount as digits.',answer:'8',
  explanation:'The consecutive changes are +8, −2, and +4. The largest increase is 8.'},
];

type ModerateCase = {
 target:string; page:number; evidence:string; answer:string; choices:string[];
 context:string; crossword:string; hunter:string; explanation:string;
};

const moderateCases: ModerateCase[] = [
 {target:'trend-over-time',page:13,evidence:graph,answer:'line graph',choices:['line graph','pie chart','map','flowchart'],
  context:'To show how the class’s daily rainfall readings changed from Monday to Friday, plot the readings on a ________.',
  crossword:'Join points for Monday through Friday to show changes in rainfall. Name the visual in two words.',
  hunter:'Type the two-word name of the graph that joins points for successive readings.',
  explanation:'A line graph connects ordered readings and shows rises and falls.'},
 {target:'compare-bars',page:13,evidence:bars,answer:'bar graph',choices:['bar graph','flowchart','concept map','line graph'],
  context:'To compare the number of notebooks, pencils, and erasers sold on the same day, draw equal-width bars on a ________.',
  crossword:'Compare three products using equally wide rectangles on a shared numerical scale.',
  hunter:'Type the two-word visual that uses equally wide rectangles to compare categories.',
  explanation:'Bar heights show how quantities compare across separate categories.'},
 {target:'look-up-values',page:14,evidence:table,answer:'table',choices:['table','pie chart','concept map','flowchart'],
  context:'Exact totals are easy to look up when section names label the rows and the number categories label the columns of a ________.',
  crossword:'Organize exact counts by section in rows and by enrollment category in columns.',
  hunter:'Type the one-word visual with rows for sections and columns for exact counts.',
  explanation:'A table pairs each entry with a row and a column so readers can look it up.'},
 {target:'communicate-step-order',page:16,evidence:flow,answer:'flowchart',choices:['flowchart','map','bar graph','pie chart'],
  context:'Use boxes and arrows in a ________ to show how to get, complete, and submit a form in order.',
  crossword:'Show how to get, fill out, and submit a form using boxes linked by arrows.',
  hunter:'Type the one-word visual needed to show the order of the form submission steps.',
  explanation:'The flowchart arrows show what to do first, next, and last.'},
 {target:'represent-proportions',page:15,evidence:pie,answer:'pie chart',choices:['pie chart','line graph','concept map','campus map'],
  context:'A class divides its reading time into 50% stories, 25% poems, and 25% articles. Show each share as a slice in a ________.',
  crossword:'Represent half and two quarters of reading time as slices of a single circle.',
  hunter:'Type the two-word chart that uses slices to represent shares of the class’s total reading time.',
  explanation:'All the slices make one whole. Each slice represents one share of the total.'},
];

export const visualVerbalModerateQuiz: Array<Omit<QuizApplication, "difficulty"> & {difficulty:"moderate"}> = moderateCases.flatMap(item => {
 const {target,page,evidence,answer,choices,context,crossword,hunter,explanation}=item;
 const common={target,page,evidence,answer,explanation,difficulty:'moderate' as const};
 return [
  {...common,mode:'missingPiece' as const,prompt:'Complete the description with the visual that fits its purpose.',context,choices},
  {...common,mode:'crosswordGame' as const,prompt:crossword},
  {...common,mode:'typeHunter' as const,prompt:hunter},
 ];
});

visualVerbalModerateQuiz.push({
 mode:'typeHunter',difficulty:'moderate',target:'find-places-on-map',page:14,evidence:map,
 prompt:'A visitor needs to see where the library, clinic, and gate are in relation to each other. Type the one-word name of the visual to use.',
 answer:'map',explanation:'A map shows how the locations are positioned relative to each other.',
});

const additionalModerateCases: ModerateCase[] = [
 {target:'transfer-campus-layout',page:14,evidence:map,answer:'map',choices:['map','table','line graph','pie chart'],
  context:'The notice says the gym is west of the gate and the clinic is beside the gym. Show the relative locations on a ________.',
  crossword:'Show how the gym, gate, and clinic are placed in relation to each other.',
  hunter:'Type the one-word visual used to show the positions of campus buildings.',
  explanation:'A map lets the reader compare where the three places are located.'},
 {target:'associate-art-forms',page:15,evidence:concept,answer:'concept map',choices:['concept map','flowchart','line graph','pie chart'],
  context:'To connect dance, music, and drama to the idea of performance without putting them in order, use a ________.',
  crossword:'Connect three related arts to a shared idea using branches without a sequence.',
  hunter:'Name the two-word visual that links the idea of performance to related art forms.',
  explanation:'A concept map links ideas and identifies relationships rather than ordering process steps.'},
];

for (const item of additionalModerateCases) {
 const {target,page,evidence,answer,choices,context,crossword,hunter,explanation}=item;
 const common={target,page,evidence,answer,explanation,difficulty:'moderate' as const};
 visualVerbalModerateQuiz.push(
  {...common,mode:'missingPiece',prompt:'Which visual makes the relationship clear?',context,choices},
  {...common,mode:'crosswordGame',prompt:crossword},
  {...common,mode:'typeHunter',prompt:hunter},
 );
}

visualVerbalHardQuiz.push(
 {mode:'analogyMaster',difficulty:'hard',target:'bar-chart-count-versus-judgment',page:13,evidence:bars,
  prompt:'Which caption stays within the chart’s evidence?',context:'Visitor counts for three stalls were 22, 31, and 18. The second stall had 31 visitors. The chart has no ratings.',
  choices:['The second stall recorded the most visitors.','The second stall received the highest ratings.','All visitors preferred the second stall.','The third stall attracted fewer visitors every hour.'],
  answer:'The second stall recorded the most visitors.',explanation:'Thirty-one is the largest count. The chart does not provide ratings, preferences, or hourly counts.'},
 {mode:'analogyMaster',difficulty:'hard',target:'direction-arrow-and-passage',page:16,evidence:flow,
  prompt:'Which note corrects the mismatch with the diagram?',context:'The steps are label package → weigh package → pay fee. The caption says to pay the fee before weighing.',
  choices:['Pay after weighing the package.','Weigh the package after paying.','Label the package after paying.','Use the diagram to estimate the package weight.'],
  answer:'Pay after weighing the package.',explanation:'The arrow sequence places payment after weighing.'},
 {mode:'missingPiece',difficulty:'hard',target:'statements-about-one-reported-day',page:13,evidence:bars,
  prompt:'Complete the caption without claiming an unmeasured change.',context:'The bar chart shows how many flags each class made on Friday. The tallest bar belongs to Class C. The chart shows that Class C made the most flags ________.',
  choices:['on Friday','throughout the month','every day of the week','more quickly each week'],
  answer:'on Friday',explanation:'The bars compare class totals for only the day named in the chart.'},
 {mode:'missingPiece',difficulty:'hard',target:'read-earliest-peak',page:13,evidence:graph,
  prompt:'Finish the caption to account for equal readings.',context:'The line shows 6, 10, 7, 10 over four days. Days 2 and 4 ________.',
  choices:['tie for the highest reading','tie for the lowest reading','have steadily falling readings','are the only days that increased by the same amount'],
  answer:'tie for the highest reading',explanation:'Ten is the highest reading and occurs on both Day 2 and Day 4.'},
 {mode:'crosswordGame',difficulty:'hard',target:'communicate-two-normalized-wholes',page:15,evidence:pie,
  prompt:'A display needs two circles to show the share of each class’s own total spent on books. Give the two-word name of one of these charts.',
  answer:'pie chart',explanation:'Each pie chart represents one class’s whole budget, so the two charts compare proportions.'},
 {mode:'crosswordGame',difficulty:'hard',target:'state-changes-over-more-than-two-points',page:13,evidence:graph,
  prompt:'A device records pond level every hour. The editor wants connected points so readers notice a dip at noon even though the day ends higher. Give the two-word graph type.',
  answer:'line graph',explanation:'A line graph shows changes between consecutive readings, including a temporary drop.'},
 {mode:'typeHunter',difficulty:'hard',target:'compare-shares-different-denominators',page:14,evidence:table,
  prompt:'Group A completed 9 of 12 tasks. Group B completed 10 of 20. Type the letter of the group with the larger completion share.',
  answer:'A',explanation:'Nine of twelve is three quarters, while ten of twenty is one half.'},
 {mode:'typeHunter',difficulty:'hard',target:'do-not-infer-distance',page:14,evidence:map,
  prompt:'An unscaled campus map shows that the office is east of the gate. Type the direction from the office back to the gate.',
  answer:'west',explanation:'If the office is east of the gate, the gate is west of the office. The map supplies direction without measuring the distance.'},
);
