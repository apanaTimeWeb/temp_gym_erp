// RESPONSIBILITY: Verifies Rule 11 strict route & API endpoint contract for communication_whatsapp_campaigns.
// DATA FLOW: url_config constants -> contract test assertions.

import { describe, expect, it } from 'vitest';
import {
  ADMIN_CAMPAIGNS_API,
  ADMIN_CAMPAIGNS_ROUTES,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/config/admin_communication_whatsapp_campaigns.url_config';

describe('AdminCommunicationWhatsAppCampaigns Rule 11 URL contract', () => {
  it('exports strict ROUTES and /api/v1/admin/campaigns API prefixes', () => {
    expect(ADMIN_CAMPAIGNS_ROUTES.root).toBe('/frontend_admin/admin_communication/communication_whatsapp_campaigns');
    expect(ADMIN_CAMPAIGNS_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_CAMPAIGNS_ROUTES.whatsappWeb).toBe('https://wa.me');
    expect(ADMIN_CAMPAIGNS_API.audiences).toBe('/api/v1/admin/campaigns/audiences');
    expect(ADMIN_CAMPAIGNS_API.templates).toBe('/api/v1/admin/campaigns/templates');
    expect(ADMIN_CAMPAIGNS_API.recipients).toBe('/api/v1/admin/campaigns/recipients');
  });
});
