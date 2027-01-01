# Forbidden Patterns — `staff-directory`

- NO storing or logging plaintext Aadhaar, PAN, bank account number, or UPI ID.
- NO returning raw decrypted KYC or ciphertext blobs in JSON, RAG, outbox, or audit logs.
- NO hard-deleting `TENANT_DB.staff` rows.
- NO sibling `@Module`, entity, service, or repository imports (`payroll-and-ledger`).
- NO mutations without UUIDv4 `Idempotency-Key`.
- NO barrel `index.ts` files or `forRoot()` bootstrap calls.
