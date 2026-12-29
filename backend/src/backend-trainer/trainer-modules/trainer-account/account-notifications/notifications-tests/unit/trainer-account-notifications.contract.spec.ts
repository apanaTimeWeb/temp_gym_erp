// RESPONSIBILITY: Contract tests covering query DTO validation, 8-state mock catalog, RAG markdown, and EN/HI locale parity (Rules 3, 28, 101, 107, 117).
// FLOW: class-validator / local RAG mapper / mock catalog / locale JSON -> deterministic assertions.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { TrainerAccountNotificationsQueryDto } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-dto/trainer-account-notifications-query.dto';
import enErrors from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-locales/en/trainer-account-notifications-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-locales/en/trainer-account-notifications-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-locales/hi/trainer-account-notifications-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-locales/hi/trainer-account-notifications-messages.json';
import { mapNotificationsListToRag } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-mappers/trainer-account-notifications-rag.mapper';
import {
  MOCK_TRAINER_NOTIFICATIONS_LIST,
  TRAINER_NOTIFICATIONS_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-tests/fixtures/trainer-account-notifications-mock-scenarios';

describe('TrainerAccountNotifications — Contract, Validation, RAG & Locales', () => {
  it('validates pagination, filter, type, and format bounds 1:1 with FE contract', async () => {
    const valid = plainToInstance(TrainerAccountNotificationsQueryDto, {
      page: '2',
      limit: '20',
      filter: 'UNREAD',
      type: 'workout',
      format: 'rag',
    });
    expect(valid).toBeInstanceOf(PaginationQueryDto);
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.page).toBe(2);
    expect(valid.limit).toBe(20);
    expect(valid.filter).toBe('unread');
    expect(valid.type).toBe('WORKOUT');

    const invalid = plainToInstance(TrainerAccountNotificationsQueryDto, {
      page: 0,
      limit: 101,
      filter: 'deleted',
      type: 'INVALID',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property).sort()).toEqual(['filter', 'limit', 'page', 'type']);
  });

  it('exposes all 8 canonical ApiResponse mock scenarios with valid envelopes', () => {
    const keys = [
      'ACTIVE',
      'EMPTY',
      'UNAUTHORIZED',
      'FORBIDDEN',
      'NOT_FOUND',
      'VALIDATION_ERROR',
      'SERVER_500',
      'TIMEOUT',
    ] as const;

    for (const key of keys) {
      const scenario = TRAINER_NOTIFICATIONS_MOCK_SCENARIOS[key];
      expect(typeof scenario.requestId).toBe('string');
      if (scenario.success) {
        expect(scenario.data).not.toBeNull();
        expect(scenario.meta).toBeDefined();
      } else {
        expect(scenario.data).toBeNull();
        expect(typeof scenario.errorCode).toBe('string');
        expect(scenario.statusCode).toBeGreaterThanOrEqual(HttpStatus.BAD_REQUEST);
      }
    }
  });

  it('renders readable RAG markdown for both populated and empty notification lists', () => {
    const populated = mapNotificationsListToRag(MOCK_TRAINER_NOTIFICATIONS_LIST);
    expect(populated).toContain('[UNREAD] (SYSTEM / INFO)');
    expect(populated).toContain('PT Session Reminder');

    const empty = mapNotificationsListToRag({ notifications: [], total: 0 });
    expect(empty).toContain('No notifications found');
  });

  it('maintains 1:1 EN/HI locale key parity with Devanagari Hindi copy', () => {
    expect(Object.keys(hiErrors).sort()).toEqual(Object.keys(enErrors).sort());
    expect(Object.keys(hiMessages).sort()).toEqual(Object.keys(enMessages).sort());
    for (const value of [...Object.values(hiErrors), ...Object.values(hiMessages)]) {
      expect(value).toMatch(/[\u0900-\u097F]/);
    }
  });
});
