// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.communication_automations (Rules 0G, 39A, 39B, 58, 95).
// FLOW: manager-communications/communications-automations -> CommunicationAutomationEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Delivery channel enum aligned 1:1 with frontend commChannelSchema. */
export enum CommAutomationChannel {
  WHATSAPP = 'whatsapp',
  EMAIL = 'email',
}

/** Supported trigger types aligned 1:1 with frontend commAutomationTypeSchema. */
export enum CommAutomationType {
  BIRTHDAY = 'birthday',
  ANNIVERSARY = 'anniversary',
}

/** Branch-scoped automated message trigger rules linked to optional campaign_templates. */
@Entity({ name: 'communication_automations' })
export class CommunicationAutomationEntity extends BaseBranchEntity {
  @Column({
    name: 'trigger_event',
    type: 'varchar',
    length: 100,
    comment: 'Trigger event identifier (birthday | anniversary; wire field type).',
  })
  triggerEvent!: string;

  @Column({
    name: 'template_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional same-DB FK reference to TENANT_DB.campaign_templates(id).',
  })
  templateId!: string | null;

  @Column({
    name: 'title',
    type: 'varchar',
    length: 120,
    default: '',
    comment: 'Human-readable automation rule title.',
  })
  title!: string;

  @Column({
    name: 'description',
    type: 'varchar',
    length: 500,
    default: '',
    comment: 'Concise operational description of when and how the automation runs.',
  })
  description!: string;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: CommAutomationChannel,
    enumName: 'comm_auto_channel_enum',
    default: CommAutomationChannel.WHATSAPP,
    comment: 'Delivery channel enum (whatsapp | email).',
  })
  channel!: CommAutomationChannel;

  @Column({
    name: 'message_template',
    type: 'text',
    default: '',
    comment: 'Sanitized message template text supporting {name} placeholder.',
  })
  messageTemplate!: string;

  @Column({
    name: 'send_time',
    type: 'varchar',
    length: 5,
    default: '09:00',
    comment: '24-hour HH:mm scheduled dispatch time in tenant business timezone.',
  })
  sendTime!: string;

  @Column({
    name: 'is_enabled',
    type: 'boolean',
    default: true,
    comment: 'Whether the automation rule is actively enabled (wire field enabled).',
  })
  isEnabled!: boolean;

  @Column({
    name: 'updated_by_id',
    type: 'uuid',
    nullable: true,
    comment: 'Logical actor UUID from MASTER_DB JWT who last edited the rule (no cross-DB FK, Rule 39B).',
  })
  updatedById!: string | null;
}
