// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, RBAC, all 7 @Idempotent mutations, and RAG PII masking.
// FLOW: Jest -> class-transformer/class-validator + Nest Reflector metadata + RAG checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerMembersDirectoryCommandController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-command.controller';
import { ManagerMembersDirectoryQueryController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-query.controller';
import {
  computePlanChargeMinor,
  isValidMemberCivilDate,
  normalizeBillingCycle,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain';
import { CreateManagerMemberDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-create.dto';
import { MembersListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-query.dto';
import { mapMemberDetailToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper';
import { mapMemberRowToWire } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory.mapper';
import {
  MEMBERS_DIR_MOCK_SCENARIOS,
  SAMPLE_MEMBER_WIRE,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/fixtures/manager-members-directory-mock-scenarios';

describe('ManagerMembersDirectory — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(MEMBERS_DIR_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });

  it('requires MANAGER role on both controllers and @Idempotent on all 7 mutations', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerMembersDirectoryQueryController)).toEqual([UserRole.MANAGER]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerMembersDirectoryCommandController)).toEqual([UserRole.MANAGER]);
    for (const h of ['createMember', 'updateMember', 'deleteMember', 'renewMember', 'createPayment', 'assignDiet', 'assignWorkout'] as const) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, ManagerMembersDirectoryCommandController.prototype[h])).toBe(true);
    }
  });

  it('normalizes ALL filters and rejects invalid Aadhaar / float paidAmount', async () => {
    const q = plainToInstance(MembersListQueryDto, { status: 'ALL', gender: 'all', limit: '1000', search: '  ' });
    expect(await validate(q)).toHaveLength(0);
    expect(q.status).toBeUndefined();
    expect(q.gender).toBeUndefined();
    expect(q.limit).toBe(1000);

    const bad = plainToInstance(CreateManagerMemberDto, {
      name: 'Rohan',
      phone: '+919876543210',
      aadhaar: '1234',
      paidAmount: 100.5,
    });
    const errs = await validate(bad);
    expect(errs.some((e) => e.property === 'aadhaar')).toBe(true);
    expect(errs.some((e) => e.property === 'paidAmount')).toBe(true);
  });

  it('masks email/phone PII and formats minor units in RAG Markdown (Rules 35, 117)', () => {
    const md = mapMemberDetailToRag(SAMPLE_MEMBER_WIRE);
    expect(md).toContain('r***@gym.com');
    expect(md).toContain('***10');
    expect(md).toContain('INR 3000.00');
    expect(md).not.toContain('rohan.kulkarni@gym.com');
    expect(md).not.toContain('+919876543210');
  });

  it('normalizes FE billing cycle tokens, rejects impossible civil dates, and guards invalid Date in mapper', () => {
    expect(normalizeBillingCycle('ONE_MONTH')).toBe('MONTHLY');
    expect(normalizeBillingCycle('THREE_MONTHS')).toBe('QUARTERLY');
    expect(normalizeBillingCycle('SIX_MONTHS')).toBe('HALF_YEARLY');
    expect(normalizeBillingCycle('Semiannual')).toBe('HALF_YEARLY');
    expect(normalizeBillingCycle('TWELVE_MONTHS')).toBe('YEARLY');
    expect(normalizeBillingCycle('Annual')).toBe('YEARLY');
    expect(normalizeBillingCycle('CUSTOM')).toBe('CUSTOM');

    const plan = {
      id: 'p1', name: 'Gold', duration_days: 30, price_minor: 300000,
      price_1_month_minor: 300000, price_3_month_minor: 800000, price_6_month_minor: 1500000,
      price_12_month_minor: 2800000, price_custom_minor: null, joining_fee_minor: 0,
      tax_rate_bps: 0, pt_sessions_included: 0, freeze_allowed: false,
    };
    expect(computePlanChargeMinor(plan, 'THREE_MONTHS')).toEqual({ totalMinor: 800000, durationDays: 90 });
    expect(computePlanChargeMinor(plan, 'SIX_MONTHS')).toEqual({ totalMinor: 1500000, durationDays: 180 });
    expect(computePlanChargeMinor(plan, 'TWELVE_MONTHS')).toEqual({ totalMinor: 2800000, durationDays: 365 });

    expect(isValidMemberCivilDate('2026-12-31')).toBe(true);
    expect(isValidMemberCivilDate('2026-02-31')).toBe(false);

    const wired = mapMemberRowToWire({
      id: 'm1', member_code: 'MEM-1', full_name: 'Test', email: null, phone: '+919999999999',
      gender: 'MALE', date_of_birth: new Date('invalid'), address: null, blood_group: null,
      medical_history: null, emergency_contact_name: null, emergency_contact_phone: null,
      photo_url: null, referral_source: null, cached_paid_minor: 0, cached_due_minor: 0,
      status: 'ACTIVE', joined_date: new Date('invalid'), branch_name: 'Main', plan_id: null,
      sub_start_date: null, sub_end_date: null, freeze_until: null, created_at: new Date('invalid'),
      assigned_diet_id: null, assigned_workout_id: null,
    }, '2026-12-29');
    expect(wired.createdAt).toBe('');
    expect(wired.dateOfBirth).toBe('');
  });
});
