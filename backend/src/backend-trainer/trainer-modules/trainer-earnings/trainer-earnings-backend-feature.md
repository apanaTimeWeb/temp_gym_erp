# Trainer Earnings — Domain Master Architecture Map

- **Role:** `backend-trainer`
- **Domain:** `trainer-earnings` (Pure Tier-3 Aggregator & Quarantine)
- **Sub-Modules:**
  1. `earnings-overview-and-ledger/` (`GET /api/v1/trainer/earnings`, `GET /api/v1/trainer/trainer_earnings/{kpis,pending,history}`, `POST /api/v1/trainer/trainer_earnings/advance-request`) — **ACTIVE (Unit 16; completes 1/1 `trainer-earnings`)**
