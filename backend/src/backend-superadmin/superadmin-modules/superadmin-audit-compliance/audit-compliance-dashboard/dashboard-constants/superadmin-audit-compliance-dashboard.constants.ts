// RESPONSIBILITY: Local constants, status codes, caps, error codes, and messages for audit-compliance-dashboard (Rules 5, 0A.2 #7, 64, 107).
// FLOW: Repository/Service/Mapper/Exceptions -> local constants -> zero sibling imports.

/** Rolling UTC expiry lookahead window (days) flagging expiring subscription contracts. */
export const COMPLIANCE_EXPIRY_LOOKAHEAD_DAYS = 30;

/** Maximum document rows returned by GET /api/v1/superadmin/compliance preventing memory exhaustion. */
export const COMPLIANCE_MAX_DOCUMENTS = 100;

/** Maximum regional coverage buckets returned. */
export const COMPLIANCE_MAX_REGIONS = 100;

/** Platform setting key holding configured default GST/tax rate JSON ({ taxRate: number }). */
export const COMPLIANCE_TAX_SETTING_KEY = 'default_tax_rate';

/** Region status codes matching frontend SUPERADMIN_AUDIT_COMPLIANCE_REGION_STATUS_CODES 1:1. */
export type ComplianceRegionStatus = 'READY' | 'ATTENTION';

/** Document status codes matching frontend SUPERADMIN_AUDIT_COMPLIANCE_DOCUMENT_STATUS_CODES 1:1. */
export type ComplianceDocumentStatus = 'VALID' | 'EXPIRING';

/** Machine-readable error codes for audit-compliance-dashboard (Rule 64). */
export const SUPERADMIN_COMPLIANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
} as const;

/** Translation keys backed by dashboard-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_COMPLIANCE_I18N_KEYS = {
  LOADED: 'messages.audit_compliance_dashboard.loaded',
  UNAUTHENTICATED: 'errors.audit_compliance_dashboard.unauthenticated',
} as const;

/** Canonical success message matching frontend contract. */
export const SUPERADMIN_COMPLIANCE_MESSAGES = {
  LOADED: 'Compliance overview loaded',
} as const;
