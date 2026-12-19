# 7. Testing & keamanan

## Test yang ada

| Lokasi | Yang dites | Jumlah |
| --- | --- | --- |
| `backend/src/auth/auth.service.spec.ts` | Login berhasil, password salah, email tidak terdaftar, user nonaktif | 4 |
| `backend/src/common/utils/access.spec.ts` | Aturan hak akses Admin/Manajer/Sales | 3 |
| `backend/src/auth/auth.service.spec.ts` (ganti password) | Password lama salah ditolak, hash baru & waktu ganti disimpan, token baru tetap sah | 2 |
| `backend/src/dashboard/dashboard.utils.spec.ts` | Persentase perubahan, konversi, pengelompokan bulan | 4 |
| `backend/src/reports/reports.utils.spec.ts` | Rentang tanggal laporan, tren harian/bulanan, CSV aman | 6 |
| `backend/src/config/env.spec.ts` | Validasi isi .env | 2 |
| `backend/src/common/guards/rate-limit.guard.spec.ts` | Batas request per menit | 2 |
| `backend/src/common/guards/demo-mode.guard.spec.ts` | Mode demo mengunci ganti password & kelola user | 2 |
| `backend/src/demo/demo-reset.spec.ts` | Reset demo harian hanya dengan kunci rahasia & mode demo | 2 |
| `backend/src/audit/audit.utils.spec.ts` | Hanya field yang berubah dicatat, normalisasi Decimal/Date, snapshot, penyamaran IP | 6 |
| `backend/src/auth/auth.service.spec.ts` (audit) | Login gagal tercatat tanpa menyimpan password | 1 |
| `frontend/src/lib/format.test.ts` | Format Rupiah, tanggal, waktu relatif, inisial | 5 |
| `frontend/src/features/auth/login-page.test.tsx` | Validasi form login, tombol akun demo | 2 |
| `frontend/src/features/profile/password-schema.test.ts` | Aturan password baru & konfirmasi | 4 |
| `frontend/src/features/reports/report-presets.test.ts` | Pilihan periode laporan (termasuk pergantian tahun) | 4 |
| `frontend/src/features/audit/audit-format.test.ts` | Teks riwayat: label tahap/status, kalimat aksi, link data | 5 |

Jalankan dengan `npm test` di masing-masing folder.

### Test end-to-end (Playwright)

| File | Skenario |
| --- | --- |
| `e2e/tests/auth.setup.ts` | Login Admin, Manajer, Sales lewat halaman login, sesi disimpan untuk test lain |
| `e2e/tests/auth.spec.ts` | Password salah, halaman terkunci tanpa login, logout |
| `e2e/tests/leads.spec.ts` | Tambah lead (termasuk validasi email), cari, ubah, hapus |
| `e2e/tests/pipeline.spec.ts` | Lead dipindah ke Deal lewat menu kartu, otomatis jadi pelanggan |
| `e2e/tests/transactions.spec.ts` | Buat transaksi, tandai lunas |
| `e2e/tests/reports.spec.ts` | Laporan penjualan Manajer, unduh CSV |
| `e2e/tests/roles.spec.ts` | Sales tidak bisa membuka menu/halaman/API Pengguna (403), Manajer bisa |
| `e2e/tests/audit.spec.ts` | Perubahan lead muncul di panel riwayat detail lead & halaman Riwayat; Sales tidak bisa membuka Riwayat (403) |

Cara kerjanya (`e2e/playwright.config.ts`):

1. **globalSetup** membuat database `nexcrm_e2e` (jika belum ada), menjalankan migrasi, lalu mengisi data demo. Ada pengaman: nama database wajib mengandung "e2e" atau "test", karena seed menghapus semua data.
2. **webServer** menyalakan backend di port 3101 dan frontend di port 5174 (`API_PROXY_TARGET` mengarahkan `/api` ke backend test).
3. Proyek **setup** login sekali per role dan menyimpan cookie sesi (`storageState`). Test lain memakai sesi itu, sehingga tidak terkena rate limit login (5x per menit).
4. Test berjalan berurutan (1 worker) karena memakai satu database bersama. Selector memakai label dan role aksesibilitas (`getByRole`, `getByLabel`), sama seperti cara pengguna dan pembaca layar menemukan elemen.

Jika ada yang gagal, Playwright menyimpan screenshot dan trace di `e2e/test-results`; buka laporannya dengan `npm run report`.

**Unit test** menguji satu bagian kecil secara terpisah. Di `auth.service.spec.ts`, database diganti **mock** (`vi.fn()`), jadi test cepat dan tidak butuh PostgreSQL.

**Component test** (Testing Library) merender komponen dan berinteraksi seperti pengguna: klik tombol, lalu cek teks yang muncul.

### Pengujian manual yang sudah dilakukan

