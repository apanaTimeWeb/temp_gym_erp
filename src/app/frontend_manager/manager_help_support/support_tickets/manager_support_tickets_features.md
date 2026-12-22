---
role: manager
domain_root: manager_help_support
submodule: support_tickets
route: /frontend_manager/manager_help_support/support_tickets
compatibility_route: /frontend_manager/manager_help_support
source_status: source-audited-runtime-not-verified
---

# Manager Support Tickets — Autonomous Submodule

## 1. Module Purpose
Provides the Gym Manager with an internal support desk and two-way communication thread with Head Admin / Superadmin for operational issues, billing requests, equipment maintenance, HR policy questions, and feature requests.

## 2. Domain Lifecycle and User Flows
- **Browse & Filter Queue:** Managers view KPI counts, search by ticket number/subject/description/category (300ms debounced, Clear Search `X`), filter by status tabs and category dropdown, and reset filters.
- **Raise Ticket:** RHF + localized Zod modal (`noValidate`, `maxLength` mirroring DTO limits, invalid-field scroll/focus, dirty-close protection) submits `POST /api/v1/manager/support-tickets` with a fingerprint-scoped UUIDv4 `Idempotency-Key`.
- **Thread Drawer & Reply:** Clicking or pressing Enter/Space on a row opens the slide-over drawer, displays conversation history, and sends replies via `POST /api/v1/manager/support-tickets/:id/reply` while preserving unsent drafts across API errors.

## 3. Route and Navigation Contract
- Canonical Leaf Route: `/frontend_manager/manager_help_support/support_tickets`
- Domain Redirect: `/frontend_manager/manager_help_support` (`manager_help_support/page.tsx`) redirects to the canonical leaf route.

## 4. API Architecture
Owned exclusively at `config/manager_support_tickets.url_config.ts` (`MANAGER_SUPPORT_TICKETS_ROUTES` and `MANAGER_SUPPORT_TICKETS_API` only):
- `GET /api/v1/manager/support-tickets` (optional `status`, `category`)
- `GET /api/v1/manager/support-tickets/stats`
- `POST /api/v1/manager/support-tickets` (`Idempotency-Key`)
- `POST /api/v1/manager/support-tickets/:ticketId/reply` (`Idempotency-Key`)
Authoritative backend OpenAPI/RBAC specifications are absent (`NOT_VERIFIED`).

## 5. Schema and Types
Schemas live in `schemas/manager_support_tickets.schemas.ts` (including localized `buildCreateSupportTicketSchema` and `buildReplySupportTicketSchema` factories with exported min/max constants). Types live in `types/manager_support_tickets.types.ts`.

## 6. Query Key Registry
Owned at `api/manager_support_tickets.query_keys.ts` (`scopedAll(scope)` includes `tenantId`, `branchId ?? 'all'`, `userId ?? 'anon'`).

## 7. Mutation Inventory
- `createTicket` (`POST /api/v1/manager/support-tickets`) — UUIDv4 idempotent, no optimistic update, invalidates `scopedAll(scope)`.
- `sendReply` (`POST /api/v1/manager/support-tickets/:ticketId/reply`) — UUIDv4 idempotent, no optimistic update, invalidates `scopedAll(scope)`.

## 8. Permissions and Role Rules
Session identity comes from `usePermissions()` (`@/lib/usePermissions`, fail-closed `can: () => false`). Frontend visibility is UX only; backend authorization enforcement remains `NOT_VERIFIED`.

## 9. State Ownership
Server state is owned by TanStack Query v5 (`useManagerSupportTicketsQueries` / `Mutations`). Transient UI state (status/category/search filters, modal open, selected ticket ID) lives in Zustand (`useManagerSupportTicketsUiStore`).

## 10. Offline and Reconnect Behavior
No offline queue/reconnect contract supplied (`NOT_VERIFIED`). Standard query retry/error recovery UI is preserved.

