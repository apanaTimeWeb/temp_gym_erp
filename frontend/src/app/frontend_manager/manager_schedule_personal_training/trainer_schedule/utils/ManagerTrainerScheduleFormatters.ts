// RESPONSIBILITY: Delegates display fallback formatting to global displayValue() so 0/False/True stay preserved and empty values render en-dash.
import { displayValue } from '@/lib/display_value';

export function ManagerTrainerScheduleDisplayValue(value: unknown): string {
  return displayValue(value);
}
