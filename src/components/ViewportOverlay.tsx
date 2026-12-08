import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function ViewportOverlay({ children, className }: { children: ReactNode; className: string }) {
  return createPortal(
    <div className={`${className} !z-[110] !items-start overflow-y-auto overscroll-contain [&>*]:my-auto`}>
      {children}
    </div>,
    document.body,
  );
}
