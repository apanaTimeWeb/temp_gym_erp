---
feature: superadmin-billing-invoices-management
owner_role: superadmin
domain: superadmin-billing
database: MASTER_DB
status: implemented-verified-offline-and-pg19
api_prefix: /api/v1/superadmin/saas-billing/invoices
core_dependency_slots: 7
---

# Superadmin Billing Invoices Management — Backend Feature Contract

## 1. Purpose & Scope
Owns SaaS invoice listing, tenant picker options, manual payment recording, formula-safe CSV export via private S3, pre-signed PDF download lookup, transactional outbox resend queueing, and the currency-safe recovery-center projection.

## 2. Owned Database Tables & Migrations
- `MASTER_DB.platform_saas_subscriptions` (`1766477320000`, unchanged)
- `MASTER_DB.platform_saas_invoices` (`1766477320000` + forward additive `1766478520000` adding `FAILED` enum, `invoice_type`, `BIGINT` minor units, payment metadata, `issued_at`, `pdf_object_key`, recovery columns, checks, and indexes)

## 3. Authorized Same-DB Read Joins
- `platform_gyms` (read-only tenant name, GST number, plan label, active picker)
- `platform_saas_plans` (read-only subscription plan name)
- `platform_settings` (optional `invoice_recovery_policy` JSON)

