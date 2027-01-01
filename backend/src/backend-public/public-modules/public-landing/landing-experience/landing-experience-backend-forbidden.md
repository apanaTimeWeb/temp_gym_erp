# landing-experience — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `landing-booking` or `landing-contact`.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Inventing backend endpoints or database tables not backed by `frontend_public` contracts.
- Storing static marketing copy as fake operational DB seed records (`Rule 0G-B`).
- Skipping `AI_REPAIR_SCOPE.md` or standalone smoke test verification.
