// RESPONSIBILITY: Implements unit tests verifying sanitization, outbox emission, and RAG PII safety for landing-contact (Rule 101).
// FLOW: Test DTO -> PublicLandingContactOrchestratorService -> verifies WriteRepo + outbox + strict null envelope.

import { HttpStatus } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';
import { mapPublicLandingContactToRag } from '@/backend-public/public-modules/public-landing/landing-contact/contact-mappers/public-landing-contact-rag.mapper';
import { PublicLandingContactWriteRepository } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact-write.repository';
import { PublicLandingContactOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-contact/contact-services/public-landing-contact-orchestrator.service';

describe('PublicLandingContactOrchestratorService', () => {
  it('sanitizes HTML, lowercases email, persists contact, and emits outbox event atomically', async () => {
    const createContact = jest.fn().mockResolvedValue({
      id: 'c-1',
      name: 'Priya',
      email: 'priya@example.com',
      message: 'Hello team',
      status: PublicContactStatus.NEW,
      createdAt: new Date('2026-12-23T10:00:00.000Z'),
      updatedAt: new Date('2026-12-23T10:00:00.000Z'),
    });
    const enqueueSubmittedEvent = jest.fn().mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        PublicLandingContactOrchestratorService,
        {
          provide: PublicLandingContactWriteRepository,
          useValue: { createContact, enqueueSubmittedEvent },
        },
        {
          provide: IdempotencyService,
          useValue: {
            executeOnce: async (_input: unknown, fn: () => Promise<unknown>) => ({
              replayed: false,
              ...((await fn()) as { statusCode: number; body: Record<string, unknown> }),
            }),
          },
        },
        {
          provide: UnitOfWorkService,
          useValue: {
            execute: async (_ds: unknown, fn: (s: { manager: object }) => Promise<unknown>) =>
              fn({ manager: {} }),
          },
        },
        { provide: MasterDataSourceProvider, useValue: { getDataSource: async () => ({}) } },
        {
          provide: TenantContextService,
          useValue: { getRequestId: () => '550e8400-e29b-41d4-a716-446655440098' },
        },
      ],
    }).compile();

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
