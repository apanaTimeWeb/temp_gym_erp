# Trainer Operations — Domain Master Architecture Map

- **Role:** `backend-trainer`
- **Domain:** `trainer-operations` (Pure Tier-3 Aggregator & Quarantine)
- **Sub-Modules:**
  1. `operations-weekly-availability/` (`GET /api/v1/trainer/schedule`, `PATCH /api/v1/trainer/trainer_schedule/availability`) — **ACTIVE (Unit 12)**
  2. `operations-trainer-attendance/` (`GET/POST /api/v1/trainer/attendance`, `GET /api/v1/trainer/trainer_attendance/{stats,today-stats,members-basic}`, `POST /api/v1/trainer/trainer_attendance/checkout/:staffId`) — **ACTIVE (Unit 13)**
  3. `operations-member-attendance/` (`GET/POST /api/v1/trainer/trainer_member_attendance`, `GET /api/v1/trainer/trainer_member_attendance/{stats,today-stats,members-basic}`, `POST /api/v1/trainer/trainer_member_attendance/checkout/:id`) — **ACTIVE (Unit 14)**
  4. `operations-leave-requests/` (`GET/POST /api/v1/trainer/trainer_schedule/leaves`, `DELETE /api/v1/trainer/trainer_schedule/leaves/:id`) — **ACTIVE (Unit 15; completes 4/4 `trainer-operations`)**
