# Code Review — December 2026

A structured review of the NexCRM source, covering authentication, role-based access, input validation, database access, and error handling. Each finding lists the impact, the fix, and the test that now guards it.

## Scope and method

Every backend module was read end to end (`auth`, `users`, `leads`, `customers`, `transactions`, `activities`, `reports`, `dashboard`, `audit`, `demo`, and the guards and filters in `common/`), together with the frontend forms that send data to it. Each finding was then reproduced or reasoned through against the code before being fixed.

## What was already solid

| Area | Implementation |
| --- | --- |
| Authentication | JWT in an `httpOnly`, `sameSite=lax`, `secure` (production) cookie; passwords hashed with bcrypt; sessions revoked when the password changes (`passwordChangedAt` vs. token `iat`) or the account is deactivated. |
| Authorization | Global `AuthGuard` (deny by default, opt out with `@Public()`), `RolesGuard` for role checks, and row-level ownership (`ownerFilter`, `assertOwner`) applied in every service, so a Sales user can never read or edit another rep's data even with a guessed ID. |
| Validation | Global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`; every DTO has types and length limits; UUID route params are parsed with `ParseUUIDPipe`. |
| Database | Prisma (parameterized queries, no raw SQL); `Decimal` for money; multi-step business rules (lead → customer) run in a transaction; aggregates use `groupBy` instead of N+1 queries. |
| Errors | Prisma error codes are mapped to clean HTTP responses without leaking internals; the audit log is best-effort and can never break the main action. |
| Hardening | Helmet headers, CORS limited to the frontend origin, `Cache-Control: no-store` on API responses, rate limiting on login and password change, environment validated at boot. |

## Findings and fixes

| # | Severity | Finding | Fix | Guarded by |
| --- | --- | --- | --- | --- |
| 1 | High (bug) | A lead **created directly with stage "Won"** was saved as Won, so the stage-change logic returned early: no customer was created and `closedAt` stayed empty. | The lead is created first, then moved through `updateStage`, so the same business rule runs for create and update. | e2e `leads.spec.ts` |
| 2 | High (bug) | **Clearing an optional field** (email, phone, company…) in an edit form had no effect: the frontend dropped empty strings, so the old value silently stayed. | Edit forms send `null` for cleared fields (`forUpdate`); update DTOs accept `null` for optional columns and still reject `null` for required ones (`name`, `value`). | unit `api.test.ts`, e2e `leads.spec.ts` |
| 3 | Medium (bug) | An **overdue invoice stayed "Overdue"** after its due date was moved to the future; a new invoice created with a past due date started as "Pending". | Status is derived from the due date on create and update (`resolveStatus`); `paidAt` is cleared when a payment is reverted. | unit `transaction-status.spec.ts` |
| 4 | Medium (race) | Two invoices created at the same moment could compute the **same invoice number**; the second request failed with a 409. | Creation retries with the next number when the unique constraint fires (up to 3 attempts). | code path in `transactions.service.ts` |
| 5 | Medium (security) | **Login timing leaked which emails exist**: unknown emails returned faster because bcrypt was skipped. | bcrypt always runs, against a dummy hash for unknown emails, so both paths take the same time. | `auth.service.spec.ts` |
| 6 | Low (data integrity) | Admins/Managers could assign a lead or customer to a **deactivated or non-existent user**, making the record invisible to every Sales rep. | `assertActiveOwner` rejects inactive or unknown owners with a 400. | — |
| 7 | Low (hardening) | Some inputs had **no maximum length** (login password, user name/email, search). A multi-megabyte password would still be hashed. | `MaxLength` added (password 128, email 254, name 100, search 100). | — |
| 8 | Low (hardening) | The cron secret was compared with `===`, which is **not constant-time**. | `crypto.timingSafeEqual`. | `demo-reset.controller.spec.ts` |

## Known limitations (accepted for this project)

- **Rate limiting is in memory.** On serverless hosting each instance keeps its own counters. A shared store such as Redis is the production answer and is listed as the next improvement.
- **No email-based password reset.** Admins reset passwords; self-service reset needs an email provider.
- **Single-tenant.** One company per deployment; multi-tenancy would add an `organizationId` to every table and filter.
