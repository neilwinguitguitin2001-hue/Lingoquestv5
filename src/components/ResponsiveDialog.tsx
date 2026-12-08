import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { InabelStrip } from './InabelStrip';
import './ResponsiveDialog.css';

export function useDialogViewport(ref: React.RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    const dialog = ref.current;
    if (!viewport || !dialog) return;
    const resize = () => {
      const keyboardInset = window.innerHeight - viewport.height - viewport.offsetTop;
      dialog.style.setProperty('--lq-dialog-top', viewport.scale === 1 ? `${viewport.offsetTop}px` : '0px');
      dialog.style.setProperty('--lq-dialog-bottom', viewport.scale === 1 ? `${Math.max(0, keyboardInset)}px` : '0px');
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, [ref]);
}

export function ResponsiveDialog({ title, subtitle, onClose, footer, children, wide = false }: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useDialogViewport(ref);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId} className={`lq-responsive-dialog lq-visual-viewport ${wide ? 'lq-responsive-dialog-wide' : ''}`}
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <div className="lq-dialog-layout">
        <header className="min-w-0 bg-[#0B2946] text-white">
          <InabelStrip variant="royal" height={8} />
          <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <h2 id={titleId} className="wrap-break-word font-display text-xl font-bold sm:text-2xl">{title}</h2>
              {subtitle && <p className="mt-1 text-sm text-sky-100">{subtitle}</p>}
            </div>
            <button type="button" autoFocus onClick={onClose} aria-label={`Close ${title}`}
              className="grid size-11 shrink-0 place-items-center rounded-lg border border-sky-200/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-200">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className="lq-dialog-body min-w-0 space-y-4 px-4 py-4 sm:px-6">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">{footer}</footer>}
      </div>
    </dialog>
  );
}
