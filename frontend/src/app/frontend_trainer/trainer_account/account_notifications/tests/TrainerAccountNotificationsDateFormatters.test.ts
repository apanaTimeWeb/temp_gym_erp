import { describe, expect, it } from 'vitest';

import { formatTrainerNotificationTime } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsDateFormatters';

describe('TrainerAccountNotificationsDateFormatters', () => {
  it('formats ISO timestamps safely with date-fns and locale awareness', () => {
    expect(formatTrainerNotificationTime('2026-10-15T10:00:00Z', 'en-IN')).toContain('2026');
    expect(formatTrainerNotificationTime(new Date('2026-10-15T10:00:00Z'), 'hi-IN')).toContain('2026');
  });

  it('preserves relative display labels and returns en-dash for nullish or invalid Date inputs', () => {
    expect(formatTrainerNotificationTime('2h ago', 'en-IN')).toBe('2h ago');
    expect(formatTrainerNotificationTime(null, 'en-IN')).toBe('—');
    expect(formatTrainerNotificationTime(new Date('invalid'), 'en-IN')).toBe('—');
  });
});
