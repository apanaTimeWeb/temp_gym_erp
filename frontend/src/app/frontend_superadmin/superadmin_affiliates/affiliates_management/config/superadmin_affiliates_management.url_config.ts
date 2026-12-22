/** Canonical URL contracts for the autonomous Superadmin Affiliates Management sub-module. */
export const SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_affiliates/affiliates_management',
  PAYOUT_HISTORY: '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history',
} as const;

export const SUPERADMIN_AFFILIATES_MANAGEMENT_API = {
  BASE: '/superadmin/affiliates',
  LIST: '/superadmin/affiliates',
  CREATE: '/superadmin/affiliates',
  DETAIL: (id: string) => `/superadmin/affiliates/${encodeURIComponent(id)}`,
  STATUS: (id: string) => `/superadmin/affiliates/${encodeURIComponent(id)}/status`,
  DELETE: (id: string) => `/superadmin/affiliates/${encodeURIComponent(id)}`,
  PAY_COMMISSION: (id: string) => `/superadmin/affiliates/${encodeURIComponent(id)}/pay`,
} as const;
