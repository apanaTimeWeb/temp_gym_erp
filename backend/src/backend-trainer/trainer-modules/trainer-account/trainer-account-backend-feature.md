# Trainer Account — Domain Master Architecture Map

- **Role:** `backend-trainer`
- **Domain:** `trainer-account` (Pure Tier-3 Aggregator & Quarantine — zero business code at domain root)
- **Active Autonomous Sub-Modules:**
  1. `account-personal-profile/` (`GET/PATCH /api/v1/trainer/profile`) — **ACTIVE (Unit 1)**
  2. `account-security/` (`GET /api/v1/trainer/trainer_profile/security`, `PATCH /api/v1/trainer/trainer_profile/password`) — **ACTIVE (Unit 2)**
  3. `account-notifications/` (`GET /api/v1/trainer/notifications`, `PATCH /api/v1/trainer/trainer_notifications/read-all`, `PATCH /api/v1/trainer/trainer_notifications/:id/read`) — **ACTIVE (Unit 3)**
- **Single-Table Ownership:** `TENANT_DB.trainer_profiles` owned strictly by `account-personal-profile`. `account-security` and `account-notifications` own zero tables (`account-security` reuses `backend-auth` `MASTER_DB` tables; `account-notifications` reuses `admin-communication` `TENANT_DB.notifications`). Completes **3/3** submodules inside `trainer-account`!
