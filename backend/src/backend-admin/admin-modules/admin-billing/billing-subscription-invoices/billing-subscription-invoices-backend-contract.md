# Billing Subscription Invoices — Backend API Contract

## `GET /api/v1/admin/subscriptions/fetchInvoices`
- **Query:** `page?` (`1`), `limit?` (`1..100`, default `10`), `status?` (`ALL|DRAFT|ISSUED|PAID|OVERDUE|FAILED|VOID`), `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: SubscriptionInvoiceView[], meta: PaginationMeta, requestId }` (or `text/markdown` when `format=rag`).
- **Monetary fields:** `amountMinor`, `subtotalMinor`, `discountMinor`, `taxMinor` (BIGINT strings), `amount`, `taxAmount` (integer minor units), `currency` (ISO-4217).
- **PDF security:** `pdfUrl: null`, `hasPdf: boolean` (`pdf_object_key` withheld).
- **Errors:** `SUB_INVOICES.AUTH.UNAUTHENTICATED` (`401`), `SUB_INVOICES.STATUS.INVALID` (`400`), `SUB_INVOICES.QUERY.FAILED` (`500`).
