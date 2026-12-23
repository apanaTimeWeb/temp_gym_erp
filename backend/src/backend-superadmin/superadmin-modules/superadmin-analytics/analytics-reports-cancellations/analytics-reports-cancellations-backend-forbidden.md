# analytics-reports-cancellations — Backend Forbidden Rules

1. NEVER fabricate cancellation reasons or churn rows when tables are empty (`'Not specified'` fallback only).
2. NEVER import sibling `superadmin-analytics`, `superadmin-gyms`, or `superadmin-billing` TS/entity/repo files.
3. NEVER filter out soft-deleted gyms on the `LEFT JOIN` (would hide historical churn records).
4. NEVER emit owner email, phone, Aadhaar, or bank details in responses or owner PII in RAG markdown.
5. NEVER omit `CANCELLATIONS_MAX_ROWS` ceiling on unpaginated report reads.
6. NEVER require `Idempotency-Key` on read-only `GET /superadmin/reports/cancellations`.
7. NEVER add `exports:` to `AnalyticsReportsCancellationsModule`.
8. NEVER emit `statusCode` inside `2xx` `ApiSuccess<T>` envelopes.
