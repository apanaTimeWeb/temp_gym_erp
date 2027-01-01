// RESPONSIBILITY: Atomic orchestrator queuing idempotent manager campaigns with authoritative DB recipient counts and outbox events (Rules 8, 41, 71, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> ApiSuccess<CommCampaignWire>.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import { MANAGER_COMM_COMPOSE_EVENTS } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose-events.constants';
import {
  COMPOSE_DEFAULTS,
  COMPOSE_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';
import {
  toChannelCode,
  toSegmentCode,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-domain/manager-communications-compose.domain';
import {
  ComposeInvalidRecipientCountException,
  ComposeMutationFailedException,
  ComposeSubjectRequiredException,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-exceptions/manager-communications-compose.exceptions';
import { toCommCampaignWire } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-mappers/manager-communications-compose.mapper';
import {
  ManagerCampaignChannel,
  ManagerCampaignSegment,
  ManagerCampaignStatus,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-campaign.entity';
import { ManagerCommComposeReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-read.repository';
import { ManagerCommComposeWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-write.repository';

import type { SendCampaignDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-write.dto';
import type { CommCampaignWire } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating orchestrator enforcing Rule 103 idempotency, DB audience counting, and honest SCHEDULED status. */
@Injectable()
export class ManagerCommComposeOrchestratorService {
  private readonly logger = new Logger(ManagerCommComposeOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: ManagerCommComposeReadRepository,
    private readonly writeRepo: ManagerCommComposeWriteRepository,
  ) {}

  /** Queues an outbound campaign draft strictly inside caller (gymId, branchId) scope. */
  async sendCampaign(
    actor: AuthenticatedActor,
    dto: SendCampaignDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<CommCampaignWire>>> {
    if (dto.channel === 'email' && (!dto.subject || dto.subject.trim().length === 0)) {
      throw new ComposeSubjectRequiredException();
    }

    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: `${gymId}:${branchId}`,
        endpoint: 'POST /api/v1/manager/communications/campaigns',
        idempotencyKey,
        payload: dto,
      },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const rawTz = await this.readRepo.findTenantTimezone(gymId, session.manager);
            const safeTz = isValidIanaTimezone(rawTz) ? rawTz : COMPOSE_DEFAULTS.TIMEZONE;
            const todayDate = formatDateInTimezone(new Date(), safeTz);

            let authoritativeCount: number;
            if (dto.segment === 'custom') {
              const branchMemberTotal = await this.readRepo.countBranchMembers(session.manager, gymId, branchId);
              if (dto.recipientCount > branchMemberTotal) {
                throw new ComposeInvalidRecipientCountException();
              }
              authoritativeCount = dto.recipientCount;
            } else {
              authoritativeCount = await this.readRepo.countSegmentRecipients(
                session.manager,
                gymId,
                branchId,
                dto.segment,
                todayDate,
              );
            }

            const now = new Date();
            const channelEnum = toChannelCode(dto.channel) as ManagerCampaignChannel;
            const segmentEnum = toSegmentCode(dto.segment) as ManagerCampaignSegment;
            const cleanSubject = dto.subject && dto.subject.trim().length > 0 ? dto.subject.trim() : null;

            const id = await this.writeRepo.insertCampaign(session.manager, {
              gymId,
              branchId,
              title: dto.title,
              channel: channelEnum,
              segment: segmentEnum,
              segmentLabel: dto.segmentLabel,
              subject: cleanSubject,
              message: dto.message,
              status: ManagerCampaignStatus.SCHEDULED,
              recipientCount: authoritativeCount,
              sentCount: 0,
              deliveredCount: 0,
              failedCount: 0,
              sentById: actor.userId,
              sentByName: COMPOSE_DEFAULTS.SENDER_LABEL,
              sentAt: now,
              scheduledAt: now,
            });

            // Omit raw message text and contact PII from durable outbox events & audit logs (Rules 30, 35).
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_COMM_COMPOSE_EVENTS.CAMPAIGN_QUEUED,
              gymId,
              branchId,
              aggregateId: id,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              newValue: {
                channel: channelEnum,
                segment: segmentEnum,
                recipientCount: authoritativeCount,
                status: ManagerCampaignStatus.SCHEDULED,
              },
              eventPayload: {
                campaignId: id,
                channel: channelEnum,
                segment: segmentEnum,
                recipientCount: authoritativeCount,
                status: ManagerCampaignStatus.SCHEDULED,
              },
            });

            const persisted = await this.readRepo.findCampaignById(gymId, branchId, id, session.manager);
            if (!persisted) throw new ComposeMutationFailedException();
            return toCommCampaignWire(persisted);
          });

          return {
            statusCode: HttpStatus.CREATED,
            body: {
              success: true,
              message: COMPOSE_MESSAGES.CAMPAIGN_QUEUED,
              data,
              requestId,
            },
          };
        } catch (error) {
          if (
            error instanceof ComposeSubjectRequiredException ||
            error instanceof ComposeInvalidRecipientCountException
          ) {
            throw error;
          }
          this.logger.error(
            `Compose campaign failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
          );
          throw new ComposeMutationFailedException();
        }
      },
    );
  }
}
