// RESPONSIBILITY: Behavioral unit tests for assigned-workout-plans tenant scoping, empty results, soft-deleted joins & error honesty.
import { AssignedWorkoutPlansQueryFailedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-exceptions/manager-assigned-workout-plans.exceptions';
import { createAssignedWorkoutPlansHarness } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-tests/harness/assigned-workout-plans.harness';
import {
  buildSeededAssignmentRow,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-tests/harness/assigned-workout-plans.seed';

describe('ManagerAssignedWorkoutPlans', () => {
  it('returns array directly in data with PaginationMeta and scopes by gymId', async () => {
    const h = await createAssignedWorkoutPlansHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [buildSeededAssignmentRow()], total: 1 });
    const res = await h.queryService.findAllAssignments({ page: 1, limit: 100, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ gymId: HARNESS_GYM_ID, page: 1, limit: 100 }));
    expect(Array.isArray(res.data)).toBe(true);
    expect(res.data[0]).toEqual({
      id: '44444444-4444-4444-8444-444444444444',
      memberName: 'Amit Sharma',
      planName: 'Upper/Lower Split',
      assignedBy: 'UNSPECIFIED',
      startDate: '2026-09-01',
    });
    expect(res.meta.total).toBe(1);
  });

  it('preserves genuine empty arrays and maps soft-deleted null joins to UNSPECIFIED', async () => {
    const h = await createAssignedWorkoutPlansHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [], total: 0 });
    const empty = await h.queryService.findAllAssignments({ page: 1, limit: 100, format: 'json' });
    expect(empty.data).toEqual([]);
    expect(empty.meta.total).toBe(0);

    h.readRepo.findPaginated.mockResolvedValueOnce({
      rows: [buildSeededAssignmentRow({ member_name: null, plan_name: '   ', start_date: new Date('2026-10-05T00:00:00.000Z') })],
      total: 1,
    });
    const fallback = await h.queryService.findAllAssignments({ page: 1, limit: 100, format: 'json', activeOnly: true });
    expect(fallback.data[0]?.memberName).toBe('UNSPECIFIED');
    expect(fallback.data[0]?.planName).toBe('UNSPECIFIED');
    expect(fallback.data[0]?.startDate).toBe('2026-10-05');
  });

  it('surfaces DB failure honestly as 500 instead of returning empty array', async () => {
    const h = await createAssignedWorkoutPlansHarness();
    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG timeout'));
    await expect(h.queryService.findAllAssignments({ page: 1, limit: 100, format: 'json' })).rejects.toThrow(
      AssignedWorkoutPlansQueryFailedException,
    );
  });
});
