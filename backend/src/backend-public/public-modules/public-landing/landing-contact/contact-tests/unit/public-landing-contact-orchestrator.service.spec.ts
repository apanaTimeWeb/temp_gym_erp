// RESPONSIBILITY: Unit tests verifying sanitization, empty-after-sanitize rejection, normalized idempotency, outbox emission, and RAG PII safety (Rule 101).
// FLOW: Test DTO -> PublicLandingContactOrchestratorService -> verifies WriteRepo + outbox + strict null envelope.

import { HttpStatus } from '@nestjs/common';

import { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';
import { PublicLandingContactInvalidContentException } from '@/backend-public/public-modules/public-landing/landing-contact/contact-exceptions/public-landing-contact.exceptions';
import { mapPublicLandingContactToRag } from '@/backend-public/public-modules/public-landing/landing-contact/contact-mappers/public-landing-contact-rag.mapper';
import { PublicLandingContactOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-contact/contact-services/public-landing-contact-orchestrator.service';
import { createLandingContactTestHarness } from '@/backend-public/public-modules/public-landing/landing-contact/contact-tests/harness/landing-contact.harness';

import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

describe('PublicLandingContactOrchestratorService', () => {
  it('sanitizes HTML, lowercases email, hashes normalized idempotency payload, and emits outbox event atomically', async () => {
    const createContact = jest.fn().mockResolvedValue({
      id: 'c-1',
      name: 'Priya',
      email: 'priya@example.com',
      message: 'Hello xteam',
      status: PublicContactStatus.NEW,
      createdAt: new Date('2026-12-23T10:00:00.000Z'),
      updatedAt: new Date('2026-12-23T10:00:00.000Z'),
    });
    const enqueueSubmittedEvent = jest.fn().mockResolvedValue(undefined);
    const executeOnce = jest.fn(async (_input: unknown, fn: () => Promise<unknown>) => ({
      replayed: false,
      ...((await fn()) as { statusCode: number; body: Record<string, unknown> }),
    }));

    const moduleRef = await createLandingContactTestHarness({
      writeRepo: { createContact, enqueueSubmittedEvent },
      idempotency: { executeOnce: executeOnce as unknown as IdempotencyService['executeOnce'] },
    });
    const service = moduleRef.get(PublicLandingContactOrchestratorService);

    const res = await service.submitContact(
      {
        name: ' <b>Priya</b> ',
        email: ' Priya@Example.COM ',
        message: ' Hello <script>x</script>team ',
      },
      '550e8400-e29b-41d4-a716-446655440003',
    );

    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data).toBeNull();
    expect(Object.keys(res.body).sort()).toEqual(['data', 'message', 'requestId', 'success']);
    expect(executeOnce).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { name: 'Priya', email: 'priya@example.com', message: 'Hello xteam' },
      }),
      expect.any(Function),
    );
    expect(createContact).toHaveBeenCalledWith(
      {
        name: 'Priya',
        email: 'priya@example.com',
        message: 'Hello xteam',
        status: PublicContactStatus.NEW,
      },
      expect.any(Object),
    );
    expect(enqueueSubmittedEvent).toHaveBeenCalledTimes(1);
  });

  it('rejects name or message that becomes empty after stripping markup', async () => {
    const createContact = jest.fn();
    const moduleRef = await createLandingContactTestHarness({ writeRepo: { createContact } });
    const service = moduleRef.get(PublicLandingContactOrchestratorService);

    await expect(
      service.submitContact(
        { name: '<b></b>', email: 'priya@example.com', message: 'Hello' },
        '550e8400-e29b-41d4-a716-446655440004',
      ),
    ).rejects.toThrow(PublicLandingContactInvalidContentException);

    await expect(
      service.submitContact(
        { name: 'Priya', email: 'priya@example.com', message: '<script></script>' },
        '550e8400-e29b-41d4-a716-446655440005',
      ),
    ).rejects.toThrow(PublicLandingContactInvalidContentException);
    expect(createContact).not.toHaveBeenCalled();
  });

  it('omits raw sender email in RAG markdown projection', () => {
    const md = mapPublicLandingContactToRag({
      id: 'c-1',
      name: 'Priya',
      email: 'private@example.com',
      message: 'Pricing question',
      status: PublicContactStatus.NEW,
      createdAt: new Date('2026-12-23T10:00:00.000Z'),
      updatedAt: new Date('2026-12-23T10:00:00.000Z'),
    });
    expect(md).toContain('NEW');
    expect(md).not.toContain('private@example.com');
  });
});
