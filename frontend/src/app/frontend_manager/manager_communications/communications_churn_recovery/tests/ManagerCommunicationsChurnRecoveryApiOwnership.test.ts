import { describe, expect, it } from 'vitest';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import * as UrlConfig from '@/app/frontend_manager/manager_communications/communications_churn_recovery/config/manager_communications_communications_churn_recovery.url_config';

describe('communications_churn_recovery API ownership', () => {
  it('exposes only the methods owned by this autonomous leaf', () => {
    expect(Object.keys(ManagerCommunicationsCampaignsApi).sort()).toEqual(['fetchChurnKPIs', 'fetchChurnedMembers', 'sendWinBackMessage']);
  });

  it('enforces Rule 11 strict url_config exports belonging exclusively to churn recovery', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_API',
      'MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES',
    ]);
    expect(Object.keys(UrlConfig.MANAGER_COMMUNICATIONS_CAMPAIGNS_API).sort()).toEqual([
      'CHURNED_MEMBERS',
      'CHURN_KPIS',
      'WIN_BACK',
    ]);
  });
});
