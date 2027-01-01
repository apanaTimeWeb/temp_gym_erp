// RESPONSIBILITY: Pure domain model and DB <-> wire lifecycle transitions for custom white-label domains (Rule 89).
// FLOW: ReadRepo/Orchestrator -> CustomDomainModel / pure transition helpers (zero NestJS/DB dependencies).

import {
  PlatformDomainSslStatus,
  PlatformDomainStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.enums';

import type {
  WhiteLabelStatusFilter,
  WhiteLabelWireSslStatus,
  WhiteLabelWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';

/** Pure domain aggregate representing one custom white-label domain joined with its gym name. */
export class CustomDomainModel {
  constructor(
    readonly id: string,
    readonly gymId: string,
    readonly gymName: string,
    readonly domain: string,
    readonly status: PlatformDomainStatus,
    readonly sslStatus: PlatformDomainSslStatus,
    readonly logoUrl: string | null,
    readonly primaryColor: string | null,
    readonly verifiedAt: Date | null,
    readonly createdAt: Date,
  ) {}
}

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters using backslash ESCAPE '\\'. */
export function escapeLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Normalizes search text identically to FE normalizeWhiteLabelSearch(). */
export function normalizeDomainSearch(value: string | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

/** Maps DB plat_domain_status_enum into FE WhiteLabelWireStatus (DISABLED surfaces honestly as failed). */
export function toWireDomainStatus(status: PlatformDomainStatus): WhiteLabelWireStatus {
  if (status === PlatformDomainStatus.VERIFIED) return 'active';
  if (status === PlatformDomainStatus.PENDING) return 'pending';
  return 'failed';
}

/** Maps DB plat_domain_ssl_status_enum into FE WhiteLabelWireSslStatus. */
export function toWireSslStatus(status: PlatformDomainSslStatus): WhiteLabelWireSslStatus {
  if (status === PlatformDomainSslStatus.ISSUED) return 'issued';
  if (status === PlatformDomainSslStatus.FAILED) return 'failed';
  return 'pending';
}

/** Resolves SQL enum filter values matching FE status filter parameter. */
export function toDbStatusFilterValues(
  filter: WhiteLabelStatusFilter | undefined,
): readonly PlatformDomainStatus[] | null {
  if (!filter || filter === 'all') return null;
  if (filter === 'active') return [PlatformDomainStatus.VERIFIED];
  if (filter === 'pending') return [PlatformDomainStatus.PENDING];
  return [PlatformDomainStatus.FAILED, PlatformDomainStatus.DISABLED];
}

/** Maps requested wire status transition to authoritative DB columns. */
export function resolveStatusTransition(target: WhiteLabelWireStatus): {
  status: PlatformDomainStatus;
  sslStatus: PlatformDomainSslStatus;
  verifiedAt: Date | null;
} {
  if (target === 'active') {
    return {
      status: PlatformDomainStatus.VERIFIED,
      sslStatus: PlatformDomainSslStatus.ISSUED,
      verifiedAt: new Date(),
    };
  }
  if (target === 'failed') {
    return {
      status: PlatformDomainStatus.FAILED,
      sslStatus: PlatformDomainSslStatus.FAILED,
      verifiedAt: null,
    };
  }
  return {
    status: PlatformDomainStatus.PENDING,
    sslStatus: PlatformDomainSslStatus.PENDING,
    verifiedAt: null,
  };
}
