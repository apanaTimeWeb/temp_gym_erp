// RESPONSIBILITY: Contract tests covering DTO validation, 8-state mock catalog, RAG masking, and EN/HI locale parity (Rules 3, 28, 101, 107, 117).
// FLOW: class-validator / local mappers / mock catalog / locale JSON -> deterministic contract assertions.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { TrainerAccountSecurityFormatQueryDto } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-dto/trainer-account-security-query.dto';
import { UpdateTrainerAccountSecurityPasswordDto } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-dto/trainer-account-security-write.dto';
import enErrors from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-locales/en/trainer-account-security-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-locales/en/trainer-account-security-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-locales/hi/trainer-account-security-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-locales/hi/trainer-account-security-messages.json';
import { mapSecurityPostureToRag } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-mappers/trainer-account-security-rag.mapper';
import {
  MOCK_TRAINER_SECURITY_POSTURE,
  TRAINER_SECURITY_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-tests/fixtures/trainer-account-security-mock-scenarios';

describe('TrainerAccountSecurity — Contract, Validation, RAG & Locales', () => {
  it('accepts exact FE password payload without confirmPassword and rejects weak/oversized passwords', async () => {
    const validFePayload = plainToInstance(UpdateTrainerAccountSecurityPasswordDto, {
      currentPassword: 'old-password',
      newPassword: 'new-password-1',
    });
    expect(await validate(validFePayload)).toHaveLength(0);

    const invalidPayload = plainToInstance(UpdateTrainerAccountSecurityPasswordDto, {
      currentPassword: '',
      newPassword: 'short',
    });
    const errors = await validate(invalidPayload);
    expect(errors.map((e) => e.property).sort()).toEqual(['currentPassword', 'newPassword']);

    const oversized = plainToInstance(UpdateTrainerAccountSecurityPasswordDto, {
      currentPassword: 'a'.repeat(129),
      newPassword: 'b'.repeat(129),
    });
    expect((await validate(oversized)).length).toBeGreaterThanOrEqual(2);
  });

  it('validates format query parameter allowlist (json | rag)', async () => {
    const validRag = plainToInstance(TrainerAccountSecurityFormatQueryDto, { format: 'rag' });
    expect(await validate(validRag)).toHaveLength(0);

    const invalidFmt = plainToInstance(TrainerAccountSecurityFormatQueryDto, { format: 'xml' });
    expect(await validate(invalidFmt)).toHaveLength(1);
  });

  it('exposes all 8 canonical ApiResponse mock scenarios with valid envelopes', () => {
    const expectedKeys = [
      'ACTIVE',
      'EMPTY',
      'UNAUTHORIZED',
      'FORBIDDEN',
      'NOT_FOUND',
      'VALIDATION_ERROR',
      'SERVER_500',
      'TIMEOUT',
    ] as const;

    for (const key of expectedKeys) {
      const scenario = TRAINER_SECURITY_MOCK_SCENARIOS[key];
      expect(typeof scenario.requestId).toBe('string');
      if (scenario.success) {
        expect(scenario.data).not.toBeNull();
      } else {
        expect(scenario.data).toBeNull();
        expect(typeof scenario.errorCode).toBe('string');
        expect(scenario.statusCode).toBeGreaterThanOrEqual(HttpStatus.BAD_REQUEST);
      }
    }
  });

  it('masks sign-in email in RAG markdown projection and leaks zero secret fields', () => {
    const markdown = mapSecurityPostureToRag(MOCK_TRAINER_SECURITY_POSTURE);
    expect(markdown).toContain('t***@example.com');
    expect(markdown).not.toContain('trainer@example.com');
    expect(markdown).not.toContain('password_hash');
  });

  it('maintains 1:1 EN/HI locale key parity with Devanagari Hindi values (Rule 107)', () => {
    expect(Object.keys(hiErrors).sort()).toEqual(Object.keys(enErrors).sort());
    expect(Object.keys(hiMessages).sort()).toEqual(Object.keys(enMessages).sort());
    for (const value of Object.values(hiErrors)) {
      expect(value).toMatch(/[\u0900-\u097F]/);
    }
    for (const value of Object.values(hiMessages)) {
      expect(value).toMatch(/[\u0900-\u097F]/);
    }
  });
});
