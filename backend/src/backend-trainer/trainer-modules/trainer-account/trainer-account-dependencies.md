# Trainer Account — Cross-Domain & Event Dependencies Map (Rule 49)

## Upstream / Read & Authorized Reference Tables
| Sub-Module | Database | Table | Owner | Access Mode | Notes |
|---|---|---|---|---|---|
| `account-personal-profile` | `TENANT_DB` | `trainer_profiles` | `trainer-account/account-personal-profile` | Owner (DDL + RW) | Same-DB FK `FK_trainer_profiles_staff_st_id` |
| `account-personal-profile` | `TENANT_DB` | `staff` | `admin-hr/hr-staff-management` | Authorized Self-Row RW (no DDL) | Strictly `WHERE user_id = jwt.sub AND gym_id = jwt.gymId` |
| `account-personal-profile` | `TENANT_DB` | `branch_staff` | `admin-hr/hr-staff-management` | Read-only | Multi-branch access verification |
| `account-personal-profile` | `MASTER_DB` | `users`, `auth_user_tenant_memberships` | `backend-auth` | Read-only | Active `TRAINER` membership check (no cross-DB FK/TX) |
| `account-security` | `MASTER_DB` | `users`, `auth_user_tenant_memberships`, `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices` | `backend-auth` | Authorized Self-Row RW (no DDL) | Strictly single-DB `MASTER_DB` `UnitOfWork` for password rotation + other-session revocation |
| `account-security` | `MASTER_DB` | `events_outbox`, `audit_logs`, `idempotency_keys` | `src/core/` | Core infra writes | Redacted password event, audit trail, SHA-256 idempotency replay |
| `account-notifications` | `TENANT_DB` | `notifications` | `admin-communication/communication-notifications-center` | Authorized Self-Row RW (no DDL) | Strictly `WHERE gym_id = jwt.gymId AND recipient_user_id = jwt.sub AND deleted_at IS NULL` |
| `account-notifications` | `TENANT_DB` | `events_outbox`, `audit_logs`, `idempotency_keys` | `src/core/` | Core infra writes | Read/read-all events, redacted audit trail, durable idempotency replay |

## Emitted Domain Events (Transactional Outbox → Redis Streams)
- `TRAINER_PROFILE.ACCOUNT.UPDATED` (emitted by `account-personal-profile`, registered in `EVENT_REGISTRY.TRAINER`).
- `TRAINER_SECURITY.PASSWORD.UPDATED` (emitted by `account-security`, registered in `EVENT_REGISTRY.TRAINER`).
- `TRAINER_NOTIFICATIONS.NOTIFICATION.READ` (emitted by `account-notifications`, registered in `EVENT_REGISTRY.TRAINER`).
- `TRAINER_NOTIFICATIONS.NOTIFICATION.READ_ALL` (emitted by `account-notifications`, registered in `EVENT_REGISTRY.TRAINER`).

## Consumed Events
- None (Units 1–3).

## Forbidden Dependencies
- Direct imports to/from sibling sub-modules (`account-security`, `account-notifications`) or other role business modules (`backend-admin`, `backend-manager`).
