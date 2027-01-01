// RESPONSIBILITY: Pure domain helpers for phone digit validation and avatar initials (zero ORM deps).
// FLOW: Orchestrator & Mapper -> pure helpers.

import { ADMIN_PROFILE_PHONE_PATTERN } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-constants/admin-profile-overview.constants';
import { AdminProfileInvalidPhoneException } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-exceptions/admin-profile-overview.exceptions';

export function assertValidProfilePhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!ADMIN_PROFILE_PHONE_PATTERN.test(trimmed) || digits.length < 7 || digits.length > 15) {
    throw new AdminProfileInvalidPhoneException();
  }
  return trimmed;
}

export function deriveAvatarInitial(fullName: string): string {
  const ch = fullName.trim().charAt(0);
  return ch ? ch.toUpperCase() : 'A';
}
