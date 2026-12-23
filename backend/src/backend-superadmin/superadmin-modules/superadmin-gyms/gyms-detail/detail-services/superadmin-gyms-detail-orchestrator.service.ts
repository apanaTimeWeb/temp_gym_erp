// RESPONSIBILITY: Orchestrates gym business-overview lookup matching SuperadminGymDetailDataSchema (Rule 8B).
// FLOW: QueryController -> Orchestrator -> ReadRepository -> Mapper -> SuperadminGymDetailPayload.

import { Injectable } from '@nestjs/common';

import { SuperadminGymDetailDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-domain/superadmin-gyms-detail.domain';
import { SuperadminGymDetailNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-exceptions/superadmin-gyms-detail.exceptions';
import { SuperadminGymsDetailMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-mappers/superadmin-gyms-detail.mapper';
import { SuperadminGymsDetailReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-repositories/superadmin-gyms-detail-read.repository';

import type { SuperadminGymDetailPayload } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Orchestrator owning single-gym read aggregation without sibling imports. */
@Injectable()
export class SuperadminGymsDetailOrchestratorService {
  constructor(private readonly readRepo: SuperadminGymsDetailReadRepository) {}

  /** Loads gym overview and recent lifecycle trail or throws 404. */
  async getBusinessOverview(gymId: string): Promise<SuperadminGymDetailPayload> {
    const { gym, activities } = await this.readRepo.fetchGymOverviewRows(gymId);
    if (!gym) {
      throw new SuperadminGymDetailNotFoundException(gymId);
    }
    const domain = new SuperadminGymDetailDomain(
      SuperadminGymsDetailMapper.toPayload(gym, activities),
    );
    return domain.overview;
  }
}
