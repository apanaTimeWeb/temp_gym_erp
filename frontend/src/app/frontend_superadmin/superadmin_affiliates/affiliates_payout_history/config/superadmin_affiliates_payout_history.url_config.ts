/** Canonical URL contracts strictly 1:1 owned by the Superadmin Affiliates Payout History sub-module. */
export const SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history',
  AFFILIATES_MANAGEMENT: '/frontend_superadmin/superadmin_affiliates/affiliates_management',
} as const;

export const SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API = {
  PAYOUT_HISTORY: '/api/v1/superadmin/affiliates/payout-history',
} as const;
