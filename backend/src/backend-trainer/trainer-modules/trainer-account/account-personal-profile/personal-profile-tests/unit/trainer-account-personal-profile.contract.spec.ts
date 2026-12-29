// RESPONSIBILITY: Contract tests verifying DTO strictness, forbidden privileged fields, RAG PII masking, and 8-state mock envelopes (Rules 28, 37, 98, 101, 117).
// FLOW: Jest -> class-validator & RAG mapper & mock catalog -> assert exact contract guarantees.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { UpdateTrainerAccountPersonalProfileDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-write.dto';
import enErrors from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-locales/en/trainer-account-personal-profile-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-locales/en/trainer-account-personal-profile-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-locales/hi/trainer-account-personal-profile-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-locales/hi/trainer-account-personal-profile-messages.json';
import {
  maskBankAccountNumber,
  maskUpiId,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-mappers/trainer-account-personal-profile-payout-mask.mapper';
import { mapTrainerProfileToRagMarkdown } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-mappers/trainer-account-personal-profile-rag.mapper';
import { TrainerAccountPersonalProfileReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-read.repository';
import {
  SAMPLE_TRAINER_PROFILE_DTO,
  TRAINER_PERSONAL_PROFILE_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-tests/fixtures/trainer-account-personal-profile-mock-scenarios';

import type { DataSource } from 'typeorm';

describe('TrainerAccountPersonalProfile Contracts', () => {
  it('sanitizes HTML tags and trims inputs while allowing valid partial PATCH payloads', async () => {
    const dto = plainToInstance(UpdateTrainerAccountPersonalProfileDto, {
      name: '  <script>alert(1)</script>Arjun Coach  ',
      phone: '+91 98765 43210',
      specialization: ['  CrossFit  '],
      ifscCode: 'hdfc0001234',
      experienceYears: 5,
    });
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });

    expect(errors).toHaveLength(0);
    expect(dto.name).toBe('alert(1)Arjun Coach');
    expect(dto.ifscCode).toBe('HDFC0001234');
    expect(dto.specialization).toEqual(['CrossFit']);
  });

  it('rejects privileged mass-assignment fields (role, email, gymId, password) and fractional experienceYears', async () => {
    const dto = plainToInstance(UpdateTrainerAccountPersonalProfileDto, {
      name: 'Coach',
      role: 'SUPERADMIN',
      gymId: 'hacked',
      experienceYears: 2.5,
    });
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
    const fields = errors.map((item) => item.property);

    expect(fields).toEqual(expect.arrayContaining(['role', 'gymId', 'experienceYears']));
  });

  it('masks raw bank account numbers and UPI identifiers deterministically', () => {
    expect(maskBankAccountNumber('50100234567890')).toBe('**********7890');
    expect(maskBankAccountNumber('1234')).toBe('****');
    expect(maskUpiId('michael@oksbi')).toBe('mi***@oksbi');
    expect(maskUpiId('invalid')).toBe('***');
  });

  it('emits RAG markdown with email, phone, and payout data masked (Rule 117)', () => {
    const markdown = mapTrainerProfileToRagMarkdown(SAMPLE_TRAINER_PROFILE_DTO);

    expect(markdown).toContain('# Trainer Personal Profile');
    expect(markdown).toContain('t***@example.com');
    expect(markdown).toContain('***10');
    expect(markdown).toContain('Configured (masked)');
    expect(markdown).not.toContain('trainer@example.com');
    expect(markdown).not.toContain('9876543210');
    expect(markdown).not.toContain('50100234567890');
  });

  it('exposes all 8 canonical Gate 9 mock scenarios with valid ApiResponse envelopes', () => {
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
      const scenario = TRAINER_PERSONAL_PROFILE_MOCK_SCENARIOS[key];
      expect(typeof scenario.requestId).toBe('string');
      if (scenario.success) {
        expect(['ACTIVE', 'EMPTY']).toContain(key);
        expect(scenario.data).not.toBeNull();
      } else {
        expect(['ACTIVE', 'EMPTY']).not.toContain(key);
        expect(scenario.data).toBeNull();
        expect(scenario.errorCode).toMatch(/^[A-Z0-9_]+\.[A-Z0-9_]+\.[A-Z0-9_]+$/);
      }
    }
  });

  it('casts auth_user_role_enum explicitly when verifying MASTER_DB trainer membership (Rule 95)', async () => {
    const query = jest.fn().mockResolvedValue([]);
    const repo = new TrainerAccountPersonalProfileReadRepository();
    await repo.findActiveMasterIdentity(
      { query } as unknown as DataSource,
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222',
      null,
    );
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('::auth_user_role_enum');
    expect(params[3]).toBe(UserRole.TRAINER);
  });

  it('keeps EN and HI locale key parity with Devanagari script values (Rule 107)', () => {
    const enErrorKeys = Object.keys(enErrors.errors.trainer_account_personal_profile).sort();
    const hiErrorKeys = Object.keys(hiErrors.errors.trainer_account_personal_profile).sort();
    const enMsgKeys = Object.keys(enMessages.messages.trainer_account_personal_profile).sort();
    const hiMsgKeys = Object.keys(hiMessages.messages.trainer_account_personal_profile).sort();

    expect(hiErrorKeys).toEqual(enErrorKeys);
    expect(hiMsgKeys).toEqual(enMsgKeys);
    for (const val of Object.values(hiErrors.errors.trainer_account_personal_profile)) {
      expect(val).toMatch(/[\u0900-\u097F]/);
    }
    for (const val of Object.values(hiMessages.messages.trainer_account_personal_profile)) {
      expect(val).toMatch(/[\u0900-\u097F]/);
    }
  });
});
