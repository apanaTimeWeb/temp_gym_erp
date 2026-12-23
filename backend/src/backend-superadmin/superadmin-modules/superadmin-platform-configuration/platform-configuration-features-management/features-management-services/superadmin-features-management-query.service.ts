// RESPONSIBILITY: CQRS read service composing flags overview, active tenants projection, and flag audit history (Rule 75).
// FLOW: QueryController -> SuperadminFeaturesManagementQueryService -> ReadRepo -> Mapper -> wire payloads.

import { Injectable } from '@nestjs/common';

import { SuperadminFeatureNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';
import { SuperadminFeaturesManagementMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-mappers/superadmin-features-management.mapper';
import { SuperadminFeaturesManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/superadmin-features-management-read.repository';

import type {
  FeatureHistoryEntryWire,
  FeaturesOverviewPayload,
  FeatureTenantOptionWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-types/superadmin-features-management.types';

/** Read service serving GET /superadmin/features, /tenants, and /flags/:id/history. */
@Injectable()
export class SuperadminFeaturesManagementQueryService {
  constructor(private readonly readRepo: SuperadminFeaturesManagementReadRepository) {}

  /** Returns global flags with canary overrides plus read-only release notes projection in parallel. */
  async getOverview(): Promise<FeaturesOverviewPayload> {
    const [flagModels, notes] = await Promise.all([
      this.readRepo.listFlagsWithOverrides(),
      this.readRepo.listReleaseNotesProjection(),
    ]);
    return {
      flags: flagModels.map((item) => SuperadminFeaturesManagementMapper.toFlagWire(item)),
      notes,
    };
  }

  /** Returns active tenant selector list from MASTER_DB.platform_gyms without owner PII. */
  async listTenants(): Promise<FeatureTenantOptionWire[]> {
    return this.readRepo.listActiveTenants();
  }

  /** Returns audit history for an existing global feature flag, throwing 404 when absent. */
  async getFlagHistory(flagId: string): Promise<FeatureHistoryEntryWire[]> {
    const existing = await this.readRepo.findGlobalFlagById(flagId);
    if (!existing) throw new SuperadminFeatureNotFoundException(flagId);
    return this.readRepo.getFlagHistory(flagId);
  }
}
