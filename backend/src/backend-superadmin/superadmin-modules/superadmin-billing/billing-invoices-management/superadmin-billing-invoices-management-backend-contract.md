# API Contract — `billing-invoices-management`

Base path: `/api/v1/superadmin/saas-billing/invoices` (`SUPERADMIN` Bearer JWT required).

## `GET /`
- Query: `page>=1`, `limit<=100`, `search?`, `status?: ALL|PAID|PENDING|FAILED|OVERDUE`, `range?`, `startDate?`, `endDate?`, `format?: json|rag`
- Response `200`: `ApiSuccess<SaaSInvoice[]>` with `meta: PaginationMeta` (or Markdown when `format=rag`).

## `GET /tenants`
- Response `200`: `ApiSuccess<Array<{ id: string; name: string; plan: string }>>` (active gyms, max `500`).

## `GET /export`
- Query: same filters as `GET /` (max `1000` rows).
- Response `200`: `ApiSuccess<{ downloadUrl: string }>` (short-lived S3 pre-signed URL for formula-safe CSV).

## `GET /recovery-center`
- Response `200`: `ApiSuccess<SuperadminBillingInvoicesV1Data>` (dominant-currency totals, real `FAILED`/`OVERDUE` rows, real `VOID` reconciliation rows, `platform_settings.invoice_recovery_policy` or `'Not configured'`).

## `GET /:invoiceId/download`
- Response `200`: `ApiSuccess<{ downloadUrl: string }>` when `pdf_object_key` exists; `404 INVOICE.PDF.NOT_AVAILABLE` when PDF absent; `404 INVOICE.RECORD.NOT_FOUND` when invoice missing.

## `POST /manual-payment`
- Header: `Idempotency-Key` (RFC-4122 UUIDv4, required).
- Body: `{ gymId: uuid, amount: number (major units > 0), planName: string, currency?: ISO-4217, paymentMethod?: BANK_TRANSFER|UPI|CHEQUE|CASH|CARD, referenceNumber?: string, paymentDate?: ISO, notes?: string }`
- Response `201`: `ApiSuccess<SaaSInvoice>` (`amount` in integer minor units, `status: 'PAID'`, `invoiceType: 'ONE_TIME'`). Replays set `X-Cache: IDEMPOTENCY_HIT`.

## `POST /:invoiceId/resend`
- Header: `Idempotency-Key` (RFC-4122 UUIDv4, required).
- Response `200`: `ApiSuccess<null>` (`message: 'Invoice resend queued for delivery.'`). Replays set `X-Cache: IDEMPOTENCY_HIT`.
