// RESPONSIBILITY: Converts integer API minor-unit currency values into major-unit numbers using ISO currency precision.
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryLocalEnvConfig';

/** Converts an API minor-unit amount into a display/form major-unit number using the configured ISO currency precision. */
export function ManagerInfrastructureFromManagerMinorUnits(
  value: number,
  currencyCode = ManagerEnvConfig.currencyCode,
): number {
  if (!Number.isFinite(value)) {
    throw new RangeError('Currency amount must be a finite number.');
  }
  const fractionDigits =
    new Intl.NumberFormat('en', { style: 'currency', currency: currencyCode }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  return Math.round(value) / 10 ** fractionDigits;
}
