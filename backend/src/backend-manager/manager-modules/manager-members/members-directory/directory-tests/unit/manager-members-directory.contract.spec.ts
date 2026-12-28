// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, RBAC, all 7 @Idempotent mutations, and RAG PII masking.
// FLOW: Jest -> class-transformer/class-validator + Nest Reflector metadata + RAG checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerMembersDirectoryCommandController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-command.controller';
import { ManagerMembersDirectoryQueryController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-query.controller';
import { CreateManagerMemberDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-create.dto';
import { MembersListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-query.dto';
import { mapMemberDetailToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper';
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
});
