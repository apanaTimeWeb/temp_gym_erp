// RESPONSIBILITY: Orchestrates atomic contact inquiry persistence, outbox emission, and durable idempotency (Rules 8A.1, 8B, 46, 103).
// FLOW: CommandController -> Orchestrator.submitContact() -> sanitize -> IdempotencyService -> UnitOfWork -> WriteRepo.

import { HttpStatus, Injectable } from '@nestjs/common';

import { normalizeEmail, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';
import { PublicLandingContactInvalidContentException } from '@/backend-public/public-modules/public-landing/landing-contact/contact-exceptions/public-landing-contact.exceptions';
import { PublicLandingContactWriteRepository } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact-write.repository';

import type { PublicLandingContactCreateDto } from '@/backend-public/public-modules/public-landing/landing-contact/contact-dto/public-landing-contact-create.dto';

/** Outcome returned to command controller distinguishing fresh write vs idempotent replay. */
export interface SubmitContactResult {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: null; requestId: string };
}

/** Orchestrator owning atomic MASTER_DB writes for POST /api/v1/landing/contact. */
@Injectable()
export class PublicLandingContactOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly writeRepo: PublicLandingContactWriteRepository,
  ) {}

  /** Sanitizes, deduplicates (Rule 103), persists contact inquiry, and enqueues outbox event atomically. */
  async submitContact(
    dto: PublicLandingContactCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<SubmitContactResult> {
    const sanitizedName = sanitizePlainText(dto.name);
    if (sanitizedName.length === 0) {
      throw new PublicLandingContactInvalidContentException('name');
    }
    const sanitizedMessage = sanitizePlainText(dto.message);
    if (sanitizedMessage.length === 0) {
      throw new PublicLandingContactInvalidContentException('message');
    }
    const normalizedEmail = normalizeEmail(dto.email);
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    const normalizedPayload = {
      name: sanitizedName,
      email: normalizedEmail,
      message: sanitizedMessage,
    };

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: 'public-anonymous',
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/landing/contact',
        idempotencyKey,
        payload: normalizedPayload,
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const contact = await this.writeRepo.createContact(
            {
              name: sanitizedName,
              email: normalizedEmail,
              message: sanitizedMessage,
              status: PublicContactStatus.NEW,
            },
            session.manager,
          );
          await this.writeRepo.enqueueSubmittedEvent(session.manager, contact, requestId);
        });

        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true as const,
            message: 'Contact inquiry submitted successfully.',
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
