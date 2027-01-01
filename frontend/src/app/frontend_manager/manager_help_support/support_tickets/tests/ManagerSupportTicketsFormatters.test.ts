import { describe, expect, it } from 'vitest';

import {
  ManagerSupportTicketsFormatDateTime,
  ManagerSupportTicketsFormatNumber,
  ManagerSupportTicketsFormatTime,
} from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsFormatters';

describe('ManagerSupportTicketsFormatters', () => {
  it('formats numbers using locale grouping', () => {
    expect(ManagerSupportTicketsFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });

  it('formats valid timestamps in EN and HI locales and returns en-dash for invalid inputs', () => {
    expect(ManagerSupportTicketsFormatDateTime('2026-11-11T10:05:00Z', 'en-IN')).not.toBe('—');
    expect(ManagerSupportTicketsFormatTime('2026-11-11T10:05:00Z', 'hi-IN')).not.toBe('—');
    expect(ManagerSupportTicketsFormatDateTime(null, 'en-IN')).toBe('—');
    expect(ManagerSupportTicketsFormatDateTime('not-a-date', 'en-IN')).toBe('—');
    expect(ManagerSupportTicketsFormatTime('invalid', 'en-IN')).toBe('—');
  });
});
