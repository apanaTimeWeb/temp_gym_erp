// Module-local standalone fixture/handler entry; host wires approved global adapters.
import { setupWorker } from 'msw/browser';
import type { RequestHandler } from 'msw';

import { createTrainerAccountAccountNotificationsScenarioRegistry } from '@/app/frontend_trainer/trainer_account/account_notifications/mocks/scenarios/trainer_account_account_notifications.scenarios';
import type { TrainerAccountAccountNotificationsScenarioKey } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountAccountNotificationsMockScenarioTypes';

export { TrainerNotificationsMockHandlers } from '@/app/frontend_trainer/trainer_account/account_notifications/mocks/handlers/TrainerAccountNotificationsNotificationsMockHandlers';
export { default as TrainerAccountAccountNotificationsScenarioSelector } from '@/app/frontend_trainer/trainer_account/account_notifications/tests/harness/ScenarioSelector';
export { default as TrainerAccountAccountNotificationsHarness } from '@/app/frontend_trainer/trainer_account/account_notifications/tests/harness/Harness';
export { createTrainerAccountAccountNotificationsScenarioRegistry };
export const moduleMockNamespace = 'account_notifications' as const;

/**
 * Starts an isolated browser MSW worker for this leaf and exposes deterministic scenario switching.
 */
export async function startTrainerAccountAccountNotificationsMockHarness<TData>(
  baseHandlers: RequestHandler[],
  endpoint: string,
  activeData: TData,
  initialScenario: TrainerAccountAccountNotificationsScenarioKey = 'ACTIVE_RECORDS',
) {
  const worker = setupWorker(...baseHandlers);
  const scenarios = createTrainerAccountAccountNotificationsScenarioRegistry(endpoint, activeData);
  await worker.start({ onUnhandledRequest: 'bypass' });
  worker.use(scenarios[initialScenario]);

  return {
    worker,
    selectScenario(nextScenario: TrainerAccountAccountNotificationsScenarioKey) {
      worker.resetHandlers(...baseHandlers);
      worker.use(scenarios[nextScenario]);
    },
    stop() {
      worker.stop();
    },
  };
}
