import { displayValue } from '@/lib/display_value';

/**
 * @description Module-local display formatting delegating to host displayValue primitive.
 * @dependencies @/lib/display_value only; no cross-feature business dependency.
 * @edge-case Preserves numeric 0 and booleans ('True'/'False') while rendering nullish/blank values as '—'.
 */
export function ManagerLibraryDietPlansDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
}
