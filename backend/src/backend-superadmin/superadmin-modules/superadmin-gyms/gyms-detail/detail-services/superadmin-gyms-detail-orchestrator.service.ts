// RESPONSIBILITY: Orchestrates live gym business-overview lookup matching SuperadminGymDetailDataSchema (Rules 8B, 80).
// FLOW: QueryController -> Orchestrator -> ReadRepository -> Mapper -> SuperadminGymDetailPayload.

import { Injectable } from '@nestjs/common';

import { SuperadminGymDetailDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-domain/superadmin-gyms-detail.domain';
import { SuperadminGymDetailNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-exceptions/superadmin-gyms-detail.exceptions';
import { SuperadminGymsDetailMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-mappers/superadmin-gyms-detail.mapper';
import { SuperadminGymsDetailReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-repositories/superadmin-gyms-detail-read.repository';

import type { SuperadminGymDetailPayload } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Orchestrator owning single-gym read aggregation without sibling TS imports. */
@Injectable()
export class SuperadminGymsDetailOrchestratorService {
  constructor(private readonly readRepo: SuperadminGymsDetailReadRepository) {}

  /**
   * Loads live gym overview and cross-domain MASTER_DB summaries or throws 404.
   * @param gymId - Validated target platform_gyms UUID.
   * @returns Mapped SuperadminGymDetailPayload.
   * @throws SuperadminGymDetailNotFoundException when gym row is missing or soft-deleted.
   */
  async getBusinessOverview(gymId: string): Promise<SuperadminGymDetailPayload> {
    const bundle = await this.readRepo.fetchGymOverviewRows(gymId);
    if (!bundle.gym) {
      throw new SuperadminGymDetailNotFoundException(gymId);
    }
    const domain = new SuperadminGymDetailDomain(SuperadminGymsDetailMapper.toPayload(bundle));
    return domain.overview;
  }
}
