# 5. Frontend React, file per file

## Urutan pembungkus di `main.tsx`

```tsx
<MotionConfig>          // Motion: animasi mengikuti setelan "kurangi gerakan" di OS
<SmoothScroll>          // Lenis: gulir halaman yang halus
<QueryClientProvider>   // TanStack Query: cache data API
  <BrowserRouter>       // React Router: URL → halaman
    <AuthProvider>      // siapa yang sedang login
      <App />           // daftar halaman
      <Toaster />       // notifikasi pojok kanan atas
```

Urutan ini penting: `AuthProvider` memakai `useQueryClient` (untuk mengosongkan cache saat logout), jadi harus berada di dalam `QueryClientProvider`.

## Routing: `App.tsx`

- `/login` berdiri sendiri.
- Halaman lain berada di dalam `<Route element={<AppLayout />}>`. `AppLayout` memeriksa login: belum login → `<Navigate to="/login" />`. Halaman aktif dirender di `<Outlet />`.

## Login & sesi: `context/auth.tsx` dan `lib/api.ts`

1. `login()` memanggil `POST /auth/login`. Server membalas data user dan menyimpan token di **cookie httpOnly**. Frontend tidak pernah memegang token.
2. `api.ts` memakai `credentials: 'include'` sehingga browser otomatis mengirim cookie di setiap request.
3. Saat aplikasi dibuka ulang, `AuthProvider` memanggil `GET /auth/me`. Jika cookie masih sah, user dipulihkan; jika tidak, tampil halaman login.
4. Jika server menjawab **401** (sesi habis atau password diganti di perangkat lain), `api.ts` mengirim event `nexcrm:logout` dan user dikembalikan ke halaman login.
5. `logout()` memanggil `POST /auth/logout` agar server menghapus cookie.
6. `hasRole('ADMIN', 'MANAGER')` dipakai untuk menyembunyikan menu/tombol. Ini hanya kenyamanan tampilan; pengamanan sebenarnya ada di backend.

## Mengambil data: TanStack Query

```tsx
const { data, isLoading, error, refetch } = useQuery({
  queryKey: ['leads', { search, stage, page }],   // kunci cache
  queryFn: () => api.get('/leads', { search, stage, page }),
  placeholderData: keepPreviousData,              // data lama tetap tampil saat ganti halaman
});
```

- Setiap kombinasi filter punya cache sendiri. Ganti filter → data diambil ulang otomatis.
- `isLoading` → tampilkan `Skeleton`. `error` → tampilkan `ErrorState` dengan tombol "Coba lagi".

Mengubah data memakai `useMutation`, lalu **invalidate** cache terkait agar daftar dan dashboard ikut segar:

```tsx
const mutation = useMutation({
  mutationFn: (values) => api.post('/leads', values),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['leads'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  },
});
```

## Optimistic update di Pipeline

Di `features/pipeline/pipeline-page.tsx`, saat kartu digeser:

1. `onMutate`: simpan data lama, lalu langsung ubah tahap kartu di cache → tampilan berubah seketika.
2. Request dikirim ke server.
3. `onError`: jika gagal, kembalikan data lama dan tampilkan pesan error.
4. `onSettled`: ambil ulang data agar pasti sama dengan server.

Drag & drop memakai API bawaan browser (`draggable`, `onDragStart`, `onDrop`). Karena drag tidak bisa dipakai dengan keyboard atau di HP, setiap kartu juga punya menu "…" → "Pindahkan ke".

## Form: React Hook Form + Zod

Contoh di `features/leads/lead-form-dialog.tsx`:

```tsx
const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter'),
  email: z.union([z.literal(''), z.string().email('Format email tidak valid')]),
  value: z.coerce.number().min(0, 'Nilai tidak boleh negatif'),
});
const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });
```

- `register('name')` menghubungkan input ke form.
- Pesan error tampil di bawah input lewat komponen `Field`.
- `z.coerce.number()` mengubah isian teks menjadi angka.
- `clean()` di `api.ts` membuang isian kosong agar tidak dikirim sebagai `""`.

Validasi ada di **dua tempat**: frontend (cepat, ramah pengguna) dan backend (wajib, karena request bisa dikirim tanpa lewat tampilan).

## Halaman Laporan: `features/reports/`

- `report-presets.ts` menghitung tanggal untuk pilihan cepat (bulan ini, bulan lalu, 3 bulan, tahun ini). Dipisah sebagai fungsi murni agar bisa dites.
- Filter (`from`, `to`, `ownerId`) dimasukkan ke `queryKey`, jadi setiap filter berubah laporan diambil ulang otomatis.
- Tombol **Ekspor CSV** memanggil `api.download()`: file diambil sebagai *blob*, lalu dibuat link sementara untuk memicu unduhan browser.

## Halaman Profil: `features/profile/`

- Form nama memanggil `PATCH /auth/profile`, lalu `setUser()` memperbarui nama di topbar tanpa reload.
- Form ganti password memakai `.refine()` dari Zod untuk validasi antar-kolom (konfirmasi harus sama, password baru harus berbeda).

