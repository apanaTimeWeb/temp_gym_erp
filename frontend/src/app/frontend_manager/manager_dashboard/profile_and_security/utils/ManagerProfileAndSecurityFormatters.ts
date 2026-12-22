// RESPONSIBILITY: Delegates display fallback formatting to approved @/lib/display_value primitive (preserving 0 and false).
import { displayValue } from '@/lib/display_value';

export function ManagerProfileAndSecurityDisplayValue(value: unknown): string {
  return displayValue(value);
}
