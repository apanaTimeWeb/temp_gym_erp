# Trainer Members — Master Domain Contract

| Sub-Module | Method | Route | Role | Status |
|---|---|---|---|---|
| `members-directory-and-profile` | `GET` | `/api/v1/trainer/members` | `TRAINER` | Implemented (Unit 4) |
| `members-directory-and-profile` | `GET` | `/api/v1/trainer/trainer_members/{stats,broadcast,diet-plans,workout-plans,:id/attendance,:id/progress,:id}` | `TRAINER` | Implemented (Unit 4) |
| `members-directory-and-profile` | `POST` | `/api/v1/trainer/trainer_members/{broadcast,:id/notes}` | `TRAINER` | Implemented (Unit 4) |
| `members-directory-and-profile` | `PATCH` | `/api/v1/trainer/trainer_members/:id` | `TRAINER` | Implemented (Unit 4) |
| `members-trainer-notes` | `GET` | `/api/v1/trainer/trainer_members/notes-members` | `TRAINER` | Implemented (Unit 5) |
| `members-trainer-notes` | `PATCH` | `/api/v1/trainer/trainer_members/:memberId/notes/:noteId` | `TRAINER` | Implemented (Unit 5) |
| `members-trainer-notes` | `DELETE` | `/api/v1/trainer/trainer_members/:memberId/notes/:noteId` | `TRAINER` | Implemented (Unit 5) |