## Styling: Tailwind + design token

`index.css` mendefinisikan warna sebagai CSS variable:

```css
:root { --ink: #1f2937; --lime: #a3e635; --mist: #f3f4f6; --primary: var(--lime); --background: var(--mist); ... }
.dark { --background: #111720; --card: var(--ink); ... }
@theme inline { --color-primary: var(--primary); ... }
```

Palet NexCRM hanya tiga warna inti: **ink** `#1f2937` (teks, sidebar, grafik), **lime** `#a3e635` (aksen: tombol utama, menu aktif, highlight) dan **mist** `#f3f4f6` (latar). Lime terlalu terang untuk teks di atas putih (kontras < 2:1), jadi lime selalu dipakai sebagai **latar** dengan teks ink di atasnya. Untuk teks berwarna dipakai `text-primary-strong` (lime tua di mode terang, lime asli di mode gelap). Font: **Plus Jakarta Sans** (dipasang lewat `@fontsource`, jadi tidak bergantung pada Google Fonts).

Sehingga `bg-primary` atau `text-muted-foreground` otomatis berganti warna di mode gelap. Mode gelap aktif dengan menambah class `dark` di `<html>` (`context/theme.tsx`). Skrip kecil di `index.html` menerapkan tema **sebelum** React jalan agar layar tidak berkedip putih.

## Animasi: GSAP + Motion + Lenis

Tiap library dipakai untuk tugas yang paling cocok. Semua ada di `components/motion.tsx`.

| Library | Dipakai untuk | Di mana |
| --- | --- | --- |
| **Motion** (`motion/react`) | Animasi deklaratif komponen React: halaman masuk (`PageTransition`), kartu muncul berurutan (`Stagger` + variants `staggerItem` di `Card`), kartu terangkat saat disorot (`HoverLift`), penanda menu aktif yang meluncur (`layoutId="nav-active"`), bar pipeline yang tumbuh | `motion.tsx`, `card.tsx`, `app-layout.tsx`, dashboard |
| **GSAP** | Animasi berbasis waktu/timeline yang presisi: angka KPI berjalan dari 0 (`CountUp`), intro halaman login (judul naik, stabilo lime, kartu melayang) | `motion.tsx`, `login-page.tsx` |
| **Lenis** | Smooth scroll seluruh halaman (`ReactLenis root`) | `SmoothScroll` di `main.tsx` |
| CSS biasa | Animasi kecil yang tidak butuh JavaScript: dialog & dropdown muncul, baris tabel muncul berurutan | `index.css` (`anim-pop`, `nx-table`) |

Aturan yang dijaga:

- **Aksesibilitas:** jika pengguna mengaktifkan "kurangi gerakan" di sistem operasi, Motion memperhalus animasi (`reducedMotion="user"`), GSAP dan Lenis tidak dijalankan, dan CSS memendekkan semua animasi.
- **Tanpa animasi keluar halaman:** halaman lama langsung diganti, jadi tidak pernah ada dua judul halaman tampil bersamaan (penting juga untuk test end-to-end).
- **Angka tetap benar:** `CountUp` selalu berakhir di teks yang sama dengan nilai aslinya.
- `useGSAP` (dari `@gsap/react`) membersihkan animasi otomatis saat komponen dilepas, jadi tidak ada animasi "nyangkut".

## Komponen UI (`components/ui/`)

Mengikuti pola **shadcn/ui**: kode komponen disalin ke proyek, bukan library tertutup.

- `button.tsx` memakai **cva** untuk varian (`default`, `outline`, `ghost`, `danger`) dan ukuran.
- `dialog.tsx` dan `dropdown-menu.tsx` memakai **Radix UI**, yang sudah menangani fokus keyboard, tombol Escape, dan pembaca layar.
- `cn()` di `lib/utils.ts` menggabungkan class Tailwind dan membuang yang bertabrakan.

## Responsif

- Sidebar tetap di layar besar (`lg:`), menjadi laci yang bisa dibuka lewat tombol menu di HP.
- Tabel dibungkus `overflow-x-auto` sehingga bisa digeser di layar kecil.
- Grid kartu memakai `sm:grid-cols-2 xl:grid-cols-4`: 1 kolom di HP, 2 di tablet, 4 di desktop.

## Hal kecil yang berguna

- `hooks/use-debounce.ts`: pencarian menunggu 300 ms setelah user berhenti mengetik, jadi API tidak dipanggil di setiap huruf.
- `lib/format.ts`: `formatRupiah`, `formatRupiahShort` (Rp 634 jt), `timeAgo` (5 menit yang lalu) memakai `Intl` bawaan browser dengan locale `id-ID`.
- `lib/constants.ts`: label dan warna tahap/status di satu tempat, sehingga mudah diganti.

Lanjut ke [6. Alur fitur](06-alur-fitur.md).
