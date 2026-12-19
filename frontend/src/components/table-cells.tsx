import { Link } from 'react-router';
import { cn, initials } from '@/lib/utils';
import { formatDate, timeAgo } from '@/lib/format';
import { Avatar } from '@/components/ui/avatar';

/**
 * Sel-sel tabel yang dipakai bersama oleh halaman Leads, Pelanggan, Transaksi, dan Pengguna,
 * supaya semua tabel punya gaya yang sama: avatar + nama tebal + subteks, angka rata kanan, dst.
 */

// Warna avatar dipilih dari nama (selalu sama untuk nama yang sama), masih dalam palet NexCRM.
const TONES = [
  'bg-ink text-lime dark:bg-lime dark:text-ink',
  'bg-lime text-ink',
  'bg-[#e5e7eb] text-[#374151] dark:bg-white/10 dark:text-white',
  'bg-[#ecfccb] text-[#3f6212] dark:bg-lime/15 dark:text-lime',
  'bg-[#d9f99d] text-[#365314] dark:bg-lime/25 dark:text-lime',
];

function toneFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

/** Nama utama baris: kotak inisial berwarna, nama (tautan) tebal, dan subteks kecil. */
export function EntityCell({ name, sub, to, badge }: { name: string; sub?: React.ReactNode; to?: string; badge?: React.ReactNode }) {
  return (
    <div className="flex min-w-48 items-center gap-3">
      <span
        aria-hidden="true"
        className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold', toneFor(name))}
      >
        {initials(name)}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          {to ? (
            <Link to={to} className="truncate font-semibold text-foreground transition-colors hover:text-primary-strong">
              {name}
            </Link>
          ) : (
            <span className="truncate font-semibold">{name}</span>
          )}
          {badge}
        </div>
        {sub && <div className="truncate text-xs text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}

/** Angka rupiah: "Rp" kecil abu-abu, angka tebal dengan digit sejajar (tabular-nums). */
export function MoneyCell({ value, muted }: { value: number; muted?: boolean }) {
  return (
    <span className={cn('whitespace-nowrap tabular-nums', muted && value === 0 && 'opacity-50')}>
      <span className="mr-1 text-xs font-medium text-muted-foreground">Rp</span>
      <span className="font-bold">{new Intl.NumberFormat('id-ID').format(value)}</span>
    </span>
  );
}

/** Orang (pemilik/sales): avatar bulat + nama. */
export function PersonCell({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <Avatar name={name} />
      <span className="font-medium">{name}</span>
    </span>
  );
}

/** Tanggal + keterangan relatif kecil ("3 hari yang lalu"). */
export function DateCell({ date }: { date: string | null | undefined }) {
  if (!date) return <span className="text-muted-foreground">-</span>;
  return (
    <div className="whitespace-nowrap">
      <div className="font-medium">{formatDate(date)}</div>
      <div className="text-xs text-muted-foreground">{timeAgo(date)}</div>
    </div>
  );
}

/** Jatuh tempo: hitung mundur atau terlambat berapa hari (warna menyesuaikan). */
export function DueCell({ date, paid }: { date: string; paid: boolean }) {
  const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
  const note = paid ? null : days < 0 ? `lewat ${-days} hari` : days === 0 ? 'hari ini' : `${days} hari lagi`;
  return (
    <div className="whitespace-nowrap">
      <div className="font-medium">{formatDate(date)}</div>
      {note && (
        <div
          className={cn(
            'text-xs',
            paid
              ? 'text-muted-foreground'
              : days < 0
                ? 'font-semibold text-danger'
                : days <= 7
                  ? 'font-semibold text-[#b45309] dark:text-amber-300'
                  : 'text-muted-foreground',
          )}
        >
          {note}
        </div>
      )}
    </div>
  );
}

/** Angka kecil dalam pil (jumlah lead, transaksi, dll.). */
export function CountPill({ value }: { value: number }) {
  return (
    <span
      className={cn(
        'inline-flex min-w-7 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums',
        value > 0 ? 'bg-primary-soft text-primary-strong' : 'bg-muted text-muted-foreground',
      )}
    >
      {value}
    </span>
  );
}

/** Label kecil abu-abu, misalnya sumber lead. */
export function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
}

/**
 * Tombol aksi baris. Di perangkat dengan mouse, tombol muncul saat baris disorot (atau difokus keyboard);
 * di layar sentuh selalu terlihat.
 */
export function RowActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end gap-1 transition-opacity duration-200 [@media(hover:hover)]:opacity-40 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100">
      {children}
    </div>
  );
}

/**
 * Versi HP dari tabel: setiap baris menjadi kartu.
 * Tabel lebar (7 kolom) di layar 390px harus digeser ke samping; kartu menampilkan semua info tanpa geser.
 * Dipakai bersama tabel: kartu tampil di bawah 768px (md:hidden), tabel di atasnya (hidden md:block).
 */
export function MobileList({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <ul aria-label={label} className="nx-stagger divide-y divide-border/60 md:hidden">
      {children}
    </ul>
  );
}

export interface MobileField {
  label: string;
  value: React.ReactNode;
  /** Ambil dua kolom (untuk isi yang panjang). */
  wide?: boolean;
}

export function MobileCard({ head, actions, fields }: { head: React.ReactNode; actions?: React.ReactNode; fields: MobileField[] }) {
  return (
    <li className="flex flex-col gap-3 px-4 py-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 [&>div]:min-w-0">{head}</div>
        {actions && <div className="-mr-1.5 -mt-0.5 flex shrink-0 items-center">{actions}</div>}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pl-12">
        {fields.map((f) => (
          <div key={f.label} className={cn('min-w-0', f.wide && 'col-span-2')}>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{f.label}</dt>
            <dd className="mt-1 text-sm [&_*]:min-w-0">{f.value}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
