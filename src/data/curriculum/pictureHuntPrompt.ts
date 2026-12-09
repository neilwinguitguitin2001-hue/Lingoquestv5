import type { QuizQuestion } from '../../types/lingoquest';

const publishedVisualPrompts: Readonly<Record<string, string>> = {
 'g8-q2-m1-revised-edited-1-pictureHunt': 'How many Adventure books were borrowed? Use the vertical scale.',
 'g8-q2-m1-revised-edited-4-pictureHunt': 'Select the place directly above the gate on the map.',
 'g8-q2-m1-revised-edited-5-pictureHunt': 'What is the total enrollment for Section Rose?',
 'g8-q2-m1-revised-edited-7-pictureHunt': 'Which of these activities is connected to “School project” on the map?',
 'g8-q2-m1-revised-edited-10-pictureHunt': 'Which comparison is supported by the enrollment table shown?',
};

export function pictureHuntPrompt(question: QuizQuestion): string {
 const { id, prompt, sourceGraphic, sourceImageUrl } = question;
 if (question.type !== 'pictureHunt') return prompt;
 const visualPrompt = sourceGraphic && publishedVisualPrompts[id];
 if (visualPrompt) return visualPrompt;
 // These published questions provide a written notice as their evidence.
 if (sourceImageUrl || sourceGraphic?.quizVisual?.kind !== 'notice') return prompt;
 if (id.startsWith('g7-q3-m6-revised-edited-application-') && prompt === 'Which caption is a judgment about the pictured topic?') {
  return 'Which caption gives the writer’s personal impression of the topic?';
 }
 if (id.startsWith('g8-q2-m3-revised-edited-application-') && prompt.startsWith('Which difference in presentation is shown?')) {
  return 'Read the two descriptions. How do the sources present the information differently?';
 }
 return prompt;
}
