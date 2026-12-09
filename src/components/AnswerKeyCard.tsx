import { reviewedQuizText, withReviewedQuizCopy } from '../data/curriculum/reviewedQuizCopy';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { PictureHuntOptionVisual, PictureHuntVisual } from './PictureHuntVisual';
import { PictureHuntQuestionImage } from './PictureHuntQuestionImage';
import { pictureHuntChoiceArt } from '../data/curriculum/pictureHuntEvidence';
import { SourceGraphic } from './SourceContent';
import type { QuizQuestion } from '../types/lingoquest';

export const answerModeLabels: Record<QuizQuestion['type'], string> = {
    analogyMaster: 'Master Quiz', missingPiece: 'Missing Piece', crosswordGame: 'Crossword',
    pictureHunt: 'Picture & Concept Hunt', typeHunter: 'Word Hunter',
  };

function AnswerKeyCard({ question: storedQuestion, number, moduleTitle, actions }: {
  question: QuizQuestion;
  number: number;
  moduleTitle: string;
  actions?: ReactNode;

}) {
  const question = withReviewedQuizCopy(storedQuestion);
  const { analogyPair, answer, contextSentence, difficulty, explanation, options, prompt, timeLimitSeconds } = question;
  const hint = question.hint && reviewedQuizText(question.id, question.hint);
  const pictures = question.pictureOptions ?? [];
  const choiceArt = pictureHuntChoiceArt(pictures);
  const context = contextSentence || hint;
  const normalize = (value: string) => value.trim().toLowerCase();
  const displayAnswer = question.pictureOptions?.find(option => option.id === answer)?.label ?? answer;

  return (
    <article className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-3 [overflow-wrap:anywhere] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-200 pb-3">
        <p className="text-sm font-semibold text-sky-950">Question {number} <span className="font-normal text-slate-600">· {answerModeLabels[question.type]}</span></p>
        <p className="text-sm text-slate-600"><span className="capitalize">{difficulty}</span> · {timeLimitSeconds}s</p>
      </div>
      <p className="text-base font-semibold leading-relaxed text-slate-950">{prompt}</p>
      {context && <div className="border-l-2 border-sky-300 pl-3 text-base leading-relaxed text-slate-700">
        <p className="text-sm font-semibold text-sky-900">{contextSentence ? 'Context' : 'Clue'}</p>
        <p className="whitespace-pre-line">{context}</p>
      </div>}
      {hint && contextSentence && hint !== contextSentence && (
        <p className="text-base leading-relaxed text-slate-700"><strong className="text-sm text-sky-900">Clue</strong><br />{hint}</p>
      )}
      {analogyPair && <p className="text-base leading-relaxed text-slate-700">
        {analogyPair.firstA} : {analogyPair.firstB} :: {analogyPair.secondC} : [?]
        {analogyPair.relationshipType && <span className="block text-sm">{analogyPair.relationshipType}</span>}
      </p>}
      {question.sourceGraphic ? (question.type === 'pictureHunt'
        ? <PictureHuntVisual block={question.sourceGraphic} questionClue />
        : <SourceGraphic block={question.sourceGraphic} />)
        : question.sourceImageUrl && <PictureHuntQuestionImage src={question.sourceImageUrl} description="Question illustration" />}
      {!!pictures.length && <ul aria-label="Picture choices" className="grid gap-3 min-[480px]:grid-cols-2">
        {pictures.map(option => {
          const correct = option.id === answer || normalize(option.label) === normalize(displayAnswer);
          return <li key={option.id} className={`min-w-0 space-y-2 rounded-lg border p-3 ${correct ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200'}`}>
            <PictureHuntOptionVisual option={option} art={choiceArt?.get(option.id)} />
            <p className="text-base font-semibold">{option.label}</p>
            {option.caption && <p className="text-sm leading-relaxed text-slate-700">{option.caption}</p>}
            {correct && <p className="text-sm font-semibold text-emerald-900">Correct choice</p>}
          </li>;
        })}
      </ul>}
      {pictures.length === 0 && !!options?.length && (
        <ol aria-label="Answer choices" className="grid gap-2 md:grid-cols-2">
          {options.map((option, index) => {
            const correct = normalize(option) === normalize(displayAnswer);
            return (
              <li key={index} className={`flex min-w-0 items-start gap-2 rounded-lg border px-3 py-2 text-base leading-relaxed ${correct ? 'border-emerald-300 bg-emerald-50 text-emerald-950' : 'border-slate-200 text-slate-700'}`}>
                <span className="shrink-0 font-semibold">{String.fromCharCode(65 + index)}.</span>
                <span className="min-w-0">{reviewedQuizText(question.id, option)}{correct && <strong className="block text-sm">Correct choice</strong>}</span>
              </li>
            );
          })}
        </ol>
      )}
      <div className="space-y-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-3">
        <p className="text-sm font-semibold text-emerald-900">Correct answer</p>
        <p className="whitespace-pre-line text-base font-bold leading-relaxed text-emerald-950">{reviewedQuizText(question.id, displayAnswer)}</p>
      </div>
      {explanation && <div className="space-y-1 text-base leading-relaxed text-slate-800">
        <p className="text-sm font-semibold text-slate-950">Explanation</p>
        <p className="whitespace-pre-line">{explanation}</p>
      </div>}
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </article>
  );
}

const answersPerPage = 5;

export function AnswerKeyList({ questions, moduleTitle, renderActions }: {
  questions: QuizQuestion[];
  moduleTitle: string;
  renderActions?: (question: QuizQuestion) => ReactNode;
}) {
  const [page, setPage] = useState(0);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const lastPage = Math.max(0, Math.ceil(questions.length / answersPerPage) - 1);
  const currentPage = Math.min(page, lastPage);
  const firstIndex = currentPage * answersPerPage;
  const visible = questions.slice(firstIndex, firstIndex + answersPerPage);
  const pageControl = 'min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-sky-900 disabled:opacity-45';

  function changePage(next: number) {
    setPage(next);
    resultsHeading.current?.focus();
    resultsHeading.current?.scrollIntoView({ block: 'start' });
  }

  const pagination = lastPage > 0 && <nav aria-label="Answer key pages" className="flex flex-wrap items-center gap-2">
    <button type="button" disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)} className={pageControl}>Previous</button>
    <p className="text-sm text-slate-700">Page {currentPage + 1} of {lastPage + 1}</p>
    <button type="button" disabled={currentPage === lastPage} onClick={() => changePage(currentPage + 1)} className={pageControl}>Next</button>
  </nav>;

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 ref={resultsHeading} tabIndex={-1} className="scroll-mt-4 text-sm font-semibold text-slate-700">
          {questions.length ? `Questions ${firstIndex + 1}–${firstIndex + visible.length} of ${questions.length}` : 'No questions in this mode'}
        </h3>
        {pagination}
      </div>
      {visible.map((question, index) => (
        <AnswerKeyCard key={question.id || index} question={question} number={firstIndex + index + 1}
          moduleTitle={moduleTitle} actions={renderActions?.(question)} />
      ))}
      {pagination}
    </section>
  );
}