- Semua endpoint dicoba dengan `curl`: tanpa token → 401, Sales membuka `/users` → 403, Sales membuka lead sales lain → 403, input asing (`"hack": 1`) → 400.
- Memindahkan lead ke Deal membuat pelanggan baru secara otomatis.
- Tampilan dicek di desktop, HP (375 px), dan mode gelap.
- Login salah 5 kali dalam semenit → percobaan berikutnya ditolak (429).
- Setelah ganti password, cookie lama (perangkat lain) ditolak dengan pesan "Password sudah diganti".
- Logout menghapus cookie; request berikutnya 401.

## Langkah keamanan

| Ancaman | Penanganan | File |
| --- | --- | --- |
| Password bocor dari database | Disimpan sebagai hash bcrypt, tidak pernah dikirim ke frontend | `users.service.ts` (`publicFields`) |
| Password lemah | Minimal 8 karakter, wajib huruf dan angka (dicek di frontend dan backend) | `auth/dto/profile.dto.ts` |
| Menebak email terdaftar | Pesan login gagal selalu sama | `auth.service.ts` |
| Menebak password berulang (brute force) | Rate limiting: login & ganti password maks. 5x per menit per IP, endpoint lain 120x per menit | `common/guards/rate-limit.guard.ts`, `auth.controller.ts` |
| Pengunjung demo merusak akun demo | Mode demo mengunci ganti password, ubah profil, kelola pengguna; data demo di-reset otomatis setiap hari | `demo-mode.guard.ts`, `demo/demo-reset.controller.ts` |
| Token dicuri lewat XSS | Token di cookie **httpOnly**, JavaScript tidak bisa membacanya | `auth/auth.cookie.ts` |
| CSRF (situs lain memicu aksi atas nama user) | Cookie `sameSite: lax` + CORS hanya untuk alamat frontend | `auth.cookie.ts`, `main.ts` |
| Sesi lama tetap aktif setelah password diganti / akun dinonaktifkan | AuthGuard mengecek `isActive` dan `passwordChangedAt` di database setiap request | `common/guards/auth.guard.ts` |
| Perubahan role terlambat berlaku | Role diambil dari database setiap request, bukan dari token | `auth.guard.ts` |
| Akses tanpa login | Guard global, semua endpoint wajib login kecuali `@Public()` | `app.module.ts` |
| Sales melihat data orang lain | Filter `ownerId` + `assertOwner` di setiap service (termasuk laporan) | `common/utils/access.ts` |
| Menaikkan role lewat request | `forbidNonWhitelisted` menolak field asing; hanya Admin yang boleh `PATCH /users` | `main.ts`, `users.controller.ts` |
| Admin mengunci diri sendiri | Tidak bisa menonaktifkan atau mengubah role akun sendiri | `users.service.ts` |
| SQL injection | Prisma memakai query berparameter | semua service |
| CSV injection (rumus Excel berbahaya) | Sel yang diawali = + - @ diberi tanda kutip tunggal | `reports/reports.utils.ts` |
| Clickjacking, MIME sniffing, dll. | Header keamanan dari **helmet** | `main.ts` |
| Konfigurasi salah di server | Aplikasi menolak start jika `DATABASE_URL` kosong atau `JWT_SECRET` kurang dari 32 karakter | `config/env.ts` |
| Bocornya detail error database | Diubah menjadi pesan umum oleh exception filter | `prisma-exception.filter.ts` |
| Perubahan data tidak bisa dilacak | **Audit log** otomatis (siapa, apa, kapan, nilai lama → baru), termasuk login gagal + IP; hanya bisa dibaca, password tidak pernah dicatat. Di demo online IP disamarkan (`36.72.x.x`) karena semua pengunjung memakai akun demo yang sama dan bisa membuka Riwayat | `audit/` |
| Rahasia ikut ke GitHub | `.env` ada di `.gitignore`, contoh di `.env.example` | `.gitignore` |

### Kenapa cookie httpOnly, bukan localStorage?

Versi pertama NexCRM menyimpan token di `localStorage`. Itu praktis, tetapi jika suatu saat ada celah XSS (skrip jahat berjalan di halaman), skrip itu bisa membaca token dan memakainya dari komputer lain. Dengan cookie httpOnly, browser tetap mengirim token ke server, tetapi JavaScript (termasuk skrip jahat) tidak bisa membacanya.

Catatan deploy: cookie `sameSite: lax` hanya dikirim jika frontend dan API dianggap satu situs. Saat deploy, arahkan `/api` di domain frontend ke backend (misalnya fitur *rewrites* di Vercel).

## Yang bisa ditingkatkan (bahan belajar berikutnya)

- **Refresh token** agar sesi bisa diperpanjang tanpa login ulang setiap hari.
- **CI di GitHub Actions** agar unit test dan test end-to-end berjalan otomatis setiap push.
- **Rate limit di Redis** agar batas percobaan login berlaku sama di semua instance server.
- **Lupa password & verifikasi email** (butuh layanan pengiriman email).
- **Code splitting** halaman dengan `React.lazy` agar file JavaScript awal lebih kecil.

Lanjut ke [8. Glosarium & latihan](08-glosarium-latihan.md).
