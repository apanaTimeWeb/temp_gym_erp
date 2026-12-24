# Billing Subscription Payment Methods — Backend Contract

## Endpoints
1. `GET /api/v1/admin/subscriptions/fetchPaymentMethods?format={json|rag}` -> `200 ApiResponse<PaymentMethodWire[]>`
2. `POST /api/v1/admin/subscriptions/setDefaultPaymentMethod` (`Idempotency-Key` UUIDv4, body `{ id: UUID }`) -> `200 ApiResponse<null>`
3. `DELETE /api/v1/admin/subscriptions/removePaymentMethod` (`Idempotency-Key` UUIDv4, body `{ id: UUID }`) -> `200 ApiResponse<null>` (`409` if active default)

## Canonical Enums & PCI Rules (Rules 35 & 95)
- `type`: `CARD | UPI | NETBANKING`
- `gateway_token_id` is strictly internal and never returned or logged.
- `upiId` is masked; `last4` matches `/^[0-9]{4}$/`.
