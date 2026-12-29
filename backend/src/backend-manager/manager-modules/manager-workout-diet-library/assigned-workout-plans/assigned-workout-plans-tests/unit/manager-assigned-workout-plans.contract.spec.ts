// RESPONSIBILITY: Contract tests for assigned-workout-plans DTO validation, PII-free mapping, RAG output & 8-state scenarios.
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  escapeAssignmentLikePattern,
  formatCivilDateOnly,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-domain/manager-assigned-workout-plans.domain';
import { ManagerAssignedWorkoutPlansListQueryDto } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-dto/manager-assigned-workout-plans.dto';
import { mapAssignedWorkoutPlansToRag } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-mappers/manager-assigned-workout-plans-rag.mapper';
import { toAssignedWorkoutPlanWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-mappers/manager-assigned-workout-plans.mapper';
import { ASSIGNED_WORKOUT_PLANS_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-tests/fixtures/manager-assigned-workout-plans-mock-scenarios';
import { buildSeededAssignmentRow } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-tests/harness/assigned-workout-plans.seed';

describe('ManagerAssignedWorkoutPlans Contracts', () => {
  it('covers all 8 standard mock scenarios', () => {
    expect(Object.keys(ASSIGNED_WORKOUT_PLANS_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('validates query DTO defaults, search trim, activeOnly boolean & invalid bounds', async () => {
    const valid = plainToInstance(ManagerAssignedWorkoutPlansListQueryDto, { search: '  amit ', activeOnly: 'true' });
    expect(valid.limit).toBe(100);
    expect(valid.search).toBe('amit');
    expect(valid.activeOnly).toBe(true);
    expect(await validate(valid)).toHaveLength(0);

    const invalid = plainToInstance(ManagerAssignedWorkoutPlansListQueryDto, { limit: 500, activeOnly: 'maybe' });
    expect((await validate(invalid)).length).toBeGreaterThanOrEqual(2);
  });

  it('formats civil YYYY-MM-DD dates, omits tenant/PII IDs & renders RAG markdown', () => {
    expect(formatCivilDateOnly('2026-09-01T00:00:00Z')).toBe('2026-09-01');
    expect(formatCivilDateOnly('2026-09-01')).toBe('2026-09-01');
    expect(escapeAssignmentLikePattern('100%_split\\a')).toBe('100\\%\\_split\\\\a');
    const wire = toAssignedWorkoutPlanWire(buildSeededAssignmentRow());
    expect(wire).not.toHaveProperty('gymId');
    expect(wire).not.toHaveProperty('branchId');
    expect(wire).not.toHaveProperty('memberId');
    expect(mapAssignedWorkoutPlansToRag([wire])).toContain('Amit Sharma');
    expect(mapAssignedWorkoutPlansToRag([])).toContain('_No workout plan assignments');
  });
});
