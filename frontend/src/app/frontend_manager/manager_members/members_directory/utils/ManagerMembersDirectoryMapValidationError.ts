import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalGetErrorMessage';

import { ManagerMembersDirectoryValidationError } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryCoreMutations';

/** Maps backend 400 validationErrors or domain errors onto matching RHF fields and root alert without discarding drafts. */
export function mapMemberValidationError<T extends FieldValues>(
  error: unknown,
  allowedFields: ReadonlySet<keyof T>,
  setError: UseFormSetError<T>,
  fallbackMessage: string,
): void {
  if (error instanceof ManagerMembersDirectoryValidationError && error.validationErrors?.length) {
    let hasFieldError = false;
    for (const item of error.validationErrors) {
      const fieldName = item.field as keyof T;
      if (allowedFields.has(fieldName)) {
        setError(fieldName as Path<T>, { type: 'server', message: item.message });
        hasFieldError = true;
      }
    }
    setError('root', {
      type: 'server',
      message: hasFieldError ? error.message : (error.validationErrors[0]?.message || error.message),
    });
    return;
  }
  setError('root', { type: 'server', message: ManagerInfrastructureGetErrorMessage(error, fallbackMessage) });
}
