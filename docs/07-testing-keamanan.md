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
| `frontend/src/lib/format.test.ts` | Format Rupiah, tanggal, waktu relatif, inisial | 5 |
| `frontend/src/features/auth/login-page.test.tsx` | Validasi form login, tombol akun demo | 2 |
| `frontend/src/features/profile/password-schema.test.ts` | Aturan password baru & konfirmasi | 4 |
| `frontend/src/features/reports/report-presets.test.ts` | Pilihan periode laporan (termasuk pergantian tahun) | 4 |

Jalankan dengan `npm test` di masing-masing folder.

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
| Menebak password berulang (brute force) | Rate limiting: login & ganti password maks. 5x per menit per IP, endpoint lain 120x per menit | `app.module.ts`, `auth.controller.ts` |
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
| Rahasia ikut ke GitHub | `.env` ada di `.gitignore`, contoh di `.env.example` | `.gitignore` |

### Kenapa cookie httpOnly, bukan localStorage?

Versi pertama NexCRM menyimpan token di `localStorage`. Itu praktis, tetapi jika suatu saat ada celah XSS (skrip jahat berjalan di halaman), skrip itu bisa membaca token dan memakainya dari komputer lain. Dengan cookie httpOnly, browser tetap mengirim token ke server, tetapi JavaScript (termasuk skrip jahat) tidak bisa membacanya.

Catatan deploy: cookie `sameSite: lax` hanya dikirim jika frontend dan API dianggap satu situs. Saat deploy, arahkan `/api` di domain frontend ke backend (misalnya fitur *rewrites* di Vercel).

## Yang bisa ditingkatkan (bahan belajar berikutnya)

- **Refresh token** agar sesi bisa diperpanjang tanpa login ulang setiap hari.
- **Test end-to-end** dengan database khusus test (Supertest atau Playwright).
- **Audit log**: mencatat siapa mengubah apa dan kapan.
- **Code splitting** halaman dengan `React.lazy` agar file JavaScript awal lebih kecil.

Lanjut ke [8. Glosarium & latihan](08-glosarium-latihan.md).
