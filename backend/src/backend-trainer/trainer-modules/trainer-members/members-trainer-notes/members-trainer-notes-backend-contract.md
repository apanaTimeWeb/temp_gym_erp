# Trainer Members Notes — Backend Contract

## Owned Endpoints (1:1 w/ FE `url_config.ts`, Zero Collision w/ Unit 4)
| Method | Route | Guard | Idempotency | Notes |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/trainer_members/notes-members` | `TRAINER` | No | Assigned member dropdown options `{ members: [{ id, name, status }] }` (`?format=rag`) |
| `PATCH` | `/api/v1/trainer/trainer_members/:memberId/notes/:noteId` | `TRAINER` | UUIDv4 | Updates sanitized `text` (1..2000), returns `{ id, name, trainerNotes }` |
| `DELETE` | `/api/v1/trainer/trainer_members/:memberId/notes/:noteId` | `TRAINER` | UUIDv4 | Soft-deletes note (`deleted_at = now()`), returns `{ id, name, trainerNotes }` |

> Note: `GET /api/v1/trainer/trainer_members/:id` and `POST /api/v1/trainer/trainer_members/:id/notes` are already registered by `members-directory-and-profile` (Unit 4) and return `{ id, name, trainerNotes, ... }` matching `TrainerMembersTrainerNotesResponseSchema` (`.passthrough()`).

## Emitted Domain Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_NOTES.NOTE.UPDATED` (v1) — `{ noteId, memberId }`
- `TRAINER_NOTES.NOTE.DELETED` (v1) — `{ noteId, memberId }`
