/** Satu perubahan field, contoh: { field: 'stage', from: 'NEGOTIATION', to: 'WON' } */
export interface FieldChange {
  field: string;
  from: unknown;
  to: unknown;
}

/**
 * Ubah nilai menjadi bentuk yang aman disimpan sebagai JSON dan mudah dibandingkan:
 * - Decimal (Prisma) → number
 * - Date → string ISO
 * - undefined → null
 */
export function normalize(value: unknown): unknown {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && value !== null && 'toNumber' in value && typeof value.toNumber === 'function') {
    return (value as { toNumber: () => number }).toNumber();
  }
  return value;
}

/**
 * Bandingkan data sebelum dan sesudah, hanya untuk field yang disebut di `fields`.
 * Field yang tidak berubah tidak dicatat, sehingga log hanya berisi perubahan nyata.
 *
 * Contoh:
 *   diffChanges({ stage: 'NEW', value: 10 }, { stage: 'WON', value: 10 }, ['stage', 'value'])
 *   → [{ field: 'stage', from: 'NEW', to: 'WON' }]
 */
export function diffChanges<T extends object>(before: T, after: T, fields: (keyof T & string)[]): FieldChange[] {
  const changes: FieldChange[] = [];
  for (const field of fields) {
    const from = normalize(before[field]);
    const to = normalize(after[field]);
    if (JSON.stringify(from) !== JSON.stringify(to)) changes.push({ field, from, to });
  }
  return changes;
}

/** Ambil snapshot beberapa field (dipakai saat CREATE/DELETE: semua nilai dicatat sebagai "to" atau "from"). */
export function snapshot<T extends object>(data: T, fields: (keyof T & string)[], as: 'from' | 'to'): FieldChange[] {
  return fields
    .map((field) => ({ field, value: normalize(data[field]) }))
    .filter((f) => f.value !== null && f.value !== '')
    .map((f) => (as === 'to' ? { field: f.field, from: null, to: f.value } : { field: f.field, from: f.value, to: null }));
}

/**
 * Samarkan IP: "36.72.15.201" → "36.72.x.x". Dipakai di demo online, karena semua pengunjung
 * login dengan akun demo yang sama dan bisa membuka halaman Riwayat: IP asli pengunjung lain
 * (data pribadi) tidak boleh terlihat. Dua angka pertama cukup untuk melihat pola (misal satu provider).
 */
export function maskIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const v4 = ip.replace(/^::ffff:/, '');
  const parts = v4.split('.');
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.x.x`;
  const groups = ip.split(':').filter(Boolean);
  return groups.length >= 2 ? `${groups[0]}:${groups[1]}:…` : 'disamarkan';
}
