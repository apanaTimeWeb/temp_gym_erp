// RESPONSIBILITY: Contract & DTO integration tests for landing-booking controller, replay header, and strict envelope parity (Rules 3, 28, 103).
// FLOW: class-transformer/class-validator + CommandController -> verifies frontend PublicLandingNullApiResponseSchema & IDEMPOTENCY_HIT parity.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { PublicLandingBookingCommandController } from '@/backend-public/public-modules/public-landing/landing-booking/booking-controllers/public-landing-booking-command.controller';
import { PublicLandingBookingCreateDto } from '@/backend-public/public-modules/public-landing/landing-booking/booking-dto/public-landing-booking-create.dto';
import { createLandingBookingTestHarness } from '@/backend-public/public-modules/public-landing/landing-booking/booking-tests/harness/landing-booking.harness';

import type { Response } from 'express';

describe('PublicLandingBooking contract & replay integration', () => {
  const futureDateIso = new Date(Date.now() + 7 * 86_400_000).toISOString();

  it('trims DTO fields and rejects whitespace-only name or date missing timezone offset', async () => {
    const whitespace = plainToInstance(PublicLandingBookingCreateDto, {
      name: '   ',
      email: 'user@example.com',
      phone: '9876543210',
      date: futureDateIso,
      type: 'trial',
    });
    expect((await validate(whitespace)).some((e) => e.property === 'name')).toBe(true);

    const noOffset = plainToInstance(PublicLandingBookingCreateDto, {
      name: 'Member One',
      email: 'user@example.com',
      phone: '9876543210',
      date: futureDateIso.slice(0, 10),
      type: 'trial',
    });
    expect((await validate(noOffset)).some((e) => e.property === 'date')).toBe(true);

    const valid = plainToInstance(PublicLandingBookingCreateDto, {
      name: '  Member One  ',
      email: '  user@example.com  ',
      phone: '9876543210',
      date: futureDateIso,
      type: 'membership',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.name).toBe('Member One');
    expect(valid.email).toBe('user@example.com');
  });

  it('sets HTTP 201 and X-Cache: IDEMPOTENCY_HIT on replayed key without statusCode inside 2xx body', async () => {
    const replayBody = {
      success: true as const,
      message: 'Booking request submitted successfully.',
      data: null,
      requestId: '550e8400-e29b-41d4-a716-446655440099',
    };
    const moduleRef = await createLandingBookingTestHarness({
      writeRepo: {},
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: HttpStatus.CREATED,
          body: replayBody,
        }),
      },
    });
    const controller = moduleRef.get(PublicLandingBookingCommandController);
    const status = jest.fn();
    const setHeader = jest.fn();
    const mockRes = { status, setHeader } as unknown as Response;

    const body = await controller.createBooking(
      {
        name: 'Member One',
        email: 'member@example.com',
        phone: '9876543210',
        date: futureDateIso,
        type: 'trial',
      },
      undefined,
      '550e8400-e29b-41d4-a716-446655440001',
      mockRes,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
    expect(body).toEqual(replayBody);
    expect('statusCode' in body).toBe(false);
  });
});
