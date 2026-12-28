# Trainer Members — Domain Master Architecture Map

- **Role:** `backend-trainer`
- **Domain:** `trainer-members` (Pure Tier-3 Aggregator & Quarantine)
- **Sub-Modules:**
  1. `members-directory-and-profile/` (`GET /api/v1/trainer/members`, `/api/v1/trainer/trainer_members/*`) — **ACTIVE (Unit 4)**
  2. `members-trainer-notes/` (`GET /notes-members`, `PATCH/DELETE /:memberId/notes/:noteId`) — **ACTIVE (Unit 5; owns `TENANT_DB.trainer_notes` DDL `1766480640000`)**. Completes **2/2** submodules inside `trainer-members`!
