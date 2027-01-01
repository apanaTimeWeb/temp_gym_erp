// RESPONSIBILITY: Contract, RBAC/idempotency metadata, KYC redaction, and PII-masked RAG tests for staff-directory.
// FLOW: Jest -> verifies @Roles, @Idempotent, 8 scenarios, Rule 53 redaction & masking helpers.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { MANAGER_STAFF_DIRECTORY_EVENTS } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory-events.constants';
import { ManagerStaffDirectoryCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-command.controller';
import { ManagerStaffDirectoryQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-query.controller';
import {
  normalizePhone,
  redactKycFields,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-domain/manager-staff-directory.domain';
import {
  mapStaffDetailToRag,
  mapStaffListToRag,
  toStaffWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-mappers/manager-staff-directory.mapper';
import {
  STAFF_DIR_MOCK_SCENARIOS,
  STAFF_DIR_SCENARIO_NAMES,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-tests/fixtures/manager-staff-directory-mock-scenarios';
import { SEED_STAFF_ROW } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-tests/harness/staff-directory.seed';

describe('StaffDirectory contract & domain', () => {
  it('enforces @Roles(MANAGER), @Idempotent() on all 3 mutations, event registry, and 8 scenarios', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerStaffDirectoryQueryController)).toEqual([UserRole.MANAGER]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerStaffDirectoryCommandController)).toEqual([UserRole.MANAGER]);
    const proto = ManagerStaffDirectoryCommandController.prototype;
    for (const fn of [proto.createStaff, proto.updateStaff, proto.deleteStaff]) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, fn)).toBe(true);
    }
    expect(MANAGER_STAFF_DIRECTORY_EVENTS.CREATED).toBe('STAFF.MEMBER.CREATED');
    expect(Object.keys(STAFF_DIR_MOCK_SCENARIOS)).toEqual([...STAFF_DIR_SCENARIO_NAMES]);
  });

  it('redacts plaintext KYC fields before idempotency hashing/storage and validates phones', () => {
    const redacted = redactKycFields({ name: 'Vikram', aadhaar: '123456789012', panNumber: 'ABCDE1234F', bankAccountNumber: '999900001111', upiId: 'v@upi' });
    expect(redacted.aadhaar).toBe('[REDACTED]');
    expect(redacted.panNumber).toBe('[REDACTED]');
    expect(redacted.bankAccountNumber).toBe('[REDACTED]');
    expect(redacted.upiId).toBe('[REDACTED]');
    expect(normalizePhone('+91 98765-43210')).toBe('+919876543210');
    expect(normalizePhone('123')).toBeNull();
  });

  it('exposes boolean KYC flags only and masks email/phone in RAG Markdown', () => {
    const wire = toStaffWire(SEED_STAFF_ROW);
    expect(wire.hasAadhaar).toBe(true);
    expect(wire.hasUpiId).toBe(false);
    const listMd = mapStaffListToRag({ staff: [wire], total: 1 });
    expect(listMd).not.toContain('vikram@example.com');
    expect(listMd).not.toContain('9876543210');
    expect(listMd).toContain('v***@example.com');
    expect(mapStaffDetailToRag(wire)).toContain('******3210');

    const badDateWire = toStaffWire({ ...SEED_STAFF_ROW, joined_date: new Date('invalid') as unknown as string, created_at: new Date('invalid') as unknown as string });
    expect(badDateWire.joinDate).toBe('');
  });
});
