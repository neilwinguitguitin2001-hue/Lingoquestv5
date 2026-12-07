import type { QuizQuestion } from '../../types/lingoquest';
import { createConnectedCrossword } from '../../utils/connectedCrossword';

const clues = [
 ['kayak', 'A narrow boat moved with a paddle that has a blade at each end.', 'A kayak is a small boat usually moved with a double-bladed paddle.'],
 ['dock', 'To bring a boat alongside a landing and secure it.', 'To dock a boat is to bring it alongside a landing.'],
 ['oar', 'A long tool with a flat blade used to row a boat.', 'An oar pushes against the water to move a boat.'],
 ['sail', 'The large piece of cloth that catches wind to move a boat.', 'A sail catches the wind and helps move a boat.'],
 ['pier', 'A platform that extends from the shore over the water.', 'A pier extends out over water from the shore.'],
];

const tutorialQuestions: QuizQuestion[] = clues.map(([answer,prompt,explanation],index)=>({
 id:`crossword-tutorial-${index+1}`,
 type:'crosswordGame',
 difficulty:'easy',
 answer,
 prompt,
 explanation,
 timeLimitSeconds:0,
}));

export function createCrosswordTutorial() {
 return createConnectedCrossword(tutorialQuestions,'easy',()=>0);
}
