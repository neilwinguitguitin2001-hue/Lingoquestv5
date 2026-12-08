import type { QuizQuestion } from '../../types/lingoquest';

export const normalizeHuntTarget = (value: string) => value.trim().toLowerCase();

export function pictureHuntTargets(question: QuizQuestion): { label: string; answer: string }[] | undefined {
 const graphic = question.sourceGraphic;
 const options = question.pictureOptions ?? [];
 // Only location tasks with an authored map can use its labels as answers.
 // Reading a value or interpreting evidence still requires a separate choice.
 if (!graphic?.transcript?.startsWith('Campus map.') || graphic.quizVisual ||
  !/^(?:What place is|Select the place) directly above the gate on the map[?.]$/i.test(question.prompt) ||
  options.length < 2 || options.some(option => option.sourceGraphic || option.sourceImageUrl || option.caption)) return undefined;

 const labels = options.map(option => graphic.labels?.filter(label =>
  normalizeHuntTarget(label.text) === normalizeHuntTarget(option.label)) ?? []);
 if (labels.some(matches => matches.length !== 1) || new Set(labels.map(matches => matches[0])).size !== options.length) return undefined;
 return options.map((option, index) => ({ label: labels[index][0].text, answer: option.label }));
}
