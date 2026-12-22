// RESPONSIBILITY: Field-level and whole-form validation helpers for tenant editing inside gyms_directory.
import {
  validateEmail,
  validateGymName,
  validateIndianPhone,
  validatePassword,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryValidators';

export interface TenantEditFormValues {
  gymName: string;
  ownerName: string;
  adminEmail: string;
  phone: string;
  planId: string;
  planExpiresAt: string;
  accessStatus: 'ACTIVE' | 'INACTIVE';
  statusReason: string;
  password: string;
  city?: string;
  state?: string;
  address?: string;
  postalCode?: string;
  gstNumber?: string;
}

export function validateTenantEditField(
  field: string,
  values: TenantEditFormValues,
  originalStatus: string,
): string | undefined {
  switch (field) {
    case 'gymName':
      return validateGymName(values.gymName).isValid ? undefined : validateGymName(values.gymName).error;
    case 'ownerName':
      return !values.ownerName || values.ownerName.trim().length < 2
        ? 'Owner name must be at least 2 characters'
        : undefined;
    case 'adminEmail':
      return validateEmail(values.adminEmail).isValid ? undefined : validateEmail(values.adminEmail).error;
    case 'phone':
      return validateIndianPhone(values.phone).isValid ? undefined : validateIndianPhone(values.phone).error;
    case 'password':
      return values.password ? validatePassword(values.password).error : undefined;
    case 'accessStatus':
      return values.accessStatus !== originalStatus && !values.statusReason.trim()
        ? 'A reason is required when changing access status'
        : undefined;
    default:
      return undefined;
  }
}

export function checkTenantEditFormValid(values: TenantEditFormValues, originalStatus: string): boolean {
  if (!values.gymName || values.gymName.trim().length < 3 || values.gymName.trim().length > 80) return false;
  if (!values.ownerName || values.ownerName.trim().length < 2) return false;
  if (!values.adminEmail || !validateEmail(values.adminEmail).isValid) return false;
  if (!values.phone || !validateIndianPhone(values.phone).isValid) return false;
  if (!values.planId) return false;
  if (values.password && !validatePassword(values.password).isValid) return false;
  if (values.accessStatus !== originalStatus && !values.statusReason.trim()) return false;
  return true;
}
