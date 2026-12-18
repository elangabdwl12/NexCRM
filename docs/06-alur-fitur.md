# 6. Alur fitur: dari klik sampai database

## A. Login

```
LoginPage (form) → zod valid? → auth.login() → POST /api/auth/login
  └ ThrottlerGuard (maks 5x per menit)
  └ AuthController.login
      ├ AuthService.login: findUnique → bcrypt.compare → jwt.signAsync
      └ res.cookie('nexcrm_token', token, { httpOnly })
  ◀ { user } + Set-Cookie
setUser(user) → navigate('/')
```

## B. Sales menggeser lead ke "Deal"

```
PipelinePage onDrop
 └ move.mutate({ id, stage: 'WON' })
    ├ onMutate: ubah cache → kartu langsung pindah
    └ PATCH /api/leads/:id/stage { stage: 'WON' }
        ├ AuthGuard: token valid → request.user
        ├ ValidationPipe: UpdateStageDto (stage harus enum)
        └ LeadsService.updateStage
            ├ getOwned → assertOwner (sales hanya miliknya)
            └ $transaction
                ├ customer.create(...)        ← lead menjadi pelanggan
                └ lead.update({ stage, customerId, closedAt })
 onSuccess: toast "Deal! ..."
 onSettled: invalidate ['leads'], ['dashboard'], ['customers']
```

## C. Dashboard

```
DashboardPage useQuery(['dashboard'])
 └ GET /api/dashboard/summary
    └ DashboardService.summary(user)
        ├ Promise.all([...7 query paralel...])  ← sales: hanya datanya
        ├ hitung KPI: percentChange, conversionRate
        ├ groupByMonth → data grafik 6 bulan
        └ topSales (hanya admin/manajer)
```

Topbar juga memakai `queryKey: ['dashboard']`, sehingga notifikasi tagihan memakai cache yang sama tanpa request tambahan.

## D. Transaksi jatuh tempo

```
TransactionsPage → GET /api/transactions
 └ TransactionsService.findAll
     ├ markOverdue(): PENDING & dueDate < sekarang → OVERDUE
     ├ findMany + count (paginasi)
     └ groupBy status → ringkasan Lunas / Menunggu / Jatuh tempo
```

## E. Laporan & ekspor CSV

```
ReportsPage (pilih periode/sales)
 └ GET /api/reports/sales?from=&to=&ownerId=
    └ ReportsService.sales
        ├ parseRange + previousRange
        ├ Promise.all: transaksi lunas, periode sebelumnya, lead baru, lead ditutup, aktivitas, daftar sales
        └ hitung ringkasan, buildTrend, bySales, bySource, topCustomers
 Tombol Ekspor → api.download('/reports/sales/export') → CSV → file tersimpan
```

## F. Ganti password

```
ProfilePage → PATCH /api/auth/password
 └ AuthService.changePassword
     ├ cek password lama (bcrypt)
     ├ simpan hash baru + passwordChangedAt
     └ token baru → cookie (sesi ini tetap login)
Perangkat lain: request berikutnya → AuthGuard: iat < passwordChangedAt → 401 → kembali ke login
```

Lanjut ke [7. Testing & keamanan](07-testing-keamanan.md).
