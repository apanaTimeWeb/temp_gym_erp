// RESPONSIBILITY: Extracts safe plain-text error messages for domain failures only inside staff_directory.
import { isManagerStaffDirectoryDomainError } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryDomainError';

/**
 * @description Returns the domain error message when verified as ManagerStaffDirectoryDomainError; falls back to i18n copy for runtime/network errors.
 */
export function getManagerStaffDirectoryErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isManagerStaffDirectoryDomainError(error) && error.message.trim().length > 0) {
    return error.message;
  }
  return fallbackMessage;
}
