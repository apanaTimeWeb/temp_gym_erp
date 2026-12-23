# gyms-detail — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `gyms-directory`.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating duplicate entities/migrations (`Rule 39A`) or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Selecting or returning `aadhaar_encrypted`.
- Fabricating fake billing/usage/support numbers for unbuilt Wave 2B/2C tables.
- Emitting email/phone/GST in RAG markdown (`Rule 117`).
