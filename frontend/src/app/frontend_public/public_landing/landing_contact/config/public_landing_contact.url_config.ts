// RESPONSIBILITY: Single source of truth for landing_contact frontend routes and 1:1 owned backend API endpoints.
// FLOW: Route/API consumers -> PUBLIC_LANDING_CONTACT_ROUTES / PUBLIC_LANDING_CONTACT_API -> navigation & apiFetch calls.

export const PUBLIC_LANDING_CONTACT_ROUTES = {
  LANDING: '/frontend_public/public_landing',
  CONTACT_SECTION: '/frontend_public/public_landing#contact',
} as const;

export const PUBLIC_LANDING_CONTACT_API = {
  CONTACT: '/api/v1/landing/contact',
} as const;
