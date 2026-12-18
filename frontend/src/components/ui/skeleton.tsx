import { cn } from '@/lib/utils';

/** Kotak abu-abu berkedip sebagai placeholder saat data dimuat. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-muted', className)} />;
}
