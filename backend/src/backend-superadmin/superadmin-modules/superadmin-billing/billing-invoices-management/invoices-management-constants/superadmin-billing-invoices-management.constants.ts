// RESPONSIBILITY: Centralizes feature-local constants, error codes, event names, and limits for billing-invoices-management (Rules 50, 64).
// FLOW: DTOs, Domain, Repositories, Services, Controllers -> constants -> strict contract parity.

/** Machine-readable 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const SUPERADMIN_INVOICES_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'INVOICE.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'INVOICE.RECORD.NOT_FOUND',
  GYM_NOT_FOUND: 'INVOICE.GYM.NOT_FOUND',
  PDF_NOT_AVAILABLE: 'INVOICE.PDF.NOT_AVAILABLE',
  INVALID_PAYLOAD: 'INVOICE.PAYLOAD.INVALID',
  INVALID_DATE_RANGE: 'INVOICE.DATE_RANGE.INVALID',
  AMOUNT_OUT_OF_RANGE: 'INVOICE.AMOUNT.OUT_OF_RANGE',
  CONFLICT: 'INVOICE.RECORD.CONFLICT',
} as const);

/** Durable transactional outbox event names (Rule 50). */
export const SUPERADMIN_INVOICES_EVENTS = Object.freeze({
  MANUAL_PAYMENT_RECORDED: 'SUPERADMIN.INVOICE.MANUAL_PAYMENT_RECORDED',
  RESEND_REQUESTED: 'SUPERADMIN.INVOICE.RESEND_REQUESTED',
} as const);

/** Wire status filters accepted from FE url_config / status dropdown. */
export const INVOICE_WIRE_STATUSES = ['ALL', 'PAID', 'PENDING', 'FAILED', 'OVERDUE'] as const;

/** Wire status literals emitted on SaaSInvoiceSchema responses. */
export const INVOICE_RESPONSE_STATUSES = ['PAID', 'PENDING', 'FAILED', 'OVERDUE'] as const;

/** Supported manual payment methods matching FE manual_payment_form.schemas.ts. */
export const INVOICE_PAYMENT_METHODS = ['BANK_TRANSFER', 'UPI', 'CHEQUE', 'CASH', 'CARD'] as const;

/** Supported date preset strings emitted by FE DateFilterDropdown. */
export const INVOICE_DATE_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

/** Bounded query & export ceilings preventing unbounded memory scans (Rule 94). */
export const SUPERADMIN_INVOICES_LIMITS = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_EXPORT_ROWS: 1000,
  MAX_TENANTS: 500,
  MAX_RECOVERY_ROWS: 100,
  MAX_RECONCILIATION_ROWS: 50,
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  POLICY_SETTING_KEY: 'invoice_recovery_policy',
  IDEMPOTENCY_SCOPE: 'GLOBAL_SUPERADMIN',
  MANUAL_PAYMENT_ENDPOINT: 'POST /api/v1/superadmin/saas-billing/invoices/manual-payment',
  RESEND_ENDPOINT: 'POST /api/v1/superadmin/saas-billing/invoices/:invoiceId/resend',
} as const);

/** Honest unconfigured fallback labels when platform_settings lacks invoice_recovery_policy. */
export const DEFAULT_UNCONFIGURED_RECOVERY_POLICY = Object.freeze({
  firstRetry: 'Not configured',
  secondRetry: 'Not configured',
  finalRetry: 'Not configured',
  gracePeriod: 'Not configured',
  autoSuspend: 'Not configured',
});
