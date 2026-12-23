// RESPONSIBILITY: Orchestrates atomic booking persistence + transactional outbox + durable idempotency (Rules 8A.1, 8B, 46, 103).
// FLOW: CommandController -> Orchestrator.submitBooking() -> sanitize & calendar/range validate -> IdempotencyService -> UnitOfWork -> WriteRepo.

import { HttpStatus, Injectable } from '@nestjs/common';

import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { PublicBookingStatus } from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';
import {
  PublicLandingBookingInvalidDateException,
  PublicLandingBookingInvalidNameException,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-exceptions/public-landing-booking.exceptions';
import { PublicLandingBookingMapper } from '@/backend-public/public-modules/public-landing/landing-booking/booking-mappers/public-landing-booking.mapper';
import { PublicLandingBookingWriteRepository } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking-write.repository';

import type { PublicLandingBookingCreateDto } from '@/backend-public/public-modules/public-landing/landing-booking/booking-dto/public-landing-booking-create.dto';

const CALENDAR_DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})T/;
const ONE_DAY_MS = 86_400_000;

/** Outcome returned to command controller indicating fresh persistence vs idempotent replay. */
export interface SubmitBookingResult {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: null; requestId: string };
}

/**
 * Validates ISO datetime string represents a real calendar day and is not in the past.
 * Uses a 24-hour UTC grace buffer so western timezones submitting their local "today" never hit false 400s.
 */
function parseAndValidateBookingDate(rawDate: string): Date {
  const datePart = CALENDAR_DATE_PREFIX.exec(rawDate);
  if (datePart) {
    const year = Number(datePart[1]);
    const month = Number(datePart[2]);
    const day = Number(datePart[3]);
    const calendarCheck = new Date(Date.UTC(year, month - 1, day));
    if (
      calendarCheck.getUTCFullYear() !== year ||
      calendarCheck.getUTCMonth() !== month - 1 ||
      calendarCheck.getUTCDate() !== day
    ) {
      throw new PublicLandingBookingInvalidDateException(
        'Booking date must be a real calendar date.',
      );
    }
  }

  const bookingDate = new Date(rawDate);
  if (Number.isNaN(bookingDate.getTime())) {
    throw new PublicLandingBookingInvalidDateException();
  }

  const minAllowedUtcDay = new Date(Date.now() - ONE_DAY_MS).toISOString().slice(0, 10);
  if (bookingDate.toISOString().slice(0, 10) < minAllowedUtcDay) {
    throw new PublicLandingBookingInvalidDateException('Booking date cannot be in the past.');
  }
  return bookingDate;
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
    const sanitizedName = sanitizePlainText(dto.name);
    if (sanitizedName.length === 0) {
      throw new PublicLandingBookingInvalidNameException();
    }

    const bookingDate = parseAndValidateBookingDate(dto.date);
    const normalizedEmail = normalizeEmail(dto.email);
    const normalizedPhone = normalizePhone(dto.phone);
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    const normalizedPayload = {
      name: sanitizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      date: bookingDate.toISOString(),
      type: dto.type,
    };

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: 'public-anonymous',
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/landing/bookings',
        idempotencyKey,
        payload: normalizedPayload,
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const booking = await this.writeRepo.createBooking(
            {
              name: sanitizedName,
              email: normalizedEmail,
              phone: normalizedPhone,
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
