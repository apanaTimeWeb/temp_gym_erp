import { describe, expect, it } from 'vitest';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.api';
import * as UrlConfig from '@/app/frontend_manager/manager_communications/communications_automations/config/manager_communications_communications_automations.url_config';

describe('communications_automations API ownership', () => {
  it('exposes only the methods owned by this autonomous leaf', () => {
    expect(Object.keys(ManagerCommunicationsCampaignsApi).sort()).toEqual(['fetchAutomations', 'updateAutomation']);
  });

  it('enforces Rule 11 strict url_config exports and safe dynamic path encoding', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_API',
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES',
    ]);
    expect(UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATION('id 1')).toBe(
      '/api/v1/manager/communications/automations/id%201',
    );
    expect(() => UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATION('')).toThrow();
    expect(() => UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATION('..')).toThrow();
  });
});
