// RESPONSIBILITY: Unit tests verifying sanitization, enum mapping, outbox emission, and error paths for landing-booking (Rule 101).
// FLOW: Test DTO -> PublicLandingBookingOrchestratorService -> verifies WriteRepo + outbox + strict null envelope.

import { HttpStatus } from '@nestjs/common';

import {
  PublicBookingStatus,
  PublicBookingType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';
import { PublicLandingBookingInvalidDateException } from '@/backend-public/public-modules/public-landing/landing-booking/booking-exceptions/public-landing-booking.exceptions';
import { mapPublicLandingBookingToRag } from '@/backend-public/public-modules/public-landing/landing-booking/booking-mappers/public-landing-booking-rag.mapper';
import { PublicLandingBookingOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-booking/booking-services/public-landing-booking-orchestrator.service';
import { createLandingBookingTestHarness } from '@/backend-public/public-modules/public-landing/landing-booking/booking-tests/harness/landing-booking.harness';

describe('PublicLandingBookingOrchestratorService', () => {
  it('sanitizes inputs, maps lowercase wire type to DB enum, and emits outbox event atomically', async () => {
    const createBooking = jest.fn().mockResolvedValue({
      id: 'b-1',
      name: 'alert(1)Aarav',
      email: 'aarav@example.com',
      phone: '+919876543210',
      bookingDate: new Date('2026-12-28T05:00:00.000Z'),
      bookingType: PublicBookingType.TRIAL,
      status: PublicBookingStatus.NEW,
      createdAt: new Date('2026-12-23T10:00:00.000Z'),
      updatedAt: new Date('2026-12-23T10:00:00.000Z'),
    });
    const enqueueSubmittedEvent = jest.fn().mockResolvedValue(undefined);

    const moduleRef = await createLandingBookingTestHarness({
      writeRepo: { createBooking, enqueueSubmittedEvent },
    });
    const service = moduleRef.get(PublicLandingBookingOrchestratorService);

    const result = await service.submitBooking(
      {
        name: '  <script>alert(1)</script>Aarav  ',
        email: '  AARAV@Example.COM ',
        phone: '9876543210',
        date: '2026-12-28T10:30:00+05:30',
        type: 'trial',
      },
      '550e8400-e29b-41d4-a716-446655440001',
    );

    expect(result.statusCode).toBe(HttpStatus.CREATED);
    expect(result.body.success).toBe(true);
    expect(result.body.data).toBeNull();
    expect(createBooking).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'alert(1)Aarav',
        email: 'aarav@example.com',
        phone: '9876543210',
        bookingType: PublicBookingType.TRIAL,
        status: PublicBookingStatus.NEW,
      }),
      expect.any(Object),
    );
    expect(enqueueSubmittedEvent).toHaveBeenCalledTimes(1);
  });

  it('rejects malformed dates fail-fast before entering transaction', async () => {
    const createBooking = jest.fn();
    const moduleRef = await createLandingBookingTestHarness({ writeRepo: { createBooking } });
    const service = moduleRef.get(PublicLandingBookingOrchestratorService);

    await expect(
      service.submitBooking(
        {
          name: 'Aarav',
          email: 'aarav@example.com',
          phone: '9876543210',
          date: 'not-a-date',
          type: 'class',
        },
        '550e8400-e29b-41d4-a716-446655440002',
      ),
    ).rejects.toThrow(PublicLandingBookingInvalidDateException);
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
