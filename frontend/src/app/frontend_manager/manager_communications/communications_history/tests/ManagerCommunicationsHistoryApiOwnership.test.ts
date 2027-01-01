import { describe, expect, it } from 'vitest';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_history/api/manager_communications_communications_history.api';
import * as UrlConfig from '@/app/frontend_manager/manager_communications/communications_history/config/manager_communications_communications_history.url_config';

describe('communications_history API ownership', () => {
  it('exposes only the methods owned by this autonomous leaf', () => {
    expect(Object.keys(ManagerCommunicationsCampaignsApi).sort()).toEqual(['fetchCampaigns', 'fetchCommunicationKPIs']);
  });

  it('enforces Rule 11 strict url_config exports belonging exclusively to communications_history', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_API',
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES',
    ]);
    expect(Object.keys(UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API).sort()).toEqual([
      'CAMPAIGNS',
      'KPIS',
    ]);
  });
});
