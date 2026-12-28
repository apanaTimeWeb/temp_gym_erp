# Trainer Account — Master Domain Contract

| Sub-Module | Method | Route | Role | Status |
|---|---|---|---|---|
| `account-personal-profile` | `GET` | `/api/v1/trainer/profile` | `TRAINER` | Implemented (Unit 1) |
| `account-personal-profile` | `PATCH` | `/api/v1/trainer/profile` | `TRAINER` | Implemented (Unit 1) |
| `account-security` | `GET` | `/api/v1/trainer/trainer_profile/security` | `TRAINER` | Implemented (Unit 2) |
| `account-security` | `PATCH` | `/api/v1/trainer/trainer_profile/password` | `TRAINER` | Implemented (Unit 2) |
| `account-notifications` | `GET` | `/api/v1/trainer/notifications` | `TRAINER` | Implemented (Unit 3) |
| `account-notifications` | `PATCH` | `/api/v1/trainer/trainer_notifications/read-all` | `TRAINER` | Implemented (Unit 3) |
| `account-notifications` | `PATCH` | `/api/v1/trainer/trainer_notifications/:id/read` | `TRAINER` | Implemented (Unit 3) |
