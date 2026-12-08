import { useEffect, useRef } from 'react';
import { ArrowRight, CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import type { QuizGameType } from '../types/lingoquest';

export type QuizAnswerOutcome = 'correct' | 'incorrect' | 'timeout';

const feedback = {
  correct: { title: 'Correct!', Icon: CheckCircle2, tone: 'border-emerald-300 bg-emerald-50 text-emerald-950', badge: 'bg-emerald-700 text-white' },
  incorrect: { title: 'Not quite', Icon: XCircle, tone: 'border-red-300 bg-red-50 text-red-950', badge: 'bg-red-700 text-white' },
  timeout: { title: 'Time’s up', Icon: Clock, tone: 'border-amber-300 bg-amber-50 text-amber-950', badge: 'bg-amber-300 text-amber-950' },
};

const hints: Record<QuizGameType, string> = {
  analogyMaster: 'On your next try, check which choice fits every part of the question.',
  pictureHunt: 'On your next try, read the question and check the evidence before answering.',
  missingPiece: 'On your next try, read the whole sentence with your choice in the blank.',
  crosswordGame: 'On your next try, check the clue and how many letters the answer needs.',
  typeHunter: 'On your next try, check both the meaning and spelling of the word.',
};

type Props = {
  outcome?: QuizAnswerOutcome;
  previewAnswer?: string;
  previewExplanation?: string;
  questionType: QuizGameType;
  isLastQuestion: boolean;
  onNext: () => void;
};

export function QuizAnswerFeedback({ outcome, previewAnswer, previewExplanation, questionType, isLastQuestion, onNext }: Props) {
  const result = outcome ? feedback[outcome] : undefined;
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!outcome || outcome === 'timeout' || !card.current) return;
    if (card.current.getBoundingClientRect().bottom > window.innerHeight) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      card.current.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'instant' : 'smooth' });
    }
  }, [outcome]);

  return <div className="min-h-36 sm:min-h-24">
    <div ref={card} className={result ? `lq-quiz-feedback flex flex-col gap-3 rounded-2xl border-2 p-3.5 sm:flex-row sm:items-center sm:justify-between ${result.tone}` : undefined}
      data-quiz-outcome={outcome}>
      <div role="status" aria-atomic="true">
        {result && <div className="flex items-start gap-3">
          <span className={`lq-quiz-feedback-icon relative grid size-10 shrink-0 place-items-center rounded-xl ${result.badge}`}>
            <result.Icon size={22} aria-hidden="true" />
            {outcome === 'correct' && <Sparkles size={16} aria-hidden="true" className="lq-quiz-sparkle absolute -right-2 -top-2 text-emerald-700" />}
          </span>
          <div className="min-w-0">
            <p className="font-display text-xl font-bold">{result.title}</p>
            {(previewAnswer || previewExplanation) ? <p className="mt-1 text-sm leading-snug">
              {previewAnswer && outcome !== 'correct' && <strong>Correct answer: {previewAnswer}. </strong>}
              {previewExplanation}
            </p> : outcome !== 'correct' && <p className="mt-1 text-sm leading-snug">{hints[questionType]}</p>}
          </div>
        </div>}
      </div>
      {result && <button type="button" onClick={onNext}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-slate-900 px-3 text-sm font-bold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 sm:self-center">
        {isLastQuestion ? 'View Quiz Results' : 'Next Question'} <ArrowRight size={16} aria-hidden="true" />
      </button>}
    </div>
  </div>;
}
