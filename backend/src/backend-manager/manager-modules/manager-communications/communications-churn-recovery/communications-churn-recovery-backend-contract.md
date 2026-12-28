# Communications Churn Recovery — Frozen Backend Contract

## HTTP Endpoints
- `GET /api/v1/manager/communications/churned-members` -> `ApiSuccess<ChurnedMemberWire[]>` + `meta: PaginationMeta` (`?format=rag`)
- `GET /api/v1/manager/communications/churn-kpis` -> `ApiSuccess<ChurnKpiWire>` (`?format=rag`)
- `POST /api/v1/manager/communications/win-back` -> `201 Created` `ApiSuccess<WinBackCampaignWire>` (header `Idempotency-Key: UUIDv4` mandatory)

## Error Codes
- `COMM.CHURN_RECOVERY.UNAUTHENTICATED` (`401`)
- `COMM.CHURN_RECOVERY.INVALID_MEMBER_ID` (`400`)
- `COMM.CHURN_RECOVERY.SUBJECT_REQUIRED` (`400`)
- `COMM.CHURN_RECOVERY.MEMBER_NOT_FOUND` (`404`)
- `COMM.CHURN_RECOVERY.CONTACT_MISSING` (`409`)
- `COMM.CHURN_RECOVERY.QUERY_FAILED` (`500`)
- `COMM.CHURN_RECOVERY.MUTATION_FAILED` (`500`)

## Durable Outbox Events
- `COMM.CHURN_RECOVERY.WIN_BACK_REQUESTED` (`v1`, payload: `{ outreachId, memberId, channel, templateTier, status }`)
