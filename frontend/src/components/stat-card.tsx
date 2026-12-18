import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** Kartu statistik (KPI) di dashboard. */
export function StatCard({
  label,
  value,
  change,
  hint,
  icon,
}: {
  label: string;
  value: string;
  change?: number | null;
  hint?: string;
  icon?: React.ReactNode;
}) {
  const up = (change ?? 0) >= 0;
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-muted-foreground">{label}</span>
        {icon && <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>}
      </div>
      <div className="mt-2 text-[26px] font-bold tracking-tight">{value}</div>
      <div className="mt-1 text-[12.5px] text-muted-foreground">
        {change !== undefined && change !== null && (
          <span className={cn('mr-1 font-semibold', up ? 'text-success' : 'text-danger')}>
            {up ? '▲' : '▼'} {Math.abs(change)}%
          </span>
        )}
        {hint}
      </div>
    </Card>
  );
}
