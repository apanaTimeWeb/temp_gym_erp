// RESPONSIBILITY: Unit tests verifying sanitization, calendar/range date checks, enum mapping, outbox emission, and error paths for landing-booking (Rule 101).
// FLOW: Test DTO -> PublicLandingBookingOrchestratorService -> verifies WriteRepo + outbox + strict null envelope.

import { HttpStatus } from '@nestjs/common';

import {
  PublicBookingStatus,
  PublicBookingType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';
import {
  PublicLandingBookingInvalidDateException,
  PublicLandingBookingInvalidNameException,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-exceptions/public-landing-booking.exceptions';
import { mapPublicLandingBookingToRag } from '@/backend-public/public-modules/public-landing/landing-booking/booking-mappers/public-landing-booking-rag.mapper';
import { PublicLandingBookingOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-booking/booking-services/public-landing-booking-orchestrator.service';
import { createLandingBookingTestHarness } from '@/backend-public/public-modules/public-landing/landing-booking/booking-tests/harness/landing-booking.harness';

import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

describe('PublicLandingBookingOrchestratorService', () => {
  const futureDateDay = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  const futureDateIso = `${futureDateDay}T10:30:00+05:30`;
  const futureDateUtc = new Date(futureDateIso).toISOString();

  it('sanitizes inputs, maps lowercase wire type to DB enum, and emits outbox event atomically', async () => {
    const createBooking = jest.fn().mockResolvedValue({
      id: 'b-1',
      name: 'Aarav',
      email: 'aarav@example.com',
      phone: '9876543210',
      bookingDate: new Date(futureDateUtc),
      bookingType: PublicBookingType.TRIAL,
      status: PublicBookingStatus.NEW,
      createdAt: new Date('2026-12-23T10:00:00.000Z'),
      updatedAt: new Date('2026-12-23T10:00:00.000Z'),
    });
    const enqueueSubmittedEvent = jest.fn().mockResolvedValue(undefined);
    const executeOnce = jest.fn(async (_input: unknown, fn: () => Promise<unknown>) => ({
      replayed: false,
      ...((await fn()) as { statusCode: number; body: Record<string, unknown> }),
    }));

    const moduleRef = await createLandingBookingTestHarness({
      writeRepo: { createBooking, enqueueSubmittedEvent },
      idempotency: { executeOnce: executeOnce as unknown as IdempotencyService['executeOnce'] },
    });
    const service = moduleRef.get(PublicLandingBookingOrchestratorService);

    const result = await service.submitBooking(
      {
        name: '  <script>alert(1)</script>Aarav  ',
        email: '  AARAV@Example.COM ',
        phone: '9876543210',
        date: futureDateIso,
        type: 'trial',
      },
      '550e8400-e29b-41d4-a716-446655440001',
    );

    expect(result.statusCode).toBe(HttpStatus.CREATED);
    expect(result.body.success).toBe(true);
    expect(result.body.data).toBeNull();
    expect(Object.keys(result.body).sort()).toEqual(['data', 'message', 'requestId', 'success']);
    expect(executeOnce).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: {
          name: 'Aarav',
          email: 'aarav@example.com',
          phone: '9876543210',
          date: futureDateUtc,
          type: 'trial',
        },
      }),
      expect.any(Function),
    );
    expect(createBooking).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Aarav',
        email: 'aarav@example.com',
        phone: '9876543210',
        bookingType: PublicBookingType.TRIAL,
        status: PublicBookingStatus.NEW,
      }),
      expect.any(Object),
    );
    expect(enqueueSubmittedEvent).toHaveBeenCalledTimes(1);
  });

  it('rejects malformed, rollover, and past dates fail-fast before entering transaction', async () => {
    const createBooking = jest.fn();
    const moduleRef = await createLandingBookingTestHarness({ writeRepo: { createBooking } });
    const service = moduleRef.get(PublicLandingBookingOrchestratorService);

    for (const badDate of ['not-a-date', '2026-02-30T00:00:00.000Z', '2020-01-01T00:00:00.000Z']) {
      await expect(
        service.submitBooking(
          {
            name: 'Aarav',
            email: 'aarav@example.com',
            phone: '9876543210',
            date: badDate,
            type: 'class',
          },
          '550e8400-e29b-41d4-a716-446655440002',
        ),
      ).rejects.toThrow(PublicLandingBookingInvalidDateException);
    }
    expect(createBooking).not.toHaveBeenCalled();
  });

  it('rejects visitor names that become empty after stripping HTML/control chars', async () => {
    const createBooking = jest.fn();
    const moduleRef = await createLandingBookingTestHarness({ writeRepo: { createBooking } });
    const service = moduleRef.get(PublicLandingBookingOrchestratorService);

    await expect(
      service.submitBooking(
        {
          name: '  <script></script>  ',
          email: 'aarav@example.com',
          phone: '9876543210',
          date: futureDateIso,
          type: 'trial',
        },
        '550e8400-e29b-41d4-a716-446655440003',
      ),
    ).rejects.toThrow(PublicLandingBookingInvalidNameException);
    expect(createBooking).not.toHaveBeenCalled();
  });

  it('projects RAG markdown without exposing raw email or phone PII', () => {
    const md = mapPublicLandingBookingToRag({
      id: 'b-1',
      name: 'Aarav',
      email: 'secret@example.com',
      phone: '9876543210',
      bookingDate: new Date('2026-12-28T05:00:00.000Z'),
      bookingType: PublicBookingType.MEMBERSHIP,
      status: PublicBookingStatus.NEW,
      createdAt: new Date('2026-12-23T10:00:00.000Z'),
      updatedAt: new Date('2026-12-23T10:00:00.000Z'),
    });
    expect(md).toContain('MEMBERSHIP');
    expect(md).not.toContain('secret@example.com');
    expect(md).not.toContain('9876543210');
  });
});
