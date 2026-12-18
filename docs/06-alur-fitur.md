# 6. Alur fitur: dari klik sampai database

## A. Login

```
LoginPage (form) ──zod valid?──▶ auth.login() ──POST /api/auth/login──▶ AuthController.login
                                                                           │
                                     ◀── { accessToken, user } ──── AuthService.login
                                                                     ├ prisma.user.findUnique
                                                                     ├ bcrypt.compare
                                                                     └ jwt.signAsync
tokenStorage.set(token) → setUser(user) → navigate('/')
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

Lanjut ke [7. Testing & keamanan](07-testing-keamanan.md).