## 4. API Endpoint Inventory (`7` routes)
| Method | Path | Controller | Idempotency | SLA |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/saas-billing/invoices` | Query | No | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `GET` | `/api/v1/superadmin/saas-billing/invoices/tenants` | Query (static) | No | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `GET` | `/api/v1/superadmin/saas-billing/invoices/export` | Query (static) | No | `TIER_3_COMPLEX_SYNC` (`500ms`) |
| `GET` | `/api/v1/superadmin/saas-billing/invoices/recovery-center` | Query (static) | No | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `GET` | `/api/v1/superadmin/saas-billing/invoices/:invoiceId/download` | Query | No | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `POST` | `/api/v1/superadmin/saas-billing/invoices/manual-payment` | Command (static) | Required UUIDv4 | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `POST` | `/api/v1/superadmin/saas-billing/invoices/:invoiceId/resend` | Command | Required UUIDv4 | `TIER_2_STANDARD_CRUD` (`200ms`) |

## 5. Authentication & Authorization
All endpoints enforce `JwtAuthGuard` + `RolesGuard` with `@Roles(UserRole.SUPERADMIN)`. Missing actor throws `401 INVOICE.AUTH.UNAUTHENTICATED`.

## 6. Wire Currency Unit Contract (Rule 122 / 124)
- **Request (`POST /manual-payment`):** Positive **major currency units** (`amount`, matching FE `CreateManualPaymentDtoSchema`). Converted server-side using exact `BigInt` decimal parsing respecting `getCurrencyMinorExponent(currency)` (`0` JPY/KRW/VND, `2` INR/USD, `3` BHD/KWD/OMR). Excess decimal places or `> Number.MAX_SAFE_INTEGER` minor units return `400 INVOICE.AMOUNT.OUT_OF_RANGE`.
- **Response (`SaaSInvoice.amount` / Recovery amounts):** Integer **minor units** (`BIGINT` persisted, verified safe integer).

## 7. Status Mapping Contract
- `PAID` ↔ `PAID`, `OVERDUE` ↔ `OVERDUE`, `FAILED` ↔ `FAILED`.
- `DRAFT`/`ISSUED` project to `PENDING` (filtering `status=PENDING` queries `IN ('DRAFT', 'ISSUED')`).
- `VOID` invoices are excluded from default invoice list/metrics and surfaced truthfully inside `recovery-center.reconciliation`.

## 8. Validation Rules
`GlobalValidationPipe` (`transform`, `whitelist`, `forbidNonWhitelisted`). Strict `YYYY-MM-DD` calendar validation (`2026-02-30` rejected), `startDate <= endDate`, `limit <= 100`, optional blank `referenceNumber`/`notes`/`paymentDate` normalized to `undefined`.

## 9. Nullability & Optional Property Omission
FE `SaaSInvoiceSchema` declares `paidAt`, `paymentMethod`, and `taxId` as `.optional()` (not `.nullable()`). Mapper omits these keys whenever DB values are null or blank.

## 10. Pagination & Limits
List uses `buildPaginationMeta(total, page, limit)` (`totalPages: 0` on empty result, matching FE schema). Caps: `limit <= 100`, `export <= 1000`, `tenants <= 500`, `recovery <= 100`, `reconciliation <= 50`.

## 11. Transactions & Locking
Write operations execute strictly inside `UnitOfWorkService.execute(MASTER_DATA_SOURCE)`. Resend locks the invoice row (`SELECT ... FOR UPDATE`).

## 12. Idempotency Policy
`POST /manual-payment` and `POST /:invoiceId/resend` require RFC-4122 UUIDv4 `Idempotency-Key` via `IdempotencyService.executeOnce()`. Exact replay returns cached status/body with `X-Cache: IDEMPOTENCY_HIT`. GET endpoints never require `Idempotency-Key`.

## 13. Events & Audit Logging
- `SUPERADMIN.INVOICE.MANUAL_PAYMENT_RECORDED`
- `SUPERADMIN.INVOICE.RESEND_REQUESTED`
Written atomically with immutable `audit_logs` inside the same DB transaction.

## 14. Private Object Storage & Truthful Failures
- `GET /export`: uploads formula-safe UTF-8 CSV (`CWE-1236` escaped) to private S3 under `exports/invoices/{uuid}.csv`, returning short-lived pre-signed URL. S3 failure propagates `500 INFRASTRUCTURE.STORAGE.FAILED` (no fake `/mock-invoices.csv`).
- `GET /:invoiceId/download`: signs `pdf_object_key` when present; otherwise returns `404 INVOICE.PDF.NOT_AVAILABLE` (no fake `/mock-invoice.pdf`).

## 15. Recovery Center Currency Safety
Summary totals filter strictly to the dominant active currency among `FAILED`/`OVERDUE` invoices (`INR` fallback). Cross-currency amounts are never summed. Unconfigured policy returns `'Not configured'` values honestly.

## 16. RAG Markdown Output
`GET /api/v1/superadmin/saas-billing/invoices?format=rag` uses local `mapInvoicesToRag()` omitting `taxId`/GST numbers and escaping pipes/newlines.

## 17. Error Handling & Codes
All errors follow canonical `ApiFailure` with `ERROR_CATEGORIES.*` and `INVOICE.*` codes (`UNAUTHENTICATED`, `NOT_FOUND`, `GYM_NOT_FOUND`, `PDF_NOT_AVAILABLE`, `INVALID_PAYLOAD`, `INVALID_DATE_RANGE`, `AMOUNT_OUT_OF_RANGE`, `CONFLICT`).

## 18. Security & Privacy
Zero raw `gst_number` in RAG/CSV exports; zero owner emails/phones/Aadhaar selected in tenant picker; parameterized SQL everywhere; `ILIKE` wildcards escaped.

## 19. Localization
`invoices-management-locales/{en,hi}/superadmin-billing-invoices-management.json` (8/8 matching keys).

## 20. Module Isolation & File Count
Rule 0H prefix `invoices-management-*`, zero `exports:`, zero barrels, zero sibling TS imports. `22` production TS files (`20` runtime + `2` migrations) covering one coherent invoice/subscription lifecycle.

## 21. Verification & Harness
Standalone harness, unit tests, DTO/contract tests, and 8-state mock catalog live under `invoices-management-tests/`. Disposable PG 19 script verifies full migration chain, `down/up`, filters, manual payment idempotency, resend outbox/audit, and recovery center.

## 22. Known Deferred Runtime Checks
Redis live connectivity (`REDIS_ENABLED=false`), live S3 bucket upload/download smoke test, live SMTP outbox consumer worker, and browser Playwright/Lighthouse runs are deferred to host runtime.
