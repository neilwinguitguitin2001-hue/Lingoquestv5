import { useEffect, useId, useRef, useState } from 'react';
import { staffOperation } from '../services/staffOperations';
import { InabelHeaderStrip } from './InabelHeaderStrip';

type Account = {
  id: string;
  name: string;
  school: string | null;
  role: 'student' | 'teacher' | 'admin';
  status: 'pending' | 'approved' | 'suspended' | 'rejected';
  can_manage_access: boolean;
};
type DirectoryPage = { accounts: Account[]; more: boolean };
type Action = 'suspend' | 'restore' | 'archive' | 'delete';
const roles = { student: 'Student', teacher: 'Teacher', admin: 'Administrator' };
const actions = { suspend: 'Suspend', restore: 'Restore access', archive: 'Archive', delete: 'Delete permanently' };
const control = 'min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-700 disabled:opacity-50';
const pageSize = 25;

export function DivisionAccountDirectory({ onAccessChange }: {
  onAccessChange: (id: string, action: Exclude<Action, 'delete'>, reason?: string) => Promise<boolean>;
}) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<DirectoryPage>();
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState<{ account: Account; action: Action }>();
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialogTitle = useId();
  useEffect(() => {
    if (!selection) return;
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, [selection]);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      staffOperation<DirectoryPage>('division_account_directory', {
        p_search: search.trim(), p_role: role || null, p_status: status || null, p_offset: page * pageSize,
      }).then(result => {
        if (active) setData(result);
      }).catch(() => {
        if (active) setLoadError('The account directory is unavailable. Please try again.');
      });
    }, 200);
    return () => { active = false; window.clearTimeout(timeout); };
  }, [search, role, status, page, revision]);

  function resetResults() {
    setData(undefined);
    setLoadError('');
  }

  async function confirmAction() {
    if (!selection || busy || (selection.action !== 'restore' && reason.trim().length < 3)) return;
    const { account, action } = selection;
    setBusy(true);
    setActionError('');
    try {
      if (action === 'delete') {
        await staffOperation('division_delete_rejected_teacher', { p_target: account.id, p_reason: reason.trim() });
      } else if (!await onAccessChange(account.id, action, reason.trim())) {
        throw new Error('The account change could not be saved. Refresh and try again.');
      }
      const outcome = { delete: 'was permanently deleted', suspend: 'was suspended', archive: 'was archived', restore: 'had access restored' };
      setNotice(`${account.name} ${outcome[action]}.`);
      setSelection(undefined);
      setPage(0);
      resetResults();
      setRevision(value => value + 1);
      heading.current?.focus();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The account change could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  function actionButton(account: Account, action: Action) {
    return <button key={action} type="button" className={control} onClick={() => {
      setReason(''); setActionError(''); setSelection({ account, action });
    }}>{actions[action]}</button>;
  }

  return (
    <section className="linocut-card overflow-hidden rounded-3xl border-2 border-[#231F20] bg-white" aria-labelledby="division-directory-title">
      <InabelHeaderStrip variant="royal" label="Division Account Oversight" />
      <div className="space-y-5 p-4 sm:p-6">
        <div>
          <h2 id="division-directory-title" ref={heading} tabIndex={-1} className="font-display text-2xl font-bold text-slate-950">Account Directory</h2>
          <p className="mt-1 text-sm text-slate-600">Find accounts by name or school and handle escalated access issues. Individual learner records are available under Learner Progress &amp; Rosters with an active access grant.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <label className="grid gap-1 text-sm font-semibold">Search by name or school
            <input className={control} type="search" value={search} maxLength={100} onChange={event => { resetResults(); setPage(0); setSearch(event.target.value); }} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">Role
            <select className={control} value={role} onChange={event => { resetResults(); setPage(0); setRole(event.target.value); }}>
              <option value="">All roles</option><option value="admin">Administrator</option><option value="teacher">Teacher</option><option value="student">Student</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Status
            <select className={control} value={status} onChange={event => { resetResults(); setPage(0); setStatus(event.target.value); }}>
              <option value="">All statuses</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option>
            </select>
          </label>
        </div>
        {notice && <p role="status" className="text-sm font-semibold text-emerald-800">{notice}</p>}
        {loadError ? <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-rose-800">{loadError}
          <button type="button" className={control} onClick={() => { resetResults(); setRevision(value => value + 1); }}>Retry</button>
        </div> : !data ? <p role="status" className="text-sm text-slate-600">Loading accounts…</p>
          : data.accounts.length === 0 ? <p className="text-sm text-slate-600">No accounts match your filters.</p>
          : <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {data.accounts.map(account => <li key={account.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_1fr_auto] sm:items-center sm:gap-4">
              <div className="min-w-0 break-words"><p className="font-semibold text-slate-950">{account.name}</p>
                <p className="text-sm text-slate-600">{account.school || 'No school listed'}</p></div>
              <div className="flex flex-wrap gap-2 text-sm"><span>{roles[account.role]}</span>
                <span className={`rounded-full px-2 capitalize ${account.status === 'rejected' ? 'bg-rose-100 text-rose-900' : 'bg-slate-100 text-slate-800'}`}>{account.status}</span></div>
              <div className="flex flex-wrap gap-2">
                {account.can_manage_access && account.status === 'approved' && actionButton(account, 'suspend')}
                {account.can_manage_access && account.status === 'suspended' && actionButton(account, 'restore')}
                {account.can_manage_access && account.role !== 'admin' && ['approved', 'suspended'].includes(account.status) && actionButton(account, 'archive')}
                {account.can_manage_access && account.role === 'teacher' && account.status === 'rejected' && actionButton(account, 'delete')}
              </div>
            </li>)}
          </ul>}
        {(page > 0 || data?.more) && <nav aria-label="Account directory pages" className="flex items-center gap-3">
          <button className={control} type="button" disabled={page === 0} onClick={() => { resetResults(); setPage(value => value - 1); }}>Previous</button>
          <span className="text-sm text-slate-600">Page {page + 1}</span>
          <button className={control} type="button" disabled={!data?.more} onClick={() => { resetResults(); setPage(value => value + 1); }}>Next</button>
        </nav>}
      </div>
      {selection && <dialog ref={dialog} aria-labelledby={dialogTitle} onCancel={event => { event.preventDefault(); if (!busy) setSelection(undefined); }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-300 bg-white p-5 text-slate-950 shadow-xl backdrop:bg-slate-950/60">
        <form className="space-y-4" onSubmit={event => { event.preventDefault(); void confirmAction(); }}>
          <h3 id={dialogTitle} className="font-display text-xl font-bold">{actions[selection.action]}</h3>
          <p className="text-sm">Account <strong>{selection.account.name}</strong></p>
          {selection.action === 'delete' && <p className="text-sm text-rose-800">This permanently deletes the rejected teacher account and its sign-in. Accounts with linked records require a separate retention review.</p>}
          {selection.action === 'archive' && <p className="text-sm text-slate-700">Archiving blocks sign-in and keeps the account history.</p>}
          {selection.action !== 'restore' && <label className="grid gap-1 text-sm font-semibold">Reason
            <textarea className={control} value={reason} onChange={event => setReason(event.target.value)} required minLength={3} maxLength={500} rows={3} />
          </label>}
          {actionError && <p role="alert" className="text-sm text-rose-800">{actionError}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button className={control} type="button" disabled={busy} onClick={() => setSelection(undefined)}>Cancel</button>
            <button className={`${control} border-slate-800 bg-slate-900 text-white`} disabled={busy || (selection.action !== 'restore' && reason.trim().length < 3)}>{busy ? 'Saving…' : actions[selection.action]}</button>
          </div>
        </form>
      </dialog>}
    </section>
  );
}
