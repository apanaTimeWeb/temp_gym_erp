# Operations Leave Requests — Forbidden Directives

1. **Never hard-delete `trainer_leave_requests` rows.** Withdraw sets `status = 'CANCELLED'` and `deleted_at = now()`. *(Rule 29)*
2. **Never allow withdrawing `APPROVED`, `REJECTED`, or peer-staff leave requests.** *(Rule 14, 15, 20)*
3. **Never duplicate `GET /trainer/schedule` or `PATCH /trainer/trainer_schedule/availability`.** Those belong strictly to sibling Unit 12 `operations-weekly-availability`. *(Rule 0A.1)*
4. **Never log raw free-text `reason` inside `events_outbox`, `audit_logs`, or RAG markdown.** *(Rule 30, 35, 117)*
5. **Never bypass `Idempotency-Key` or `UnitOfWork` outbox/audit writes on submit/withdraw.** *(Rule 8A, 22, 103)*
6. **Never modify applied migration `1766480700000-TrainerLeaves-CreateLeaveRequestsTable.ts`.** *(Rule 24)*
7. **Never import sibling trainer sub-modules or place business files in `trainer-operations/` root.** *(Rule 0A.2)*
