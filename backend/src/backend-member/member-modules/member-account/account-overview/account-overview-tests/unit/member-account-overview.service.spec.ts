// RESPONSIBILITY: Unit regression suite covering Member Portal query/command services, real requestId, 404, locked QR check-in, RAG PII masking, and 8-state harness.
// FLOW: Jest -> MemberAccountOverviewQueryService / CommandService with mocked repos and UnitOfWorkService.

import { MemberAccountOverviewProfileNotFoundException } from '@/backend-member/member-modules/member-account/account-overview/account-overview-exceptions/member-account-overview.exceptions';
import { mapMemberProfileToRag } from '@/backend-member/member-modules/member-account/account-overview/account-overview-mappers/member-account-overview-rag.mapper';
import { MemberAccountOverviewMapper } from '@/backend-member/member-modules/member-account/account-overview/account-overview-mappers/member-account-overview.mapper';
import { MemberAccountOverviewCommandService } from '@/backend-member/member-modules/member-account/account-overview/account-overview-services/member-account-overview-command.service';
import { MemberAccountOverviewQueryService } from '@/backend-member/member-modules/member-account/account-overview/account-overview-services/member-account-overview-query.service';
import {
  FIXTURE_BRANCH_ID,
  FIXTURE_GYM_ID,
  FIXTURE_MEMBER_ID,
  FIXTURE_MEMBER_ROW,
  FIXTURE_REQUEST_ID,
  FIXTURE_USER_ID,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-tests/fixtures/member-account-overview.fixtures';
import { runMemberAccountOverviewHarness } from '@/backend-member/member-modules/member-account/account-overview/account-overview-tests/harness/member-account-overview.harness';

import type { MemberAccountOverviewReadRepository } from '@/backend-member/member-modules/member-account/account-overview/account-overview-repositories/member-account-overview-read.repository';
import type { MemberAccountOverviewWriteRepository } from '@/backend-member/member-modules/member-account/account-overview/account-overview-repositories/member-account-overview-write.repository';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { DataSource, EntityManager } from 'typeorm';

interface Sut {
  queryService: MemberAccountOverviewQueryService;
  commandService: MemberAccountOverviewCommandService;
  readRepo: jest.Mocked<MemberAccountOverviewReadRepository>;
  writeRepo: jest.Mocked<MemberAccountOverviewWriteRepository>;
  unitOfWork: UnitOfWorkService;
}

describe('MemberAccountOverview Services', () => {
  function buildSut(): Sut {
    const ds = {} as DataSource;
    const manager = {} as EntityManager;

    const tenantContext = {
      getGymId: jest.fn().mockReturnValue(FIXTURE_GYM_ID),
      getRequestId: jest.fn().mockReturnValue(FIXTURE_REQUEST_ID),
    } as unknown as TenantContextService;

    const tenantDbManager = {
      getCurrentTenantDataSource: jest.fn().mockResolvedValue(ds),
    } as unknown as TenantDataSourceManagerService;

    const unitOfWork = {
      execute: jest.fn(async (_ds, work: (s: { manager: EntityManager; onAfterCommit: () => void }) => Promise<unknown>) =>
        work({ manager, onAfterCommit: () => undefined }),
      ),
    } as unknown as UnitOfWorkService;

    const readRepo = {
      findMemberByUserId: jest.fn().mockResolvedValue(FIXTURE_MEMBER_ROW),
      findDashboardSlices: jest.fn().mockResolvedValue({
        activeSub: {
          id: 'sub-1',
          plan_name: 'Gold Annual',
          start_date: '2026-01-01',
          end_date: '2026-12-31',
          status: 'ACTIVE',
          total_minor: 1200000,
          paid_minor: 1200000,
          due_minor: 0,
          currency: 'INR',
        },
        visitsThisMonth: 9,
        unreadNotifications: 2,
      }),
      findMemberships: jest.fn().mockResolvedValue([]),
      findAttendance: jest.fn().mockResolvedValue([]),
      findBookingsSlices: jest.fn().mockResolvedValue({
        sessions: [],
        ptAssignments: [],
        dietPlans: [
          {
            id: 'd1',
            title: 'Cut Plan',
            goal: 'FAT_LOSS',
            calories_target: 1800,
            start_date: '2026-02-01',
            end_date: null,
          },
        ],
        workoutPlans: [
          {
            id: 'w1',
            title: 'PPL Split',
            goal: 'HYPERTROPHY',
            level: 'INTERMEDIATE',
            start_date: '2026-02-01',
            end_date: null,
          },
        ],
      }),
      findPayments: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<MemberAccountOverviewReadRepository>;

    const writeRepo = {
      checkInDailyLocked: jest.fn().mockResolvedValue({
        alreadyCheckedIn: false,
        id: 'att-1',
        date: '2027-01-02',
        status: 'PRESENT',
        checkInAt: '2027-01-02T09:00:00.000Z',
      }),
      updateSelfProfile: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<MemberAccountOverviewWriteRepository>;

    return {
      queryService: new MemberAccountOverviewQueryService(tenantContext, tenantDbManager, readRepo),
      commandService: new MemberAccountOverviewCommandService(
        tenantContext,
        tenantDbManager,
        unitOfWork,
        readRepo,
        writeRepo,
      ),
      readRepo,
      writeRepo,
      unitOfWork,
    };
  }

  it('returns dashboard with real requestId and minor-unit amounts', async () => {
    const { queryService } = buildSut();
    const res = await queryService.getDashboard(FIXTURE_USER_ID);
    expect(res.success).toBe(true);
    expect(res.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(res.data.activeSubscription?.totalMinor).toBe(1200000);
    expect(res.data.visitsThisMonth).toBe(9);
  });

  it('preserves snake_case diet/workout keys consumed by frontend bookings_overview', async () => {
    const { queryService } = buildSut();
    const res = await queryService.getBookingsAndPlans(FIXTURE_USER_ID);
    expect(res.data.dietPlans[0]?.calories_target).toBe(1800);
    expect(res.data.dietPlans[0]?.start_date).toBe('2026-02-01');
    expect(res.data.workoutPlans[0]?.start_date).toBe('2026-02-01');
  });

  it('throws typed 404 when authenticated actor has no linked member profile', async () => {
    const { queryService, readRepo } = buildSut();
    readRepo.findMemberByUserId.mockResolvedValueOnce(null);
    await expect(queryService.getProfile(FIXTURE_USER_ID)).rejects.toBeInstanceOf(
      MemberAccountOverviewProfileNotFoundException,
    );
  });

  it('executes daily QR check-in inside UnitOfWork with locked member scope', async () => {
    const { commandService, writeRepo, unitOfWork } = buildSut();
    const res = await commandService.qrCheckIn(FIXTURE_USER_ID);
    expect(res.success).toBe(true);
    expect(res.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(unitOfWork.execute).toHaveBeenCalledTimes(1);
    expect(writeRepo.checkInDailyLocked).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        gymId: FIXTURE_GYM_ID,
        branchId: FIXTURE_BRANCH_ID,
        memberId: FIXTURE_MEMBER_ID,
        userId: FIXTURE_USER_ID,
      }),
    );
  });

  it('updates self profile inside UnitOfWork and returns refreshed profile', async () => {
    const { commandService, writeRepo, unitOfWork } = buildSut();
    const res = await commandService.updateProfile(FIXTURE_USER_ID, { bloodGroup: 'O+' });
    expect(res.success).toBe(true);
    expect(res.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(unitOfWork.execute).toHaveBeenCalledTimes(1);
    expect(writeRepo.updateSelfProfile).toHaveBeenCalledTimes(1);
  });

  it('masks email and phone PII in RAG markdown projection', () => {
    const rag = mapMemberProfileToRag(MemberAccountOverviewMapper.toProfile(FIXTURE_MEMBER_ROW));
    expect(rag).not.toContain(FIXTURE_MEMBER_ROW.phone);
    expect(rag).not.toContain(FIXTURE_MEMBER_ROW.email ?? '');
    expect(rag).toContain('****3210');
    expect(rag).toContain('a***@smartgym360.test');
  });

  it('validates all 8 canonical mock harness scenarios', () => {
    const harness = runMemberAccountOverviewHarness();
    expect(Object.keys(harness)).toHaveLength(8);
    expect(Object.values(harness).every(Boolean)).toBe(true);
  });
});
