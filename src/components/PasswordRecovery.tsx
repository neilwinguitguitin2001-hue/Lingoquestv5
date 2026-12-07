import React, {useEffect, useRef, useState} from 'react';
import {supabase} from '../lib/supabase';
import {InabelHeaderStrip} from './InabelHeaderStrip';

export async function requestRecovery(email: string) {
  if (!supabase) throw new Error('Password recovery is unavailable. Please contact your teacher or site administrator.');
  const {error} = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {redirectTo: `${window.location.origin}/auth/reset-password`});
  if (error) throw new Error('The reset request could not be sent. Please try again later or contact the site administrator.');
}

export function RecoveryRequest({onClose}: {onClose: () => void}) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await requestRecovery(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request reset.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="recovery-title"
      className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-3xl border border-sky-400/40 bg-[#091f3c] p-0 text-white shadow-xl backdrop:bg-slate-950/75"
    >
      <InabelHeaderStrip variant="royal" label="Account recovery" />
      <div className="space-y-4 p-6">
        <h2 id="recovery-title" className="text-xl font-bold">Reset your password</h2>
        <p className="text-sm text-sky-100">Enter the email registered with your account. Use the secure link in your email to choose a new password.</p>
        {error && <p role="alert" className="text-rose-200">{error}</p>}
        {sent ? (
          <p role="status" className="text-emerald-200">If an account exists for this email and delivery is available, you will receive a reset link. Check your spam folder. This message does not confirm inbox delivery.</p>
        ) : (
          <form className="space-y-4" onSubmit={submit}>
            <label className="block text-sm">
              Registered email
              <input
                autoFocus
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                className="mt-2 block w-full rounded-xl border border-sky-300/50 bg-[#05152b] p-3"
              />
            </label>
            <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-sky-500 px-4 py-2 font-bold disabled:opacity-50">
              {busy ? 'Requesting…' : 'Send reset link'}
            </button>
          </form>
        )}
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="min-h-11 rounded-xl border border-sky-300/40 px-4 hover:bg-white/10"
        >
          Back to sign in
        </button>
      </div>
    </dialog>
  );
}

export function PasswordResetPage() {
  const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
  useEffect(()=>{let active=true;void (async()=>{if(!supabase){if(active)setError('Recovery is unavailable.');return;}const linkError = new URLSearchParams(window.location.hash.slice(1)).get('error') || new URLSearchParams(window.location.search).get('error');if(linkError){if(active)setError('This reset link is invalid or expired. Return to sign in and request a new link.');return;}const {data,error}=await supabase.auth.getUser();if(!active)return;if(error||!data.user){setError('This reset link is invalid or expired. Return to sign in and request a new link.');return;}setReady(true);window.history.replaceState(null,'','/auth/reset-password');})();return()=>{active=false;};},[]);
  return <main className="min-h-screen bg-[#07192f] text-white flex items-center justify-center p-4"><section className="w-full max-w-md rounded-3xl border border-sky-400/40 overflow-hidden"><InabelHeaderStrip variant="royal" label="Secure password reset"/><div className="p-6 space-y-4"><h1 className="text-2xl font-bold">Choose a new password</h1>{error&&<p role="alert" className="text-rose-200">{error}</p>}{done?<p role="status" className="text-emerald-200">Your login password has been updated. Sign in with your new password.</p>:ready?<form className="space-y-4" onSubmit={async e=>{e.preventDefault();if(busy)return;if(password.length<8){setError('Use at least 8 characters.');return;}if(password!==confirm){setError('The passwords do not match.');return;}setBusy(true);setError('');try{if(!supabase)throw new Error();const {error}=await supabase.auth.updateUser({password});if(error)throw error;await supabase.auth.signOut({scope:'local'}).catch(()=>{});setPassword('');setConfirm('');setDone(true);setReady(false);}catch{setError('Password could not be updated. Check password requirements or request a new reset link.');}finally{setBusy(false);}}}><p className="text-sm text-sky-100">Use at least 8 characters. Your password updates only after the secure request succeeds.</p><label className="block">New password<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} className="block w-full mt-2 rounded-xl bg-[#05152b] border border-sky-300/50 p-3"/></label><label className="block">Confirm new password<input type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)} className="block w-full mt-2 rounded-xl bg-[#05152b] border border-sky-300/50 p-3"/></label><button disabled={busy} className="min-h-11 rounded-xl bg-sky-500 px-4 py-2 font-bold disabled:opacity-50">{busy?'Updating…':'Save new password'}</button></form>:!error&&<p role="status">Checking your secure link…</p>}<a href="/" className="inline-flex items-center min-h-11 text-sky-200 underline">Return to sign in</a></div></section></main>;
}
