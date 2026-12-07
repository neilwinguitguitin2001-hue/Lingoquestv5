import { useEffect, useState, type FormEvent } from 'react';
import { correctionLabels, principalRpc, type DivisionCorrection } from '../services/principalSettingsService';

const field = 'mt-1 block min-h-11 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-slate-900';
const button = 'min-h-11 rounded-lg border border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-950 hover:bg-sky-50 disabled:opacity-50';

export function DivisionPrincipalCorrections() {
  const [requests, setRequests] = useState<DivisionCorrection[] | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [response, setResponse] = useState('');
  const [employeeNumber, setEmployeeNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setRequests(null); setError('');
    principalRpc<DivisionCorrection[]>('division_principal_corrections')
      .then(data => { if (active) setRequests(data); })
      .catch(() => { if (active) setError('Correction requests could not be loaded. Switch tabs and return to try again.'); });
    return () => { active = false; };
  }, []);

  async function send(event: FormEvent<HTMLFormElement>, request: DivisionCorrection) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setStatus(''); setError('');
    try {
      await principalRpc('division_respond_principal_correction', {
        p_request: request.id, p_response: response.trim(),
        p_employee_id: request.field === 'employee_id' ? employeeNumber.trim() || null : null,
      });
      setRequests(list => list?.filter(item => item.id !== request.id) ?? []);
      setCurrent(null); setResponse(''); setEmployeeNumber('');
      setStatus('Response saved.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The response could not be saved.');
    } finally { setBusy(false); }
  }

  return (
    <section className="space-y-3">
      <p className="text-sm text-slate-600">Review requests principals submit when an official account detail needs updating, such as an employee ID or school assignment.</p>
      <div className="space-y-3">
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
        {status && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{status}</p>}
        {!requests && !error && <p role="status" className="text-sm text-slate-600">Loading account requests…</p>}
        {requests?.length === 0 && <p className="text-sm text-slate-600">No pending principal account requests.</p>}
        {requests?.map(request => (
          <article className="space-y-3 rounded-xl border border-slate-200 p-3 text-sm" key={request.id}>
            <p className="font-bold">{request.principal} · {correctionLabels[request.field]}</p>
            <p className="text-slate-600">{request.school}</p>
            <p className="whitespace-pre-wrap break-words">{request.details}</p>
            {current === request.id ? <form className="space-y-3" onSubmit={event => void send(event, request)}>
              {request.field === 'employee_id' && <label className="block font-semibold">Verified employee ID (optional)
                <input className={field} maxLength={80} value={employeeNumber} onChange={event => setEmployeeNumber(event.target.value)} />
              </label>}
              <label className="block font-semibold">Response to principal
                <textarea className={field} required minLength={5} maxLength={500} rows={3} value={response} onChange={event => setResponse(event.target.value)} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={button} disabled={busy}>{busy ? 'Saving…' : 'Save response'}</button>
                <button type="button" className={button} disabled={busy} onClick={() => setCurrent(null)}>Cancel</button>
              </div>
            </form> : <button type="button" className={button} disabled={busy} onClick={() => {
              setCurrent(request.id); setResponse(''); setEmployeeNumber(''); setError(''); setStatus('');
            }}>Respond</button>}
          </article>
        ))}
      </div>
    </section>
  );
}
