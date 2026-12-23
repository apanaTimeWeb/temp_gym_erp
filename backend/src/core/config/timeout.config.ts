// RESPONSIBILITY: Defines authoritative timeout budgets for outbound HTTP calls, DB queries, transactions, and jobs (Rule 97).
// FLOW: External adapters, UnitOfWork, BullMQ workers -> TIMEOUT_CONFIG -> bounded execution & fail-fast errors.

/**
 * Canonical timeout tiers mandated by Rule 97.
 * AI Notes: Always reference TIMEOUT_CONFIG — never issue outbound HTTP or report queries without explicit timeouts.
 */
export const TIMEOUT_CONFIG = {
  /** Default outbound HTTP call ceiling (5s). */
  EXTERNAL_API_DEFAULT_MS: 5_000,
  /** Payment gateway call ceiling (10s). */
  PAYMENT_GATEWAY_MS: 10_000,
  /** WhatsApp provider HTTP call ceiling (4s). */
  WHATSAPP_API_MS: 4_000,
  /** SMS provider HTTP call ceiling (3s). */
  SMS_API_MS: 3_000,

  /** Standard OLTP database query statement timeout (3s). */
  DB_QUERY_DEFAULT_MS: 3_000,
  /** Analytics / report query statement timeout via SET LOCAL statement_timeout (30s). */
  DB_QUERY_REPORT_MS: 30_000,
  /** Multi-step single-DB transaction ceiling (10s). */
  DB_TRANSACTION_MS: 10_000,
  /** Idle-in-transaction session safeguard (15s, Rule 63). */
  DB_IDLE_IN_TRANSACTION_MS: 15_000,
  /** Connection acquisition ceiling per pool (5s, Rule 63). */
  DB_CONNECTION_ACQUIRE_MS: 5_000,

  /** Individual background job processor step ceiling (30s). */
  JOB_STEP_DEFAULT_MS: 30_000,
} as const;
