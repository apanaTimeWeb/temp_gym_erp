# Communications History — Frozen Backend Contract

## HTTP Endpoints
- `GET /api/v1/manager/communications/campaigns` -> `ApiSuccess<{ campaigns: HistoryCampaignWire[]; total: number }>` + `meta: PaginationMeta` (`?format=rag`)
- `GET /api/v1/manager/communications/kpis` -> `ApiSuccess<HistoryKpiWire>` (`?format=rag`)

## Error Codes
- `COMM.HISTORY.UNAUTHENTICATED` (`401`)
- `COMM.HISTORY.QUERY_FAILED` (`500`)

## Durable Outbox Events
- None (read-only leaf).
