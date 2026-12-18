import { describe, expect, it } from 'vitest';
import {
  MANAGER_COMMUNICATIONS_CAMPAIGNS_API,
  MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES,
} from '@/app/frontend_manager/manager_communications/communications_history/config/manager_communications_communications_history.url_config';

describe('manager_communications_history API URL contract (Rule 11)', () => {
  it('matches the feature API contract strictly for communications_history endpoints', () => {
    expect(Object.keys(MANAGER_COMMUNICATIONS_CAMPAIGNS_API).sort()).toEqual(['CAMPAIGNS', 'KPIS']);
    expect(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS).toBe('/api/v1/manager/communications/campaigns');
    expect(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.KPIS).toBe('/api/v1/manager/communications/kpis');
  });

  it('exposes canonical leaf UI routes for communications_history', () => {
    expect(MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES.UI.HOME).toBe(
      '/frontend_manager/manager_communications/communications_history',
    );
  });
});
