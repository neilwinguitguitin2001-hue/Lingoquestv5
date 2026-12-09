import { LingoQuestLogo } from './LingoQuestLogo';

export function QuizAccessNotice({ status, message, onBack, onSignIn }: {
  status: 401 | 403;
  message: string;
  onBack: () => void;
  onSignIn: () => void;
}) {
  return (
    <section className="mx-auto my-8 max-w-xl rounded-2xl border border-sky-200 bg-white p-6 text-slate-900 sm:p-8">
      <LingoQuestLogo size="sm" textColor="dark" showTagline={false} />
      <h1 className="mt-4 font-display text-3xl font-bold" tabIndex={-1} ref={heading => { heading?.focus(); }}>
        {status === 403 ? 'You don’t have access' : 'Sign in again'}
      </h1>
      <p className="mt-3">{message}</p>
      <button type="button" className="mt-5 min-h-11 rounded-lg bg-sky-800 px-4 font-bold text-white"
        onClick={status === 403 ? onBack : onSignIn}>
        {status === 403 ? 'Back to dashboard' : 'Return to sign-in'}
      </button>
    </section>
  );
}
