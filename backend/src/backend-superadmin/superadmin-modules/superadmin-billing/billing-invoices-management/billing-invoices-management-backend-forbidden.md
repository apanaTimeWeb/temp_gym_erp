# Forbidden Patterns — `billing-invoices-management`

1. Never rewrite or edit applied migration `1766477320000-SuperadminBillingInvoices-CreateSubsAndInvoices.ts`.
2. Never sum monetary amounts across distinct ISO-4217 currencies.
3. Never use floating-point multiplication (`amount * 100`) to convert major currency units to minor units; always use `convertMajorToMinorUnits()`.
4. Never return fake `/mock-invoice.pdf`, `/mock-invoices.csv`, or fabricated refunds/credit notes/retry schedules.
5. Never emit `null` for `paidAt`, `paymentMethod`, or `taxId` on `SaaSInvoice` responses (FE Zod expects omitted optional keys).
6. Never leak `taxId`/GST identifiers into `?format=rag` or CSV exports or PII into tenant picker results.
7. Never export providers from `BillingInvoicesManagementModule` or import sibling feature TypeScript code.
8. Never require `Idempotency-Key` on read-only `GET` endpoints.
9. Never claim email delivery completed inside `POST /:invoiceId/resend` — only durable outbox enqueue occurred.
10. Never interpolate user input directly into SQL or leave CSV cells vulnerable to formula injection (`=`, `+`, `-`, `@`).
