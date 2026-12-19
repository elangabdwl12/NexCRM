# NexCRM

[![CI](https://github.com/elangabdwl12/NexCRM/actions/workflows/ci.yml/badge.svg)](https://github.com/elangabdwl12/NexCRM/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React](https://img.shields.io/badge/React-19-61dafb)
![NestJS](https://img.shields.io/badge/NestJS-12-e0234e)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7-336791)
![License: MIT](https://img.shields.io/badge/license-MIT-a3e635)

**A full-stack CRM for small sales teams.** Track leads through a drag-and-drop pipeline, turn won deals into customers automatically, log every call and meeting, issue invoices, and see revenue and team performance on a live dashboard. Access is role-based, so each sales rep sees only their own data.

> 🇮🇩 Versi Bahasa Indonesia: [README.id.md](README.id.md)

**Live demo: [nexcrm-elangabdwl12.vercel.app](https://nexcrm-elangabdwl12.vercel.app)**. On the login page, click **Admin**, **Manajer** (Manager), or **Sales** to sign in instantly. The demo data resets every night at 03:00 (UTC+7).

![Dashboard](docs/screenshots/dashboard.jpg)

## Why I built it

Small sales teams often run on spreadsheets and chat threads: leads get forgotten, nobody knows which deals are close to closing, and invoices slip past their due date. NexCRM puts the whole sales cycle in one place, from first contact to paid invoice, with clear ownership of every record.

**Target users**

| Role | What they do in NexCRM |
| --- | --- |
| **Sales rep** | Manages their own leads and customers, logs activities, creates invoices. |
| **Sales manager** | Sees the whole team's pipeline, reports, and change history. |
| **Admin** | Everything a manager can do, plus managing user accounts and roles. |

## Features

| Feature | Details |
| --- | --- |
| **Authentication & roles** | JWT in an httpOnly cookie, three roles (Admin, Manager, Sales), row-level ownership: Sales users only ever see their own records. |
| **Dashboard** | Monthly revenue with a 6-month trend, new leads, conversion rate gauge, pipeline value, top performers, recent activity, unpaid invoices. |
| **Leads** | Search, filter by stage and owner, pagination, create/edit/delete with validation. |
| **Kanban pipeline** | Six stages (New → Contacted → Proposal → Negotiation → Won / Lost) with drag and drop. |
| **Automatic conversion** | Moving a lead to **Won** creates the customer in the same database transaction. |
| **Customers** | List and detail view with contact info, lead history, invoices, communication timeline, and change history. |
| **Activities** | Log calls, emails, meetings, and notes on a lead or customer. |
| **Transactions** | Auto-numbered invoices (`INV-YYYYMM-0001`); Pending / Paid / Overdue status derived from the due date. |
| **Sales reports** | Any date range, per-rep filter, revenue trend, rep performance, lead sources, top customers, CSV export for Excel. |
| **Audit log** | Who created, changed, or deleted what and when (field-level before → after), including failed logins. Read-only. |
| **User management** | Admins add users, change roles, deactivate accounts, and reset passwords (old sessions are revoked). |
| **UI** | Sidebar + top bar with global search and invoice notifications, dark mode, responsive from phone to desktop, skeleton loading states. |

## Screenshots

| Kanban pipeline | Customer detail |
| --- | --- |
| ![Pipeline](docs/screenshots/pipeline.jpg) | ![Customer detail](docs/screenshots/customer-detail.jpg) |
| **Customers** | **Transactions** |
| ![Customers](docs/screenshots/customers.jpg) | ![Transactions](docs/screenshots/transactions.jpg) |
| **Sales report** | **Audit log** |
| ![Reports](docs/screenshots/reports.jpg) | ![Audit log](docs/screenshots/audit-log.jpg) |
| **Dark mode** | **Login** |
| ![Dashboard, dark mode](docs/screenshots/dashboard-dark.jpg) | ![Login](docs/screenshots/login.jpg) |

**Mobile**

<p>
  <img src="docs/screenshots/mobile-login.jpg" alt="Login on mobile" width="200" />
  <img src="docs/screenshots/mobile-dashboard.jpg" alt="Dashboard on mobile" width="200" />
  <img src="docs/screenshots/mobile-pipeline.jpg" alt="Pipeline on mobile" width="200" />
  <img src="docs/screenshots/mobile-customers.jpg" alt="Customers on mobile" width="200" />
</p>

The interface is in Bahasa Indonesia, since it was built for Indonesian sales teams.

## Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI (shadcn-style components) | Typed, fast to build, accessible primitives. |
| Data fetching | TanStack Query | Caching, background refresh, and cache invalidation after every change. |
| Forms | React Hook Form + Zod | Instant client-side validation; the server validates again. |
| Charts & motion | Recharts, Motion, GSAP, Lenis | Dashboard charts and smooth, reduced-motion-aware animation. |
| Backend | NestJS 12 (TypeScript, ESM) | Modules, guards, and DTO validation give a clear, testable structure. |
| ORM & database | Prisma 7 + PostgreSQL | Type-safe queries, versioned migrations, relational integrity. |
| Auth | JWT, bcrypt, httpOnly cookies | Stateless sessions that JavaScript in the page cannot read. |
| Testing | Vitest, Testing Library, Playwright | Unit tests on both sides plus end-to-end tests in a real browser. |
| CI/CD | GitHub Actions, Vercel, Neon | Every push is type-checked, tested, and built; Vercel deploys the frontend and serverless API. |

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>React + TanStack Query"] -- "HTTPS /api/*<br/>httpOnly cookie" --> A
  subgraph A["NestJS API"]
    direction TB
    G["Guards<br/>Auth → Roles → Rate limit"] --> C["Controllers<br/>(validated DTOs)"] --> S["Services<br/>business rules + ownership"]
  end
  S -- "Prisma Client" --> D[("PostgreSQL")]
  S -. "best-effort" .-> L["Audit log"]
  L --> D
```

1. The React app calls `/api/*` with the session cookie. TanStack Query caches responses and refetches after every mutation.
2. Every request passes three global guards: **AuthGuard** verifies the JWT and re-reads the user from the database (deactivated users and old sessions are rejected immediately), **RolesGuard** checks `@Roles(...)`, and **RateLimitGuard** throttles login and password attempts.
3. **ValidationPipe** rejects any body or query that doesn't match its DTO, including unknown fields.
4. **Services** apply ownership (`ownerFilter`, `assertOwner`) and business rules, and talk to PostgreSQL through Prisma. Multi-step changes, such as lead to customer, run inside a transaction.
5. Prisma errors are mapped to clean HTTP responses, so database details never leak to the client.

More detail: [architecture](docs/02-arsitektur.md), [database](docs/03-database.md), [backend](docs/04-backend.md), [frontend](docs/05-frontend.md), [feature flows](docs/06-alur-fitur.md) (all in Bahasa Indonesia).

### Data model

```mermaid
erDiagram
  User ||--o{ Lead : owns
  User ||--o{ Customer : owns
  User ||--o{ Activity : logs
  User ||--o{ AuditLog : performs
  Lead }o--o| Customer : "converts to"
  Customer ||--o{ Transaction : "is billed"
  Lead ||--o{ Activity : has
  Customer ||--o{ Activity : has
```

## Getting started

**Prerequisites:** Node.js 24 and PostgreSQL 15+.

```bash
git clone https://github.com/elangabdwl12/NexCRM.git
cd NexCRM

# 1. Backend
cd backend
npm install
cp .env.example .env          # set DATABASE_URL and a random JWT_SECRET (32+ characters)
npx prisma migrate dev        # create the database schema
npm run db:seed               # load sample data
npm run start:dev             # API on http://localhost:3000/api

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                   # open http://localhost:5173
```

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Demo accounts

All accounts use the password `password123`.

| Role | Email |
| --- | --- |
| Admin | `admin@nexcrm.id` |
| Manager | `manajer@nexcrm.id` |
| Sales | `andi@nexcrm.id`, `sari@nexcrm.id`, `dian@nexcrm.id` |

### Environment variables (backend)

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string. |
| `JWT_SECRET` | yes | At least 32 random characters; the server refuses to start otherwise. |
| `JWT_EXPIRES_IN` | no | Session length, default `1d`. |
| `FRONTEND_URL` | no | Allowed CORS origin, default `http://localhost:5173`. |
| `DEMO_MODE` | no | `true` on the public demo: locks account settings and enables the nightly reset. |
| `CRON_SECRET` | demo only | Secret that the scheduled reset job must present. |

## Usage walkthrough

1. **Sign in** as *Sales* (`andi@nexcrm.id`). You see only Andi's leads, customers, and invoices.
2. **Add a lead** on *Leads* and drag it across the **Pipeline**. Drop it on **Deal** (Won) and it appears under *Pelanggan* (Customers).
3. Open the customer, **log an activity**, and **create an invoice** (*Buat transaksi*). Mark it paid and the dashboard revenue updates.
4. **Sign in as Manager** to see the whole team, filter **reports** by rep or date, and export CSV.
5. Open **Riwayat** (audit log) to see every change from steps 2–4, field by field.

## Testing

```bash
cd backend && npm test              # 38 unit tests
cd frontend && npm test             # 22 unit tests
cd e2e && npm install && npm test   # 16 end-to-end tests in a real browser
```

- **Backend unit tests:** login and password rules, session revocation, role and ownership checks, demo-mode locks, rate limiting, the nightly reset guard, dashboard and report calculations, CSV export, audit-log diffs, invoice status rules, and environment validation.
- **Frontend unit tests:** formatting, form validation, form payloads, report period presets, and audit-log text.
- **End-to-end tests (Playwright):** sign in as each role; create, search, edit, and delete leads; create a lead directly as Won and see the customer appear; drag a lead to Won; create and pay an invoice; reports and CSV export; Sales vs. Manager permissions; and audit entries. They run against a separate `nexcrm_e2e` database that is recreated on every run.

### Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request to `main`:

1. **Backend** and **frontend** jobs run in parallel: install, type-check, unit test, production build.
2. If both pass, the **e2e** job starts PostgreSQL in a container, applies migrations, seeds data, and runs the Playwright suite against the real backend and frontend. On failure, the HTML report is uploaded as an artifact.

Vercel builds and deploys `main` separately; a red CI run flags the commit so a broken change is caught right away.

## Security

- Passwords hashed with bcrypt. Login always runs bcrypt, even for unknown emails, so response time doesn't reveal which accounts exist.
- Session JWT in an `httpOnly`, `sameSite=lax`, `secure` cookie; sessions are revoked when the password changes or the account is deactivated.
- Deny-by-default authentication, role guards, and row-level ownership checks in every service.
- Strict DTO validation (unknown fields rejected, length limits), Helmet security headers, CORS limited to the frontend, `no-store` caching for API responses.
- Rate limiting on login and password change (5 per minute).
- Append-only audit log. Passwords and visitor IP addresses are never stored in it.

See the [code review report](docs/09-code-review.md) for what was checked, what was fixed, and the known limitations.

## API overview

All endpoints are prefixed with `/api` and require a session, except login, logout, and health.

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/auth/login`, `/auth/logout` | public |
| GET | `/auth/me` | signed in |
| PATCH | `/auth/profile`, `/auth/password` | own account |
| GET | `/dashboard/summary`, `/reports/sales`, `/reports/sales/export` | all (Sales: own data) |
| GET, POST | `/leads`; GET `/leads/board` | all |
| GET, PATCH, DELETE | `/leads/:id`; PATCH `/leads/:id/stage` | owner, Manager, Admin |
| GET, POST, PATCH, DELETE | `/customers`, `/activities`, `/transactions` | owner, Manager, Admin |
| GET | `/users` | Admin, Manager |
| POST, PATCH | `/users`, `/users/:id` | Admin |
| GET | `/audit-logs` | Admin, Manager |
| GET | `/audit-logs/LEAD/:id`, `/audit-logs/CUSTOMER/:id` | record owner, Manager, Admin |

## Project structure

```
NexCRM/
├── backend/            NestJS REST API
│   ├── prisma/         schema, migrations, seed data
│   └── src/            auth, users, leads, customers, activities, transactions,
│                       dashboard, reports, audit, demo, common (guards, filters, DTOs)
├── frontend/           React app
│   └── src/            components (UI kit, layout), features (one folder per page),
│                       lib (API client, formatting), context (auth, theme)
├── e2e/                Playwright end-to-end tests
├── docs/               Technical documentation (Bahasa Indonesia) + code review
└── .github/workflows/  CI pipeline
```

## How this project was built

NexCRM was built with **AI-assisted development**: I used Claude (Anthropic) as a coding partner while I owned the product decisions.

- **My role:** defined the problem, users, and feature set; chose the stack and design direction; reviewed and tested every iteration; and asked for changes where something fell short, such as the audit log, the privacy fix for visitor IPs, the redesigned login, and the code review fixes.
- **AI's role:** helped design the architecture, write backend and frontend code and tests, and draft documentation. AI-assisted commits carry a `Co-Authored-By: Claude` trailer.
- **What I can explain:** the request lifecycle from click to database, JWT cookie authentication and role-based authorization, the Prisma data model and transactions, and how the test suites and CI pipeline protect each change. My study notes are in [`docs/`](docs/), including a [technical walkthrough and interview practice](docs/10-pemahaman-teknis.md).

## Roadmap

- Shared rate limiting with Redis for multi-instance deployments
- Self-service password reset by email
- Mobile card layout for wide tables


## License

[MIT](LICENSE)
