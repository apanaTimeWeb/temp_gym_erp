// RESPONSIBILITY: Executes parameterized read queries for MASTER_DB.public_bookings with soft-delete exclusion (Rules 7, 29, 56).
// FLOW: QueryController/Service -> PublicLandingBookingReadRepository -> MASTER_DB -> DomainModel.

import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { PublicLandingBookingNotFoundException } from '@/backend-public/public-modules/public-landing/landing-booking/booking-exceptions/public-landing-booking.exceptions';
import { PublicLandingBookingMapper } from '@/backend-public/public-modules/public-landing/landing-booking/booking-mappers/public-landing-booking.mapper';
import { PublicLandingBookingEntity } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking.entity';

import type { PublicLandingBookingDomainModel } from '@/backend-public/public-modules/public-landing/landing-booking/booking-domain/public-landing-booking.domain';

/**
 * Read-only repository for public_bookings (concern-split per Rule 7).
 */
@Injectable()
export class PublicLandingBookingReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /**
   * Finds a non-deleted booking by UUID, returning null if absent (Rule 56).
   */
  async findById(id: string): Promise<PublicLandingBookingDomainModel | null> {
    const repo = (await this.masterDb.getDataSource()).getRepository(PublicLandingBookingEntity);
    const entity = await repo.findOne({ where: { id, deletedAt: IsNull() } });
    return entity ? PublicLandingBookingMapper.toDomain(entity) : null;
  }

  /**
   * Finds a non-deleted booking by UUID or throws PublicLandingBookingNotFoundException (Rule 56).
   */
  async findByIdOrThrow(id: string): Promise<PublicLandingBookingDomainModel> {
    const record = await this.findById(id);
    if (!record) {
      throw new PublicLandingBookingNotFoundException(id);
    }
    return record;
  }
}
