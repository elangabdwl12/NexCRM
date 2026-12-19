# 4. Backend NestJS, file per file

## Konsep NestJS dalam 5 menit

| Konsep | Analogi | Contoh di NexCRM |
| --- | --- | --- |
| **Module** | Departemen | `LeadsModule` mengelompokkan semua urusan lead |
| **Controller** | Resepsionis: menerima tamu, meneruskan | `LeadsController` menerima `GET /leads` |
| **Service** | Staf yang mengerjakan | `LeadsService.findAll()` query database |
| **DTO** | Formulir dengan aturan isian | `CreateLeadDto`: nama wajib, email harus valid |
| **Guard** | Satpam di pintu | `AuthGuard` menolak yang belum login |
| **Pipe** | Pemeriksa formulir | `ValidationPipe` menolak input salah |
| **Decorator** `@...` | Label/stiker | `@Get()`, `@Roles('ADMIN')`, `@Public()` |
| **Dependency Injection** | Kantor menyediakan alat kerja | `constructor(private prisma: PrismaService)`: NestJS yang membuatkan `PrismaService` |

## `main.ts`

Titik awal. Hal yang diatur:

- `setGlobalPrefix('api')` → semua URL diawali `/api`.
- `enableCors(...)` → browser hanya mengizinkan frontend dari alamat yang terdaftar.
- `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })`:
  - `whitelist`: field yang tidak ada di DTO dibuang,
  - `forbidNonWhitelisted`: request yang mengirim field asing ditolak (mencegah orang mengirim `"role": "ADMIN"` diam-diam),
  - `transform`: query `?page=2` (string) diubah menjadi angka `2`.
- `PrismaExceptionFilter` → error database (misal email duplikat, kode `P2002`) menjadi respons 409 yang rapi.

## `app.module.ts`

Mendaftarkan semua modul dan memasang dua guard **global** lewat `APP_GUARD`. Artinya setiap endpoint otomatis wajib login, kecuali yang diberi `@Public()`. Ini lebih aman daripada memasang guard satu per satu (risiko lupa).

## Autentikasi: `auth/` dan `common/guards/`

**Login** (`auth.service.ts`):

1. Cari user berdasarkan email (huruf kecil).
2. `bcrypt.compare(password, user.passwordHash)`: password tidak pernah disimpan apa adanya, hanya hash-nya.
3. Jika cocok, buat token: `jwt.signAsync({ sub: id, email, name, role })`.
4. Pesan gagal selalu "Email atau password salah" agar penyerang tidak tahu email mana yang terdaftar.

**AuthGuard** (`common/guards/auth.guard.ts`):

1. Lewati jika endpoint `@Public()`.
2. Ambil header `Authorization: Bearer <token>`.
3. `jwt.verifyAsync(token)` memeriksa tanda tangan dan masa berlaku.
4. Tempel data user ke `request.user`, yang nanti diambil controller lewat `@CurrentUser()`.

**RolesGuard**: membaca label `@Roles(...)` pada endpoint dan membandingkan dengan `request.user.role`.

## Hak akses data: `common/utils/access.ts`

Tiga fungsi kecil yang dipakai di semua service:

```ts
canSeeAll(user)        // true untuk ADMIN & MANAGER
ownerFilter(user)      // {} untuk admin/manajer, { ownerId: user.id } untuk sales
assertOwner(user, id)  // lempar 403 jika sales membuka data orang lain
```

Contoh di `LeadsService.findAll`:

```ts
const where = { ...ownerFilter(user), ...filterLain };
```

Dengan satu baris ini Sales otomatis hanya melihat lead miliknya.

## `leads/leads.service.ts` (paling penting)

- `findAll`: pencarian (`contains`, `mode: 'insensitive'` = tidak peduli huruf besar/kecil), filter tahap & pemilik, paginasi (`skip`, `take`). `$transaction([findMany, count])` menjalankan dua query sekaligus.
- `board`: semua lead untuk kanban.
- `create`: Sales selalu menjadi pemilik; Admin/Manajer boleh memilih pemilik.
- `updateStage`: **aturan bisnis utama**. Jika tahap menjadi `WON` dan belum punya pelanggan, buat `Customer` baru dari data lead. Semua dijalankan di dalam `prisma.$transaction(async (tx) => ...)`: jika satu langkah gagal, semuanya dibatalkan, sehingga tidak ada lead "Deal" tanpa pelanggan.

## `customers/`, `activities/`, `transactions/`

Polanya sama dengan leads. Hal khusus:

- `CustomersService.findAll` menghitung total pembelian dengan **satu** query `groupBy`, bukan satu query per pelanggan (menghindari masalah "N+1 query").
- `ActivitiesService.create` memastikan user berhak atas lead/pelanggan yang dipilih sebelum menyimpan.
- `TransactionsService`:
  - `markOverdue()` mengubah PENDING yang lewat jatuh tempo menjadi OVERDUE setiap kali daftar dibuka.
  - `nextInvoiceNumber()` membuat nomor `INV-YYYYMM-0001` berurutan per bulan.
  - Saat status menjadi PAID, `paidAt` diisi tanggal sekarang.

