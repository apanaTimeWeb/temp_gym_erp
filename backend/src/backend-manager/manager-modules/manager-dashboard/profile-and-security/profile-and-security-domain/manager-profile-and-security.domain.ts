// RESPONSIBILITY: Pure domain model and helper invariants for manager profile-and-security (zero ORM imports, Rule 89).
// FLOW: Mapper.toDomain -> ManagerProfileDomain -> Mapper.toWire / RagMapper.

import type { UserRole } from '@/core/constants/auth.roles.constants';

/** Pure immutable domain representation of the authenticated manager's profile. */
export interface ManagerProfileDomain {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly branchName: string;
  readonly joinedAtIso: string;
  readonly avatarInitial: string;
}

/**
 * Derives a single uppercase avatar initial from a sanitized display name.
 * Falls back to 'M' if the name contains no leading printable character.
 */
export function deriveAvatarInitial(fullName: string): string {
  const trimmed = fullName.trim();
  return trimmed.length > 0 ? trimmed.charAt(0).toUpperCase() : 'M';
}
