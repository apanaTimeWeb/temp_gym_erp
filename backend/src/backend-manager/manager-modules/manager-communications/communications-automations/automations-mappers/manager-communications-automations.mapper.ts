// RESPONSIBILITY: Bidirectional Entity <-> Domain <-> Wire mappers for communications-automations (Rules 34, 89).
// FLOW: ReadRepo -> CommunicationAutomationEntity -> toCommAutomationDomain() -> toCommAutomationWire() -> ApiSuccess<T>.

import { normalizeAutomationType } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-domain/manager-communications-automations.domain';

import type { CommAutomationDomainModel } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-domain/manager-communications-automations.domain';
import type { CommunicationAutomationEntity } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';
import type { CommAutomationWire } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';

/** Converts persisted TypeORM CommunicationAutomationEntity into pure framework-free domain model. */
export function toCommAutomationDomain(entity: CommunicationAutomationEntity): CommAutomationDomainModel {
  return {
    id: entity.id,
    gymId: entity.gymId,
    branchId: entity.branchId,
    type: normalizeAutomationType(entity.triggerEvent),
    templateId: entity.templateId ?? null,
    title: entity.title,
    description: entity.description,
    channel: entity.channel,
    messageTemplate: entity.messageTemplate,
    sendTime: entity.sendTime,
    enabled: Boolean(entity.isEnabled),
    updatedById: entity.updatedById ?? null,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

/** Projects CommAutomationDomainModel into wire JSON matching frontend commAutomationSchema 1:1. */
export function toCommAutomationWire(domain: CommAutomationDomainModel): CommAutomationWire {
  return {
    id: domain.id,
    type: domain.type,
    title: domain.title,
    description: domain.description,
    enabled: domain.enabled,
    channel: domain.channel,
    messageTemplate: domain.messageTemplate,
    sendTime: domain.sendTime,
  };
}
