// Module-local standalone fixture/handler entry; host wires approved global adapters.
export { resetTrainerAttendanceMockData } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/mocks/handlers/TrainerOperationsMemberAttendanceAttendanceMockHandlers';
export const moduleMockNamespace = 'operations_member_attendance' as const;

import { setupWorker } from 'msw/browser';
import type { RequestHandler } from 'msw';
import { createTrainerOperationsOperationsMemberAttendanceScenarioRegistry } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/mocks/scenarios/trainer_operations_operations_member_attendance.scenarios';
import type { TrainerOperationsOperationsMemberAttendanceScenarioKey } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsOperationsMemberAttendanceMockScenarioTypes';

export { createTrainerOperationsOperationsMemberAttendanceScenarioRegistry };

/**
 * Starts an isolated browser MSW worker for this leaf and exposes deterministic scenario switching.
 */
export async function startTrainerOperationsOperationsMemberAttendanceMockHarness<TData>(
  baseHandlers: RequestHandler[],
  endpoint: string,
  activeData: TData,
  initialScenario: TrainerOperationsOperationsMemberAttendanceScenarioKey = 'ACTIVE_RECORDS',
) {
  const worker = setupWorker(...baseHandlers);
  const scenarios = createTrainerOperationsOperationsMemberAttendanceScenarioRegistry(endpoint, activeData);
  await worker.start({ onUnhandledRequest: 'bypass' });
  worker.use(scenarios[initialScenario]);

  return {
    worker,
    selectScenario(nextScenario: TrainerOperationsOperationsMemberAttendanceScenarioKey) {
      worker.resetHandlers(...baseHandlers);
      worker.use(scenarios[nextScenario]);
    },
    stop() {
      worker.stop();
    },
  };
}
export { default as TrainerOperationsOperationsMemberAttendanceScenarioSelector } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/tests/harness/ScenarioSelector';
export { default as TrainerOperationsOperationsMemberAttendanceHarness } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/tests/harness/Harness';
