import type { QuizGameType, QuizQuestion } from '../../types/lingoquest';

export type MissionClueArt = 'vest' | 'boat' | 'clock' | 'drop' | 'book' | 'bell' | 'aid' | 'crossing' | 'clock9';

const pictures = {
  lifejacket: {
    scene: 'Boat station noticeboard', labels: ['Life jacket', 'Sailboat', 'Clock'], art: ['vest', 'boat', 'clock'],
    prompt: 'Which symbol supports the safety instruction, and what should the caption say?',
    choices: ['Wear a life jacket before boarding.', 'Board only when it rains.', 'Meet at the clock after the trip.'], key: [0, 0],
  },
  refill: {
    scene: 'School water station', labels: ['Water drop', 'Book', 'Bell'], art: ['drop', 'book', 'bell'],
    prompt: 'Which symbol and caption would help a new student find the refill station?',
    choices: ['Return library books here.', 'Refill your bottle here.', 'Wait here for the bell.'], key: [0, 1],
  },
  library: {
    scene: 'School hallway sign', labels: ['Boat', 'Open book', 'First-aid cross'], art: ['boat', 'book', 'aid'],
    prompt: 'Choose the symbol and caption that direct a visitor to the reading room.',
    choices: ['Check in for first aid.', 'Board the next boat.', 'Find books and read here.'], key: [1, 2],
  },
  crossing: {
    scene: 'School crossing poster', labels: ['Crossing stripes', 'Water drop', 'Clock'], art: ['crossing', 'drop', 'clock'],
    prompt: 'Which detail and caption show pedestrians where to cross?',
    choices: ['Use the marked crossing.', 'Drink water after crossing.', 'Cross only at noon.'], key: [0, 0],
  },
  departure: {
    scene: 'Island pier information board', labels: ['Clock showing nine', 'Life jacket', 'Open book'], art: ['clock9', 'vest', 'book'],
    prompt: 'Which detail and caption work together to show the departure time?',
    choices: ['Borrow a book on board.', 'The boat leaves at nine.', 'Wear a life jacket.'], key: [0, 1],
  },
} as const;

const scenarios = {
  arrows: {
    scene: 'A sign says “Library →”. The arrow points to the right corridor. The left corridor leads to the canteen.',
    prompt: 'How does the arrow help the reader?',
    choices: ['It shows which way to walk.', 'It identifies the room on the left.', 'It tells when the library opens.'],
    clues: ['The arrow points to the right corridor.', 'The left corridor leads to the canteen.', 'The sign names the library.'], key: [0, 0],
  },
  tally: {
    scene: 'A poster says “Most students chose reading.” Its chart shows Reading: 24, Writing: 10, and Speaking: 6.',
    prompt: 'What is the relationship between the chart and the claim?',
    choices: ['The chart contradicts the claim.', 'The chart supports the claim.', 'The chart shows how long students read.'],
    clues: ['The poster is displayed at school.', 'Reading has the highest count.', 'Speaking is listed on the chart.'], key: [1, 1],
  },
  mismatch: {
    scene: 'A notice says “The boat stops at both islands.” The map shows one stop at San Victor and a dashed route passing Oak Island.',
    prompt: 'How should the notice be corrected to match the map?',
    choices: ['Say the boat stops only at Oak Island.', 'Keep the claim that both islands are stops.', 'Say the boat stops only at San Victor.'],
    clues: ['Oak Island is named on the map.', 'The notice mentions two islands.', 'Only San Victor has a stop marker.'], key: [2, 2],
  },
  legend: {
    scene: 'A map legend says a green dot marks a water station. One green dot appears next to the gym.',
    prompt: 'What can a visitor infer from the map?',
    choices: ['The gym has a water station nearby.', 'The gym is closed.', 'Green dots mark exits.'],
    clues: ['The gym appears on the map.', 'The legend defines the green dot and the map puts one by the gym.', 'The legend uses a color.'], key: [0, 1],
  },
  steps: {
    scene: 'A handwashing poster shows soap before rinsing. Its caption says to rinse before using soap.',
    prompt: 'What should the editor change?',
    choices: ['Remove the soap from the pictures.', 'Put soap before rinsing in the caption.', 'Add the school name to the caption.'],
    clues: ['The poster is about handwashing.', 'One frame shows water.', 'The pictures put soap before rinsing.'], key: [1, 2],
  },
} as const;

export const missionPictures: Record<string, {
  scene: string; labels: readonly string[]; art: readonly MissionClueArt[]; choices: readonly string[];
}> = Object.fromEntries(Object.entries(pictures).map(([id, question]) => [`mission-${id}`, question]));

export const missionScenarios: Record<string, {
  scene: string; choices: readonly string[]; clues: readonly string[];
}> = Object.fromEntries(Object.entries(scenarios).map(([id, question]) => [`mission-${id}`, question]));

const missing = [
  ['The words beneath an image are its ________.', ['headline', 'caption', 'legend'], 'caption'],
  ['On a map, a ________ explains what each symbol represents.', ['caption', 'timeline', 'legend'], 'legend'],
  ['A diagram uses ________ to name individual parts.', ['labels', 'claims', 'paragraphs'], 'labels'],
  ['A chart can ________ a claim when its data agrees with the claim.', ['contradict', 'support', 'erase'], 'support'],
  ['An arrow shows ________. A caption explains ________.', ['direction / an image', 'time / a route', 'size / a sound'], 'direction / an image'],
] as const;

function item(id: string, type: QuizGameType, prompt: string, answer: string, details: Partial<QuizQuestion> = {}): QuizQuestion {
  return { id: `mission-${id}`, type, prompt, answer, explanation: '', difficulty: 'easy', timeLimitSeconds: 60, ...details };
}

const banks = {
  pictureHunt: Object.entries(pictures).map(([id, q]) => item(id, 'pictureHunt', q.prompt,
    `${q.labels[q.key[0]]} | ${q.choices[q.key[1]]}`)),
  analogyMaster: Object.entries(scenarios).map(([id, q]) => item(id, 'analogyMaster', q.prompt,
    `${q.choices[q.key[0]]} | ${q.clues[q.key[1]]}`)),
  missingPiece: missing.map(([contextSentence, options, answer], index) => item(`tile-${index}`, 'missingPiece',
    'Complete the statement about visual information.', answer, { contextSentence: contextSentence.replace('An arrow shows ________. A caption explains ________.', 'An arrow shows [1] ________. A caption explains [2] ________.'), options: [...options] })),
  crosswordGame: [
    item('grid-1', 'crosswordGame', 'Words immediately below an image that explain it.', 'caption'),
    item('grid-2', 'crosswordGame', 'A map key that explains its symbols.', 'legend'),
  ],
  typeHunter: [
    item('type-1', 'typeHunter', 'Type the term for a picture that takes the place of a word or instruction.', 'symbol'),
    item('type-2', 'typeHunter', 'Type the term for a word that names a particular part of a diagram.', 'label'),
  ],
};

export function visualVerbalMission(mode: 'pictureHunt' | 'analogyMaster' | 'missingPiece' | 'all') {
  if (mode !== 'all') return banks[mode];
  const stages = [banks.pictureHunt, banks.analogyMaster, banks.missingPiece, banks.crosswordGame, banks.typeHunter];
  return [0, 1].flatMap(index => stages.map(bank => bank[index]));
}
