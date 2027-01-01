// RESPONSIBILITY: Declares local TypeScript interfaces for landing-contact persistence inputs (Rule 4).
// FLOW: DTO -> Orchestrator -> WriteRepository -> DomainModel.

import type { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';

/** Internal creation shape detached from HTTP DTOs (Rule 99). */
export interface PublicLandingContactCreateInput {
  readonly name: string;
  readonly email: string;
  readonly message: string;
  readonly status: PublicContactStatus;
}
