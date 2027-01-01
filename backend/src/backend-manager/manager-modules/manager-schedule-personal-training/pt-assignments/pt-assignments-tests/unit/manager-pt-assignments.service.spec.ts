// RESPONSIBILITY: Behavioral unit tests for pt-assignments queries, create invariants, session completion & cache bump (Rules 39, 41, 103, 106, 109).
// FLOW: Jest -> createPtAssignmentsHarness() -> verifies KPIs, packages, assignments, 400/404/409/500 paths.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  PtAssignmentNotActiveException,
  PtAssignmentNotFoundException,
  PtInvalidIdException,
  PtMemberBlacklistedException,
  PtNoSessionsRemainingException,
  PtQueryFailedException,
  PtTrainerInactiveException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-exceptions/manager-pt-assignments.exceptions';
import { PtAssignmentStatus } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';
import { createPtAssignmentsHarness } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-tests/harness/pt-assignments.harness';
import {
  buildSeededPtAssignmentEntity,
  buildSeededPtAssignmentRow,
  buildSeededPtPackageEntity,
  HARNESS_ACTOR_ID,
  HARNESS_ASSIGNMENT_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_MEMBER_ID,
  HARNESS_PACKAGE_ID,
  HARNESS_TRAINER_ID,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-tests/harness/pt-assignments.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: HARNESS_ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerPtAssignments', () => {
  it('fetches scoped KPIs/packages/assignments and surfaces DB failures as 500', async () => {
    const h = await createPtAssignmentsHarness();
    h.analyticsRepo.fetchDashboardKpis.mockResolvedValueOnce({
      totalActiveAssignments: 4, sessionsScheduledToday: 2, packagesExpiringSoon: 1, monthlyPtRevenue: 2400000, currency: 'INR',
    });
    const kpis = await h.queryService.fetchKpis();
    expect(h.analyticsRepo.fetchDashboardKpis).toHaveBeenCalledWith(HARNESS_GYM_ID, HARNESS_BRANCH_ID);
    expect(kpis.monthlyPtRevenue).toBe(2400000);

    h.readRepo.findPackages.mockResolvedValueOnce([buildSeededPtPackageEntity()]);
    const pkgs = await h.queryService.fetchPackages();
    expect(pkgs[0]?.price).toBe(1200000);

    h.readRepo.findPaginatedAssignments.mockResolvedValueOnce({ rows: [buildSeededPtAssignmentRow()], total: 1 });
    const list = await h.queryService.findAllAssignments({ page: 1, limit: 10, format: 'json' });
    expect(list.data.assignments).toHaveLength(1);
    expect(list.data.total).toBe(1);

    h.analyticsRepo.fetchDashboardKpis.mockRejectedValueOnce(new Error('PG down'));
    await expect(h.queryService.fetchKpis()).rejects.toThrow(PtQueryFailedException);
  });

  it('rejects malformed UUID (400) and missing assignment (404)', async () => {
    const h = await createPtAssignmentsHarness();
    await expect(h.queryService.findAssignmentByIdOrThrow('bad')).rejects.toThrow(PtInvalidIdException);
    h.readRepo.findAssignmentById.mockResolvedValueOnce(null);
    await expect(h.queryService.findAssignmentByIdOrThrow(HARNESS_ASSIGNMENT_ID)).rejects.toThrow(PtAssignmentNotFoundException);
  });

  it('blocks blacklisted members / inactive trainers and copies authoritative package pricing', async () => {
    const h = await createPtAssignmentsHarness();
    const dto = { memberId: HARNESS_MEMBER_ID, trainerId: HARNESS_TRAINER_ID, packageId: HARNESS_PACKAGE_ID, startDate: '2026-12-01' };

    h.readRepo.findMemberInBranch.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, fullName: 'A', status: 'BLACKLISTED' });
    h.readRepo.findTrainerInBranch.mockResolvedValueOnce({ id: HARNESS_TRAINER_ID, fullName: 'T', status: 'ACTIVE' });
    h.readRepo.findPackageById.mockResolvedValueOnce(buildSeededPtPackageEntity());
    await expect(h.orchestrator.createAssignment(ACTOR, dto, IDEM_KEY)).rejects.toThrow(PtMemberBlacklistedException);

    h.readRepo.findMemberInBranch.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, fullName: 'A', status: 'ACTIVE' });
    h.readRepo.findTrainerInBranch.mockResolvedValueOnce({ id: HARNESS_TRAINER_ID, fullName: 'T', status: 'ON_LEAVE' });
    h.readRepo.findPackageById.mockResolvedValueOnce(buildSeededPtPackageEntity());
    await expect(h.orchestrator.createAssignment(ACTOR, dto, IDEM_KEY)).rejects.toThrow(PtTrainerInactiveException);

    h.readRepo.findMemberInBranch.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, fullName: 'A', status: 'ACTIVE' });
    h.readRepo.findTrainerInBranch.mockResolvedValueOnce({ id: HARNESS_TRAINER_ID, fullName: 'T', status: 'ACTIVE' });
    h.readRepo.findPackageById.mockResolvedValueOnce(buildSeededPtPackageEntity());
    h.writeRepo.insertAssignment.mockResolvedValueOnce(HARNESS_ASSIGNMENT_ID);
    h.readRepo.findAssignmentById.mockResolvedValueOnce(buildSeededPtAssignmentRow());
    const res = await h.orchestrator.createAssignment(ACTOR, dto, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(h.writeRepo.insertAssignment).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ priceMinor: 1200000, endDate: '2026-12-31' }));
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('guards session completion against non-ACTIVE or 0 remaining and auto-completes final session', async () => {
    const h = await createPtAssignmentsHarness();
    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededPtAssignmentEntity({ status: PtAssignmentStatus.CANCELLED }));
    await expect(h.orchestrator.completeSession(ACTOR, HARNESS_ASSIGNMENT_ID, IDEM_KEY)).rejects.toThrow(PtAssignmentNotActiveException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededPtAssignmentEntity({ remainingSessions: 0 }));
    await expect(h.orchestrator.completeSession(ACTOR, HARNESS_ASSIGNMENT_ID, IDEM_KEY)).rejects.toThrow(PtNoSessionsRemainingException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededPtAssignmentEntity({ remainingSessions: 1, completedSessions: 11, endDate: '2027-12-31' }));
    h.writeRepo.completeOneSessionConditionally.mockResolvedValueOnce(1);
    h.readRepo.findAssignmentById.mockResolvedValueOnce(
      buildSeededPtAssignmentRow({ remaining_sessions: 0, completed_sessions: 12, status: PtAssignmentStatus.COMPLETED }),
    );
    const res = await h.orchestrator.completeSession(ACTOR, HARNESS_ASSIGNMENT_ID, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.status).toBe(PtAssignmentStatus.COMPLETED);
    expect(res.body.data.sessionsRemaining).toBe(0);
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('blocks SPECIFIC-scope blacklisted members on createAssignment and all blacklisted members on completeSession (P2-F53 BUG-0403)', async () => {
    const h = await createPtAssignmentsHarness();
    const dto = { memberId: HARNESS_MEMBER_ID, trainerId: HARNESS_TRAINER_ID, packageId: HARNESS_PACKAGE_ID, startDate: '2026-12-01' };

    h.readRepo.findMemberInBranch.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, fullName: 'A', status: 'ACTIVE', isBlacklisted: true });
    h.readRepo.findTrainerInBranch.mockResolvedValueOnce({ id: HARNESS_TRAINER_ID, fullName: 'T', status: 'ACTIVE' });
    h.readRepo.findPackageById.mockResolvedValueOnce(buildSeededPtPackageEntity());
    await expect(h.orchestrator.createAssignment(ACTOR, dto, IDEM_KEY)).rejects.toThrow(PtMemberBlacklistedException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededPtAssignmentEntity({ remainingSessions: 3, completedSessions: 1 }));
    h.readRepo.isMemberBlacklistedInBranch.mockResolvedValueOnce(true);
    await expect(h.orchestrator.completeSession(ACTOR, HARNESS_ASSIGNMENT_ID, IDEM_KEY)).rejects.toThrow(PtMemberBlacklistedException);
  });
});
