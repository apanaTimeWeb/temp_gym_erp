// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.communication_automations (Rules 0G, 39A, 58).
// FLOW: manager-communications/communications-automations -> CommunicationAutomationEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Branch-scoped automated message trigger rules linked logically to campaign_templates. */
@Entity({ name: 'communication_automations' })
export class CommunicationAutomationEntity extends BaseBranchEntity {
  @Column({ name: 'trigger_event', type: 'varchar', length: 100 })
  triggerEvent!: string;

  @Column({ name: 'template_id', type: 'uuid', nullable: true })
  templateId!: string | null;

  @Column({ name: 'is_enabled', type: 'boolean', default: true })
  isEnabled!: boolean;
}
