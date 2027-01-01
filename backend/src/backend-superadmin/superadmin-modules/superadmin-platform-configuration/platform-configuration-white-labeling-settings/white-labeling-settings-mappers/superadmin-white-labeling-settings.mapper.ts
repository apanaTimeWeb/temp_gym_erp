// RESPONSIBILITY: Maps RawCustomDomainRow <-> CustomDomainModel <-> WhiteLabelDomainWire (Rule 75).
// FLOW: ReadRepo -> toDomain() -> QueryService/Orchestrator -> toWire() (omits null optional branding fields).

import {
  PlatformDomainSslStatus,
  PlatformDomainStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.enums';
import {
  CustomDomainModel,
  toWireDomainStatus,
  toWireSslStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-domain/superadmin-white-labeling-settings.domain';

import type {
  RawCustomDomainRow,
  WhiteLabelDomainWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';

function parseDomainStatus(raw: string): PlatformDomainStatus {
  if (raw === PlatformDomainStatus.VERIFIED) return PlatformDomainStatus.VERIFIED;
  if (raw === PlatformDomainStatus.FAILED) return PlatformDomainStatus.FAILED;
  if (raw === PlatformDomainStatus.DISABLED) return PlatformDomainStatus.DISABLED;
  return PlatformDomainStatus.PENDING;
}

function parseSslStatus(raw: string): PlatformDomainSslStatus {
  if (raw === PlatformDomainSslStatus.ISSUED) return PlatformDomainSslStatus.ISSUED;
  if (raw === PlatformDomainSslStatus.FAILED) return PlatformDomainSslStatus.FAILED;
  return PlatformDomainSslStatus.PENDING;
}

/** Pure static mapper aligning DB enums/timestamps strictly with FE WhiteLabelDomainSchema. */
export class SuperadminWhiteLabelMapper {
  /** Hydrates domain model from raw PostgreSQL join row. */
  static toDomain(row: RawCustomDomainRow): CustomDomainModel {
    return new CustomDomainModel(
      row.id,
      row.gym_id,
      row.gym_name,
      row.domain,
      parseDomainStatus(row.status),
      parseSslStatus(row.ssl_status),
      row.logo_url,
      row.primary_color,
      row.verified_at ? new Date(row.verified_at) : null,
      new Date(row.created_at),
    );
  }

  /** Serializes domain model to FE wire object omitting null optional branding properties. */
  static toWire(model: CustomDomainModel): WhiteLabelDomainWire {
    return {
      id: model.id,
      gymId: model.gymId,
      gymName: model.gymName,
      domain: model.domain,
      status: toWireDomainStatus(model.status),
      sslStatus: toWireSslStatus(model.sslStatus),
      ...(model.logoUrl ? { logoUrl: model.logoUrl } : {}),
      ...(model.primaryColor ? { primaryColor: model.primaryColor } : {}),
      createdAt: model.createdAt.toISOString(),
    };
  }
}
