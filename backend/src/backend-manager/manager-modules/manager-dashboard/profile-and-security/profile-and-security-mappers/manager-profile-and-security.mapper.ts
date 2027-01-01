// RESPONSIBILITY: Pure mapper transforming DB rows to domain model and wire DTOs (Rule 89).
// FLOW: ReadRepository -> toDomain(row, branchName) -> toWire(domain) -> API response.

import { deriveAvatarInitial } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-domain/manager-profile-and-security.domain';

import type { ManagerProfileDomain } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-domain/manager-profile-and-security.domain';
import type {
  ManagerProfileWireData,
  RawManagerProfileRow,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';

/** Maps sanitized MASTER_DB.users row + optional TENANT_DB branch name into pure domain object. */
export function mapProfileRowToDomain(
  row: RawManagerProfileRow,
  branchName: string,
): ManagerProfileDomain {
  const parsedDate = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
  const joinedAtIso = Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toISOString();

  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    phone: row.phone ?? '',
    role: row.role,
    branchName,
    joinedAtIso,
    avatarInitial: deriveAvatarInitial(row.full_name),
  };
}

/** Projects pure domain profile into exact FE ManagerProfileAndSecurityData wire contract. */
export function mapProfileDomainToWire(domain: ManagerProfileDomain): ManagerProfileWireData {
  return {
    id: domain.id,
    name: domain.name,
    email: domain.email,
    phone: domain.phone,
    role: domain.role,
    branchName: domain.branchName,
    joinedAt: domain.joinedAtIso,
    avatarInitial: domain.avatarInitial,
  };
}
