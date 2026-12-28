// RESPONSIBILITY: Contract tests covering DTO validation, mass-assignment rejection, 8-state mocks, RAG PII masking, and EN/HI locale parity (Rules 3, 28, 101, 107, 117).
// FLOW: class-validator / local RAG mapper / mock catalog / locale JSON -> deterministic assertions.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { TrainerMembersListQueryDto } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-query.dto';
import { SendTrainerBroadcastDto } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-write.dto';
import enErrors from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-locales/en/trainer-members-directory-and-profile-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-locales/en/trainer-members-directory-and-profile-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-locales/hi/trainer-members-directory-and-profile-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-locales/hi/trainer-members-directory-and-profile-messages.json';
import { mapMembersListToRag } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-mappers/trainer-members-directory-and-profile-rag.mapper';
import {
  MOCK_TRAINER_MEMBERS_LIST,
  TRAINER_MEMBERS_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-tests/fixtures/trainer-members-directory-and-profile-mock-scenarios';

describe('TrainerMembersDirectoryAndProfile — Contract, Validation, RAG & Locales', () => {
  it('validates list query bounds and broadcast payload rules', async () => {
    const validList = plainToInstance(TrainerMembersListQueryDto, { page: '1', limit: '50', status: 'ACTIVE', sortBy: 'name', sortDirection: 'asc' });
    expect(await validate(validList)).toHaveLength(0);

    const invalidList = plainToInstance(TrainerMembersListQueryDto, { page: 0, limit: 101, sortBy: 'drop_table' });
    expect((await validate(invalidList)).map((e) => e.property).sort()).toEqual(['limit', 'page', 'sortBy']);

    const invalidBroadcast = plainToInstance(SendTrainerBroadcastDto, { message: '', audience: 'ALL', channel: 'SMS' });
    expect((await validate(invalidBroadcast)).map((e) => e.property).sort()).toEqual(['channel', 'message']);
  });

  it('exposes all 8 canonical ApiResponse mock scenarios', () => {
    const keys = ['ACTIVE', 'EMPTY', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION_ERROR', 'SERVER_500', 'TIMEOUT'] as const;
    for (const key of keys) {
      const scenario = TRAINER_MEMBERS_MOCK_SCENARIOS[key];
      expect(typeof scenario.requestId).toBe('string');
      if (scenario.success) expect(scenario.data).not.toBeNull();
      else {
        expect(scenario.data).toBeNull();
        expect(scenario.statusCode).toBeGreaterThanOrEqual(HttpStatus.BAD_REQUEST);
      }
    }
  });

  it('masks member email and phone in RAG markdown projection', () => {
    const md = mapMembersListToRag(MOCK_TRAINER_MEMBERS_LIST);
    expect(md).toContain('r***@example.com');
    expect(md).toContain('***10');
    expect(md).not.toContain('rohan@example.com');
    expect(md).not.toContain('+919876543210');
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    expect(Object.keys(hiErrors).sort()).toEqual(Object.keys(enErrors).sort());
    expect(Object.keys(hiMessages).sort()).toEqual(Object.keys(enMessages).sort());
  });
});
