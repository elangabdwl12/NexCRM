import { Link } from 'react-router';
import { ArrowRight, LogIn, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import type { AuditAction, AuditLog } from '@/lib/types';
import { formatDate, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/avatar';
import { describeAction, entityHref, ENTITY_LABELS, fieldLabel, formatValue, visibleChanges } from './audit-format';

const ACTION_STYLE: Record<AuditAction, { icon: React.ElementType; className: string }> = {
  CREATE: { icon: Plus, className: 'bg-lime text-ink' },
  UPDATE: { icon: Pencil, className: 'bg-ink text-lime dark:bg-white/10' },
  DELETE: { icon: Trash2, className: 'bg-[#fde8e8] text-[#a11d1d] dark:bg-[#3a1d1d] dark:text-[#ff9b9b]' },
  LOGIN: { icon: LogIn, className: 'bg-muted text-muted-foreground' },
  LOGIN_FAILED: { icon: ShieldAlert, className: 'bg-[#fef3c7] text-[#92400e] dark:bg-[#3a2a14] dark:text-[#fcd34d]' },
};

/**
 * Satu baris riwayat: ikon aksi, kalimat "Andi Pratama memindahkan tahap lead PT X",
 * daftar perubahan (dari → ke), dan waktu.
 * `compact` dipakai di panel riwayat halaman detail (nama data tidak perlu diulang).
 */
export function AuditItem({ log, compact = false }: { log: AuditLog; compact?: boolean }) {
  const { icon: Icon, className } = ACTION_STYLE[log.action];
  const changes = visibleChanges(log);
  const href = entityHref(log);
  const isAuth = log.action === 'LOGIN' || log.action === 'LOGIN_FAILED';

  return (
    <li className="flex gap-3 px-4 py-3.5">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', className)} aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed">
          <span className="font-semibold">{log.action === 'LOGIN_FAILED' ? log.entityLabel : log.actorName}</span>{' '}
          <span className="text-muted-foreground">{describeAction(log)}</span>
          {!compact && !isAuth && (
            <>
              {' '}
              {href ? (
                <Link to={href} className="font-semibold text-foreground hover:text-primary-strong hover:underline">
                  {log.entityLabel}
                </Link>
              ) : (
                <span className="font-semibold">{log.entityLabel}</span>
              )}
            </>
          )}
        </p>

        {changes.length > 0 && (
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {changes.slice(0, 4).map((c) => (
              <li
                key={c.field}
                className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-muted/70 px-2 py-1 text-xs"
              >
                <span className="text-muted-foreground">{fieldLabel(c.field)}:</span>
                {log.action === 'UPDATE' && (
                  <>
                    <span className="truncate text-muted-foreground line-through decoration-muted-foreground/50">
                      {formatValue(c.field, c.from)}
                    </span>
                    <ArrowRight className="size-3 shrink-0 text-muted-foreground" aria-label="menjadi" />
                  </>
                )}
                <span className="truncate font-semibold">
                  {formatValue(c.field, log.action === 'DELETE' ? c.from : c.to)}
                </span>
              </li>
            ))}
            {changes.length > 4 && <li className="px-1 py-1 text-xs text-muted-foreground">+{changes.length - 4} lainnya</li>}
          </ul>
        )}

        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          {!compact && (
            <>
              <span className="rounded-full border border-border/70 px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wide">
                {ENTITY_LABELS[log.entityType]}
              </span>
              ·
            </>
          )}
          <time dateTime={log.createdAt} title={formatDate(log.createdAt)}>
            {timeAgo(log.createdAt)}
          </time>
          {log.ip && !compact && <span>· IP {log.ip}</span>}
        </p>
      </div>
      {!compact && log.action !== 'LOGIN_FAILED' && (
        <Avatar name={log.actorName} className="hidden sm:inline-flex" />
      )}
    </li>
  );
}
