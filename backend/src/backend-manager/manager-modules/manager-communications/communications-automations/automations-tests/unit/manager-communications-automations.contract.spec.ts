// RESPONSIBILITY: Contract verification for 8-state mock catalog, event names, HH:mm pattern, and RAG output (Rules 50, 101, 117).
// FLOW: Jest -> pure contract assertions over mappers, domain helpers, and mock fixtures.

import { EVENT_NAME_PATTERN } from '@/core/event-registry.constants';

import { MANAGER_COMM_AUTOMATIONS_EVENTS } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations-events.constants';
import {
  AUTOMATION_PATTERNS,
  CommAutomationChannel,
  CommAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';
import {
  isPgUniqueViolation,
  normalizeAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-domain/manager-communications-automations.domain';
import {
  mapCommAutomationDetailToRag,
  mapCommAutomationsListToRag,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-mappers/manager-communications-automations-rag.mapper';
import { COMM_AUTOMATION_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-tests/fixtures/manager-communications-automations-mock-scenarios';

describe('ManagerCommAutomations Contracts', () => {
  it('exposes all 8 standard mock scenario keys', () => {
    expect(Object.keys(COMM_AUTOMATION_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('uses strict 3-part SCREAMING_SNAKE_CASE event names (Rule 50)', () => {
    for (const evt of Object.values(MANAGER_COMM_AUTOMATIONS_EVENTS)) {
      expect(EVENT_NAME_PATTERN.test(evt)).toBe(true);
    }
  });

  it('validates 24-hour HH:mm sendTime strictly and normalizes trigger types', () => {
    expect(AUTOMATION_PATTERNS.SEND_TIME_HHMM.test('09:00')).toBe(true);
    expect(AUTOMATION_PATTERNS.SEND_TIME_HHMM.test('23:59')).toBe(true);
    expect(AUTOMATION_PATTERNS.SEND_TIME_HHMM.test('24:00')).toBe(false);
    expect(AUTOMATION_PATTERNS.SEND_TIME_HHMM.test('9:00')).toBe(false);
    expect(normalizeAutomationType('anniversary')).toBe(CommAutomationType.ANNIVERSARY);
    expect(normalizeAutomationType('birthday')).toBe(CommAutomationType.BIRTHDAY);
    expect(isPgUniqueViolation({ code: '23505' })).toBe(true);
    expect(isPgUniqueViolation({ driverError: { code: '23505' } })).toBe(true);
    expect(isPgUniqueViolation({ code: '22P02' })).toBe(false);
  });

  it('formats RAG Markdown projections cleanly without internal UUIDs (Rule 117)', () => {
    const rule = {
      id: '33333333-3333-4333-8333-333333333333',
      type: CommAutomationType.BIRTHDAY,
      title: 'Birthday Wishes',
      description: 'Daily member birthday message.',
      enabled: true,
      channel: CommAutomationChannel.WHATSAPP,
      messageTemplate: 'Happy Birthday {name}!',
      sendTime: '09:00',
    };
    expect(mapCommAutomationsListToRag([rule])).toContain('Birthday Wishes');
    const detail = mapCommAutomationDetailToRag(rule);
    expect(detail).not.toContain('33333333-3333-4333-8333-333333333333');
    expect(detail).toContain('09:00');
  });
});
