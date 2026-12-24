# Domain: `admin-billing` — Forbidden Patterns

- Zero controllers, services, repositories, or DTOs at `admin-billing/` domain root (`admin-billing.module.ts` is a pure aggregator).
- Zero floating-point monetary values or tax percentages; use integer minor units + ISO-4217 `currency` and integer `tax_rate_bps`.
- Zero sibling business module imports between `admin-billing` submodules.
