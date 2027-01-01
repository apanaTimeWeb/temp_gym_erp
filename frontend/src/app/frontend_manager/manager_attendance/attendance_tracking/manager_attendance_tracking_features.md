---
role: manager
domain_root: manager_attendance
submodule: attendance_tracking
route: /frontend_manager/manager_attendance/attendance_tracking
compatibility_route: /frontend_manager/manager_attendance
source_status: migrated-source-host-runtime-not-verified
---

# Manager Attendance — Autonomous Leaf

## 1. Module Purpose
Manager Attendance is the branch attendance workspace for recording and reviewing member and staff check-ins. Managers use it to inspect the current-day attendance list, filter the dataset, open attendance history, and record attendance events. The module owns attendance-specific queries, filters, fixtures, and handlers so it can be given to an AI without unrelated business modules. It does not own member billing, payroll, or other role-specific business workflows.

Module root: `frontend_manager/manager_attendance/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived attendance workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_attendance/attendance_tracking`.
- Compatibility route: `/frontend_manager/manager_attendance` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: attendance, qr-scanner.
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_attendance_tracking.url_config.ts`. Endpoint literals found in the original module URL config: /api/v1/manager/attendance; /api/v1/manager/attendance/history; /api/v1/manager/attendance/members; /api/v1/manager/attendance/staff; /api/v1/manager/attendance/stats. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_attendance_tracking_form.schemas.ts, manager_attendance_tracking.schemas.ts, manager_attendance_tracking_snapshot.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
Module-owned tenant/branch/user-scoped query key factory lives in `api/manager_attendance_tracking.query_keys.ts` (`MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS` / `ManagerAttendanceTrackingQueryKeys`). Scope derives from async verified session identity via `usePermissions()` (`@/lib/usePermissions`) instead of legacy synchronous `getUser()` (which always returns `null`).

## 7. Mutation Inventory
- `markAttendance`: `POST /api/v1/manager/attendance` — pure RFC UUIDv4 `Idempotency-Key` generated once per intent/date in `useRef`, reused on retry.
- `checkOutAttendance`: `POST /api/v1/manager/attendance/checkout/:id` — pure RFC UUIDv4 `Idempotency-Key` generated once per record intent, reused on retry.
- Invalidations target `ManagerAttendanceTrackingQueryKeys.scopedAll(scope)` (never unscoped global cache).

## 8. Permissions and Role Rules
This source belongs to the Manager frontend. `usePermissions()` (`@/lib/usePermissions`) provides server-verified session identity (`tenantId`, `id`, `role`), while capability checks remain fail-closed until backend grant claims exist. Backend source code and server-side RBAC enforcement are `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`.

## 9. State Ownership
Server state remains managed by the original query hooks. Existing client UI state and store ownership are preserved under `state/` or the relevant leaf hook, without introducing entity persistence in browser storage.

## 10. Offline and Reconnect Behavior
No authoritative offline/reconnect contract can be verified from the supplied source. Preserve existing query/retry behavior; offline guarantees are `NOT_VERIFIED`.

## 11. Security and PII Rules
Do not add sensitive values to URLs, logs, telemetry, or fixture output. Keep existing validation and permission behavior; host/backend security needs separate verification.

## 12. Accessibility Requirements
Preserve semantic HTML, keyboard focus, labels, announcements, loading/error/empty/recovery states, reduced-motion safeguards, and responsive layout behavior. Existing accessibility test sources moved with the leaf. Browser/axe execution remains `NOT_VERIFIED` without host runtime.

## 13. Background Tasks
No new background jobs, polling loops or recurring tasks are introduced by this move. Any existing task behavior must remain source-backed and isolated in the owning leaf.

## 14. Feature Flags
No new feature flag names or gate behavior are invented. Existing source flags, if any, remain unchanged.

## 15. Cache Invalidation
Preserve existing query keys and invalidation paths. Any future API mutation requires a verified resource contract and explicit invalidation tests.

## 16. Migration and Rollback
This bounded migration relocates source files into canonical leaf categories and updates imports while preserving the current API URL literals and live domain-root route. Rollback is by restoring the previous physical RBG checkpoint; the root route is kept as a compatibility entry.

## 17. Test Coverage Map
Test files (13 Vitest specs) under `tests/`: `ManagerAttendanceTrackingBehavior.test.tsx`, `ManagerAttendanceTrackingFormatters.test.ts`, `ManagerAttendanceTrackingMockScenarios.test.ts`, `ManagerAttendanceTrackingQueryKeys.test.ts`, `ManagerAttendanceTrackingTablePresentation.test.tsx`, `ManagerAttendanceTrackingUrlContract.test.ts`, `ManagerAttendanceTrackingViewConstants.test.ts`, `useManagerAttendanceTrackingForm.test.ts`, `useManagerAttendanceTrackingLogic.test.ts`, `useManagerAttendanceTrackingMutations.test.ts`, `useManagerAttendanceTrackingQrScannerLogic.test.ts`, `useManagerAttendanceTrackingQueries.test.ts`, `useManagerAttendanceTrackingUiStore.test.ts`.
`ManagerAttendanceTrackingBehavior.test.tsx` runs against a local `setupServer` MSW instance and `ManagerAttendanceTrackingHarness` with zero `manager_infrastructure` imports (covering EN/HI rendering, canonical pagination `meta`, empty state, error + Retry recovery, and UUIDv4 `Idempotency-Key`). `playwright_E2E/frontend_manager_e2e/` is not present (`NOT_VERIFIED` / `DEFERRED_TO_HOST_RUNTIME`).

## 18. Architecture Exceptions & 5-Gate Split Analysis
- **Compatibility route:** `/frontend_manager/manager_attendance` redirects cleanly to `/frontend_manager/manager_attendance/attendance_tracking`.
- **5-Gate Qualification & Goldilocks Count (`58` executable business files after inlining local focus trap, responsive table, CSV/date-range helpers, and modal fields split):** Exceeds the 25-file ceiling; contains 2 distinct operational workflows (`attendance_tracking` table/modal/calendar + `qr_scanner` kiosk) plus `local_*` compatibility shims. Splitting `qr_scanner` into a sibling autonomous submodule (`attendance_qr_scanner/`) changes route/navigation registration (`ManagerNavigationHeaderNavigationConfig.ts`) and requires explicit scope approval before moving routes. Recorded honestly as an open architectural split item rather than guessing.
- **Standalone env & storage note:** `constants/ManagerAttendanceTrackingLocalEnvConfig.ts` reads `process.env.NEXT_PUBLIC_*` directly for local demo flag; host `@/config/env` remains authoritative for production.

## 19. Known Contract Gaps
- `lateMinutes` remains optional on FE (`attendanceSchema`) because `TENANT_DB.attendance_records` has no scheduled shift threshold column (`CONTRACT_MISSING`).
- `memberId` / `staffId` are now aligned as string UUIDs across both FE (`z.string().optional()`) and BE (`AttendanceWire.memberId`/`staffId`), fixing calendar history lookup.
- Status enum parity now includes `'LATE'` alongside `'PRESENT'`, `'LEAVE'`, and `'ABSENT'` across FE constants/schemas/toolbar and BE `toWireStatus` + Swagger.
- QR scanner now sends `checkInMethod: 'QR'`, `status: 'PRESENT'`, and local civil date; BE `findMemberSnapshots` supports exact UUID matching for QR payloads.
- `src/lib/managerMockHandlers.ts` imports fixtures directly from this leaf's `mocks/fixtures/`, so existing fixture file paths/exports are preserved.
- Several non-component files (`constants/ManagerAttendanceTrackingLocal*.ts`, `schemas/ManagerAttendanceTrackingLocalEnvSchema.ts`, `types/ManagerAttendanceTrackingLocal*.ts`, `utils/ManagerAttendanceTracking*.ts`) still carry PascalCase filenames for backward-compatibility with existing imports; normalizing filenames is deferred to a dedicated rename pass.
- Live PostgreSQL / Redis / browser / Playwright / axe runtime verification is deferred (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route exists (`attendance_tracking/`).
- [x] Zero `manager_infrastructure` imports remain inside `attendance_tracking/`.
- [x] UUIDv4 `Idempotency-Key` lifecycle fixed (no `:date` suffix, reused on retries).
- [x] Session-verified query scope via `usePermissions()` (no synchronous `null` `getUser()`).
- [x] PII phone numbers masked via `ManagerAttendanceTrackingMaskSensitiveData()` in modal dropdown.
- [x] EN/HI locale parity verified including table headers, CSV headers, validation messages, retry/dismiss labels, and unsaved-changes guard keys.
- [x] `contracts/host-stubs.d.ts` aligned 1:1 with host `src/lib/*` public signatures.
- [ ] Goldilocks file count (>25 exec files) & PascalCase non-component filenames require explicit split/rename scope decision.
- [ ] Browser/Playwright/axe/live backend runtime verification (`DEFERRED_TO_HOST_RUNTIME`).

## 21. Standalone Run, Mock and Test Harness
- Route: `/frontend_manager/manager_attendance/attendance_tracking` (QR scanner: `?view=qr-scanner`)
- Unit/Integration tests: `npx vitest run src/app/frontend_manager/manager_attendance/attendance_tracking`
- Typecheck: `npm run typecheck`
- Lint: `npx eslint src/app/frontend_manager/manager_attendance`
- Locale merge check: `npm run i18n:merge`
- Local harness: `tests/harness/ManagerAttendanceTrackingHarness.tsx` (supports `locale="en" | "hi"`) and `mocks/scenarios/ManagerAttendanceTrackingMockScenarios.ts`.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| markAttendance | `/frontend_manager/manager_attendance/attendance_tracking` | Record member/staff attendance (including `sessionType`, `checkInMethod`, and `checkIn` time) | `POST /api/v1/manager/attendance` | ✅ Implemented |
| checkOutAttendance | `/frontend_manager/manager_attendance/attendance_tracking` | Check out active member/staff attendance record | `POST /api/v1/manager/attendance/checkout/:id` | ✅ Implemented |
| fetchAttendanceRecords | `/frontend_manager/manager_attendance/attendance_tracking` | Paginated server-side list with search, date/range, status (`PRESENT`/`LATE`/`LEAVE`/`ABSENT`), and type filters | `GET /api/v1/manager/attendance` | ✅ Implemented |
| fetchAttendanceStats | `/frontend_manager/manager_attendance/attendance_tracking` | Range-matched KPI counts (total/member/staff check-ins) | `GET /api/v1/manager/attendance/stats` | ✅ Implemented |
| fetchAttendanceHistory | `/frontend_manager/manager_attendance/attendance_tracking` | Monthly/annual calendar history using subject UUID (`memberId`/`staffId`) | `GET /api/v1/manager/attendance/history` | ✅ Implemented |
| fetchAttendanceMembers | `/frontend_manager/manager_attendance/attendance_tracking` | Masked member lookup & QR UUID scan resolution | `GET /api/v1/manager/attendance/members` | ✅ Implemented |
| fetchAttendanceStaff | `/frontend_manager/manager_attendance/attendance_tracking` | Masked staff lookup for marking attendance | `GET /api/v1/manager/attendance/staff` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Record attendance
1. Manager opens Attendance and selects a member or staff entry in the attendance modal.
2. The form validates the date, type, member/staff identifier, and optional check-in details.
3. markAttendance() sends the mutation through the Attendance API client.
4. The MSW handler returns the authoritative Attendance response in development/test; TanStack Query reconciles the affected list/stats queries.
### Flow 2: Filter and browse records
1. The manager changes search, date, status, or page controls.
2. The attendance logic builds the complete server query from URL/UI state.
3. fetchAttendanceRecords(params) sends those parameters to the API client.
4. The MSW handler filters and paginates module-owned fixtures and returns the filtered total.
5. The table renders the returned page without client-side dataset slicing.
