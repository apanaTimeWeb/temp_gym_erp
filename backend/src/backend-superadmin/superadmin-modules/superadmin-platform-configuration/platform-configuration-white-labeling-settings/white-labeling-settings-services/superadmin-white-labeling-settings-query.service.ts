// RESPONSIBILITY: CQRS read service listing active white-label domains (Rule 75).
// FLOW: QueryController -> SuperadminWhiteLabelQueryService -> ReadRepo -> WhiteLabelDomainWire[].

import { Injectable } from '@nestjs/common';

import { SuperadminWhiteLabelMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-mappers/superadmin-white-labeling-settings.mapper';
import { SuperadminWhiteLabelReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/superadmin-white-labeling-settings-read.repository';

import type { SuperadminWhiteLabelListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-dto/superadmin-white-labeling-settings.dto';
import type { WhiteLabelDomainWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';

/** Read service for GET /api/v1/superadmin/white-labeling/domains. */
@Injectable()
export class SuperadminWhiteLabelQueryService {
  constructor(private readonly readRepo: SuperadminWhiteLabelReadRepository) {}

  /** Returns filtered active custom domains mapped to FE wire schema. */
  async listDomains(query: SuperadminWhiteLabelListQueryDto): Promise<WhiteLabelDomainWire[]> {
    const models = await this.readRepo.listDomains({
      search: query.search,
      status: query.status,
    });
    return models.map((model) => SuperadminWhiteLabelMapper.toWire(model));
  }
}
