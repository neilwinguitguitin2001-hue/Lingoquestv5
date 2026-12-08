import type { QuizQuestion } from '../types/lingoquest';

export function masterEvidenceChoices(question: QuizQuestion): string[] {
  const visual = question.sourceGraphic?.quizVisual;
  if (visual?.kind === 'panels') {
    return visual.panels.map(panel => `${panel.label}: ${panel.text}`);
  }
  if (question.analogyPair || question.assessmentStyle === 'restore-excerpt') return [];
  const passage = visual?.kind === 'notice' ? visual.message : question.contextSentence;
  if (!passage) return [];
  const sentences = passage.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) ?? [];
  const choices = [...new Set(sentences.map(sentence => sentence.trim()).filter(sentence => sentence.length >= 12))];
  return choices.length >= 2 && choices.length <= 6 ? choices : [];
}

export function MasterQuizEvidence({ choices, selected, onSelect, locked }: {
  choices: string[];
  selected: string;
  onSelect: (value: string) => void;
  locked: boolean;
}) {
  if (!choices.length) return null;

  return (
    <fieldset disabled={locked} className="space-y-2 rounded-xl border border-teal-200 bg-teal-50 p-3">
      <legend className="px-1 text-sm font-bold text-teal-950">Choose the detail that supports your answer</legend>
      <div className="grid gap-2">
        {choices.map(clue => (
          <button key={clue} type="button" aria-pressed={selected === clue} onClick={() => onSelect(clue)}
            className="min-h-11 rounded-lg border-2 border-teal-200 bg-white px-3 py-2 text-left text-sm text-slate-900 hover:border-teal-700 aria-pressed:border-teal-700 aria-pressed:bg-teal-100">
            {clue}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function masterEvidenceFeedback(choices: string[], selected: string, original: QuizQuestion, explanation?: string) {
  if (!selected) return undefined;
  const visual = original.sourceGraphic?.quizVisual;
  if (visual?.kind === 'panels' && visual.focus?.length) {
    return visual.focus.includes(choices.indexOf(selected))
      ? 'You selected a supporting detail.' : 'Review which panel supports the answer.';
  }

  // Only give a correctness judgment when the reviewed explanation explicitly quotes one of the offered details.
  const quoted = [...(explanation ?? '').matchAll(/[“"]([^”"]+)[”"]/g)].map(match => match[1].trim());
  const confirmed = choices.filter(choice => quoted.includes(choice) || quoted.includes(choice.replace(/[.!?]+$/, '')));
  if (confirmed.length === 1) {
    return selected === confirmed[0] ? 'You selected a supporting detail.' : `The explanation points to this detail: ${confirmed[0]}`;
  }
  return `Evidence you selected: ${selected}`;
}
