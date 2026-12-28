/** Canonical URL contracts for the autonomous Superadmin Affiliates Management sub-module. */
export const SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_affiliates/affiliates_management',
  PAYOUT_HISTORY: '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history',
} as const;

export const SUPERADMIN_AFFILIATES_MANAGEMENT_API = {
  BASE: '/api/v1/superadmin/affiliates',
  LIST: '/api/v1/superadmin/affiliates',
  CREATE: '/api/v1/superadmin/affiliates',
  DETAIL: (id: string) => `/api/v1/superadmin/affiliates/${encodeURIComponent(id)}`,
  STATUS: (id: string) => `/api/v1/superadmin/affiliates/${encodeURIComponent(id)}/status`,
  DELETE: (id: string) => `/api/v1/superadmin/affiliates/${encodeURIComponent(id)}`,
  PAY_COMMISSION: (id: string) => `/api/v1/superadmin/affiliates/${encodeURIComponent(id)}/pay`,
} as const;
