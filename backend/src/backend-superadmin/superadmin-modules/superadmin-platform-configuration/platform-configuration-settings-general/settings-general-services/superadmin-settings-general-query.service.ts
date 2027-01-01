// RESPONSIBILITY: CQRS read service returning redacted settings list and DB-backed governance buckets (Rules 53, 75).
// FLOW: QueryController -> SuperadminSettingsGeneralQueryService -> ReadRepo -> redacted wire payloads.

import { Injectable } from '@nestjs/common';

import { buildGovernanceBuckets } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-domain/superadmin-settings-general.domain';
import { SuperadminSettingsGeneralMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-mappers/superadmin-settings-general.mapper';
import { SuperadminSettingsGeneralReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/superadmin-settings-general-read.repository';

import type {
  PlatformSettingWire,
  SettingsGovernanceOverviewWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';

/** Read service for GET /api/v1/superadmin/settings and /governance. */
@Injectable()
export class SuperadminSettingsGeneralQueryService {
  constructor(private readonly readRepo: SuperadminSettingsGeneralReadRepository) {}

  /** Returns all active settings with sensitive values redacted to ''. */
  async listSettings(): Promise<PlatformSettingWire[]> {
    const models = await this.readRepo.listSettings();
    return models.map((model) => SuperadminSettingsGeneralMapper.toWire(model));
  }

  /** Returns real settings grouped into governance buckets with zero secrets exposed. */
  async getGovernanceOverview(): Promise<SettingsGovernanceOverviewWire> {
    const models = await this.readRepo.listSettings();
    return buildGovernanceBuckets(models);
  }
}
