// RESPONSIBILITY: Contract & DTO integration tests for landing-contact controller, replay header, and strict envelope parity (Rules 3, 28, 103).
// FLOW: class-transformer/class-validator + CommandController -> verifies frontend PublicLandingNullApiResponseSchema & IDEMPOTENCY_HIT parity.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { PublicLandingContactCommandController } from '@/backend-public/public-modules/public-landing/landing-contact/contact-controllers/public-landing-contact-command.controller';
import { PublicLandingContactCreateDto } from '@/backend-public/public-modules/public-landing/landing-contact/contact-dto/public-landing-contact-create.dto';
import { createLandingContactTestHarness } from '@/backend-public/public-modules/public-landing/landing-contact/contact-tests/harness/landing-contact.harness';

import type { Response } from 'express';

describe('PublicLandingContact contract & replay integration', () => {
  it('trims DTO strings and rejects whitespace-only name or message', async () => {
    const emptyMsg = plainToInstance(PublicLandingContactCreateDto, {
      name: 'Priya',
      email: 'priya@example.com',
      message: '   ',
    });
    expect((await validate(emptyMsg)).some((e) => e.property === 'message')).toBe(true);

    const valid = plainToInstance(PublicLandingContactCreateDto, {
      name: '  Priya  ',
      email: '  priya@example.com  ',
      message: '  Pricing info  ',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.name).toBe('Priya');
    expect(valid.message).toBe('Pricing info');
  });

  it('sets HTTP 201 and X-Cache: IDEMPOTENCY_HIT on replayed key without statusCode inside 2xx body', async () => {
    const replayBody = {
      success: true as const,
      message: 'Contact inquiry submitted successfully.',
      data: null,
      requestId: '550e8400-e29b-41d4-a716-446655440098',
    };
    const moduleRef = await createLandingContactTestHarness({
      writeRepo: {},
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: HttpStatus.CREATED,
          body: replayBody,
        }),
      },
    });
    const controller = moduleRef.get(PublicLandingContactCommandController);
    const status = jest.fn();
    const setHeader = jest.fn();
    const mockRes = { status, setHeader } as unknown as Response;

    const body = await controller.createContact(
      { name: 'Priya', email: 'priya@example.com', message: 'Hello' },
      '550e8400-e29b-41d4-a716-446655440010',
      undefined,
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
