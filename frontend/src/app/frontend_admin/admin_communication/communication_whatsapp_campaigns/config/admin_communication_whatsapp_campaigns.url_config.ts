// RESPONSIBILITY: Centralizes route and endpoint constants for communication_whatsapp_campaigns; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_communication_whatsapp_campaigns.url_config.ts → internal route constants or existing backend API URLs.

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_CAMPAIGNS_ROUTES = {
  root: '/frontend_admin/admin_communication/communication_whatsapp_campaigns',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  whatsappWeb: 'https://wa.me',
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_CAMPAIGNS_API = {
  audiences: '/api/v1/admin/campaigns/audiences',
  templates: '/api/v1/admin/campaigns/templates',
  recipients: '/api/v1/admin/campaigns/recipients',
} as const;
