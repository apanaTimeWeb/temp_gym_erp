export { trainerNotesMockHandlers, resetTrainerNotesMocks } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/mocks/TrainerMembersTrainerNotesHandlers';

import { setupWorker } from 'msw/browser';
import type { RequestHandler } from 'msw';
import { createTrainerMembersMembersTrainerNotesScenarioRegistry } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/mocks/scenarios/trainer_members_members_trainer_notes.scenarios';
import type { TrainerMembersMembersTrainerNotesScenarioKey } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesMockScenarioTypes';

export { createTrainerMembersMembersTrainerNotesScenarioRegistry };

/**
 * Starts an isolated browser MSW worker for this leaf and exposes deterministic scenario switching.
 * Pass this leaf's existing handler arrays, its existing list/detail GET endpoint, and schema-shaped fixture data.
 */
export async function startTrainerMembersMembersTrainerNotesMockHarness<TData>(
  baseHandlers: RequestHandler[],
  endpoint: string,
  activeData: TData,
  initialScenario: TrainerMembersMembersTrainerNotesScenarioKey = 'ACTIVE_RECORDS',
) {
  const worker = setupWorker(...baseHandlers);
  const scenarios = createTrainerMembersMembersTrainerNotesScenarioRegistry(endpoint, activeData);
  await worker.start({ onUnhandledRequest: 'bypass' });
  worker.use(scenarios[initialScenario]);

  return {
    worker,
    selectScenario(nextScenario: TrainerMembersMembersTrainerNotesScenarioKey) {
      worker.resetHandlers(...baseHandlers);
      worker.use(scenarios[nextScenario]);
    },
    stop() {
      worker.stop();
    },
  };
}
export { default as TrainerMembersMembersTrainerNotesScenarioSelector } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/tests/harness/ScenarioSelector';
export { default as TrainerMembersMembersTrainerNotesHarness } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/tests/harness/Harness';
