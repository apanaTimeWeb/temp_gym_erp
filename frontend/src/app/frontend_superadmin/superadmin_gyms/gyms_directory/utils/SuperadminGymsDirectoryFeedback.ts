import { getSafeSuperadminGymsDirectoryErrorMessage } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryFormApiErrors';

/** Surfaces verified safe domain feedback while masking 5xx and infrastructure exception details. */
export function resolveSuperadminGymsDirectoryFeedback(error: unknown, fallback: string): string {
  return getSafeSuperadminGymsDirectoryErrorMessage(error, fallback);
}