## `audit/`: riwayat (audit log)

- `audit.utils.ts` (fungsi murni, dites): `diffChanges` membandingkan data sebelum & sesudah dan hanya mengembalikan field yang benar-benar berubah; `normalize` mengubah Decimal/Date menjadi bentuk JSON; `snapshot` mencatat semua nilai saat data dibuat/dihapus.
- `audit.service.ts`: `log()` dipanggil oleh service lain **setelah** aksi berhasil. Perubahan kosong dilewati. Jika penyimpanan log gagal, aksi utama tetap berhasil dan errornya ditulis ke log server (pilihan sadar: aplikasi tetap jalan; sistem keuangan biasanya memilih membatalkan aksi).
- `AuditModule` bersifat `@Global`, jadi `AuditService` bisa disuntikkan ke semua service tanpa import modul.
- Yang dicatat: tambah/ubah/hapus lead, pelanggan, transaksi, aktivitas, pengguna; perpindahan tahap; lead menjadi pelanggan; ganti/reset password (tanpa nilainya); login dan login gagal (tanpa IP, demi privasi pengunjung demo).
- `audit.controller.ts` hanya punya endpoint **GET**. Tidak ada endpoint ubah/hapus, sehingga log tidak bisa dimanipulasi lewat API.

## `dashboard/`

- `dashboard.utils.ts`: fungsi perhitungan **murni** (tanpa database): persentase perubahan, tingkat konversi, pengelompokan per bulan. Dipisah agar mudah dites.
- `dashboard.service.ts`: menjalankan beberapa query paralel dengan `Promise.all`, lalu merangkum KPI, grafik 6 bulan, pipeline per tahap, peringkat sales (hanya Admin/Manajer), aktivitas terbaru, dan tagihan tertunda.

## `reports/`: laporan penjualan

- `reports.utils.ts` (fungsi murni, dites):
  - `parseRange` mengubah `?from=&to=` menjadi rentang tanggal, default bulan ini, maksimal 1 tahun.
  - `previousRange` membuat periode pembanding dengan panjang yang sama (untuk persentase naik/turun).
  - `buildTrend` mengelompokkan pendapatan per hari (rentang sampai 62 hari) atau per bulan, lengkap dengan nilai 0 untuk hari kosong.
  - `toCsv` membuat CSV yang aman dibuka di Excel.
- `reports.service.ts` menjalankan 6 query paralel, lalu menghitung ringkasan, performa per sales, sumber lead, dan pelanggan teratas. Perhatikan dua definisi berbeda: **lead baru** dihitung dari `createdAt`, sedangkan **konversi** dari lead yang *ditutup* (`closedAt`) pada periode tersebut.
- `reports.controller.ts` untuk ekspor memakai `@Res()` dan header `Content-Disposition: attachment` agar browser mengunduh file.

## Keamanan tambahan

- **Cookie httpOnly** (`auth/auth.cookie.ts`): login menyimpan token di cookie, bukan di body respons.
- **AuthGuard** membaca token dari cookie (atau header Bearer), lalu mengecek user di database: masih aktif? password diganti setelah token dibuat? Role juga diambil dari database.
- **Rate limiting** (`common/guards/rate-limit.guard.ts`): guard buatan sendiri yang menghitung request per IP di memori. `@RateLimit({ limit: 5, ttl: 60000 })` dipasang di login dan ganti password. Awalnya memakai `@nestjs/throttler`, tetapi paket itu masih format CommonJS dan gagal dimuat di server Vercel (yang tidak mendukung `require()` modul ESM), jadi diganti guard sederhana yang mudah dites.
- **Reset demo harian** (`demo/`): Vercel Cron memanggil `GET /api/cron/reset-demo` setiap 03.00 WIB. Endpoint ini hanya jalan jika `DEMO_MODE=true` dan header membawa `CRON_SECRET`. Data demo disiapkan di memori lalu disimpan dengan `createMany` dalam satu transaksi, jadi cepat dan tidak pernah setengah jadi.
- **helmet** dan **cookie-parser** dipasang di `main.ts`.
- **Validasi .env** (`config/env.ts`) dijalankan oleh `ConfigModule.forRoot({ validate })`.
- **Ganti password** (`AuthService.changePassword`) mengisi `passwordChangedAt`, sehingga token lama di perangkat lain otomatis ditolak.

## Format error API

Semua error berbentuk:

```json
{ "statusCode": 400, "message": ["Format email tidak valid"], "error": "Bad Request" }
```

| Kode | Arti |
| --- | --- |
| 400 | Input tidak valid |
| 401 | Belum login / token kadaluarsa |
| 403 | Login, tetapi tidak berhak |
| 404 | Data tidak ditemukan |
| 409 | Data duplikat |
| 429 | Terlalu banyak percobaan (rate limit) |

Lanjut ke [5. Frontend](05-frontend.md).
