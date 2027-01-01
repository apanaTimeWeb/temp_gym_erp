// RESPONSIBILITY: Parameterized read repository for MASTER_DB.public_contacts with soft-delete filtering (Rules 7, 29, 56).
// FLOW: Service/Controller -> PublicLandingContactReadRepository -> MASTER_DB -> DomainModel.

import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { PublicLandingContactNotFoundException } from '@/backend-public/public-modules/public-landing/landing-contact/contact-exceptions/public-landing-contact.exceptions';
import { PublicLandingContactMapper } from '@/backend-public/public-modules/public-landing/landing-contact/contact-mappers/public-landing-contact.mapper';
import { PublicLandingContactEntity } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact.entity';

import type { PublicLandingContactDomainModel } from '@/backend-public/public-modules/public-landing/landing-contact/contact-domain/public-landing-contact.domain';

/** Read-only repository for public_contacts (concern-split per Rule 7). */
@Injectable()
export class PublicLandingContactReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Finds a non-deleted contact inquiry by UUID, returning null if absent. */
  async findById(id: string): Promise<PublicLandingContactDomainModel | null> {
    const repo = (await this.masterDb.getDataSource()).getRepository(PublicLandingContactEntity);
    const entity = await repo.findOne({ where: { id, deletedAt: IsNull() } });
    return entity ? PublicLandingContactMapper.toDomain(entity) : null;
  }

  /** Finds a non-deleted contact inquiry by UUID or throws PublicLandingContactNotFoundException. */
  async findByIdOrThrow(id: string): Promise<PublicLandingContactDomainModel> {
    const record = await this.findById(id);
    if (!record) {
      throw new PublicLandingContactNotFoundException(id);
    }
    return record;
  }
}
