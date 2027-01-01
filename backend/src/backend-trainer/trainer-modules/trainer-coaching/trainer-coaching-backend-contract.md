# Trainer Coaching — Master Domain Contract

| Sub-Module | Method | Route | Role | Status |
|---|---|---|---|---|
| `coaching-exercise-management` | `GET/POST/PATCH/DELETE` | `/api/v1/trainer/trainer_workout/exercises` | `TRAINER` | Implemented (Unit 6) |
| `coaching-workout-plans` | `GET/POST/PATCH/DELETE`, `POST assign`, `GET assigned-members` | `/api/v1/trainer/trainer_workout/{workouts,assigned-members}` | `TRAINER` | Implemented (Unit 7) |
| `coaching-diet-library-and-assignments` | `GET/POST/PATCH`, `POST request-deletion`, `PATCH assign` | `/api/v1/trainer/trainer_library/{diet-plans,assigned-members}` | `TRAINER` | Implemented (Unit 8) |
| `coaching-sessions` | `GET/POST/PATCH/DELETE`, `POST attendance/accept/decline` | `/api/v1/trainer/{sessions,trainer_sessions/*}` | `TRAINER` | Implemented (Unit 9) |
| `coaching-individual-progress` | `GET/POST/PATCH/DELETE` | `/api/v1/trainer/trainer_progress_tracking/*` | `TRAINER` | Implemented (Unit 10) |
| `coaching-progress-comparison` | `GET` | `/api/v1/trainer/trainer_progress_comparison/{members,snapshots}` | `TRAINER` | Implemented (Unit 11) |
