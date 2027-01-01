// RESPONSIBILITY: Behavioral unit tests for maintenance-requests query & orchestrator flows (Rules 39, 41, 101, 106, 109).
// FLOW: Jest -> createMaintenanceRequestsHarness() -> verifies tenant scope, minor-unit cost rules, state guards, and cache bump.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  MaintenanceAlreadyResolvedException,
  MaintenanceCostMismatchException,
  MaintenanceInvalidDateRangeException,
  MaintenanceInvalidIdException,
  MaintenanceInvalidStatusTransitionException,
  MaintenanceNotFoundException,
  MaintenanceQueryFailedException,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-exceptions/manager-maintenance-requests.exceptions';
import {
  MaintenancePriority,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';
import { ManagerMaintenanceRequestsReadRepository } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/manager-maintenance-requests-read.repository';
import { createMaintenanceRequestsHarness } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-tests/harness/maintenance-requests.harness';
import {
  buildSeededMaintenanceRequests,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_TICKET_ID,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-tests/harness/maintenance-requests.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

const ACTOR: AuthenticatedActor = {
  userId: '77777777-7777-4777-8777-777777777777',
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '55555555-5555-4555-8555-555555555555';

describe('ManagerMaintenanceRequests', () => {
  it('lists paginated maintenance requests returning MaintenanceTicket[] with exact minor-unit cost', async () => {
    const h = await createMaintenanceRequestsHarness();
    const seeded = buildSeededMaintenanceRequests();
    h.readRepo.findPaginated.mockResolvedValue({ entities: seeded, total: 1 });

    const res = await h.queryService.findAllMaintenanceRequests({ page: 1, limit: 50, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID, page: 1, limit: 50 }),
    );
    expect(res.data).toHaveLength(1);
    expect(res.data[0]?.estimatedCost).toBe(150000);
    expect(res.data[0]?.estimatedCostMinor).toBe(150000);
    expect(res.data[0]?.currency).toBe('INR');
    expect(res.meta).toEqual({ total: 1, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  });

  it('rejects inverted date range, invalid UUID, and surfaces real DB errors instead of empty arrays', async () => {
    const h = await createMaintenanceRequestsHarness();
    await expect(
      h.queryService.findAllMaintenanceRequests({ page: 1, limit: 10, format: 'json', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toThrow(MaintenanceInvalidDateRangeException);
    await expect(h.queryService.findMaintenanceByIdOrThrow('not-a-uuid')).rejects.toThrow(MaintenanceInvalidIdException);

    h.readRepo.findPaginated.mockRejectedValue(new Error('PG connection reset'));
    await expect(h.queryService.findAllMaintenanceRequests({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      MaintenanceQueryFailedException,
    );
  });

  it('throws MaintenanceNotFoundException when ticket is absent in caller branch', async () => {
    const h = await createMaintenanceRequestsHarness();
    h.readRepo.findById.mockResolvedValue(null);
    await expect(h.queryService.findMaintenanceByIdOrThrow(HARNESS_TICKET_ID)).rejects.toThrow(
      MaintenanceNotFoundException,
    );
  });

  it('creates ticket preserving zero minor-unit cost and rejects mismatched cost aliases', async () => {
    const h = await createMaintenanceRequestsHarness();
    await expect(
      h.orchestrator.createMaintenanceRequest(
        ACTOR,
        {
          title: 'Treadmill belt',
          equipment: 'Treadmill 3',
          priority: MaintenancePriority.HIGH,
          estimatedCostMinor: 150000,
          estimatedCost: 1500,
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(MaintenanceCostMismatchException);

    const [seeded] = buildSeededMaintenanceRequests();
    const zeroCost = { ...seeded!, estimatedCostMinor: '0' };
    h.writeRepo.insertMaintenanceRequest.mockResolvedValue(HARNESS_TICKET_ID);
    h.readRepo.findById.mockResolvedValue(zeroCost);

    const res = await h.orchestrator.createMaintenanceRequest(
      ACTOR,
      {
        title: 'Bolt tightening',
        equipment: 'Squat Rack',
        priority: MaintenancePriority.LOW,
        estimatedCost: 0,
      },
      IDEM_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.estimatedCost).toBe(0);
    expect(res.body.data.estimatedCostMinor).toBe(0);
    expect(h.writeRepo.insertMaintenanceRequest).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ estimatedCostMinor: '0', currency: 'INR' }),
    );
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('resolves an active ticket once and rejects duplicate resolve or terminal PATCH with 409', async () => {
    const h = await createMaintenanceRequestsHarness();
    const [seeded] = buildSeededMaintenanceRequests();
    const resolved = { ...seeded!, status: MaintenanceStatus.RESOLVED, resolvedAt: new Date() };

    h.writeRepo.lockActiveById.mockResolvedValueOnce(seeded!);
    h.writeRepo.resolveById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(resolved);

    const res = await h.orchestrator.resolveMaintenanceRequest(ACTOR, HARNESS_TICKET_ID, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.status).toBe(MaintenanceStatus.RESOLVED);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();

    h.writeRepo.lockActiveById.mockResolvedValueOnce(resolved);
    await expect(
      h.orchestrator.resolveMaintenanceRequest(ACTOR, HARNESS_TICKET_ID, IDEM_KEY),
    ).rejects.toThrow(MaintenanceAlreadyResolvedException);

    await expect(
      h.orchestrator.updateMaintenanceRequest(ACTOR, HARNESS_TICKET_ID, { status: MaintenanceStatus.RESOLVED }, IDEM_KEY),
    ).rejects.toThrow(MaintenanceInvalidStatusTransitionException);
  });

  it('rejects impossible civil dates and escapes ILIKE wildcards with statement_timeout runner in read repo', async () => {
    const h = await createMaintenanceRequestsHarness();
    await expect(
      h.queryService.findAllMaintenanceRequests({ page: 1, limit: 10, format: 'json', startDate: '2026-02-31' }),
    ).rejects.toThrow(MaintenanceInvalidDateRangeException);
    await expect(
      h.queryService.fetchStats({ format: 'json', endDate: '2026-02-31' }),
    ).rejects.toThrow(MaintenanceInvalidDateRangeException);

    const executedSql: Array<{ sql: string; params?: unknown[] }> = [];
    const findOne = jest.fn().mockResolvedValue(null);
    const runner = {
      connect: jest.fn().mockResolvedValue(undefined),
      query: jest.fn(async (sql: string, params?: unknown[]) => {
        executedSql.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      }),
      manager: { getRepository: () => ({ findOne }) },
      release: jest.fn().mockResolvedValue(undefined),
    };
    const dbManager = {
      getCurrentTenantDataSource: jest.fn().mockResolvedValue({ createQueryRunner: () => runner }),
    } as unknown as TenantDataSourceManagerService;

    const repo = new ManagerMaintenanceRequestsReadRepository(dbManager);
    const listRes = await repo.findPaginated({
      gymId: HARNESS_GYM_ID,
      branchId: HARNESS_BRANCH_ID,
      search: '100%_belt\\x',
      sortKey: 'reportedAt',
      sortDir: 'desc',
      page: 1,
      limit: 10,
      timezone: 'Asia/Kolkata',
    });
    expect(listRes).toEqual({ entities: [], total: 0 });
    const countCall = executedSql.find((entry) => entry.sql.includes('COUNT(*)'));
    expect(countCall?.sql).toContain(`ESCAPE '\\'`);
    expect(countCall?.params).toContain('%100\\%\\_belt\\\\x%');
    expect(await repo.findById(HARNESS_GYM_ID, HARNESS_BRANCH_ID, HARNESS_TICKET_ID)).toBeNull();
    expect(runner.release).toHaveBeenCalledTimes(2);
  });
});
