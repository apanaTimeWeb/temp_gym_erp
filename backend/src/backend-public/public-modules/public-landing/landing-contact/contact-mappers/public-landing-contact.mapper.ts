// RESPONSIBILITY: Pure mapper converting PublicLandingContactEntity <-> PublicLandingContactDomainModel (Rule 89).
// FLOW: Contact repository calls toDomain() -> Services remain free of ORM imports.

import type { PublicLandingContactDomainModel } from '@/backend-public/public-modules/public-landing/landing-contact/contact-domain/public-landing-contact.domain';
import type { PublicLandingContactEntity } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact.entity';

/** Pure bidirectional mapper for landing-contact (Rule 89). */
export class PublicLandingContactMapper {
  /** Translates ORM entity into pure domain object. */
  static toDomain(entity: PublicLandingContactEntity): PublicLandingContactDomainModel {
    return {
      id: entity.id,
      name: entity.name,
      email: entity.email,
      message: entity.message,
      status: entity.status,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
