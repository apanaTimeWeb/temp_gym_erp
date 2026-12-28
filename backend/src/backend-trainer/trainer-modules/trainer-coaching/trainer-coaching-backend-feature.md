# Trainer Coaching — Domain Master Architecture Map

- **Role:** `backend-trainer`
- **Domain:** `trainer-coaching` (Pure Tier-3 Aggregator & Quarantine)
- **Sub-Modules:**
  1. `coaching-exercise-management/` (`GET/POST/PATCH/DELETE /api/v1/trainer/trainer_workout/exercises`) — **ACTIVE (Unit 6)**
  2. `coaching-workout-plans/` (`GET/POST/PATCH/DELETE /api/v1/trainer/trainer_workout/workouts`, `POST /workouts/:id/assign`, `GET /assigned-members`) — **ACTIVE (Unit 7)**
  3. `coaching-diet-library-and-assignments/` (`GET/POST/PATCH /api/v1/trainer/trainer_library/diet-plans`, `POST request-deletion`, `GET assigned-members`, `PATCH assigned-members/:memberId/diet`) — **ACTIVE (Unit 8)**
  4. `coaching-sessions/` (`GET/POST /api/v1/trainer/sessions`, `PATCH/DELETE /trainer_sessions/:id`, `POST /trainer_sessions/:id/attendance`, `GET /trainer_sessions/{members,booking-requests}`, `POST /booking-requests/:id/{accept,decline}`) — **ACTIVE (Unit 9)**
  5. `coaching-individual-progress/` (`GET /members`, `GET/POST /:memberId/entries`, `PATCH/DELETE /:memberId/entries/:entryId`, `GET /:memberId/summary` under `/api/v1/trainer/trainer_progress_tracking`) — **ACTIVE (Unit 10)**
  6. `coaching-progress-comparison/` (`GET /api/v1/trainer/trainer_progress_comparison/{members,snapshots}`) — **ACTIVE (Unit 11)**
