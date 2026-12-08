import { useEffect, useState, type FormEvent } from 'react';
import { requestEmailCode, verifyEmailCode, type OtpPurpose } from '../services/emailOtp';
import type { UserAccount } from '../types/lingoquest';

const field = 'mt-1 block w-full rounded-xl border border-[#193B66] bg-[#0B2340] p-3 text-base text-white';
const link = 'min-h-11 text-sm font-semibold text-sky-200 underline disabled:opacity-50';

export function EmailOtpPanel({ purpose, role, initialEmail = '', onSuccess, onCancel, initiallySent = false }: {
  purpose: OtpPurpose;
  role: 'student' | 'teacher' | 'admin';
  initialEmail?: string;
  initiallySent?: boolean;
  onSuccess: (account: UserAccount | null) => void;
  onCancel: () => void;
}) {
  const registration = purpose === 'registration';
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(initiallySent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(initiallySent ? 60 : 0);
  const showCode = registration || sent;

  useEffect(() => {
    if (!wait) return;
    const timer = window.setTimeout(() => setWait(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function send() {
    if (busy || wait) return;
    setBusy(true);
    setError('');
    try {
      await requestEmailCode(email, purpose);
      setSent(true);
      setWait(60);
      setCode('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to request a code.');
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!showCode) {
      await send();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const account = await verifyEmailCode(email, code, purpose, role);
      setCode('');
      onSuccess(account);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Verification could not finish.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-sky-400/30 bg-[#07172C] p-4 text-white" aria-labelledby="email-code-title">
      <h3 id="email-code-title" className="text-lg font-bold">{registration ? 'Verify your email' : 'Sign in with email code'}</h3>
      <p className="text-sm text-slate-300">{registration
        ? 'Use the email address registered for your account and the code you already received. You can also use the verification link in that email.'
        : 'Request a new sign-in code using the email address registered for your account.'}</p>
      {error && <p role="alert" className="text-sm text-rose-200">{error}</p>}
      <form className="space-y-3" onSubmit={submit}>
        <label className="block text-sm font-semibold text-slate-300">Registered email
          <input type="email" autoComplete="email" required maxLength={200} readOnly={!registration && sent}
            value={email} onChange={event => { setEmail(event.target.value); setCode(''); setSent(false); setError(''); }} className={field} />
        </label>
        {sent && <p role="status" className="text-sm text-emerald-200">Check your inbox and spam folder. Use the newest email you received.</p>}
        {showCode && <label className="block text-sm font-semibold text-slate-300">
          {registration ? 'Email verification code' : 'Email sign-in code'}
          <input type="text" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6,10}"
            minLength={6} maxLength={10} value={code} onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ''))}
            className={`${field} tracking-widest`} />
        </label>}
        <button disabled={busy} className="min-h-11 w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
          {busy ? 'Please wait…' : showCode ? 'Verify code' : 'Send email code'}
        </button>
      </form>
      {(registration || sent) && <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy || wait > 0 || !email.trim()} onClick={() => void send()} className={link}>
          {wait ? `Resend in ${wait}s` : registration ? 'Resend verification email' : 'Resend code'}
        </button>
        {!registration && <button type="button" disabled={busy} onClick={() => { setSent(false); setCode(''); setError(''); }} className={link}>Change email</button>}
      </div>}
      <button type="button" disabled={busy} onClick={onCancel} className={link}>Return to password sign-in</button>
    </section>
  );
}
