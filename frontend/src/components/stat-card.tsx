import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CountUp, HoverLift } from '@/components/motion';

/**
 * Kartu statistik (KPI) di dashboard.
 * - value + format: angka dianimasikan dari 0 (GSAP) lalu ditampilkan dengan format yang diberikan.
 * - highlight: kartu utama berlatar gelap dengan aksen lime.
 */
export function StatCard({
  label,
  value,
  format = (n) => Math.round(n).toLocaleString('id-ID'),
  change,
  hint,
  icon,
  highlight,
}: {
  label: string;
  value: number;
  format?: (n: number) => string;
  change?: number | null;
  hint?: string;
  icon?: React.ReactNode;
  highlight?: boolean;
}) {
  const up = (change ?? 0) >= 0;
  return (
    <HoverLift className="h-full">
      <div
        className={cn(
          'relative h-full overflow-hidden rounded-2xl border p-5 shadow-card transition-shadow duration-300 hover:shadow-lift',
          highlight ? 'border-transparent bg-ink text-white dark:bg-lime dark:text-ink' : 'border-border/70 bg-card',
        )}
      >
        {highlight && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-lime/25 blur-2xl dark:bg-white/40"
          />
        )}
        <div className="relative flex items-center justify-between">
          <span className={cn('text-[13px] font-medium', highlight ? 'text-white/75 dark:text-ink/75' : 'text-muted-foreground')}>
            {label}
          </span>
          {icon && (
            <span
              className={cn(
                'flex size-9 items-center justify-center rounded-xl [&_svg]:size-[18px]',
                highlight ? 'bg-lime text-ink dark:bg-ink dark:text-lime' : 'bg-primary-soft text-primary-strong',
              )}
            >
              {icon}
            </span>
          )}
        </div>
        <div className="relative mt-3 text-[28px] font-bold tracking-tight tabular-nums">
          <CountUp value={value} format={format} />
        </div>
        <div className={cn('relative mt-1.5 flex items-center gap-1.5 text-[12.5px]', highlight ? 'text-white/70 dark:text-ink/70' : 'text-muted-foreground')}>
          {change !== undefined && change !== null && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11.5px] font-bold',
                highlight
                  ? 'bg-lime text-ink dark:bg-ink dark:text-lime'
                  : up
                    ? 'bg-primary-soft text-success'
                    : 'bg-danger-soft text-danger',
              )}
            >
              {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {Math.abs(change)}%
            </span>
          )}
          {hint}
        </div>
      </div>
    </HoverLift>
  );
}
