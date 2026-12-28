// RESPONSIBILITY: Unit specs for StaffDirectory query & orchestrator services (Gates 1, 3, 4, 6, 8).
// FLOW: Jest -> verifies encrypted KYC writes, redacted idempotency payload, attendance read, 404/409 handling, and replay header.

import {
  StaffDirDuplicateEmailException,
  StaffDirInvalidMonthException,
  StaffDirNotFoundException,
  StaffDirUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-exceptions/manager-staff-directory.exceptions';
import { createStaffDirectoryTestHarness } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-tests/harness/staff-directory.harness';
import {
  SEED_ATTENDANCE_ROWS,
  SEED_BRANCH_ID,
  SEED_GYM_ID,
  SEED_IDEMPOTENCY_KEY,
  SEED_MANAGER_ACTOR,
  SEED_REQUEST_ID,
  SEED_STAFF_ID,
  SEED_STAFF_ROW,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-tests/harness/staff-directory.seed';

import type { ManagerStaffDirectoryCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-command.controller';
import type { ManagerStaffDirectoryQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-query.controller';
import type { ManagerStaffDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-read.repository';
import type { ManagerStaffDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-write.repository';
import type { ManagerStaffDirectoryOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-orchestrator.service';
import type { Response } from 'express';

interface BuiltStaffHarness {
  queryController: ManagerStaffDirectoryQueryController;
  commandController: ManagerStaffDirectoryCommandController;
  orchestrator: ManagerStaffDirectoryOrchestratorService;
  readRepo: jest.Mocked<ManagerStaffDirectoryReadRepository>;
  writeRepo: jest.Mocked<ManagerStaffDirectoryWriteRepository>;
  encryption: { encrypt: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
}

function buildHarness(replayed = false): BuiltStaffHarness {
  const readRepo = {
    findStaffList: jest.fn().mockResolvedValue({ rows: [SEED_STAFF_ROW], total: 1 }),
    findStaffById: jest.fn().mockResolvedValue(SEED_STAFF_ROW),
    findStaffAttendanceByMonth: jest.fn().mockResolvedValue({ exists: true, rows: SEED_ATTENDANCE_ROWS }),
  } as unknown as jest.Mocked<ManagerStaffDirectoryReadRepository>;
  const writeRepo = {
    lockActiveById: jest.fn().mockResolvedValue({ id: SEED_STAFF_ID, status: 'ACTIVE', full_name: 'Vikram Trainer' }),
    insertStaffWithBranchLink: jest.fn().mockResolvedValue(SEED_STAFF_ID),
    updateStaffFields: jest.fn().mockResolvedValue(true),
    softDeleteById: jest.fn().mockResolvedValue(true),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<ManagerStaffDirectoryWriteRepository>;
  const tenantContext = {
    getGymId: jest.fn().mockReturnValue(SEED_GYM_ID),
    getBranchId: jest.fn().mockReturnValue(SEED_BRANCH_ID),
    getRequestId: jest.fn().mockReturnValue(SEED_REQUEST_ID),
  };
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) };
  const unitOfWork = {
    execute: jest.fn().mockImplementation(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) => work({ manager: {} })),
  };
  const encryption = { encrypt: jest.fn((v: string) => `enc:${v}`) };
  const idempotency = {
    executeOnce: jest.fn().mockImplementation(async (_args: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await work()), replayed })),
  };
  const h = createStaffDirectoryTestHarness({ tenantContext, tenantDbManager, unitOfWork, idempotency, encryption, readRepo, writeRepo });
  return { queryController: h.queryController, commandController: h.commandController, orchestrator: h.orchestrator, readRepo, writeRepo, encryption, idempotency };
}

function mockRes(): Response {
  return { status: jest.fn().mockReturnThis(), setHeader: jest.fn().mockReturnThis() } as unknown as Response;
}

describe('ManagerStaffDirectory services & controllers', () => {
  it('lists staff with canonical PaginationMeta and fetches monthly attendance', async () => {
    const { queryController } = buildHarness();
    const list = await queryController.listStaff(SEED_MANAGER_ACTOR, {});
    expect(list.data.staff[0]?.branch).toBe('Main Branch');
    expect(list.meta.total).toBe(1);
    const att = await queryController.getStaffAttendance(SEED_MANAGER_ACTOR, SEED_STAFF_ID, { month: '2026-12' });
    expect(att.history[0]?.status).toBe('PRESENT');
  });

  it('rejects unauthenticated access, invalid attendance month, and missing staff', async () => {
    const { queryController, readRepo } = buildHarness();
    await expect(queryController.listStaff(undefined, {})).rejects.toThrow(StaffDirUnauthenticatedException);
    await expect(queryController.getStaffAttendance(SEED_MANAGER_ACTOR, SEED_STAFF_ID, { month: '2026-13' })).rejects.toThrow(StaffDirInvalidMonthException);
    readRepo.findStaffById.mockResolvedValueOnce(null);
    await expect(queryController.getStaffById(SEED_MANAGER_ACTOR, SEED_STAFF_ID, {})).rejects.toThrow(StaffDirNotFoundException);
  });

  it('encrypts KYC fields via AES-256-GCM and redacts plaintext KYC from idempotency payload', async () => {
    const { commandController, encryption, idempotency, writeRepo } = buildHarness();
    const res = mockRes();
    await commandController.createStaff(
      SEED_MANAGER_ACTOR,
      { name: 'Vikram Trainer', email: 'vikram@example.com', phone: '9876543210', role: 'TRAINER', aadhaar: '123456789012', panNumber: 'ABCDE1234F' },
      SEED_IDEMPOTENCY_KEY,
      undefined,
      res,
    );
    expect(encryption.encrypt).toHaveBeenCalledWith('123456789012');
    expect(encryption.encrypt).toHaveBeenCalledWith('ABCDE1234F');
    const idempArg = idempotency.executeOnce.mock.calls[0]?.[0] as { payload: Record<string, unknown> };
    expect(idempArg.payload.aadhaar).toBe('[REDACTED]');
    expect(idempArg.payload.panNumber).toBe('[REDACTED]');
    expect(writeRepo.insertStaffWithBranchLink).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ aadhaarEnc: 'enc:123456789012', panEnc: 'enc:ABCDE1234F' }));
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('maps PG 23505 email collision to 409 and sets IDEMPOTENCY_HIT header on delete replay', async () => {
    const { commandController, orchestrator, writeRepo } = buildHarness(true);
    writeRepo.insertStaffWithBranchLink.mockRejectedValueOnce({ code: '23505' });
    await expect(
      orchestrator.createStaff(SEED_MANAGER_ACTOR, { name: 'Dup', email: 'dup@example.com', phone: '9876543210', role: 'TRAINER' }, SEED_IDEMPOTENCY_KEY),
    ).rejects.toThrow(StaffDirDuplicateEmailException);

    const res = mockRes();
    await commandController.deleteStaff(SEED_MANAGER_ACTOR, SEED_STAFF_ID, SEED_IDEMPOTENCY_KEY, undefined, res);
    expect(res.setHeader).toHaveBeenCalledWith('x-cache', 'IDEMPOTENCY_HIT');
  });
});
