/**
 * Pembungkus fetch untuk memanggil API backend.
 * - Token login TIDAK disimpan di JavaScript. Backend menyimpannya di cookie httpOnly,
 *   dan browser mengirim cookie itu otomatis (credentials: 'include').
 * - Respons error diubah menjadi ApiError dengan pesan yang bisa ditampilkan.
 * - Jika sesi berakhir (401), aplikasi diberi tahu lewat event "nexcrm:logout".
 */

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | undefined | null>;

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  return `${BASE_URL}${path}${params.size ? `?${params}` : ''}`;
}

async function toError(res: Response) {
  const data = await res.json().catch(() => null);
  // NestJS mengirim message berupa string atau array string (error validasi).
  const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
  return new ApiError(res.status, msg || 'Terjadi kesalahan, coba lagi');
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const res = await fetch(buildUrl(path, query), {
    method,
    credentials: 'include',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // 401 di luar proses login = sesi habis atau password diganti di perangkat lain.
  if (res.status === 401 && !path.startsWith('/auth/login')) {
    window.dispatchEvent(new Event('nexcrm:logout'));
  }
  if (!res.ok) throw await toError(res);
  return (res.status === 204 ? null : await res.json().catch(() => null)) as T;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body ?? {}),
  delete: <T>(path: string) => request<T>('DELETE', path),

  /** Unduh file (misal CSV) lalu simpan lewat browser. */
  async download(path: string, query: Query, fallbackName: string) {
    const res = await fetch(buildUrl(path, query), { credentials: 'include' });
    if (!res.ok) throw await toError(res);
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName;
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  },
};

/** Untuk form TAMBAH: string kosong dari form tidak dikirim ke API. */
export function clean<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined)) as Partial<T>;
}

/**
 * Untuk form UBAH: string kosong dikirim sebagai null, artinya "kosongkan kolom ini".
 * Jika memakai clean(), kolom yang dihapus pengguna tidak terkirim dan nilai lamanya tetap tersimpan.
 */
export function forUpdate<T extends Record<string, unknown>>(obj: T): { [K in keyof T]: T[K] | null } {
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, v === '' ? null : v]),
  ) as { [K in keyof T]: T[K] | null };
}
