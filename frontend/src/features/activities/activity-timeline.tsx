import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, FileText, Mail, Phone, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { ACTIVITY_TYPES } from '@/lib/constants';
import { formatDate, timeAgo } from '@/lib/format';
import type { Activity, ActivityType } from '@/lib/types';
import { Button } from '@/components/ui/button';

export const ACTIVITY_ICONS: Record<ActivityType, React.ElementType> = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: CalendarDays,
  NOTE: FileText,
};

/** Riwayat komunikasi dalam bentuk garis waktu (dipakai di detail lead & pelanggan). */
export function ActivityTimeline({ activities, invalidateKey }: { activities: Activity[]; invalidateKey: unknown[] }) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/activities/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invalidateKey });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      toast.success('Aktivitas dihapus');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (activities.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Belum ada riwayat komunikasi.</p>;
  }

  return (
    <ol className="nx-stagger relative flex flex-col gap-5 before:absolute before:bottom-2 before:left-4 before:top-2 before:w-0.5 before:rounded-full before:bg-gradient-to-b before:from-lime before:via-border before:to-transparent">
      {activities.map((a) => {
        const Icon = ACTIVITY_ICONS[a.type];
        return (
          <li key={a.id} className="relative flex gap-3">
            <span className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-lime ring-4 ring-card dark:bg-lime dark:text-ink">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm">
                  <span className="font-medium">{a.subject}</span>
                  <span className="text-muted-foreground"> · {ACTIVITY_TYPES[a.type]}</span>
                </p>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Hapus aktivitas ${a.subject}`}
                  onClick={() => remove.mutate(a.id)}
                  className="-mt-1 size-7"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              {a.description && <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>}
              <p className="mt-1 text-xs text-muted-foreground" title={formatDate(a.date)}>
                {a.user.name} · {timeAgo(a.date)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