## 11. Security and PII Rules
Tenant/branch/user scope is sourced from `usePermissions()` (never dead `getUser()`). `placeholderData` is scope-guarded. Writes attach CSPRNG UUIDv4 `Idempotency-Key` headers (same key on exact retry, fresh key on modified payload). `error.tsx` and `SectionBoundary` log non-PII digest metadata via `@/lib/logger`. Host `src/lib/api.ts` CSRF/single-flight refresh gaps remain out-of-scope (`NOT_VERIFIED`).

## 12. Accessibility Requirements
Semantic HTML table, keyboard-reachable rows (`Enter`/`Space`), dialog/drawer focus trap + `Esc`, `role="status" aria-busy="true"` skeletons, `role="alert"` error banners, `44×44px` touch targets, `size={18} strokeWidth={2}` Lucide icons, `motion-safe:` transitions + `motion-reduce:hidden` spinners, `noValidate` + `requestAnimationFrame` invalid-field scroll/focus. Live `axe-core` audit is `DEFERRED_TO_HOST_RUNTIME`.

## 13. Background Tasks
None. No polling timers or background jobs.

## 14. Feature Flags
None used in this module.

## 15. Cache Invalidation
Both `createTicket` and `sendReply` invalidate strictly `MANAGER_SUPPORT_TICKETS_QUERY_KEYS.scopedAll(scope)`.

## 16. Migration and Rollback
All changes are isolated strictly inside `src/app/frontend_manager/manager_help_support/support_tickets/`. Rollback restores the submodule directory snapshot.

## 17. Test Coverage Map
`4` test files (`ManagerSupportTicketsBehavior.test.tsx`, `ManagerSupportTicketsQueryKeys.test.ts`, `ManagerSupportTicketsUrlContract.test.ts`, `ManagerSupportTicketsFormatters.test.ts`) running against an isolated `ManagerSupportTicketsHarness` and module-local MSW `setupServer` (incl. `*/frontend_auth/auth/token`, Clear Search, empty-form focus, UUIDv4 retry reuse & edit rotation, KPI/table independent error recovery, reply draft preservation, and Hindi locale + localized Zod validation).

## 18. Architecture Exceptions
Counted executable business files: `21` (`17` baseline + `4` local domain-error/toast/idempotency/boundary helpers) — single cohesive `SupportTicket` lifecycle, no split warranted. Note: `SUPPORT_HOTLINE_HREF = 'tel:+919876500000'` in constants is a placeholder hotline (`CONTRACT_MISSING` — keep button intact until backend supplies branch/tenant support phone).

## 19. Known Contract Gaps
- Backend OpenAPI, RBAC policies, and `branchId` session field on `AuthUser` (`NOT_VERIFIED`).
- Live tenant/branch support hotline number (`CONTRACT_MISSING`).
- Host `src/lib/api.ts` CSRF token injection and single-flight 401 refresh (read-only host gap).
- Live browser, Playwright E2E, `axe-core`, 200% zoom, 7 responsive widths, and `next build` (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Rule Compliance Checklist & Harness
- [x] `contracts/host-stubs.d.ts` matches real host `src/lib/*` 1:1.
- [x] `tests/harness/ManagerSupportTicketsHarness.tsx` provides QueryClient, Density, Confirm, and EN/HI i18n.
- [x] Module-local `DomainError`, `ErrorToast` (`sonner` w/ `{ id }`), `Idempotency` (CSPRNG UUIDv4), and `SectionBoundary`.
- [x] Zero gradients, zero raw palette classes, `z-10` sticky table headers.
- [ ] Live backend/browser/Playwright/build verification (`DEFERRED_TO_HOST_RUNTIME`).

## 21. Portability & Host Integration
Independent leaf directory exporting `managerSupportTicketsHandlers` and `resetManagerSupportTicketsMockState` for host MSW registration and `MANAGER_SUPPORT_TICKETS_ROUTES` for navigation shell.

## 22. Deliverables & Version History
Source-audited and hardened in-place with zero feature deletion; EN/HI `71/71` keys verified, `tsc --noEmit`, ESLint, `i18n:merge`, and Vitest suite passing locally.
