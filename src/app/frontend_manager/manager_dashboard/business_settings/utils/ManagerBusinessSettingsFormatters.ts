// RESPONSIBILITY: Provides the module-owned en-dash fallback for optional display-only values (preserving 0 and false).
import { displayValue } from '@/lib/display_value';

export function ManagerBusinessSettingsDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
}
