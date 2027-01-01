// RESPONSIBILITY: Unit tests for AdminSalesMembershipGrowthReportQueryService (cache, RAG, range, branch checks).
// FLOW: Jest -> buildMemGrowthHarness() -> mocked repository & Redis cache.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  MemGrowthBranchNotFoundException,
  MemGrowthInvalidRangeException,
  MemGrowthQueryFailedException,
  MemGrowthUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-exceptions/admin-sales-membership-growth-report.exceptions';
import { buildMemGrowthHarness } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-tests/harness/sales-membership-growth-report.harness';

import type { MemGrowthHarness } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-tests/harness/sales-membership-growth-report.harness';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999999',
  role: UserRole.ADMIN,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

describe('AdminSalesMembershipGrowthReportQueryService', () => {
  let harness: MemGrowthHarness;

  beforeEach(async () => {
    harness = await buildMemGrowthHarness();
  });

  afterEach(async () => {
    await harness.moduleRef.close();
  });

  it('computes netGrowth = newMembers - exits and caches payload', async () => {
    harness.readRepo.fetchGrowthByBranch.mockResolvedValueOnce([
      {
        gymId: '11111111-1111-4111-8111-111111111111',
        gymName: 'Andheri East',
        newMembers: 5,
        renewals: 3,
        exits: 2,
        activeMembers: 40,
      },
    ]);

    const res = await harness.service.fetchMembershipReport({
      from: '2026-12-01',
      to: '2026-12-31',
      branchId: 'all',
    });

    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      expect(res.success).toBe(true);
      expect(res.data.membershipGrowth).toEqual([
        {
          gymId: '11111111-1111-4111-8111-111111111111',
          gymName: 'Andheri East',
          newMembers: 5,
          renewals: 3,
          exits: 2,
          netGrowth: 3,
          activeMembers: 40,
        },
      ]);
      expect(res.requestId).toBe('req-mg-1');
    }
    expect(harness.readRepo.existsBranch).not.toHaveBeenCalled();
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('serves cached report on HIT and renders markdown for ?format=rag', async () => {
    harness.redisCache.get.mockResolvedValueOnce({
      status: 'HIT',
      value: {
        success: true,
        message: 'Membership growth report fetched successfully.',
        data: {
          membershipGrowth: [
            {
              gymId: '11111111-1111-4111-8111-111111111111',
              gymName: 'Andheri East',
              newMembers: 4,
              renewals: 2,
              exits: 1,
              netGrowth: 3,
              activeMembers: 22,
            },
          ],
        },
        requestId: 'old-req',
      },
    });
    const setHeader = jest.fn();
    const res = await harness.controller.fetchMembershipReport(
      ACTOR,
      { from: '2026-12-01', to: '2026-12-31', format: 'rag' },
      { setHeader } as unknown as Response,
    );

    expect(harness.readRepo.fetchGrowthByBranch).not.toHaveBeenCalled();
    expect(setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(res).toContain('# Membership Growth Report (1 branches)');
    expect(res).toContain('Andheri East: active=22 new=4 renewals=2 exits=1 net=3');
  });

  it('throws MemGrowthInvalidRangeException when from > to or span > 366 days', async () => {
    await expect(
      harness.service.fetchMembershipReport({ from: '2026-12-31', to: '2026-12-01' }),
    ).rejects.toBeInstanceOf(MemGrowthInvalidRangeException);

    await expect(
      harness.service.fetchMembershipReport({ from: '2025-01-01', to: '2026-12-31' }),
    ).rejects.toBeInstanceOf(MemGrowthInvalidRangeException);
  });

  it('throws MemGrowthBranchNotFoundException when specific branch does not belong to gym', async () => {
    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(
      harness.service.fetchMembershipReport({
        from: '2026-12-01',
        to: '2026-12-31',
        branchId: '11111111-1111-4111-8111-111111111111',
      }),
    ).rejects.toBeInstanceOf(MemGrowthBranchNotFoundException);
  });

  it('wraps unexpected repository errors in MemGrowthQueryFailedException', async () => {
    harness.readRepo.fetchGrowthByBranch.mockRejectedValueOnce(new Error('db boom'));
    await expect(
      harness.service.fetchMembershipReport({ from: '2026-12-01', to: '2026-12-31' }),
    ).rejects.toBeInstanceOf(MemGrowthQueryFailedException);
  });

  it('returns { items } from listBranchReferences and guards unauthenticated controller calls', async () => {
    harness.readRepo.listBranchReferences.mockResolvedValueOnce([
      { id: '11111111-1111-4111-8111-111111111111', name: 'Andheri East', code: 'MG-A' },
    ]);
    const refs = await harness.controller.listBranchReferences(ACTOR, { consumer: 'reports' });
    expect(refs.data.items).toEqual([
      { id: '11111111-1111-4111-8111-111111111111', name: 'Andheri East', code: 'MG-A' },
    ]);

    await expect(
      harness.controller.listBranchReferences(undefined, {}),
    ).rejects.toBeInstanceOf(MemGrowthUnauthenticatedException);
  });
});
