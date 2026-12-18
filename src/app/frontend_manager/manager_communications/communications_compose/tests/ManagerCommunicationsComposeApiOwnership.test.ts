import { describe, expect, it } from 'vitest';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import * as UrlConfig from '@/app/frontend_manager/manager_communications/communications_compose/config/manager_communications_communications_compose.url_config';

describe('communications_compose API ownership', () => {
  it('exposes only the methods owned by this autonomous leaf', () => {
    expect(Object.keys(ManagerCommunicationsCampaignsApi).sort()).toEqual(['fetchSegmentRecipients', 'sendCampaign']);
  });

  it('enforces Rule 11 strict url_config exports and safe segment encoding', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_API',
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES',
    ]);
    expect(Object.keys(UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API).sort()).toEqual([
      'CAMPAIGNS',
      'SEGMENT',
    ]);
    expect(UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API.SEGMENT('expiring 7 days')).toBe(
      '/api/v1/manager/communications/segments/expiring%207%20days',
    );
    expect(() => UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API.SEGMENT('')).toThrow();
    expect(() => UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API.SEGMENT('..')).toThrow();
  });
});
