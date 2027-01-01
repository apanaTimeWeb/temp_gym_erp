# superadmin-team — Master Domain Contract

| Method | Path | Owner | Role | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/team` | `team-management` | `SUPERADMIN` | `{ users, roles, alerts }` + `?format=rag` |
| `PATCH` | `/api/v1/superadmin/team/alerts` | `team-management` | `SUPERADMIN` | Returns `data: null` |
