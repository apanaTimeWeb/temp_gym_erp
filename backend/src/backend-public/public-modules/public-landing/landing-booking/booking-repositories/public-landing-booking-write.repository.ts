// RESPONSIBILITY: Executes parameterized write mutations for MASTER_DB.public_bookings and transactional outbox (Rules 7, 8A.1, 99).
// FLOW: BookingOrchestrator -> PublicLandingBookingWriteRepository -> MASTER_DB + events_outbox atomically.

import { Injectable } from '@nestjs/common';

import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { PUBLIC_LANDING_BOOKING_EVENTS } from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';
import { PublicLandingBookingMapper } from '@/backend-public/public-modules/public-landing/landing-booking/booking-mappers/public-landing-booking.mapper';
import { PublicLandingBookingEntity } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking.entity';

import type { PublicLandingBookingDomainModel } from '@/backend-public/public-modules/public-landing/landing-booking/booking-domain/public-landing-booking.domain';
import type { PublicLandingBookingCreateInput } from '@/backend-public/public-modules/public-landing/landing-booking/booking-types/public-landing-booking.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/**
 * Intention-revealing write repository for MASTER_DB.public_bookings (Rule 99 — zero exposed generic save()).
 */
@Injectable()
export class PublicLandingBookingWriteRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /**
   * Inserts a booking record inside the provided transaction EntityManager (or MASTER_DB default).
   */
  async createBooking(
    input: PublicLandingBookingCreateInput,
    manager?: EntityManager,
  ): Promise<PublicLandingBookingDomainModel> {
    const repo = manager
      ? manager.getRepository(PublicLandingBookingEntity)
      : (await this.masterDb.getDataSource()).getRepository(PublicLandingBookingEntity);

    const entity = repo.create({
      name: input.name,
      email: input.email,
      phone: input.phone,
      bookingDate: input.bookingDate,
      bookingType: input.bookingType,
      status: input.status,
    });
    const saved = await repo.save(entity);
    return PublicLandingBookingMapper.toDomain(saved);
  }

  /**
   * Persists PUBLIC.BOOKING.SUBMITTED atomically inside the same DB transaction (Rule 8A.1).
   */
  async enqueueSubmittedEvent(
    manager: EntityManager,
    booking: PublicLandingBookingDomainModel,
    correlationId: string,
  ): Promise<void> {
    const outboxRepo = manager.getRepository(EventsOutboxEntity);
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: PUBLIC_LANDING_BOOKING_EVENTS.SUBMITTED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: booking.id,
      correlationId,
      occurredAt: booking.createdAt,
      payload: {
        bookingId: booking.id,
        bookingType: booking.bookingType,
        status: booking.status,
        bookingDate: booking.bookingDate.toISOString(),
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await outboxRepo.insert(outboxPayload);
  }
}
