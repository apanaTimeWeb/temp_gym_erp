# AI Repair Scope — `member-account/account-overview`

- **Writable Scope:** `backend/src/backend-member/member-modules/member-account/account-overview/**`
- **Role / Plane:** `member` / `TENANT_DB` (`GYM_SCOPED`, `m.user_id = actor.userId`)
- **HTTP Base Path:** `/api/v1/member`
- **Endpoints:** `GET {dashboard,membership,attendance,bookings,payments,profile}` (+ `?format=rag`), `POST attendance/qr-checkin`, `PATCH profile`
- **Emitted Events:** `MEMBER.ATTENDANCE.QR_CHECKED_IN`, `MEMBER.PROFILE.UPDATED`
- **DDL Ownership:** Zero duplicate DDL (reads/writes authorized same-DB tenant tables owned by admin/manager/trainer modules).
- **External Dependency Budget:** `6 / 7`
