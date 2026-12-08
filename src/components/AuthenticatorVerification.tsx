import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';

const authenticatorName = 'LingoQuest authenticator';
const rawSvgPrefix = 'data:image/svg+xml;utf-8,';

function authenticatorQr(source: string) {
  if (!source.startsWith(rawSvgPrefix)) return source;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source.slice(rawSvgPrefix.length));
}

function AuthenticatorCode({ busy, label, onVerify }: {
  busy: boolean;
  label: string;
  onVerify: (code: string) => Promise<void>;
}) {
  const [code, setCode] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy && /^\d{6}$/.test(code)) void onVerify(code);
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm font-semibold">
        Authenticator code
        <input
          autoFocus
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={code}
          onChange={event => setCode(event.target.value.replace(/\D/g, ''))}
          className="mt-1 block min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3 text-lg tracking-widest text-slate-950"
        />
      </label>
      <button type="submit" disabled={busy || code.length !== 6}
        className="min-h-11 rounded-lg bg-sky-700 px-4 font-semibold text-white disabled:opacity-50">
        {busy ? 'Verifying…' : label}
      </button>
    </form>
  );
}

export function AuthenticatorChallenge({ onSignOut }: { onSignOut: () => void }) {
  const [factors, setFactors] = useState<{ id: string; name: string }[]>([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    void supabase?.auth.mfa.listFactors().then(({ data, error }) => {
      if (!active) return;
      if (error || !data.totp.length) {
        setError('No available authenticator was found. Sign out and try again.');
      } else {
        setFactors(data.totp.map(({ id, friendly_name }, index) => ({
          id, name: friendly_name || 'Authenticator ' + (index + 1),
        })));
        setSelected(data.totp[0].id);
      }
    }).catch(() => {
      if (active) setError('Could not load authenticators. Sign out and try again.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function verify(code: string) {
    if (!supabase || !selected || busy) return;
    setError('');
    setBusy(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: selected, code });
      if (error) throw error;
    } catch {
      setError('Verification failed. Enter the current code from your authenticator and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="grid min-h-screen place-items-center bg-[#071527] p-6">
      <section className="w-full max-w-md space-y-4 rounded-2xl border border-sky-300 bg-white p-6 text-slate-900" aria-labelledby="authenticator-challenge-title">
        <ShieldCheck aria-hidden="true" className="text-sky-700" />
        <h1 id="authenticator-challenge-title" className="font-display text-2xl font-bold">Verify your sign-in</h1>
        <p className="text-sm leading-relaxed">Open your authenticator app and enter the current six-digit LingoQuest code.</p>
        {loading && <p role="status">Loading your authenticator…</p>}
        {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
        {factors.length > 1 && (
          <label className="block text-sm font-semibold">
            Authenticator
            <select value={selected} onChange={event => setSelected(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3">
              {factors.map(factor => <option key={factor.id} value={factor.id}>{factor.name}</option>)}
            </select>
          </label>
        )}
        {selected && <AuthenticatorCode busy={busy} label="Verify sign-in" onVerify={verify} />}
        <button type="button" disabled={busy} onClick={onSignOut} className="min-h-11 text-sm font-semibold text-sky-800 underline">Sign out</button>
      </section>
    </main>
  );
}

export function DivisionAuthenticatorSettings({ onChanged }: { onChanged?: () => void }) {
  const [factors, setFactors] = useState<{ id: string; friendly_name?: string }[] | null>(null);
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void supabase?.auth.mfa.listFactors().then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Could not check your authenticator. Reopen Account Settings to try again.');
      else setFactors(data.totp);
    });
    return () => { active = false; };
  }, []);

  async function begin() {
    if (!supabase || busy) return;
    setError('');
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      const names = new Set(data.totp.map(factor => factor.friendly_name));
      let name = authenticatorName;
      for (let suffix = 2; names.has(name); suffix += 1) name = `${authenticatorName} ${suffix}`;
      for (const factor of data.all) {
        if (factor.status === 'unverified' && factor.factor_type === 'totp' && factor.friendly_name === name) {
          const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
          if (error) throw error;
        }
      }
      const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp', friendlyName: name, issuer: 'LingoQuest',
      });
      if (enrollError) throw enrollError;
      setSetup({ id: enrolled.id, qr: authenticatorQr(enrolled.totp.qr_code), secret: enrolled.totp.secret });
    } catch {
      setError('Could not start authenticator setup. Try again or contact the Supabase project owner.');
    } finally {
      setBusy(false);
    }
  }
  async function activate(code: string) {
    if (!supabase || !setup || busy) return;
    setError('');
    setBusy(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: setup.id, code });
      if (error) throw error;
      setSetup(null);
      const result = await supabase.auth.mfa.listFactors();
      setFactors(result.data?.totp ?? null);
      if (result.error) setError('Authenticator activated. Reopen Account Settings to refresh its status.');
      onChanged?.();
    } catch {
      setError('The code could not be verified. Check your authenticator and try the current code.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 rounded-xl border border-sky-200 bg-white p-5 text-slate-900" aria-labelledby="division-authenticator-title">
      <h2 id="division-authenticator-title" className="font-display text-lg font-bold">Authenticator app</h2>
      {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
      {setup ? (
        <>
          <p className="text-sm">Scan this QR code with your authenticator app, then enter its current six-digit code. Keep the QR code and setup key private.</p>
          <img src={setup.qr} width={184} height={184} className="rounded-lg border border-slate-200" alt="QR code for your LingoQuest authenticator" />
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-sky-800">Enter a setup key manually</summary>
            <code className="mt-2 block break-all select-all">{setup.secret}</code>
          </details>
          <AuthenticatorCode busy={busy} label="Activate authenticator" onVerify={activate} />
          <button type="button" disabled={busy} onClick={() => { setSetup(null); setError(''); }}
            className="min-h-11 text-sm font-semibold text-sky-800 underline">Cancel setup</button>
        </>
      ) : factors?.length ? (
        <>
          <p className="text-sm text-emerald-800">Two-factor authentication is active.</p>
          <ul className="divide-y divide-slate-200">
            {factors.map(factor => <li key={factor.id} className="py-2 text-sm">
              {factor.friendly_name || 'Authenticator'}
            </li>)}
          </ul>
          <button type="button" disabled={busy} onClick={() => void begin()}
            className="min-h-11 rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? 'Please wait…' : 'Add backup authenticator'}
          </button>
        </>
      ) : factors ? (
        <>
          <p className="text-sm">Add a second verification step to protect your division administrator account.</p>
          <button type="button" disabled={busy} onClick={() => void begin()}
            className="min-h-11 rounded-lg bg-sky-700 px-4 font-semibold text-white disabled:opacity-50">
            {busy ? 'Preparing setup…' : 'Set up authenticator'}
          </button>
        </>
      ) : !error && <p role="status" className="text-sm">Checking authenticator status…</p>}
    </section>
  );
}
