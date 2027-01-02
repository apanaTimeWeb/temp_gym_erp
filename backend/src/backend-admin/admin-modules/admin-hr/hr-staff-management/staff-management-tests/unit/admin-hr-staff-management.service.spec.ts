// RESPONSIBILITY: Behavioral unit tests covering PII encryption/masking/preserve, civil dates, RAG, cache, and conflicts.
// FLOW: Jest -> isolated TestingModule -> asserts security invariants and fail-closed errors.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';

import {
  HrStaffBranchNotFoundException,
  HrStaffDuplicateEmailException,
  HrStaffInvalidIdException,
  HrStaffInvalidJoinDateException,
  HrStaffNotFoundException,
  HrStaffQueryFailedException,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-exceptions/admin-hr-staff-management.exceptions';
import {
  mapStaffDetailToRag,
  mapStaffListToRag,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-mappers/admin-hr-staff-management-rag.mapper';
import { AdminHrStaffManagementReadRepository } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/admin-hr-staff-management-read.repository';
import { AdminHrStaffManagementWriteRepository } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/admin-hr-staff-management-write.repository';
import {
  StaffGender,
  StaffStatus,
  type StaffEntity,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import { AdminHrStaffManagementAuthAccountService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-auth-account.service';
import { AdminHrStaffManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-orchestrator.service';
import { parseCivilIsoDate } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-pii.utils';
import { AdminHrStaffManagementQueryService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-query.service';
import {
  createHrStaffTestModule,
  HR_HARNESS_IDS,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-tests/harness/hr-staff-management.harness';

import type { RawStaffRow } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';

const makeRawRow = (overrides: Partial<RawStaffRow> = {}): RawStaffRow => ({
  id: HR_HARNESS_IDS.STAFF_1, gym_id: HR_HARNESS_IDS.GYM_A, primary_branch_id: HR_HARNESS_IDS.BRANCH_A,
  branch_name: 'Main Branch', employee_code: 'EMP-001', full_name: 'Aarav Sharma', email: 'aarav@example.com',
  phone: '9876543210', role_code: 'Manager', gender: 'MALE', address: null, salary_minor: 5000000, currency: 'INR',
  salary_type: 'MONTHLY', payment_cycle: null, aadhaar_encrypted: 'enc:v1:123456789012',
  bank_account_encrypted: 'enc:v1:998877665544', upi_id_encrypted: 'enc:v1:aarav@okhdfc', pan_encrypted: 'enc:v1:ABCDE1234F',
  bank_name: null, ifsc_code: null, emergency_contact_name: null, emergency_contact_phone: null, department: null,
  contract_type: null, certifications: ['ACE'], status: StaffStatus.ACTIVE, joined_date: '2026-01-15', termination_date: null,
  created_at: new Date(), assigned_branches: [HR_HARNESS_IDS.BRANCH_A], advance_salary_minor: 200000, current_due_minor: 50000,
  ...overrides,
});

describe('HrStaffManagement services security & lifecycle behavior', () => {
  it('masks encrypted PII on list/detail/RAG and never swallows DB errors', async () => {
    const { moduleRef, stubs } = await createHrStaffTestModule();
    const queryService = moduleRef.get(AdminHrStaffManagementQueryService);
    const readRepo = moduleRef.get(AdminHrStaffManagementReadRepository);

    jest.spyOn(readRepo, 'findPaginated').mockResolvedValue({ rows: [makeRawRow()], total: 1 });
    const list = await queryService.fetchStaff({ page: 1, limit: 10 });
    const item = list.data.staff[0]!;
    expect(item.aadhaar).toBe('••••9012');
    expect(item.bankAccountNumber).toBe('••••5544');
    expect(item.upiId).toBe('••••@okhdfc');
    expect(item.panNumber).toBe('••••234F');
    expect(item.advanceSalary).toBe(200000);
    expect(item.currentDue).toBe(50000);
    expect(stubs.redisCache.set).toHaveBeenCalledTimes(1);

    const ragDetail = mapStaffDetailToRag(item);
    expect(ragDetail).not.toContain('123456789012');
    expect(ragDetail).not.toContain('ABCDE1234F');
    expect(mapStaffListToRag(list.data)).toContain('Aarav Sharma');

    await expect(queryService.fetchStaffById('bad-id')).rejects.toThrow(HrStaffInvalidIdException);
    jest.spyOn(readRepo, 'findById').mockResolvedValueOnce(null);
    await expect(queryService.fetchStaffById(HR_HARNESS_IDS.STAFF_1)).rejects.toThrow(HrStaffNotFoundException);

    jest.spyOn(readRepo, 'findPaginated').mockRejectedValueOnce(new Error('DB down'));
    await expect(queryService.fetchStaff({})).rejects.toThrow(HrStaffQueryFailedException);
    await moduleRef.close();
  });

  it('rejects Feb-30 civil dates, preserves masked PII on PATCH, strips passwords from audit/idem, and invalidates afterCommit', async () => {
    expect(() => parseCivilIsoDate('2026-02-30')).toThrow(HrStaffInvalidJoinDateException);
    expect(parseCivilIsoDate('2026-01-15T10:00:00Z')).toBe('2026-01-15');

    const { moduleRef, stubs } = await createHrStaffTestModule();
    const orchestrator = moduleRef.get(AdminHrStaffManagementOrchestratorService);
    const readRepo = moduleRef.get(AdminHrStaffManagementReadRepository);
    const writeRepo = moduleRef.get(AdminHrStaffManagementWriteRepository);

    const hooks: Array<() => Promise<void> | void> = [];
    stubs.tenantDbManager.getCurrentTenantDataSource.mockResolvedValue({});
    stubs.idempotency.executeOnce.mockImplementation(async (_in, action: () => Promise<unknown>) => ({
      replayed: false, ...(await (action() as Promise<{ statusCode: number; body: Record<string, unknown> }>)),
    }));
    stubs.unitOfWork.execute.mockImplementation(async (_ds, work: (s: unknown) => Promise<unknown>) =>
      work({ manager: {}, onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn) }),
    );

    jest.spyOn(readRepo, 'findActiveBranches').mockResolvedValue([{ id: HR_HARNESS_IDS.BRANCH_A, name: 'Main Branch', currency: 'INR' }]);
    jest.spyOn(writeRepo, 'insertStaff').mockResolvedValue(HR_HARNESS_IDS.STAFF_1);
    jest.spyOn(writeRepo, 'syncBranchAssignments').mockResolvedValue();
    const auditSpy = jest.spyOn(writeRepo, 'recordEventAndAudit').mockResolvedValue();
    jest.spyOn(readRepo, 'findById').mockResolvedValue(makeRawRow());

    const created = await orchestrator.createStaff({
      name: 'Aarav Sharma', email: 'AARAV@example.com', phone: '9876543210', role: 'Manager',
      salary: 5000000, gender: StaffGender.MALE, primaryBranchId: HR_HARNESS_IDS.BRANCH_A,
      aadhaar: '123456789012', temporaryPassword: 'TempPassword123!',
    }, HR_HARNESS_IDS.IDEM_KEY);

    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(JSON.stringify(auditSpy.mock.calls[0]?.[1].newValue)).not.toContain('TempPassword123!');
    expect(JSON.stringify(auditSpy.mock.calls[0]?.[1].newValue)).not.toContain('123456789012');
    const idemPayload = JSON.stringify((stubs.idempotency.executeOnce.mock.calls[0]?.[0] as { payload: unknown }).payload);
    expect(idemPayload).not.toContain('TempPassword123!');
    expect(stubs.redisCache.delMany).not.toHaveBeenCalled();
    await hooks[0]?.();
    expect(stubs.redisCache.delMany).toHaveBeenCalledTimes(1);

    // Mask preservation on PATCH must keep existing ciphertext untouched.
    jest.spyOn(writeRepo, 'lockActiveById').mockResolvedValue({
      id: HR_HARNESS_IDS.STAFF_1, gymId: HR_HARNESS_IDS.GYM_A, primaryBranchId: HR_HARNESS_IDS.BRANCH_A,
      status: StaffStatus.ON_LEAVE, salaryMinor: 5000000,
      aadhaarEncrypted: 'enc:v1:123456789012', bankAccountEncrypted: null, upiIdEncrypted: null, panEncrypted: null,
    } as StaffEntity);
    const updateSpy = jest.spyOn(writeRepo, 'updateStaff').mockResolvedValue();
    await orchestrator.updateStaff(HR_HARNESS_IDS.STAFF_1, { aadhaar: '••••9012' }, HR_HARNESS_IDS.IDEM_KEY);
    expect(updateSpy).toHaveBeenCalledWith({}, HR_HARNESS_IDS.GYM_A, HR_HARNESS_IDS.STAFF_1, expect.objectContaining({
      aadhaarEncrypted: 'enc:v1:123456789012', status: StaffStatus.ON_LEAVE,
    }));

    // Duplicate email maps to 409 Conflict; foreign branch maps to 404.
    jest.spyOn(writeRepo, 'insertStaff').mockRejectedValueOnce(Object.assign(new Error('dup'), { code: '23505', constraint: 'UQ_staff_email_active' }));
    await expect(orchestrator.createStaff({
      name: 'Dup User', email: 'dup@example.com', phone: '9876543210', role: 'Trainer', salary: 1000, gender: StaffGender.MALE, primaryBranchId: HR_HARNESS_IDS.BRANCH_A,
    }, HR_HARNESS_IDS.IDEM_KEY)).rejects.toThrow(HrStaffDuplicateEmailException);

    jest.spyOn(readRepo, 'findActiveBranches').mockResolvedValueOnce([]);
    await expect(orchestrator.createStaff({
      name: 'Foreign Br', email: 'fb@example.com', phone: '9876543210', role: 'Trainer', salary: 1000, gender: StaffGender.MALE, primaryBranchId: HR_HARNESS_IDS.BRANCH_B,
    }, HR_HARNESS_IDS.IDEM_KEY)).rejects.toThrow(HrStaffBranchNotFoundException);
    await moduleRef.close();
  });

  it('blocks admin staff creation with 409 HR_STAFF.QUOTA.EXCEEDED at max_staff limit while allowing edits/deactivation (CMP-015 / BUG-0283)', async () => {
    const { moduleRef, stubs } = await createHrStaffTestModule();
    const readRepo = moduleRef.get(AdminHrStaffManagementReadRepository);
    const writeRepo = moduleRef.get(AdminHrStaffManagementWriteRepository);
    const masterQuery = jest.fn(async (sql: string) => {
      if (sql.includes('platform_saas_subscriptions')) return [{ max_staff: 2 }];
      return [];
    });
    const tenantQuery = jest.fn(async () => [{ c: 2 }]);

    stubs.tenantDbManager.getCurrentTenantDataSource.mockResolvedValue({ query: tenantQuery });
    stubs.idempotency.executeOnce.mockImplementation(async (_in, action: () => Promise<unknown>) => ({
      replayed: false, ...(await (action() as Promise<{ statusCode: number; body: Record<string, unknown> }>)),
    }));
    stubs.unitOfWork.execute.mockImplementation(async (_ds, work: (s: unknown) => Promise<unknown>) =>
      work({ manager: {}, onAfterCommit: jest.fn() }),
    );
    const orch = new AdminHrStaffManagementOrchestratorService(
      stubs.tenantContext as never,
      stubs.tenantDbManager as never,
      stubs.unitOfWork as never,
      stubs.idempotency as never,
      stubs.encryption as never,
      stubs.redisCache as never,
      readRepo,
      writeRepo,
      { getDataSource: async () => ({ query: masterQuery }) } as never,
    );

    const insertSpy = jest.spyOn(writeRepo, 'insertStaff');
    await expect(
      orch.createStaff({
        name: 'Over Quota', email: 'over@example.com', phone: '9876543210', role: 'Trainer',
        salary: 1000, gender: StaffGender.MALE, primaryBranchId: HR_HARNESS_IDS.BRANCH_A,
      }, HR_HARNESS_IDS.IDEM_KEY),
    ).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
      response: expect.objectContaining({ errorCode: 'HR_STAFF.QUOTA.EXCEEDED' }),
    });
    expect(insertSpy).not.toHaveBeenCalled();

    // Existing staff updates remain allowed at quota (quota counts non-deleted rows; DELETE frees a seat).
    jest.spyOn(writeRepo, 'lockActiveById').mockResolvedValue({
      id: HR_HARNESS_IDS.STAFF_1, gymId: HR_HARNESS_IDS.GYM_A, primaryBranchId: HR_HARNESS_IDS.BRANCH_A,
      status: StaffStatus.ACTIVE, salaryMinor: 5000000,
      aadhaarEncrypted: null, bankAccountEncrypted: null, upiIdEncrypted: null, panEncrypted: null,
    } as StaffEntity);
    jest.spyOn(writeRepo, 'updateStaff').mockResolvedValue();
    jest.spyOn(writeRepo, 'recordEventAndAudit').mockResolvedValue();
    jest.spyOn(readRepo, 'findById').mockResolvedValue(makeRawRow({ status: StaffStatus.INACTIVE }));
    const edited = await orch.updateStaff(HR_HARNESS_IDS.STAFF_1, { isActive: false }, HR_HARNESS_IDS.IDEM_KEY);
    expect(edited.statusCode).toBe(HttpStatus.OK);
    await moduleRef.close();
  });

  it('blocks bulkDeactivate when payload includes the caller own linked staff profile (BUG-0389)', async () => {
    const { moduleRef, stubs } = await createHrStaffTestModule();
    const orchestrator = moduleRef.get(AdminHrStaffManagementOrchestratorService);
    const writeRepo = moduleRef.get(AdminHrStaffManagementWriteRepository);
    stubs.tenantDbManager.getCurrentTenantDataSource.mockResolvedValue({});
    stubs.idempotency.executeOnce.mockImplementation(async (_in, action: () => Promise<unknown>) => ({
      replayed: false, ...(await (action() as Promise<{ statusCode: number; body: Record<string, unknown> }>)),
    }));
    stubs.unitOfWork.execute.mockImplementation(async (_ds, work: (s: unknown) => Promise<unknown>) =>
      work({ manager: {}, onAfterCommit: jest.fn() }),
    );
    jest.spyOn(writeRepo, 'containsLinkedUser').mockResolvedValueOnce(true);
    const bulkSpy = jest.spyOn(writeRepo, 'bulkDeactivate');

    await expect(
      orchestrator.bulkDeactivateStaff([HR_HARNESS_IDS.STAFF_1], HR_HARNESS_IDS.IDEM_KEY),
    ).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
      response: expect.objectContaining({ errorCode: 'HR_STAFF.BULK_DEACTIVATE.SELF_DEACTIVATE_FORBIDDEN' }),
    });
    expect(bulkSpy).not.toHaveBeenCalled();
    await moduleRef.close();
  });

  it('awaits authAccountService.deactivateMemberships after commit on bulkDeactivate and deactivates auth_push_devices', async () => {
    const { moduleRef, stubs } = await createHrStaffTestModule();
    const readRepo = moduleRef.get(AdminHrStaffManagementReadRepository);
    const writeRepo = moduleRef.get(AdminHrStaffManagementWriteRepository);
    const callOrder: string[] = [];
    const deactivateMemberships = jest.fn(async () => {
      callOrder.push('deactivateMemberships');
    });
    const hooks: Array<() => Promise<void> | void> = [];
    stubs.tenantDbManager.getCurrentTenantDataSource.mockResolvedValue({});
    stubs.idempotency.executeOnce.mockImplementation(async (_in, action: () => Promise<unknown>) => ({
      replayed: false, ...(await (action() as Promise<{ statusCode: number; body: Record<string, unknown> }>)),
    }));
    stubs.unitOfWork.execute.mockImplementation(async (_ds, work: (s: unknown) => Promise<unknown>) => {
      const out = await work({
        manager: { query: jest.fn().mockResolvedValue([{ user_id: '77777777-7777-4777-8777-777777777777' }]) },
        onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn),
      });
      callOrder.push('txCommitted');
      return out;
    });
    jest.spyOn(writeRepo, 'containsLinkedUser').mockResolvedValueOnce(false);
    jest.spyOn(writeRepo, 'bulkDeactivate').mockResolvedValueOnce([HR_HARNESS_IDS.STAFF_1]);
    jest.spyOn(writeRepo, 'recordEventAndAudit').mockResolvedValueOnce();

    const orch = new AdminHrStaffManagementOrchestratorService(
      stubs.tenantContext as never,
      stubs.tenantDbManager as never,
      stubs.unitOfWork as never,
      stubs.idempotency as never,
      stubs.encryption as never,
      stubs.redisCache as never,
      readRepo,
      writeRepo,
      undefined,
      { deactivateMemberships } as never,
    );

    const res = await orch.bulkDeactivateStaff([HR_HARNESS_IDS.STAFF_1], HR_HARNESS_IDS.IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(deactivateMemberships).toHaveBeenCalledWith(HR_HARNESS_IDS.GYM_A, ['77777777-7777-4777-8777-777777777777'], false);
    expect(callOrder).toEqual(['txCommitted', 'deactivateMemberships']);

    const executedSql: string[] = [];
    const authSvc = new AdminHrStaffManagementAuthAccountService({
      getDataSource: async () => ({
        transaction: async (fn: (m: { query: (sql: string) => Promise<unknown[]> }) => Promise<void>) =>
          fn({ query: async (sql: string) => { executedSql.push(sql); return []; } }),
      }),
    } as never);
    await authSvc.deactivateMemberships(HR_HARNESS_IDS.GYM_A, ['77777777-7777-4777-8777-777777777777'], false);
    expect(executedSql.some((s) => s.includes('UPDATE "auth_push_devices"') && s.includes('"is_active" = false'))).toBe(true);
    await moduleRef.close();
  });
});
