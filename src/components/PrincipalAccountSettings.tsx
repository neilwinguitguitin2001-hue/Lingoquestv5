import { useEffect, useRef, useState, type FormEvent } from 'react';
import { KeyRound, Mail, School, UserRound } from 'lucide-react';
import {
  changePrincipalCredential, correctionLabels, demoEmail, principalRpc,
  type CorrectionField, type PrincipalSettings,
} from '../services/principalSettingsService';
import { requestRecovery } from './PasswordRecovery';

const panel = 'space-y-4 rounded-2xl border border-sky-200 bg-white p-4 sm:p-6';
const field = 'mt-1.5 block min-h-11 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-700';
const save = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-800 px-4 py-2 text-sm font-bold text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:opacity-50';
const dateLabel = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });

export function PrincipalAccountSettings({ accountId, openHelp = false, isTeacher = false, isDivision = false, onProfileSaved }: {
  accountId: string;
  openHelp?: boolean;
  isTeacher?: boolean;
  isDivision?: boolean;
  onProfileSaved: (settings: PrincipalSettings) => void;
}) {
  const [settings, setSettings] = useState<PrincipalSettings | null>(null);
  const [department, setDepartment] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [nextEmail, setNextEmail] = useState('');
  const [passwordVerification, setPasswordVerification] = useState({ factorId: '', code: '' });
  const [emailVerification, setEmailVerification] = useState({ factorId: '', code: '' });
  const [correctionField, setCorrectionField] = useState<CorrectionField>('employee_id');
  const [details, setDetails] = useState('');
  const [task, setTask] = useState('');
  const [feedback, setFeedback] = useState<{ area: string; message: string; error?: boolean } | null>(null);
  const [revision, setRevision] = useState(0);
  const helpHeading = useRef<HTMLHeadingElement>(null);
  const settingsReady = settings !== null;

  useEffect(() => {
    if (!openHelp) return;
    helpHeading.current?.focus({ preventScroll: true });
    helpHeading.current?.scrollIntoView({ block: 'start' });
  }, [openHelp, settingsReady]);

  useEffect(() => {
    let active = true;
    principalRpc<PrincipalSettings>('staff_account_settings').then(data => {
      if (!active) return;
      if (!data || (!isDivision && !data.school)) throw new Error();
      setSettings(data);
      setDepartment(data.department ?? '');
      setName(data.display_name);
      setContact(data.contact_number ?? '');
      const factorId = data.authenticators?.[0]?.id ?? '';
      setPasswordVerification({ factorId, code: '' });
      setEmailVerification({ factorId, code: '' });
    }).catch(() => {
      if (active) setFeedback({ area: 'load', message: 'Account settings could not be loaded.', error: true });
    });
    return () => { active = false; };
  }, [accountId, isDivision, revision]);

  async function run(event: FormEvent<HTMLFormElement>, area: string, operation: () => Promise<string>) {
    event.preventDefault();
    if (task) return;
    setTask(area);
    setFeedback(null);
    try { setFeedback({ area, message: await operation() }); }
    catch (error) {
      setFeedback({ area, message: error instanceof Error ? error.message : 'Try again in a moment.', error: true });
    } finally { setTask(''); }
  }

  function feedbackFor(area: string) {
    if (feedback?.area !== area) return null;
    return <p role={feedback.error ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${feedback.error
      ? 'bg-rose-50 text-rose-900' : 'bg-emerald-50 text-emerald-950'}`}>{feedback.message}</p>;
  }

  return (
    <div className="space-y-4" aria-labelledby={isDivision ? 'division-account-heading' : 'staff-credentials-heading'}>
      {!isDivision && <h2 id="staff-credentials-heading" className="font-display text-2xl font-bold">Account Settings</h2>}
      {!settings && (feedback?.area === 'load' ? <div className={panel}>
        {feedbackFor('load')}
        <button type="button" className={save} onClick={() => { setFeedback(null); setRevision(value => value + 1); }}>Try again</button>
      </div> : <p role="status" className="text-sm text-slate-600">Loading your settings…</p>)}
      {settings && <>
        <div className={`grid items-start gap-4 ${isDivision ? '' : 'lg:grid-cols-2'}`}>
          <section className={panel} aria-labelledby="principal-profile">
            <h2 id="principal-profile" className="flex items-center gap-2 font-display text-xl font-bold"><UserRound size={20} className="text-sky-700" aria-hidden="true" /> Profile</h2>
            <form className="space-y-3" onSubmit={event => void run(event, 'profile', async () => {
              const data = await principalRpc<PrincipalSettings>('staff_update_profile', {
                p_display_name: name.trim(), p_department: isTeacher ? department.trim() : null, p_contact_number: contact.replace(/[\s()-]/g, ''),
              });
              setSettings(data); setName(data.display_name); setContact(data.contact_number ?? '');
              onProfileSaved(data);
              return 'Profile updated.';
            })}>
              <label className="block text-sm font-semibold">Display name
                <input className={field} value={name} onChange={event => setName(event.target.value)} autoComplete="name" minLength={2} maxLength={120} required />
              </label>
              {!isDivision && <label className="block text-sm font-semibold">Contact number (optional)
                <input className={field} value={contact} onChange={event => setContact(event.target.value)} type="tel" autoComplete="tel" maxLength={28} />
              </label>}
              {isTeacher && <label className="block text-sm font-semibold">Department
                <input className={field} value={department} onChange={event => setDepartment(event.target.value)} maxLength={120} />
              </label>}
              <p className="text-sm text-slate-600">Username <strong className="text-slate-900">{settings.username}</strong></p>
              {feedbackFor('profile')}
              <button className={save} type="submit" disabled={Boolean(task)}>{task === 'profile' ? 'Saving…' : 'Save profile'}</button>
            </form>
          </section>

          {!isDivision && <section className={panel} aria-labelledby="principal-assignment">
            <h2 id="principal-assignment" className="flex items-center gap-2 font-display text-xl font-bold"><School size={20} className="text-sky-700" aria-hidden="true" /> School assignment</h2>
            <dl className="grid gap-3 rounded-xl bg-sky-50 p-3 text-sm sm:grid-cols-2">
              {[
                ['School', settings.school], ['Role', isTeacher ? 'Teacher' : 'School Principal'],
                ['Approval status', 'Approved'], ['Employee ID', settings.employee_id || 'Unavailable'],
                ...(isTeacher ? [['Class code', settings.class_code || 'Unavailable']] : []),
              ].map(([label, value]) => <div key={label}><dt className="text-slate-600">{label}</dt><dd className="break-words font-semibold">{value}</dd></div>)}
            </dl>
            {!isTeacher && <details className="rounded-xl border border-sky-200 p-3">
              <summary className="cursor-pointer py-1 text-sm font-bold text-sky-950">Request a correction</summary>
              <form className="mt-3 space-y-3" onSubmit={event => void run(event, 'correction', async () => {
                await principalRpc('principal_submit_correction', { p_field: correctionField, p_details: details.trim() });
                setDetails('');
                setSettings(await principalRpc<PrincipalSettings>('staff_account_settings'));
                return 'Request sent to the Division Admin.';
              })}>
                <label className="block text-sm font-semibold">Detail to correct
                  <select className={field} value={correctionField} onChange={event => setCorrectionField(event.target.value as CorrectionField)}>
                    {Object.entries(correctionLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-semibold">What needs to change?
                  <textarea className={field} rows={3} minLength={5} maxLength={500} value={details} onChange={event => setDetails(event.target.value)} required />
                </label>
                {feedbackFor('correction')}
                <button type="submit" className={save} disabled={Boolean(task)}>{task === 'correction' ? 'Sending…' : 'Send request'}</button>
              </form>
            </details>}
            {settings.requests.length > 0 && <ul aria-label="Correction requests" className="space-y-2">
              {settings.requests.map(request => (
                <li className="rounded-xl bg-slate-50 p-3 text-sm" key={request.id}>
                  <p className="font-semibold">{correctionLabels[request.field]} · {request.responded_at ? 'Responded' : 'Pending'}</p>
                  <p className="text-slate-600">{dateLabel.format(new Date(request.requested_at))}</p>
                  {request.response && <p className="mt-1 break-words">{request.response}</p>}
                </li>
              ))}
            </ul>}
          </section>}
        </div>

        <section className={panel} aria-labelledby="principal-security">
          <h2 id="principal-security" className="font-display text-xl font-bold">Sign-in and security</h2>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <details className="rounded-xl border border-sky-200 px-3 py-2">
              <summary className="cursor-pointer py-2 font-bold text-sky-950"><KeyRound className="mr-2 inline" size={17} aria-hidden="true" />Change password</summary>
              <form className="space-y-3 py-2" onSubmit={event => void run(event, 'password', async () => {
                if (nextPassword !== confirmation) throw new Error('The new passwords do not match.');
                if (password === nextPassword) throw new Error('Choose a different password.');
                await changePrincipalCredential(accountId, password, { password: nextPassword }, passwordVerification);
                setPasswordVerification(previous => ({ ...previous, code: '' }));
                setPassword(''); setNextPassword(''); setConfirmation('');
                return 'Password updated.';
              })}>
                <label className="block text-sm font-semibold">Current password
                  <input className={field} type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required />
                </label>
                <label className="block text-sm font-semibold">New password
                  <input className={field} type="password" autoComplete="new-password" minLength={8} value={nextPassword} onChange={event => setNextPassword(event.target.value)} required />
                </label>
                <label className="block text-sm font-semibold">Confirm new password
                  <input className={field} type="password" autoComplete="new-password" minLength={8} value={confirmation} onChange={event => setConfirmation(event.target.value)} required />
                </label>
                <CredentialAuthenticator factors={settings.authenticators} value={passwordVerification} onChange={setPasswordVerification} />
                {feedbackFor('password')}
                <button type="submit" className={save} disabled={Boolean(task)}>{task === 'password' ? 'Saving…' : 'Change password'}</button>
              </form>
            </details>
            <div className="space-y-3 rounded-xl border border-sky-200 p-3">
              <h3 className="flex items-center gap-2 font-bold text-sky-950"><Mail size={18} aria-hidden="true" /> Sign-in email</h3>
              <p className="break-words text-sm">{settings.email} · {settings.email_verified ? 'Verified' : 'Verification pending'}</p>
              {settings.pending_email && <p className="break-words rounded-xl bg-amber-50 p-3 text-sm text-amber-950">Awaiting confirmation for {settings.pending_email}.</p>}
              {demoEmail(settings.email) ? <p className="text-sm text-slate-600">This sample account uses password sign-in.</p> :
                <details>
                  <summary className="cursor-pointer py-1 text-sm font-bold text-sky-950">Change sign-in email</summary>
                  <form className="mt-2 space-y-3" onSubmit={event => void run(event, 'email', async () => {
                    const email = nextEmail.trim().toLowerCase();
                    if (email === settings.email.toLowerCase()) throw new Error('Enter a different email address.');
                    await changePrincipalCredential(accountId, emailPassword, { email }, emailVerification);
                    setEmailVerification(previous => ({ ...previous, code: '' }));
                    setSettings({ ...settings, pending_email: email }); setEmailPassword(''); setNextEmail('');
                    return 'Check your email inboxes for confirmation instructions.';
                  })}>
                    <label className="block text-sm font-semibold">New email
                      <input className={field} type="email" autoComplete="email" value={nextEmail} onChange={event => setNextEmail(event.target.value)} required />
                    </label>
                    <label className="block text-sm font-semibold">Current password
                      <input className={field} type="password" autoComplete="current-password" value={emailPassword} onChange={event => setEmailPassword(event.target.value)} required />
                    </label>
                    <CredentialAuthenticator factors={settings.authenticators} value={emailVerification} onChange={setEmailVerification} />
                    {feedbackFor('email')}
                    <button type="submit" className={save} disabled={Boolean(task)}>{task === 'email' ? 'Sending…' : 'Send confirmation'}</button>
                  </form>
                </details>}
              {settings.email_verified && !demoEmail(settings.email) && (
                <form onSubmit={event => void run(event, 'recovery', async () => {
                  await requestRecovery(settings.email);
                  return 'Reset link requested. Check your email and spam folder.';
                })}>
                  {feedbackFor('recovery')}
                  <button type="submit" disabled={Boolean(task)} className="min-h-11 text-sm font-bold text-sky-900 underline">{task === 'recovery' ? 'Requesting…' : 'Send password reset link'}</button>
                </form>
              )}
            </div>
          </div>
        </section>
      </>}
      {!isTeacher && !isDivision && <section className={panel} aria-labelledby="principal-help">
        <h2 id="principal-help" ref={helpHeading} tabIndex={-1} className="scroll-mt-36 font-display text-xl font-bold">Principal help</h2>
        <dl className="space-y-3 text-sm">
          <div><dt className="font-semibold">Where do I review teachers?</dt><dd className="text-slate-600">Open Applications in your school dashboard. Search Application history to see previous decisions.</dd></div>
          <div><dt className="font-semibold">What can I see in Reports?</dt><dd className="text-slate-600">Monthly school summaries show aggregate activity. Small-group figures are withheld from the screen and exports.</dd></div>
        </dl>
        <a href="#legal/privacy" className="inline-flex min-h-11 items-center font-semibold text-sky-800 underline underline-offset-4">Privacy Notice</a>
      </section>}
    </div>
  );
}

function CredentialAuthenticator({ factors, value, onChange }: {
  factors: PrincipalSettings['authenticators'];
  value: { factorId: string; code: string };
  onChange: (value: { factorId: string; code: string }) => void;
}) {
  if (!factors?.length) return null;
  return <>
    {factors.length > 1 && <label className="block text-sm font-semibold">Authenticator
      <select className={field} value={value.factorId} onChange={event => onChange({ factorId: event.target.value, code: '' })}>
        {factors.map(factor => <option key={factor.id} value={factor.id}>{factor.name}</option>)}
      </select>
    </label>}
    <label className="block text-sm font-semibold">Authenticator code
      <input className={field} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
        value={value.code} onChange={event => onChange({ ...value, code: event.target.value })} required />
    </label>
  </>;
}
