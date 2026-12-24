# Members Directory — Backend Forbidden Patterns

1. **No Write Endpoints:** `POST`, `PATCH`, `PUT`, or `DELETE` member mutations are forbidden in `backend-admin/admin-modules/admin-members/members-directory`. Writes belong to `backend-manager`.
2. **No Plaintext Aadhaar Storage or Emission:** Only `aadhaar_encrypted` (AES-256-GCM) in DB; API returns masked `••••XXXX` only on detail views, omitted on list/export/RAG.
3. **No Unmasked List Contact PII:** List view masks `phone` (`98****3210`) and `email` (`a***@example.com`) and omits `address`, `medicalHistory`, and `emergencyContact`.
4. **No PII in RAG or Export CSV:** `?format=rag` strips contact/Aadhaar/address/medical/emergency fields. CSV export emits only the 7 approved non-PII, non-financial columns with formula-injection neutralization.
5. **No Raw Search Text in Audit Logs:** Export audit stores `hasSearch: 'true' | 'false'`, never raw user search queries.
6. **No Silent Mixed-Currency Sums:** Never sum monetary minor units across distinct ISO-4217 currencies; expose `hasMixedCurrencies`.
7. **No Server-TZ Day Boundaries:** Expiry and new-this-month calculations always use tenant `business_timezone` from `tenant_settings`.
8. **No Sibling Module Imports or Writes:** Zero imports from `admin-gyms`, `admin-hr`, `admin-billing`, `admin-attendance`, `members-blacklist-management`, or `backend-manager`.
9. **No Duplicate Branch Reference Endpoint:** `/api/v1/admin/branches/fetchBranches` remains owned exclusively by `admin-gyms/gyms-branches-directory`.
10. **No `forRoot()` / Barrels / Relative Imports / `any` / Swallowed Errors:** Strictly follow repository lint and Rule 0H/0I/75 invariants.
