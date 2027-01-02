// RESPONSIBILITY: Centralizes Member Payments routes and paired backend API endpoints (Rule 11).
export const MEMBER_PAYMENTS_HISTORY_ROUTES = {
  PAYMENTS: '/frontend_member/member_payments/payments_history',
} as const;

export const MEMBER_PAYMENTS_HISTORY_API = {
  LIST: '/api/v1/member/payments',
} as const;
