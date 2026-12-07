import type { PictureOption } from '../../types/lingoquest';
import { normalizePictureTerm, pictureSceneFor } from './pictureIllustrations';
import { pictureHuntScene } from './pictureHuntScenes';

type Evidence = { kind: 'comparison'; unit: string; items: [string, number][] }
 | { kind: 'schedule'; columns: [string, string, string]; rows: [string, string, string][] };

const comparisons: Record<string, { excerpt: string; unit: string; items: [string, number][] }> = {
 'library footfall': {excerpt:'18 visits after 4 p.m. were logged on Thursday, up from 9 the Thursday before', unit:'Visits after 4 p.m.', items:[['Previous Thursday',9],['Latest Thursday',18]]},
 'hall practice': {excerpt:'9 of 10 tasks in short sessions and 7 of 10 in longer sessions', unit:'Tasks completed out of 10', items:[['Short sessions',9],['Longer sessions',7]]},
 'bottle station': {excerpt:'42 refills during lunch on Wednesday and 39 on Thursday', unit:'Refills at lunch', items:[['Wednesday',42],['Thursday',39]]},
 'practice timer': {excerpt:'Eight of ten teams finished on time with the timer visible, compared with six of ten without it', unit:'Teams finishing on time out of 10', items:[['Timer visible',8],['Timer hidden',6]]},
 'fair signs': {excerpt:'a median of 2 minutes with larger signs, versus 4 minutes with the old signs', unit:'Median time in minutes', items:[['Larger signs',2],['Old signs',4]]},
 'reading partners': {excerpt:'16 paired attempts, compared with 12 individual attempts', unit:'Attempts that found the main idea', items:[['Paired',16],['Individual',12]]},
 'quiet corner': {excerpt:'12 interruptions in Monday study before the change and 7 the next Monday', unit:'Interruptions during study', items:[['Before the change',12],['Next Monday',7]]},
 'book return cart': {excerpt:'24 late returns in the week before the move and 15 the week after', unit:'Late returns', items:[['Week before move',24],['Week after move',15]]},
 'room list': {excerpt:'Room Cedar: 8 seats. Room Pine: 12 seats. Room Maple: 20 seats.', unit:'Seats by room', items:[['Cedar',8],['Pine',12],['Maple',20]]},
 'workshop list': {excerpt:'Clay: 6 slots. Paper: 10 slots. Wood: 4 slots.', unit:'Slots by workshop', items:[['Clay',6],['Paper',10],['Wood',4]]},
 'item prices': {excerpt:'Folder — ₱15. Markers — ₱25. Notebook — ₱20. Divider — ₱10.', unit:'Prices in pesos', items:[['Folder',15],['Markers',25],['Notebook',20],['Divider',10]]},
 'waiting log': {excerpt:'record 6, 9, 8, and 7 minutes for four queue times', unit:'Queue times in minutes', items:[['Observation 1',6],['Observation 2',9],['Observation 3',8],['Observation 4',7]]},
 'map legend': {excerpt:'Nine of 12 trial participants located the clinic with the legend, compared with five of 12 without it', unit:'Participants finding the clinic out of 12', items:[['With legend',9],['Without legend',5]]},
};

export function pictureHuntNoticeEvidence(title: string, message: string): Evidence | undefined {
 const name = normalizePictureTerm(title);
 const comparison = comparisons[name];
 if (name === 'bottle station' && message.includes('42 refills during lunch on Wednesday and 39 on Thursday')) {
  return {kind:'comparison', unit:'Refills at lunch', items:[['Wednesday',42],['Thursday',39]]};
 }
 if (comparison && message.includes(comparison.excerpt)) {
  return {kind:'comparison', unit:comparison.unit, items:comparison.items};
 }
 if (name === 'practice rooms' && message === '9 a.m. Choir — Birch. 10 a.m. Drama — Cedar. 1 p.m. Strings — Maple.') {
  return {kind:'schedule', columns:['Time','Group','Room'], rows:[['9 a.m.','Choir','Birch'],['10 a.m.','Drama','Cedar'],['1 p.m.','Strings','Maple']]};
 }
}

// Only exact assets and concepts with a recognizable depiction are used for graded choices.
const distinctConcepts = new Set([
 'line graph','bar graph','table','map','mind map','search engine','drawing','sculpture',
 'analogy','antonym','antonyms','synonym','synonyms',
]);
type ChoiceArt = {id:string; term:string; kind:'scene'|'concept'; key:string};
export function pictureHuntChoiceArt(choices: readonly PictureOption[]) {
 const matched = choices.map((option): ChoiceArt | undefined => {
  const label = normalizePictureTerm(option.label);
  if (pictureHuntScene(label)) return {id:option.id, term:option.label, kind:'scene', key:label};
  const concept = distinctConcepts.has(label) && pictureSceneFor(label);
  return concept ? {id:option.id, term:label, kind:'concept', key:concept} : undefined;
 });
 const artwork = matched.filter((art): art is ChoiceArt => art !== undefined);
 const unique = new Set(artwork.map(art => art.key));
 return choices.length > 1
  && choices.every(option => !option.sourceGraphic && !option.sourceImageUrl)
  && unique.size === choices.length
  ? new Map(artwork.map(art => [art.id, art]))
  : undefined;
}

export type PictureHuntChoiceArt = ChoiceArt;


