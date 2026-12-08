import { Compass } from 'lucide-react';

export function DashboardLoading({ label = 'Loading dashboard…' }: { label?: string }) {
  return (
    <div role="status" className="lq-page grid min-h-[min(52svh,25rem)] place-items-center py-10 text-center text-sky-950">
      <div className="flex flex-col items-center gap-3 px-4">
        <Compass aria-hidden="true" size={36} strokeWidth={1.5} className="text-sky-700 motion-safe:animate-[lq-loader-float_2.4s_ease-in-out_infinite]" />
        <span className="font-display text-lg font-semibold sm:text-xl">{label}</span>
      </div>
    </div>
  );
}
