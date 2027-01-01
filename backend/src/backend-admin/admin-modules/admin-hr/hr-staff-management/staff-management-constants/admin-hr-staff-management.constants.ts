// RESPONSIBILITY: Owns constants, allowlisted sort columns, events, error codes, and cache config (Rules 50, 64, 95, 107).
// FLOW: DTOs, domain, repositories, services, and controllers -> local hr-staff-management constants.

/** Allowlisted server-side sort keys mapped strictly to safe SQL columns (Rule 70). */
export const STAFF_SORT_COLUMN_MAP = {
  name: 's."full_name"',
  branch: 'b."name"',
  role: 's."role_code"',
  phone: 's."phone"',
  salary: 's."salary_minor"',
  joinDate: 's."joined_date"',
} as const;

/** Union of valid sortKey values matching FE STAFF_SORT_KEY_VALUES. */
export type StaffSortKey = keyof typeof STAFF_SORT_COLUMN_MAP;

/** Local durable event names registered in src/core/event-registry.constants.ts (Rule 50). */
export const HR_STAFF_EVENTS = {
  CREATED: 'HR.STAFF.CREATED',
  UPDATED: 'HR.STAFF.UPDATED',
  DELETED: 'HR.STAFF.DELETED',
  BULK_DEACTIVATED: 'HR.STAFF.BULK_DEACTIVATED',
} as const;

/** Audit entity type written to TENANT_DB.audit_logs (Rule 30). */
export const HR_STAFF_AUDIT_ENTITY_TYPE = 'staff';

/** Local 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const HR_STAFF_ERROR_CODES = {
  UNAUTHENTICATED: 'HR_STAFF.AUTH.REQUIRED',
  INVALID_ID: 'HR_STAFF.ID.INVALID',
  NOT_FOUND: 'HR_STAFF.RECORD.NOT_FOUND',
  BRANCH_NOT_FOUND: 'HR_STAFF.BRANCH.NOT_FOUND',
  DUPLICATE_EMAIL: 'HR_STAFF.EMAIL.DUPLICATE',
  DUPLICATE_EMPLOYEE_CODE: 'HR_STAFF.EMPLOYEE_CODE.DUPLICATE',
  INVALID_JOIN_DATE: 'HR_STAFF.JOIN_DATE.INVALID',
  FINANCE_FIELD_FORBIDDEN: 'HR_STAFF.FINANCE_FIELD.FORBIDDEN',
  QUERY_FAILED: 'HR_STAFF.QUERY.FAILED',
  MUTATION_FAILED: 'HR_STAFF.MUTATION.FAILED',
} as const;

/** Local i18n keys matching staff-management-locales/{en,hi} bundles (Rule 107). */
export const HR_STAFF_I18N_KEYS = {
  LIST_LOADED: 'messages.hr_staff_management.listLoaded',
  DETAIL_LOADED: 'messages.hr_staff_management.detailLoaded',
  CREATED: 'messages.hr_staff_management.created',
  UPDATED: 'messages.hr_staff_management.updated',
  DELETED: 'messages.hr_staff_management.deleted',
  BULK_DEACTIVATED: 'messages.hr_staff_management.bulkDeactivated',
  UNAUTHENTICATED: 'errors.hr_staff_management.unauthenticated',
  INVALID_ID: 'errors.hr_staff_management.invalidId',
  NOT_FOUND: 'errors.hr_staff_management.notFound',
  BRANCH_NOT_FOUND: 'errors.hr_staff_management.branchNotFound',
  DUPLICATE_EMAIL: 'errors.hr_staff_management.duplicateEmail',
  DUPLICATE_EMPLOYEE_CODE: 'errors.hr_staff_management.duplicateEmployeeCode',
  INVALID_JOIN_DATE: 'errors.hr_staff_management.invalidJoinDate',
  FINANCE_FIELD_FORBIDDEN: 'errors.hr_staff_management.financeFieldForbidden',
  QUERY_FAILED: 'errors.hr_staff_management.queryFailed',
  MUTATION_FAILED: 'errors.hr_staff_management.mutationFailed',
} as const;

/** Redis cache namespace & TTL config (Rule 106). */
export const HR_STAFF_CACHE_CONFIG = {
  NAMESPACE: 'admin:hr-staff-management',
  KEY_LIST_PREFIX: 'list',
  KEY_DETAIL_PREFIX: 'detail',
  TTL_SECONDS: 120,
} as const;

/** Pagination, bulk, and regex bounds mirrored from FE schemas. */
export const HR_STAFF_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_BULK_DEACTIVATE: 100,
} as const;

export const HR_STAFF_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  NAME: /^[\p{L}\s.'-]+$/u,
  PHONE_10: /^\d{10}$/,
  AADHAAR_12: /^$|^\d{12}$/,
  UPI: /^$|^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/,
} as const;

/** Deterministic mask bullet prefix used to detect echoed unchanged PII placeholders. */
export const HR_STAFF_MASK_PREFIX = '••••';
