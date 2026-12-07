import { BookOpen, Hourglass, Lightbulb, RotateCcw, Snowflake, Timer, Sparkles } from 'lucide-react';
import type { QuestPowerUp } from '../services/questGameService';

const artwork = {
  smart_hint: { Icon: Lightbulb, color: 'bg-amber-100 text-amber-800 border-amber-400' },
  time_freeze: { Icon: Snowflake, color: 'bg-sky-100 text-sky-800 border-sky-400' },
  fifty_fifty: { Icon: null, color: 'bg-teal-100 text-teal-900 border-teal-400' },
  extra_time: { Icon: Timer, color: 'bg-orange-100 text-orange-900 border-orange-400' },
  second_chance: { Icon: RotateCcw, color: 'bg-emerald-100 text-emerald-900 border-emerald-400' },
  lesson_peek: { Icon: BookOpen, color: 'bg-blue-100 text-blue-900 border-blue-400' },
} satisfies Record<QuestPowerUp, { Icon: typeof Hourglass | null; color: string }>;

export function PowerUpIcon({ kind, size = 'card' }: { kind: QuestPowerUp; size?: 'card' | 'small' }) {
  const { Icon, color } = artwork[kind];
  return <span aria-hidden="true"
    className={`relative isolate inline-grid shrink-0 place-items-center rounded-xl border-2 shadow-[0_2px_0_#17354d] ${color} ${size === 'card' ? 'size-14' : 'size-8'}`}>
    <span className="absolute inset-1 -z-10 rounded-lg border border-white/80 bg-white/30"/>
    <span className="inline-grid place-items-center motion-safe:group-hover:animate-[lq-power-up_450ms_ease-out] motion-safe:group-focus-within:animate-[lq-power-up_450ms_ease-out]">
      {Icon ? <Icon className={size === 'card' ? 'size-7' : 'size-4'} strokeWidth={2.4}/> : <span className={`font-black tracking-tight ${size === 'card' ? 'text-sm' : 'text-[9px]'}`}>50/50</span>}
    </span>
    {size === 'card' && <Sparkles className="absolute right-0.5 top-0.5 size-3" strokeWidth={2}/>}
  </span>;
}
