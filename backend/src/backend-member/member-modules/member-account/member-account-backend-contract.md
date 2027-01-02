# Domain Contract — `member-account`

| Method | Path | Plane | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/member/{dashboard,membership,attendance,bookings,payments,profile}` | `TENANT_DB` | `@Roles(UserRole.MEMBER)` |
| `POST` | `/api/v1/member/attendance/qr-checkin` | `TENANT_DB` | `@Roles(UserRole.MEMBER)` |
| `PATCH` | `/api/v1/member/profile` | `TENANT_DB` | `@Roles(UserRole.MEMBER)` |

- **Emitted Events:** `MEMBER.ATTENDANCE.QR_CHECKED_IN`, `MEMBER.PROFILE.UPDATED`
