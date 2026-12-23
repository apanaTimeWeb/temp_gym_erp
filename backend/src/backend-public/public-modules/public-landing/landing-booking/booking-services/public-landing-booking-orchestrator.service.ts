// RESPONSIBILITY: Orchestrates atomic booking persistence + transactional outbox + durable idempotency (Rules 8A.1, 8B, 46, 103).
// FLOW: CommandController -> Orchestrator.submitBooking() -> IdempotencyService -> UnitOfWork -> WriteRepo (booking + outbox).

import { HttpStatus, Injectable } from '@nestjs/common';

import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { PublicBookingStatus } from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';
import { PublicLandingBookingInvalidDateException } from '@/backend-public/public-modules/public-landing/landing-booking/booking-exceptions/public-landing-booking.exceptions';
import { PublicLandingBookingMapper } from '@/backend-public/public-modules/public-landing/landing-booking/booking-mappers/public-landing-booking.mapper';
import { PublicLandingBookingWriteRepository } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking-write.repository';

import type { PublicLandingBookingCreateDto } from '@/backend-public/public-modules/public-landing/landing-booking/booking-dto/public-landing-booking-create.dto';

/** Outcome returned to command controller indicating fresh persistence vs idempotent replay. */
export interface SubmitBookingResult {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: null; requestId: string };
}

/**
 * Orchestrator owning the atomic MASTER_DB transaction for POST /api/v1/landing/bookings.
 */
@Injectable()
export class PublicLandingBookingOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly writeRepo: PublicLandingBookingWriteRepository,
  ) {}

  /**
   * Sanitizes, validates, deduplicates (Rule 103), persists, and enqueues outbox event atomically.
   */
  async submitBooking(
    dto: PublicLandingBookingCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<SubmitBookingResult> {
    const bookingDate = new Date(dto.date);
    if (Number.isNaN(bookingDate.getTime())) {
      throw new PublicLandingBookingInvalidDateException();
    }

    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: 'public-anonymous',
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/landing/bookings',
        idempotencyKey,
        payload: dto,
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const booking = await this.writeRepo.createBooking(
            {
              name: sanitizePlainText(dto.name),
              email: normalizeEmail(dto.email),
              phone: normalizePhone(dto.phone),
              bookingDate,
              bookingType: PublicLandingBookingMapper.toDbBookingType(dto.type),
              status: PublicBookingStatus.NEW,
            },
            session.manager,
          );
          await this.writeRepo.enqueueSubmittedEvent(session.manager, booking, requestId);
        });

        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true as const,
            message: 'Booking request submitted successfully.',
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
