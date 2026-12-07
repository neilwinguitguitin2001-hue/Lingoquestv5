import { useEffect, useId, useRef } from 'react';
import { Coins } from 'lucide-react';
import { QUEST_MARKET_ITEMS } from '../data/questMarket';
import type { QuestPowerUp } from '../services/questGameService';
import { InabelHeaderStrip } from './InabelHeaderStrip';
import { PowerUpIcon } from './PowerUpIcon';

type Props = {
  kind: QuestPowerUp;
  balance: number;
  onCancel: () => void;
  onConfirm: () => void;
};

export function PowerUpPurchaseDialog({ kind, balance, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();
  const item = QUEST_MARKET_ITEMS.find(entry => entry.kind === kind)!;
  const remaining = balance - item.cost;

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  const dismiss = (next: () => void) => {
    dialog.current?.close();
    next();
  };

  return <dialog ref={dialog} aria-labelledby={title} aria-describedby={description}
    onCancel={event => { event.preventDefault(); dismiss(onCancel); }}
    className="linocut-card m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white text-slate-950 backdrop:bg-[#07192f]/75">
    <InabelHeaderStrip variant="royal" label="Quest Market · Confirm purchase"/>
    <div className="space-y-4 p-4 sm:p-6">
      <div className="group flex items-start gap-4">
        <span className="inline-flex shrink-0 motion-safe:animate-[lq-power-up_450ms_ease-out]"><PowerUpIcon kind={kind}/></span>
        <div className="min-w-0">
          <h2 id={title} className="text-xl font-bold">Buy 1 {item.label}?</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">{item.detail}</p>
        </div>
      </div>
      <dl className="space-y-2 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm">
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
          <dt className="flex items-center gap-2"><Coins size={16} aria-hidden="true"/> Cost</dt>
          <dd className="font-bold">{item.cost} Quest Coins</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
          <dt>Balance after purchase</dt>
          <dd className="font-bold">{remaining >= 0 ? `${remaining} Quest Coins` : '—'}</dd>
        </div>
      </dl>
      <p id={description} className="text-sm text-slate-700">{remaining < 0 ? 'Insufficient Quest Coins.' : 'This item goes into your inventory. Purchases are final.'}</p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" autoFocus onClick={() => dismiss(onCancel)}
          className="min-h-11 rounded-xl border border-sky-300 px-3 py-2 text-sm font-bold text-sky-950 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Cancel</button>
        <button type="button" disabled={remaining < 0} onClick={() => dismiss(onConfirm)}
          className="min-h-11 rounded-xl bg-sky-800 px-3 py-2 text-sm font-bold text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:opacity-50">Confirm purchase</button>
      </div>
    </div>
  </dialog>;
}
