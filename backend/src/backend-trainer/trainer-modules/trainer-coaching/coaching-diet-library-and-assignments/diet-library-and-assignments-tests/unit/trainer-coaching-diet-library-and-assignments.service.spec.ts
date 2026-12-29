// RESPONSIBILITY: Unit tests covering diet library listing, CRUD, deletion-request redaction, assignment ownership, and errors (Rules 27, 103).
// FLOW: Jest -> createDietLibraryHarness() -> QueryService / OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import {
  TrainerDietAlreadyDeletionRequestedException,
  TrainerDietDuplicateTitleException,
  TrainerDietInactiveException,
  TrainerDietMemberNotAssignedException,
  TrainerDietNotFoundException,
  TrainerDietStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-exceptions/trainer-coaching-diet-library-and-assignments.exceptions';
import { TrainerDietReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-read.repository';
import { TrainerDietOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-orchestrator.service';
import { TrainerDietQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-query.service';
import { createDietLibraryHarness } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-tests/harness/coaching-diet-library-and-assignments.harness';
import {
  buildSeedDietPlanRows,
  HARNESS_DIET_MEMBER_ID,
  HARNESS_DIET_PLAN_ID,
  HARNESS_DIET_STAFF_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-tests/harness/coaching-diet-library-and-assignments.seed';

describe('TrainerDietLibrary Services', () => {
  it('lists paginated diet plans with mixed meals and PaginationMeta', async () => {
    const h = await createDietLibraryHarness();
    h.readRepo.findDietPlans.mockResolvedValue({ rows: buildSeedDietPlanRows(), total: 1 });
    const svc = h.moduleRef.get(TrainerDietQueryService);

    const res = await svc.listDietPlans({ page: 1, limit: 10, goal: 'All', sortBy: 'name', sortDirection: 'asc', format: 'json' });

    expect(res.data.total).toBe(1);
    expect(res.data.dietPlans[0]?.name).toBe('Lean Protein Plan');
    expect(res.data.dietPlans[0]?.meals).toHaveLength(2);
    expect(res.meta.totalPages).toBe(1);
  });

  it('lists trainer-assigned members with active diet plan ID or throws 403 if staff missing', async () => {
    const h = await createDietLibraryHarness();
    const svc = h.moduleRef.get(TrainerDietQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce(null);
    await expect(svc.listAssignedMembers(h.actor)).rejects.toThrow(TrainerDietStaffMissingException);

    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({ id: HARNESS_DIET_STAFF_ID, full_name: 'Coach Arjun' });
    h.readRepo.findAssignedMembers.mockResolvedValueOnce([
      { id: HARNESS_DIET_MEMBER_ID, full_name: 'Aarav', assigned_diet_plan_id: HARNESS_DIET_PLAN_ID },
    ]);
    const ok = await svc.listAssignedMembers(h.actor);
    expect(ok.data).toEqual([{ id: HARNESS_DIET_MEMBER_ID, name: 'Aarav', assignedDietPlanId: HARNESS_DIET_PLAN_ID }]);
  });

  it('creates a diet plan with 201 and blocks duplicate titles with 409', async () => {
    const h = await createDietLibraryHarness();
    const orch = h.moduleRef.get(TrainerDietOrchestratorService);
    h.readRepo.doesTitleExist.mockResolvedValueOnce(false);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({ id: HARNESS_DIET_STAFF_ID, full_name: 'Coach Arjun' });
    h.writeRepo.insertDietPlan.mockResolvedValueOnce(buildSeedDietPlanRows()[0]!);

    const created = await orch.createDietPlan(h.actor, { name: 'Lean Protein Plan', goal: 'Weight Loss', calories: 1800, meals: ['Oats'] }, 'k1');
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);

    h.readRepo.doesTitleExist.mockResolvedValueOnce(true);
    await expect(orch.createDietPlan(h.actor, { name: 'Lean Protein Plan', goal: 'Weight Loss' }, 'k2')).rejects.toThrow(TrainerDietDuplicateTitleException);
  });

  it('flags deletion request omitting raw reason from audit payload and rejects duplicate pending', async () => {
    const h = await createDietLibraryHarness();
    const orch = h.moduleRef.get(TrainerDietOrchestratorService);
    h.writeRepo.flagDeletionRequested.mockResolvedValueOnce({ ...buildSeedDietPlanRows()[0]!, deletion_requested: true, deletion_reason: 'Outdated plan' });

    const res = await orch.requestDeletion(h.actor, HARNESS_DIET_PLAN_ID, { reason: 'Outdated plan' }, 'k3');
    expect(res.body.data.deletionRequested).toBe(true);
    const auditCall = h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1];
    expect(auditCall?.payload).toEqual({ dietPlanId: HARNESS_DIET_PLAN_ID, deletionRequested: true, hasReason: true });

    h.writeRepo.flagDeletionRequested.mockRejectedValueOnce(new TrainerDietAlreadyDeletionRequestedException());
    await expect(orch.requestDeletion(h.actor, HARNESS_DIET_PLAN_ID, { reason: 'Again' }, 'k4')).rejects.toThrow(TrainerDietAlreadyDeletionRequestedException);
  });

  it('enforces member ownership, plan existence, and active status on assign', async () => {
    const h = await createDietLibraryHarness();
    const orch = h.moduleRef.get(TrainerDietOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({ id: HARNESS_DIET_STAFF_ID, full_name: 'Coach Arjun' });

    h.readRepo.findAuthorizedMember.mockResolvedValueOnce(null);
    await expect(orch.assignDietToMember(h.actor, HARNESS_DIET_MEMBER_ID, { dietPlanId: HARNESS_DIET_PLAN_ID }, 'k5')).rejects.toThrow(TrainerDietMemberNotAssignedException);

    h.readRepo.findAuthorizedMember.mockResolvedValueOnce({ id: HARNESS_DIET_MEMBER_ID, full_name: 'Aarav' });
    h.readRepo.findDietPlanById.mockResolvedValueOnce(null);
    await expect(orch.assignDietToMember(h.actor, HARNESS_DIET_MEMBER_ID, { dietPlanId: HARNESS_DIET_PLAN_ID }, 'k6')).rejects.toThrow(TrainerDietNotFoundException);

    h.readRepo.findAuthorizedMember.mockResolvedValueOnce({ id: HARNESS_DIET_MEMBER_ID, full_name: 'Aarav' });
    h.readRepo.findDietPlanById.mockResolvedValueOnce({ ...buildSeedDietPlanRows()[0]!, is_active: false });
    await expect(orch.assignDietToMember(h.actor, HARNESS_DIET_MEMBER_ID, { dietPlanId: HARNESS_DIET_PLAN_ID }, 'k7')).rejects.toThrow(TrainerDietInactiveException);

    h.readRepo.findAuthorizedMember.mockResolvedValueOnce({ id: HARNESS_DIET_MEMBER_ID, full_name: 'Aarav' });
    h.readRepo.findDietPlanById.mockResolvedValueOnce(buildSeedDietPlanRows()[0]!);
    const assigned = await orch.assignDietToMember(h.actor, HARNESS_DIET_MEMBER_ID, { dietPlanId: HARNESS_DIET_PLAN_ID }, 'k8');
    expect(assigned.body.data).toEqual({ id: HARNESS_DIET_MEMBER_ID, name: 'Aarav', assignedDietPlanId: HARNESS_DIET_PLAN_ID });
    expect(h.writeRepo.assignDietToMember).toHaveBeenCalledTimes(1);
  });

  it('escapes PostgreSQL LIKE wildcards in diet plan search queries (Rule 92)', async () => {
    const query = jest.fn()
      .mockResolvedValueOnce([{ total: 0 }])
      .mockResolvedValueOnce([]);
    const repo = new TrainerDietReadRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({ manager: { query } })),
    } as never);

    await repo.findDietPlans({
      gymId: '00000000-0000-4000-8000-000000000001',
      branchId: null,
      search: '50%_cut\\plan',
      goal: 'All',
      sortBy: 'name',
      sortDirection: 'asc',
      page: 1,
      limit: 10,
    });

    const countSql = String(query.mock.calls[0]?.[0] ?? '');
    const countParams = query.mock.calls[0]?.[1] as unknown[];
    expect(countSql).toContain("ILIKE $2 ESCAPE '\\'");
    expect(countParams[1]).toBe('%50\\%\\_cut\\\\plan%');
  });
});
