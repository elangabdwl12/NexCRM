import { useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { stageInfo, TRANSACTION_STATUS } from '@/lib/constants';
import type { LeadStage, TransactionStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

/** Judul halaman + deskripsi + tombol aksi di kanan. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StageBadge({ stage }: { stage: LeadStage }) {
  const info = stageInfo(stage);
  return <Badge className={info.className}>{info.label}</Badge>;
}

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const info = TRANSACTION_STATUS[status];
  return <Badge className={info.className}>{info.label}</Badge>;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Cari...',
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative w-full sm:w-72', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-9"
      />
    </div>
  );
}

/**
 * Tab filter berbentuk "segmented control". Penanda tab aktif meluncur (Motion layoutId).
 * Tetap memakai role tablist/tab agar terbaca pembaca layar.
 */
export function FilterTabs<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      <div className="inline-flex gap-1 rounded-xl bg-muted p-1 text-[13px]" role="tablist" aria-label={label}>
        {options.map((o) => {
          const active = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(o.value)}
              className={cn(
                'relative whitespace-nowrap rounded-lg px-3.5 py-1.5 font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring',
                active ? 'text-white dark:text-ink' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {active && (
                <motion.span
                  layoutId={`tab-${id}`}
                  className="absolute inset-0 rounded-lg bg-ink shadow-sm dark:bg-lime"
                  transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                />
              )}
              <span className="relative">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Nomor halaman yang ditampilkan: 1 … 4 5 6 … 10 */
export function pageList(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 text-[13px] text-muted-foreground">
      <span>
        Menampilkan <span className="font-semibold text-foreground">{from}–{to}</span> dari{' '}
        <span className="font-semibold text-foreground">{total}</span>
      </span>
      <nav className="flex items-center gap-1" aria-label="Paginasi">
        <Button variant="ghost" size="icon-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Halaman sebelumnya">
          <ChevronLeft />
        </Button>
        {pageList(page, pages).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1.5">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? 'page' : undefined}
              aria-label={`Halaman ${p}`}
              className={cn(
                'size-8 rounded-lg text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                p === page ? 'bg-ink text-white dark:bg-lime dark:text-ink' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {p}
            </button>
          ),
        )}
        <Button variant="ghost" size="icon-sm" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Halaman berikutnya">
          <ChevronRight />
        </Button>
      </nav>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center"
    >
      <div className="relative mb-2">
        <span className="absolute inset-0 animate-ping rounded-2xl bg-lime/30 [animation-duration:2.4s]" aria-hidden="true" />
        <div className="relative flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary-strong ring-8 ring-primary-soft/40">
          <Inbox className="size-6" />
        </div>
      </div>
      <p className="text-[15px] font-bold">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </motion.div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <div className="mb-2 flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger ring-8 ring-danger-soft/40">
        <AlertTriangle className="size-6" />
      </div>
      <p className="text-[15px] font-bold">Gagal memuat data</p>
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-3">
          Coba lagi
        </Button>
      )}
    </div>
  );
}

/** Dialog konfirmasi sebelum aksi berbahaya, misalnya menghapus data. */
export function ConfirmDelete({
  title,
  description,
  onConfirm,
  trigger,
}: {
  title: string;
  description: string;
  onConfirm: () => Promise<unknown>;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <span onClick={() => setOpen(true)} className="contents">
        {trigger}
      </span>
      <DialogContent title={title} description={description} className="max-w-md">
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Batal
          </Button>
          <Button
            variant="danger"
            loading={loading}
            onClick={async () => {
              setLoading(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setLoading(false);
              }
            }}
          >
            Hapus
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
