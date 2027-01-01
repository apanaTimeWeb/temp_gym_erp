# Trainer Operations — Master Domain Contract

| Sub-Module | Method | Route | Role | Status |
|---|---|---|---|---|
| `operations-weekly-availability` | `GET`, `PATCH` | `/api/v1/trainer/{schedule,trainer_schedule/availability}` | `TRAINER` | Implemented (Unit 12) |
| `operations-trainer-attendance` | `GET`, `POST` | `/api/v1/trainer/{attendance,trainer_attendance/stats,trainer_attendance/today-stats,trainer_attendance/members-basic,trainer_attendance/checkout/:staffId}` | `TRAINER` | Implemented (Unit 13) |
| `operations-member-attendance` | `GET`, `POST` | `/api/v1/trainer/trainer_member_attendance{,/stats,/today-stats,/members-basic,/checkout/:id}` | `TRAINER` | Implemented (Unit 14) |
| `operations-leave-requests` | `GET`, `POST`, `DELETE` | `/api/v1/trainer/trainer_schedule/leaves{,/:id}` | `TRAINER` | Implemented (Unit 15) |
