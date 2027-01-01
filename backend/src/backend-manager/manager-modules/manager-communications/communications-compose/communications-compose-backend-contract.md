# Communications Compose — Frozen Backend Contract

## HTTP Endpoints
- `GET /api/v1/manager/communications/segments/:segment` -> `ApiSuccess<CommRecipientWire[]>` + `meta: PaginationMeta` (`?format=rag`)
- `POST /api/v1/manager/communications/campaigns` -> `201 Created` `ApiSuccess<CommCampaignWire>` (header `Idempotency-Key: UUIDv4` mandatory)

## Error Codes
- `COMM.COMPOSE.UNAUTHENTICATED` (`401`)
- `COMM.COMPOSE.INVALID_SEGMENT` (`400`)
- `COMM.COMPOSE.SUBJECT_REQUIRED` (`400`)
- `COMM.COMPOSE.QUERY_FAILED` (`500`)
- `COMM.COMPOSE.MUTATION_FAILED` (`500`)

## Durable Outbox Events
- `COMM.CAMPAIGN.QUEUED` (`v1`, payload: `{ campaignId, channel, segment, recipientCount, status }`)
