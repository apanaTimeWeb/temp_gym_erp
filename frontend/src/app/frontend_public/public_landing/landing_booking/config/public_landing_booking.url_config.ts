// RESPONSIBILITY: Canonical navigation and 1:1 owned API endpoint contract for public_landing_booking.
// DATA FLOW: Feature routes/URLs -> API/navigation consumers -> backend /api/v1/landing/bookings endpoint.

export const PUBLIC_LANDING_BOOKING_ROUTES = {
  LANDING: '/frontend_public/public_landing',
  ERP_LOGIN: '/frontend_auth/auth_login/login_credentials_and_demo_access',
  SAAS_LOGIN: '/frontend_auth/auth_login/login_credentials_and_demo_access',
} as const;

export const PUBLIC_LANDING_BOOKING_API = {
  BOOKING: '/api/v1/landing/bookings',
} as const;
