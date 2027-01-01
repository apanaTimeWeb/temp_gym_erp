# AI_REPAIR_SCOPE — `trainer-schedule`

- **Role:** `manager` | **Domain:** `manager-schedule-personal-training` | **Submodule:** `trainer-schedule`
- **Base API Path:** `/api/v1/manager/schedule` (`GET /`, `GET /shifts/:id`, `POST /shifts`, `PATCH /shifts/:id`, `DELETE /shifts/:id`)
- **Owned Table:** `TENANT_DB.trainer_shifts` (Rule 39A)
- **Read-Only Same-DB Joins:** `TENANT_DB.branch_staff`, `TENANT_DB.staff`, `TENANT_DB.coaching_sessions`
- **Core Dependency Slots:** `5 / 7`
- **Emitted Events:** `SCHEDULE.SHIFT.CREATED`, `SCHEDULE.SHIFT.UPDATED`, `SCHEDULE.SHIFT.DELETED`
- **Forbidden Edits:** Sibling `pt-assignments/`, `frontend/`, external Python E2E/Selenium.
