"use client";

import type {
  TrainerCoachingCoachingDietLibraryAndAssignmentsScenarioKey,
  TrainerCoachingCoachingDietLibraryAndAssignmentsScenarioSelectorProps,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingCoachingDietLibraryAndAssignmentsMockScenarioTypes';

const SCENARIOS: readonly { value: TrainerCoachingCoachingDietLibraryAndAssignmentsScenarioKey; label: string }[] = [
  { value: 'ACTIVE_RECORDS', label: 'Active records' },
  { value: 'EMPTY_DATA', label: 'Empty data' },
  { value: 'SERVER_500_ERROR', label: 'Server error (500)' },
  { value: 'NETWORK_TIMEOUT', label: 'Network timeout (15s)' },
  { value: 'UNAUTHORIZED_401', label: 'Unauthorized (401)' },
  { value: 'FORBIDDEN_403', label: 'Forbidden (403)' },
];

/** Accessible development-only selector for the module-owned MSW scenario registry. */
export default function TrainerCoachingCoachingDietLibraryAndAssignmentsScenarioSelector({ value, onChange }: TrainerCoachingCoachingDietLibraryAndAssignmentsScenarioSelectorProps) {
  return (
    <label className="inline-flex items-center gap-2 text-sm" data-testid="trainer_coaching_coaching_diet_library_and_assignments-scenario-selector">
      <span>Mock scenario</span>
      <select
        aria-label="Mock scenario"
        className="min-h-10 rounded-md border border-border-input bg-card px-3 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value as TrainerCoachingCoachingDietLibraryAndAssignmentsScenarioKey)}
      >
        {SCENARIOS.map((scenario) => <option key={scenario.value} value={scenario.value}>{scenario.label}</option>)}
      </select>
    </label>
  );
}
