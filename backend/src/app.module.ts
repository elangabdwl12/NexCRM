import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.js';
import { ReportsModule } from './reports/reports.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { ActivitiesModule } from './activities/activities.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { AuthGuard } from './common/guards/auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { HealthController } from './health.controller.js';

/**
 * AppModule = modul induk yang merangkai semua modul fitur.
 * Setiap fitur (leads, customers, dst.) punya modulnya sendiri:
 * controller (menerima request) + service (logika & database).
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Rate limiting: maksimal 120 request per menit per IP (login punya batas lebih ketat).
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }],
      errorMessage: 'Terlalu banyak permintaan, coba lagi dalam 1 menit',
    }),
    JwtModule.registerAsync({
      global: true,
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        return { secret: secret!, signOptions: { expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as never } };
      },
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    LeadsModule,
    CustomersModule,
    ActivitiesModule,
    TransactionsModule,
    DashboardModule,
    ReportsModule,
  ],
  controllers: [HealthController],
  providers: [
    // Urutan penting: batasi jumlah request, cek login (AuthGuard), lalu cek role (RolesGuard).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
