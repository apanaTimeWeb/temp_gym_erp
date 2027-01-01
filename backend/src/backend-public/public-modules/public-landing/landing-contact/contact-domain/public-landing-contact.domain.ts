// RESPONSIBILITY: Pure framework-free domain model for public contact inquiries (Rule 89).
// FLOW: ContactMapper converts ORM entity <-> PublicLandingContactDomainModel.

import type { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';

/** Pure domain model representing a public landing contact inquiry (zero ORM imports). */
export interface PublicLandingContactDomainModel {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly message: string;
  readonly status: PublicContactStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