const passageScenes = [
 {scene:'School library', words:/\b(?:school library|library books|library loans|library hours|library shelves)\b/i, related:/\b(?:librar\w*|book\w*|borrow\w*|loan\w*)\b/i},
 {scene:'Book return cart', words:/\b(?:return cart|book cart)\b/i, related:/\b(?:books?|cart|return\w*)\b/i},
 {scene:'Auditorium', words:/\b(?:rehearsal room|on the stage|onto the stage|onstage|backstage|in the auditorium)\b/i, related:/\b(?:stage|auditorium|theater|theatre)\w*\b/i},
 {scene:'Bulletin board', words:/\b(?:bulletin board|notice board)\b/i, related:/\b(?:board|notice|bulletin|poster)\w*\b/i},
 {scene:'Workshop', words:/\b(?:in the workshop|workshop tools|clay workshop)\b/i, related:/\b(?:workshop|tools?|clay)\b/i},
 {scene:'Book', words:/\b(?:book|books)\b/i, related:/\b(?:book\w*|print\w*|magazine\w*|bibliograph\w*)\b/i},
 {scene:'Bus stop', words:/\b(?:bus stop|bus station|waiting for the bus|board the bus|miss the bus)\b/i, related:/\b(?:bus|buses|stop|station)\b/i},
 {scene:'Classroom', words:/\b(?:in the classroom|classroom door|classroom walls|classroom window)\b/i, related:/\b(?:class\w*|school\w*|door|window)\b/i},
 {scene:'Garden', words:/\b(?:school garden|garden beds|planting seeds|watering the plants)\b/i, related:/\b(?:plant\w*|garden\w*|seed\w*)\b/i},
 {scene:'Road', words:/\b(?:on the road|cross the road|along the road|roads and highways)\b/i, related:/\b(?:road\w*|street\w*|highway\w*)\b/i},
 {scene:'Map', words:/\bmaps?\b/i, related:/\b(?:maps?|chart\w*|diagram\w*|illustrat\w*)\b/i},
 {scene:'Bar graph', words:/\bbar graphs?\b/i, related:/\b(?:graphs?|charts?|diagrams?|bar)\b/i},
 {scene:'Line graph', words:/\bline graphs?\b/i, related:/\b(?:graphs?|charts?|diagrams?|line)\b/i},
 {scene:'Rain', words:/\b(?:it rains|it rained|raining heavily|heavy rain|rain fell)\b/i, related:/\b(?:rain\w*|storm\w*|shower\w*)\b/i},
 {scene:'Bicycle', words:/\b(?:ride (?:a|her|his|your) bicycle|bicycle wheels?|wheel of (?:a|the) bicycle)\b/i, related:/\b(?:bicycle\w*|bike\w*|wheel\w*|tire\w*)\b/i},
 {scene:'Door', words:/\b(?:locked door|door sign|opened the door|closed the door)\b/i, related:/\b(?:door\w*|lock\w*|key\w*)\b/i},
 {scene:'Market', words:/\b(?:market stall|at the market|market vendors)\b/i, related:/\b(?:market\w*|stall\w*|vendor\w*)\b/i},
 {scene:'Sports field', words:/\b(?:sports field|football field|on the playing field)\b/i, related:/\b(?:field|football|sport\w*)\b/i},
 {scene:'Auditorium', words:/\b(?:in the auditorium|on the stage|onstage|backstage)\b/i, related:/\b(?:stage\w*|auditorium|theater|theatre)\b/i},
];

// A contextual picture can repeat a visible detail, never complete a blank.
export function pictureHuntPassageScene(passage: string, options: readonly PictureOption[]) {
 const matches = passageScenes.filter(({words,related}) => words.test(passage) && !options.some(option => related.test(option.label)));
 return matches.length === 1 ? matches[0].scene : undefined;
}

export type HuntScenario = 'wallet'|'bus'|'shop'|'club'|'edits'|'library'|'credit'|'paper'|'park'|'compass'|'scripts';

const scenarios: Record<string, {scene:HuntScenario; evidence:RegExp}> = {
 'found wallet': {scene:'wallet', evidence:/\bwallet\b.*\bowner\b/i},
 'transit access': {scene:'bus', evidence:/\bbus\b.*\bleaves\b/i},
 'small shop prices': {scene:'shop', evidence:/\bsupply prices\b.*\bstore\b/i},
 'accessible club': {scene:'club', evidence:/\bstudents\b.*\bmeeting information\b/i},
 'undisclosed edits': {scene:'edits', evidence:/\bchanging another person’s statement\b/i},
 'market rent': {scene:'shop', evidence:/\bstall rents\b/i},
 'joining the library': {scene:'library', evidence:/\bopening hours\b.*\blibrary\b/i},
 'forgotten credit': {scene:'credit', evidence:/\bclassmate’s original design\b/i},
 'paper budget': {scene:'paper', evidence:/\bpaper prices\b.*\bprinting allowance\b/i},
 'public space': {scene:'park', evidence:/\bchildren\b.*\bplay spaces\b/i},
 'pocket compass': {scene:'compass', evidence:/\bcompass in my pocket\b/i},
 'two scripts': {scene:'scripts', evidence:/\bnew version\b.*\bread both aloud\b/i},
};

export function pictureHuntScenario(title: string, message: string): HuntScenario | undefined {
 const match = scenarios[normalizePictureTerm(title)];
 return match?.evidence.test(message) ? match.scene : undefined;
}
