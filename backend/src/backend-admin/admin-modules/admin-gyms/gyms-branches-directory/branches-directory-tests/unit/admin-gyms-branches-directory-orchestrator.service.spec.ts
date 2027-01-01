// RESPONSIBILITY: Unit tests covering branch create/update/status orchestration, SaaS branch_limit quota, last-active guard, and idempotency.
// FLOW: Jest -> AdminGymsBranchesDirectoryOrchestratorService -> mocked UnitOfWork/Idempotency/MasterDB/WriteRepo.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  BRANCH_DIRECTORY_EVENTS,
  BranchStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import {
  AdminGymsBranchesDirectoryDuplicateCodeException,
  AdminGymsBranchesDirectoryEmptyUpdateException,
  AdminGymsBranchesDirectoryInvalidBranchIdException,
  AdminGymsBranchesDirectoryInvalidStatusTransitionException,
  AdminGymsBranchesDirectoryInvalidTimeRangeException,
  AdminGymsBranchesDirectoryInvalidTimezoneException,
  AdminGymsBranchesDirectoryLastActiveException,
  AdminGymsBranchesDirectoryNotFoundException,
  AdminGymsBranchesDirectoryQuotaExceededException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';
import { AdminGymsBranchesDirectoryOrchestratorService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-orchestrator.service';

import type { PersistedBranchRow } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory-write.types';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A_ID = '22222222-2222-4222-8222-222222222222';
const BRANCH_B_ID = '33333333-3333-4333-8333-333333333333';
const IDEM_KEY = '44444444-4444-4444-8444-444444444444';

function makeRow(overrides?: Partial<PersistedBranchRow>): PersistedBranchRow {
  return {
    id: BRANCH_A_ID,
    gym_id: GYM_ID,
    code: 'MUM-HQ',
    name: 'Mumbai HQ',
    gst_number: null,
    phone: '+919876543210',
    email: 'hq@gym.test',
    address: '1 Main Rd',
    city: 'Mumbai',
    state: 'Maharashtra',
    opening_time: '06:00',
    closing_time: '22:00',
    max_capacity: 150,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    is_primary: true,
    is_active: true,
    ...overrides,
  };
}

interface OrchestratorHarness {
  service: AdminGymsBranchesDirectoryOrchestratorService;
  writeRepo: {
    lockTenantBranches: jest.Mock;
    existsDuplicateCode: jest.Mock;
    clearPrimaryFlag: jest.Mock;
    insertBranch: jest.Mock;
    updateBranch: jest.Mock;
    updateBranchStatus: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  masterQuery: jest.Mock;
  idempotency: { executeOnce: jest.Mock };
}

function makeHarness(branchLimit: number | null, existingRows: PersistedBranchRow[]): OrchestratorHarness {
  const masterQuery = jest.fn().mockResolvedValue(branchLimit !== null ? [{ branch_limit: branchLimit }] : []);
  const writeRepo = {
    lockTenantBranches: jest.fn().mockResolvedValue(existingRows),
    existsDuplicateCode: jest.fn().mockResolvedValue(false),
    clearPrimaryFlag: jest.fn().mockResolvedValue(undefined),
    insertBranch: jest.fn().mockImplementation(async (_mgr, input) => makeRow({ id: BRANCH_B_ID, code: input.code, name: input.name, is_primary: input.isPrimary })),
    updateBranch: jest.fn().mockImplementation(async (_mgr, _gym, id, patch) => makeRow({ id, ...(patch.name ? { name: String(patch.name) } : {}), ...(patch.code ? { code: String(patch.code) } : {}) })),
    updateBranchStatus: jest.fn().mockImplementation(async (_mgr, _gym, id, isActive) => makeRow({ id, is_active: isActive })),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  };
  const tenantContext = {
    requireActor: jest.fn(() => ({ userId: 'u-1', role: UserRole.ADMIN, gymId: GYM_ID })),
    getGymId: jest.fn(() => GYM_ID),
    getRequestId: jest.fn(() => 'req-1'),
  };
  const masterDb = { getDataSource: jest.fn().mockResolvedValue({ query: masterQuery }) };
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) };
  const unitOfWork = {
    execute: jest.fn(async (_ds, fn: (session: { manager: unknown }) => Promise<unknown>) => fn({ manager: {} })),
  };
  const idempotency = {
    executeOnce: jest.fn(async (_input, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
      const res = await action();
      return { replayed: false, ...res };
    }),
  };

  const service = new AdminGymsBranchesDirectoryOrchestratorService(
    tenantContext as never,
    masterDb as never,
    tenantDbManager as never,
    unitOfWork as never,
    idempotency as never,
    writeRepo as never,
  );
  return { service, writeRepo, masterQuery, idempotency };
}

describe('AdminGymsBranchesDirectoryOrchestratorService', () => {
  it('creates a branch within plan branch_limit and records audit + outbox event', async () => {
    const h = makeHarness(2, [makeRow()]);
    const res = await h.service.createBranch({ name: 'Pune West', code: 'PUN-01', city: 'Pune', state: 'Maharashtra' }, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.branchCode).toBe('PUN-01');
    expect(res.body.data.status).toBe(BranchStatus.ACTIVE);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ eventName: BRANCH_DIRECTORY_EVENTS.CREATED, gymId: GYM_ID }),
    );
  });

  it('blocks creating a 3rd branch when plan branch_limit is 2', async () => {
    const h = makeHarness(2, [makeRow(), makeRow({ id: BRANCH_B_ID, code: 'MUM-02', is_primary: false })]);
    await expect(h.service.createBranch({ name: 'Third Branch', code: 'MUM-03' }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryQuotaExceededException);
    expect(h.writeRepo.insertBranch).not.toHaveBeenCalled();
  });

  it('rejects duplicate branch code on create', async () => {
    const h = makeHarness(5, [makeRow()]);
    h.writeRepo.existsDuplicateCode.mockResolvedValue(true);
    await expect(h.service.createBranch({ name: 'Dup Branch', code: 'MUM-HQ' }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryDuplicateCodeException);
  });

  it('rejects invalid timezone and identical open/close times', async () => {
    const h = makeHarness(5, []);
    await expect(h.service.createBranch({ name: 'Bad TZ', code: 'BAD-1', timezone: 'Mars/Olympus' }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryInvalidTimezoneException);
    await expect(h.service.createBranch({ name: 'Bad Time', code: 'BAD-2', openingTime: '06:00', closingTime: '06:00' }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryInvalidTimeRangeException);
  });

  it('updates branch metadata and rejects empty patch or invalid UUID', async () => {
    const h = makeHarness(5, [makeRow()]);
    await expect(h.service.updateBranch('not-a-uuid', { name: 'New Name' }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryInvalidBranchIdException);
    await expect(h.service.updateBranch(BRANCH_A_ID, {}, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryEmptyUpdateException);
    const updated = await h.service.updateBranch(BRANCH_A_ID, { name: 'Mumbai Flagship' }, IDEM_KEY);
    expect(updated.statusCode).toBe(HttpStatus.OK);
    expect(updated.body.data.name).toBe('Mumbai Flagship');
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ eventName: BRANCH_DIRECTORY_EVENTS.UPDATED }),
    );
  });

  it('blocks deactivating the last active branch', async () => {
    const h = makeHarness(5, [makeRow()]);
    await expect(h.service.updateBranchStatus(BRANCH_A_ID, { status: BranchStatus.INACTIVE }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryLastActiveException);
  });

  it('deactivates one branch when another active branch exists', async () => {
    const h = makeHarness(5, [makeRow(), makeRow({ id: BRANCH_B_ID, code: 'MUM-02', is_primary: false })]);
    const res = await h.service.updateBranchStatus(BRANCH_B_ID, { status: BranchStatus.INACTIVE, reason: 'Renovation' }, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.status).toBe(BranchStatus.INACTIVE);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ eventName: BRANCH_DIRECTORY_EVENTS.STATUS_CHANGED }),
    );
  });

  it('blocks reactivating an inactive branch when active count already meets plan branch_limit', async () => {
    const h = makeHarness(1, [
      makeRow(),
      makeRow({ id: BRANCH_B_ID, code: 'MUM-02', is_primary: false, is_active: false }),
    ]);
    await expect(h.service.updateBranchStatus(BRANCH_B_ID, { status: BranchStatus.ACTIVE }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryQuotaExceededException);
  });

  it('throws 404 for unknown branch and 409 for duplicate target status', async () => {
    const h = makeHarness(5, [makeRow()]);
    await expect(h.service.updateBranchStatus(BRANCH_B_ID, { status: BranchStatus.INACTIVE }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryNotFoundException);
    await expect(h.service.updateBranchStatus(BRANCH_A_ID, { status: BranchStatus.ACTIVE }, IDEM_KEY))
      .rejects.toBeInstanceOf(AdminGymsBranchesDirectoryInvalidStatusTransitionException);
  });
});
