// RESPONSIBILITY: Executes parameterized writes for MASTER_DB.public_contacts and events_outbox (Rules 7, 8A.1, 99).
// FLOW: ContactOrchestrator -> PublicLandingContactWriteRepository -> MASTER_DB + events_outbox atomically.

import { Injectable } from '@nestjs/common';

import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { PUBLIC_LANDING_CONTACT_EVENTS } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';
import { PublicLandingContactMapper } from '@/backend-public/public-modules/public-landing/landing-contact/contact-mappers/public-landing-contact.mapper';
import { PublicLandingContactEntity } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact.entity';

import type { PublicLandingContactDomainModel } from '@/backend-public/public-modules/public-landing/landing-contact/contact-domain/public-landing-contact.domain';
import type { PublicLandingContactCreateInput } from '@/backend-public/public-modules/public-landing/landing-contact/contact-types/public-landing-contact.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Intention-revealing write repository for MASTER_DB.public_contacts (Rule 99). */
@Injectable()
export class PublicLandingContactWriteRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Inserts a contact inquiry inside the active transaction EntityManager. */
  async createContact(
    input: PublicLandingContactCreateInput,
    manager?: EntityManager,
  ): Promise<PublicLandingContactDomainModel> {
    const repo = manager
      ? manager.getRepository(PublicLandingContactEntity)
      : (await this.masterDb.getDataSource()).getRepository(PublicLandingContactEntity);

    const entity = repo.create({
      name: input.name,
      email: input.email,
      message: input.message,
      status: input.status,
    });
    const saved = await repo.save(entity);
    return PublicLandingContactMapper.toDomain(saved);
  }

  /** Enqueues PUBLIC.CONTACT.SUBMITTED atomically inside the same DB transaction (Rule 8A.1). */
  async enqueueSubmittedEvent(
    manager: EntityManager,
    contact: PublicLandingContactDomainModel,
    correlationId: string,
  ): Promise<void> {
    const outboxRepo = manager.getRepository(EventsOutboxEntity);
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: PUBLIC_LANDING_CONTACT_EVENTS.SUBMITTED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: contact.id,
      correlationId,
      occurredAt: contact.createdAt,
      payload: {
        contactId: contact.id,
        status: contact.status,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await outboxRepo.insert(outboxPayload);
  }
}
