// RESPONSIBILITY: Pure domain aggregate representing a gym business-overview snapshot (Rule 78).
// FLOW: ReadRepo -> Mapper -> SuperadminGymDetailDomain -> wire payload.

import type { SuperadminGymDetailPayload } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Immutable domain object holding the verified gym detail projection. */
export class SuperadminGymDetailDomain {
  constructor(public readonly overview: SuperadminGymDetailPayload) {}
}
