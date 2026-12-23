---
role: public
domain: public-landing
submodule: landing-experience
database: NONE
status: UI_ONLY_NO_API
version: 1.0.0
---

# landing-experience — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
1:1 structural mirror for `frontend_public/public_landing/landing_experience`. Pure presentation UI on frontend — zero backend endpoints or tables.

## 2. Sub-Module Directory & Component Inventory
`contracts/`, `experience-locales/{en,hi}/`, `experience-tests/{unit,fixtures,harness}/`, `landing-experience.module.ts`.

## 3. Controller & Endpoint Inventory
None (0 controllers).

## 4. Frozen API Contract
### Request Shapes
None.
### Response Shapes
None.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
N/A (static frontend presentation content).

## 6. Query & Mutation Flow / Key Sequences
N/A.

## 7. Permissions, RBAC & Tenant Isolation Rules
N/A.

## 8. Data and State Architecture
Zero database tables owned.

## 9. Repository Layer & Query Methods
None.

## 10. Caching Strategy & Redis Key Registry
None.

## 11. Event Emitter & Consumer Registry
Emits: none. Consumes: none.

## 12. Background Jobs & Distributed Queue Tasks
None.

## 13. Concurrency, Locks & Idempotency Rules
N/A.

## 14. Error & Exception Registry
No runtime endpoints; mock catalog reserves `PUBLIC.EXPERIENCE.NO_API_ROUTE`.

## 15. Security, PII & Audit Logging Requirements
Zero PII handled.

## 16. Approved External & Infrastructure Dependencies
None (`0 / 7` budget).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: Maintained as empty mirror module to preserve exact 1:1 frontend-to-backend taxonomy without inventing unrequested endpoints.

## 19. Rule Compliance Checklist (35+ Verification Items)
1:1 structure, `en`/`hi` locales, 8-state mock catalog, harness + smoke test, zero invented routes.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- landing-experience --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Imported by `PublicLandingModule` with zero migrations, zero DB entities, and zero SLA entries.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
10/10 offline mirror artifacts complete.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 1 mirror verified.
