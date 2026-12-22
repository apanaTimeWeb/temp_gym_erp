import { describe, expect, it } from 'vitest';
import * as urlConfigModule from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';
import {
  MANAGER_SUPPORT_TICKETS_API,
  MANAGER_SUPPORT_TICKETS_ROUTES,
} from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';

describe('ManagerSupportTicketsUrlContract (Rule 11)', () => {
  it('exports strictly ROUTES and API namespaces from url_config', () => {
    expect(Object.keys(urlConfigModule).sort()).toEqual([
      'MANAGER_SUPPORT_TICKETS_API',
      'MANAGER_SUPPORT_TICKETS_ROUTES',
    ]);
    expect(MANAGER_SUPPORT_TICKETS_ROUTES.PATHS.LEAF).toBe('/frontend_manager/manager_help_support/support_tickets');
    expect(MANAGER_SUPPORT_TICKETS_ROUTES.PATHS.DOMAIN).toBe('/frontend_manager/manager_help_support');
  });

  it('exposes authoritative API endpoint constants', () => {
    expect(MANAGER_SUPPORT_TICKETS_API.TICKETS).toBe('/api/v1/manager/support-tickets');
    expect(MANAGER_SUPPORT_TICKETS_API.STATS).toBe('/api/v1/manager/support-tickets/stats');
    expect(MANAGER_SUPPORT_TICKETS_API.REPLY('123')).toBe('/api/v1/manager/support-tickets/123/reply');
  });
});
