import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { staffOperation } from '../services/staffOperations';
import { InabelHeaderStrip } from './InabelHeaderStrip';
import { DivisionStudentDeletion } from './DivisionStudentDeletion';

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
const columns = '@min-[44rem]:grid-cols-[minmax(0,1fr)_8rem_7rem_12rem] @min-[58rem]:grid-cols-[minmax(0,1fr)_9rem_8rem_13rem]';
const statusStyles: Record<Account['status'], string> = {
  approved: 'bg-emerald-50 text-emerald-900',
  pending: 'bg-amber-50 text-amber-950',
  suspended: 'bg-slate-100 text-slate-800',
  rejected: 'bg-rose-50 text-rose-900',
};

export function DivisionAccountDirectory({ onAccessChange }: {
  onAccessChange: (id: string, action: Exclude<Action, 'delete'>, reason?: string) => Promise<boolean>;
}) {
  const [view, setView] = useState<'accounts' | 'deletion'>('accounts');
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
    return <button key={action} type="button" className={`${control} transition-colors hover:bg-slate-50`} onClick={() => {
      setReason(''); setActionError(''); setSelection({ account, action });
    }}>{actions[action]}</button>;
  }

  return (
    <section className="linocut-card @container overflow-hidden rounded-3xl border-2 border-[#231F20] bg-white" aria-labelledby="division-directory-title">
      <InabelHeaderStrip variant="royal" />
      <header className="space-y-4 border-b border-slate-200 px-4 pt-5 sm:px-6">
        <h2 id="division-directory-title" ref={heading} tabIndex={-1} className="font-display text-2xl font-bold text-slate-950">Account Directory</h2>
        <nav aria-label="Account Directory views" className="flex flex-wrap gap-x-4">
          {([['accounts', 'Accounts'], ['deletion', 'Student deletion requests']] as const).map(([id, label]) =>
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
              className={`min-h-11 border-b-2 px-1 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 ${view === id
                ? 'border-sky-800 text-sky-950' : 'border-transparent text-slate-600 hover:text-sky-900'}`}>
              {label}
            </button>)}
        </nav>
      </header>
      {view === 'deletion' ? <DivisionStudentDeletion /> : <div className="space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 @min-[44rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <label className="col-span-2 grid min-w-0 gap-1.5 text-sm font-semibold @min-[44rem]:col-span-1">Search by name or school
            <span className="relative">
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input className={`${control} w-full pl-9`} type="search" value={search} maxLength={100}
                onChange={event => { resetResults(); setPage(0); setSearch(event.target.value); }} />
            </span>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Role
            <select className={`${control} w-full min-w-0`} value={role} onChange={event => { resetResults(); setPage(0); setRole(event.target.value); }}>
              <option value="">All roles</option><option value="admin">Administrator</option><option value="teacher">Teacher</option><option value="student">Student</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Status
            <select className={`${control} w-full min-w-0`} value={status} onChange={event => { resetResults(); setPage(0); setStatus(event.target.value); }}>
              <option value="">All statuses</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option>
            </select>
          </label>
        </div>
        {notice && <p role="status" className="text-sm font-semibold text-emerald-800">{notice}</p>}
        {loadError ? <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-rose-800">{loadError}
          <button type="button" className={control} onClick={() => { resetResults(); setRevision(value => value + 1); }}>Retry</button>
        </div> : !data ? <p role="status" className="text-sm text-slate-600">Loading accounts…</p>
          : data.accounts.length === 0 ? <p className="text-sm text-slate-600">No accounts match your filters.</p>
          : <div className="overflow-hidden rounded-xl border border-slate-200">
            <div aria-hidden="true" className={`hidden gap-4 border-b border-slate-200 bg-[#edf4f8] px-4 py-2.5 text-xs font-semibold text-[#294254] @min-[44rem]:grid ${columns}`}>
              <span>Account</span><span>Role</span><span>Status</span><span className="text-right">Actions</span>
            </div>
            <ul aria-label="Accounts" className="divide-y divide-slate-200">
              {data.accounts.map(account => <li key={account.id} className={`grid grid-cols-2 items-start gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/70 @min-[44rem]:items-center @min-[44rem]:gap-4 ${columns}`}>
                <div className="col-span-2 min-w-0 wrap-break-word @min-[44rem]:col-span-1">
                  <p className="text-sm font-semibold text-slate-950">{account.name}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{account.school || 'No school listed'}</p>
                </div>
                <p className="text-sm text-slate-700"><span className="sr-only">Role </span>{roles[account.role]}</p>
                <p className="text-right @min-[44rem]:text-left"><span className="sr-only">Status </span>
                  <span className={`inline-block rounded-md px-2 py-1 text-xs font-semibold capitalize ${statusStyles[account.status]}`}>{account.status}</span>
                </p>
                {account.can_manage_access && <div className="col-span-2 flex flex-wrap gap-2 @min-[44rem]:col-span-1 @min-[44rem]:justify-end">
                  {account.status === 'approved' && actionButton(account, 'suspend')}
                  {account.status === 'suspended' && actionButton(account, 'restore')}
                  {account.role !== 'admin' && ['approved', 'suspended'].includes(account.status) && actionButton(account, 'archive')}
                  {account.role === 'teacher' && account.status === 'rejected' && actionButton(account, 'delete')}
                </div>}
              </li>)}
            </ul>
          </div>}
        {(page > 0 || data?.more) && <nav aria-label="Account directory pages" className="flex items-center gap-3">
          <button className={control} type="button" disabled={page === 0} onClick={() => { resetResults(); setPage(value => value - 1); }}>Previous</button>
          <span className="text-sm text-slate-600">Page {page + 1}</span>
          <button className={control} type="button" disabled={!data?.more} onClick={() => { resetResults(); setPage(value => value + 1); }}>Next</button>
        </nav>}
      </div>}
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
