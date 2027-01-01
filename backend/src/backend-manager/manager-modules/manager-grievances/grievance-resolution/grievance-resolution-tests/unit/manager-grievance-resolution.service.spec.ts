// RESPONSIBILITY: Behavioral unit tests for grievance-resolution query & orchestrator flows (Rules 39, 41, 101, 106).
// FLOW: Jest -> createGrievanceResolutionHarness() -> verifies tenant scope, validation, state transitions, and cache invalidation.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  GrievanceAlreadyClosedException,
  GrievanceEmptyUpdateException,
  GrievanceInvalidDateRangeException,
  GrievanceInvalidIdException,
  GrievanceInvalidStatusTransitionException,
  GrievanceMemberNotFoundException,
  GrievanceNotFoundException,
  GrievanceQueryFailedException,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-exceptions/manager-grievance-resolution.exceptions';
import {
  GrievanceCategory,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';
import { ManagerGrievanceResolutionReadRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-read.repository';
import { createGrievanceResolutionHarness } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-tests/harness/grievance-resolution.harness';
import {
  buildSeededGrievances,
  HARNESS_BRANCH_ID,
  HARNESS_GRIEVANCE_ID,
  HARNESS_GYM_ID,
  HARNESS_MEMBER_ID,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-tests/harness/grievance-resolution.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

const ACTOR: AuthenticatedActor = {
  userId: '77777777-7777-4777-8777-777777777777',
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '55555555-5555-4555-8555-555555555555';

describe('ManagerGrievanceResolution', () => {
  it('lists paginated grievances returning GrievanceTicket[] scoped to JWT gymId and branchId', async () => {
    const h = await createGrievanceResolutionHarness();
    const seeded = buildSeededGrievances();
    h.readRepo.findPaginated.mockResolvedValue({ entities: seeded, total: 1 });

    const res = await h.queryService.findAllGrievances({ page: 1, limit: 50, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID, page: 1, limit: 50 }),
    );
    expect(res.data).toHaveLength(1);
    expect(res.data[0]?.memberName).toBe('Rahul Sharma');
    expect(res.data[0]?.issue).toBe('Washroom smells bad and no handwash');
    expect(res.meta).toEqual({
      total: 1,
      page: 1,
      limit: 50,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  it('rejects inverted date range, invalid UUID, and surfaces real DB failures instead of returning empty arrays', async () => {
    const h = await createGrievanceResolutionHarness();
    await expect(
      h.queryService.findAllGrievances({ page: 1, limit: 10, format: 'json', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toThrow(GrievanceInvalidDateRangeException);
    await expect(h.queryService.findGrievanceByIdOrThrow('invalid-id')).rejects.toThrow(GrievanceInvalidIdException);

    h.readRepo.findPaginated.mockRejectedValue(new Error('PG connection reset'));
    await expect(h.queryService.findAllGrievances({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      GrievanceQueryFailedException,
    );
  });

  it('throws GrievanceNotFoundException when ticket is absent in caller branch', async () => {
    const h = await createGrievanceResolutionHarness();
    h.readRepo.findById.mockResolvedValue(null);
    await expect(h.queryService.findGrievanceByIdOrThrow(HARNESS_GRIEVANCE_ID)).rejects.toThrow(
      GrievanceNotFoundException,
    );
  });

  it('creates grievance atomically and rejects unknown cross-branch memberId', async () => {
    const h = await createGrievanceResolutionHarness();
    const [seeded] = buildSeededGrievances();
    h.readRepo.doesMemberExistInBranch.mockResolvedValueOnce(false);

    await expect(
      h.orchestrator.createGrievance(
        ACTOR,
        {
          memberId: HARNESS_MEMBER_ID,
          memberName: 'Rahul Sharma',
          category: GrievanceCategory.HYGIENE,
          issue: 'Washroom smells bad and no handwash',
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(GrievanceMemberNotFoundException);

    h.readRepo.doesMemberExistInBranch.mockResolvedValueOnce(true);
    h.writeRepo.insertGrievance.mockResolvedValue(HARNESS_GRIEVANCE_ID);
    h.readRepo.findById.mockResolvedValue(seeded!);

    const res = await h.orchestrator.createGrievance(
      ACTOR,
      {
        memberId: HARNESS_MEMBER_ID,
        memberName: 'Rahul Sharma',
        category: GrievanceCategory.HYGIENE,
        issue: 'Washroom smells bad and no handwash',
      },
      IDEM_KEY,
    );

    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.id).toBe(HARNESS_GRIEVANCE_ID);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('resolves an OPEN ticket once, bumps cache afterCommit, and rejects already CLOSED tickets with 409', async () => {
    const h = await createGrievanceResolutionHarness();
    const [seeded] = buildSeededGrievances();
    const closed = { ...seeded!, status: GrievanceStatus.CLOSED, resolutionNote: 'Cleaned.', resolvedAt: new Date() };

    h.writeRepo.lockActiveById.mockResolvedValueOnce(seeded!);
    h.writeRepo.resolveById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(closed);

    const res = await h.orchestrator.resolveGrievance(
      ACTOR,
      HARNESS_GRIEVANCE_ID,
      { resolutionNote: 'Cleaned and refilled handwash.' },
      IDEM_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.status).toBe(GrievanceStatus.CLOSED);
    expect(res.body.data.resolutionNote).toBe('Cleaned.');
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();

    h.writeRepo.lockActiveById.mockResolvedValueOnce(closed);
    await expect(
      h.orchestrator.resolveGrievance(
        ACTOR,
        HARNESS_GRIEVANCE_ID,
        { resolutionNote: 'Duplicate resolve attempt.' },
        IDEM_KEY,
      ),
    ).rejects.toThrow(GrievanceAlreadyClosedException);
  });

  it('blocks setting terminal CLOSED/RESOLVED directly via PATCH without resolution note', async () => {
    const h = await createGrievanceResolutionHarness();
    await expect(
      h.orchestrator.updateGrievance(ACTOR, HARNESS_GRIEVANCE_ID, { status: GrievanceStatus.CLOSED }, IDEM_KEY),
    ).rejects.toThrow(GrievanceInvalidStatusTransitionException);
    await expect(
      h.orchestrator.updateGrievance(ACTOR, HARNESS_GRIEVANCE_ID, {}, IDEM_KEY),
    ).rejects.toThrow(GrievanceEmptyUpdateException);

    const [seeded] = buildSeededGrievances();
    h.writeRepo.lockActiveById.mockResolvedValueOnce(seeded!);
    h.readRepo.findById.mockResolvedValueOnce(seeded!);
    const res = await h.orchestrator.updateGrievance(ACTOR, HARNESS_GRIEVANCE_ID, { status: seeded!.status }, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(h.writeRepo.recordEventAndAudit).not.toHaveBeenCalled();
  });

  it('rejects impossible civil calendar dates in list and stats queries', async () => {
    const h = await createGrievanceResolutionHarness();
    await expect(
      h.queryService.findAllGrievances({ page: 1, limit: 10, format: 'json', startDate: '2026-02-31' }),
    ).rejects.toThrow(GrievanceInvalidDateRangeException);
    await expect(
      h.queryService.fetchStats({ format: 'json', endDate: '2026-02-31' }),
    ).rejects.toThrow(GrievanceInvalidDateRangeException);
  });

  it('escapes ILIKE wildcards with ESCAPE clause and resets statement_timeout in read repo', async () => {
    const executedSql: Array<{ sql: string; params?: unknown[] }> = [];
    const runner = {
      connect: jest.fn().mockResolvedValue(undefined),
      query: jest.fn(async (sql: string, params?: unknown[]) => {
        executedSql.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      }),
      release: jest.fn().mockResolvedValue(undefined),
    };
    const dbManager = {
      getCurrentTenantDataSource: jest.fn().mockResolvedValue({
        createQueryRunner: () => runner,
      }),
    } as unknown as TenantDataSourceManagerService;

    const repo = new ManagerGrievanceResolutionReadRepository(dbManager);
    const res = await repo.findPaginated({
      gymId: HARNESS_GYM_ID,
      branchId: HARNESS_BRANCH_ID,
      search: '100%_test\\x',
      sortKey: 'loggedAt',
      sortDir: 'desc',
      page: 1,
      limit: 10,
      timezone: 'Asia/Kolkata',
    });

    expect(res).toEqual({ entities: [], total: 0 });
    const countCall = executedSql.find((entry) => entry.sql.includes('COUNT(*)'));
    expect(countCall?.sql).toContain(`ESCAPE '\\'`);
    expect(countCall?.params).toContain('%100\\%\\_test\\\\x%');
    expect(executedSql[0]?.sql).toContain('SET statement_timeout');
    expect(executedSql[executedSql.length - 1]?.sql).toContain('RESET statement_timeout');
    expect(runner.release).toHaveBeenCalledTimes(1);
  });
});
