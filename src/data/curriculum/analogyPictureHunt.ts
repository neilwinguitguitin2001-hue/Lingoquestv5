import type { DifficultyLevel } from '../../types/lingoquest';
import type { DigitalBlock } from './digitalContent';
import { analogyQuizCases } from './analogyQuizCases';

type Pair = [string, string];

const cases: {
 model: Pair; match: Pair; alternatives: [Pair, Pair]; why: string;
 source: number;
}[] = [
 {
  model:['Wheel','Bicycle'],match:['Page','Book'],alternatives:[['Book','Shelf'],['Key','Lock']],
  why:'A wheel is part of a bicycle, and a page is part of a book. Both arrows go from one part to the whole it belongs to.',
  source:3,
 },
 {
  model:['Night','Day'],match:['Happy','Sad'],alternatives:[['Soaked','Wet'],['Bee','Hive']],
  why:'Night and day are opposites, just as happy and sad are opposites.',
  source:0,
 },
 {
  model:['Bee','Hive'],match:['Bird','Nest'],alternatives:[['Bird','Wing'],['Chick','Bird']],
  why:'A hive is a place for bees, and a nest is a place for birds. The animal comes first in both pairs.',
  source:11,
 },
 {
  model:['Rain','Puddle'],match:['Wind','Fallen leaves'],alternatives:[['Leaf','Tree'],['Wind','Cloud']],
  why:'Rain can make a puddle, and wind can knock leaves to the ground. The cause comes first in both pairs.',
  source:2,
 },
 {
  model:['Clap','Applaud'],match:['Grin','Smile'],alternatives:[['Smile','Frown'],['Bird','Nest']],
  why:'Clap and applaud can describe the same action. Grin and smile also describe closely related expressions.',
  source:1,
 },
 {
  model:['Wing','Bird'],match:['Tire','Car'],alternatives:[['Car','Garage'],['Bird','Nest']],
  why:'A wing is part of a bird, and a tire is part of a car. Each arrow starts at a part.',
  source:6,
 },
 {
  model:['On','Off'],match:['Open','Closed'],alternatives:[['Clap','Applaud'],['Key','Lock']],
  why:'On and off are opposite settings. Open and closed are opposite states.',
  source:0,
 },
 {
  model:['Car','Garage'],match:['Book','Shelf'],alternatives:[['Page','Book'],['Book','Open']],
  why:'A garage can hold a car, and a shelf can hold a book. The item comes before the place it is kept.',
  source:8,
 },
];

function pairGraphic(page: number, pair: Pair): DigitalBlock {
 return {
  type:'diagram',page,transcript:`${pair[0]} points to ${pair[1]}.`,
  quizVisual:{kind:'pair',items:pair},
 };
}

const reversedDistractors: Record<number, Pair> = {
 1:['Happy','Smile'], 4:['Happy','Sad'], 6:['Open','Door'],
};
const hardDistractors: Pair[] = [
 ['Wheel','Tire'],['Grin','Smile'],['Nest','Tree'],['Puddle','Rain'],
 ['Frown','Smile'],['Tire','Road'],['Door','Closed'],['Shelf','Wall'],
];
const levels: DifficultyLevel[] = ['easy','moderate','hard'];

export const analogyPictureHunt = levels.flatMap(difficulty => cases.map((item,index) => {
 const {page,quote} = analogyQuizCases[item.source];
 const reverse: Pair = reversedDistractors[index] ?? [item.match[1],item.match[0]];
 const alternatives = difficulty === 'hard'
  ? [reverse,item.alternatives[0],hardDistractors[index]]
  : [...item.alternatives,reverse];
 const pairs = [item.match,...alternatives];
 return {
  difficulty,mode:'pictureHunt' as const,page,evidence:quote,target:`illustrated-analogy-${index+1}`,
  prompt:difficulty === 'easy' ? 'Which picture pair shows the same kind of connection as the model?'
   : difficulty === 'moderate' ? 'Compare both pictures and the arrow. Which pair matches the model?'
   : 'Which pair keeps both the model’s relationship and the roles on either side of the arrow?',
   clueGraphic:pairGraphic(page,item.model),choiceGraphics:pairs.map(pair => pairGraphic(page,pair)),
  choices:pairs.map(pair => pair.join(' → ')),answer:item.match.join(' → '),explanation:item.why,
 };
}));
