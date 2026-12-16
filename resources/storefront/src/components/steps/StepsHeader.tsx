import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/format';

/** step: 1..3 for the current step, 4 = request sent */
export default function StepsHeader({ title, step, onStepClick }: { title: string; step: number; onStepClick?: (s: number) => void }) {
  const { d, fmt } = useI18n();
  const sent = step > 3;
  return (
    <section className="bg-neutral">
      <div className="container-x flex flex-col gap-5 py-[31px]">
        <div className="flex items-start justify-between gap-5">
          <h1 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-h1">{title}</h1>
          <p className={cn('mt-2 shrink-0 text-xs font-medium', sent ? 'text-brand-dark' : 'text-graphite')}>
            {sent ? d.steps.sent : fmt(d.steps.stepOf, { n: step })}
          </p>
        </div>
        <ol className="grid grid-cols-3 gap-3 md:gap-5">
          {d.steps.labels.map((label, i) => {
            const n = i + 1;
            const active = n === step;
            const done = n < step;
            const clickable = !!onStepClick && done && !sent;
            return (
              <li key={label}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && onStepClick?.(n)}
                  className="flex w-full flex-col gap-2 text-start disabled:cursor-default"
                  aria-current={active ? 'step' : undefined}
                >
                  <span className={cn('block w-full', active ? 'h-0.5 bg-brand-dark' : done || sent ? 'h-px bg-graphite' : 'h-px bg-silver')} />
                  <span className="flex items-baseline gap-[9px]">
                    <span className={cn('latin text-xs font-medium', active ? 'text-brand-dark' : 'text-graphite')}>{String(n).padStart(2, '0')}</span>
                    <span className={cn(active ? 'text-base font-semibold text-ink' : 'text-sm text-graphite', 'truncate')}>{label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** Gray side panel (summary / help) */
export function SidePanel({ children, className }: { children: ReactNode; className?: string }) {
  return <aside className={cn('rounded-[8px] bg-neutral px-[26px] py-6', className)}>{children}</aside>;
}

/** Two-column step layout: content (704) + side panel (384) */
export function StepsWorkspace({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <section className="container-x grid gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_384px] lg:gap-16">
      <div className="min-w-0 animate-fade-in">{main}</div>
      <div className="flex flex-col gap-4 lg:order-none">{side}</div>
    </section>
  );
}

export function StepHeading({ title, text }: { title: string; text?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-2 pt-[5px]">
      <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{title}</h2>
      {text && <p className="text-sm text-graphite">{text}</p>}
    </div>
  );
}

/** "What happens now?" list in the confirmation step */
export function NextStepsList({ items }: { items: { t: string; d: string }[] }) {
  return (
    <ol className="border-b border-silver">
      {items.map((it, i) => (
        <li key={it.t} className="flex gap-3 border-t border-silver py-4">
          <span className="latin mt-0.5 text-xs text-brand-dark">{String(i + 1).padStart(2, '0')}</span>
          <div>
            <p className="text-base font-semibold">{it.t}</p>
            <p className="text-sm text-graphite">{it.d}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
