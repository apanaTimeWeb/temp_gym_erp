// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_messages (Rules 39A, 58, 95, 115).
// FLOW: communication-messaging-center -> PlatformMessageEntity -> MASTER_DB.platform_messages.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import {
  PlatformMessageChannel,
  PlatformMessageStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.enums';

export { PlatformMessageChannel, PlatformMessageStatus };

/** Direct operational message log per gym tenant in MASTER_DB. */
@Entity({ name: 'platform_messages' })
export class PlatformMessageEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid', comment: 'FK to platform_gyms.id' })
  gymId!: string;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: PlatformMessageChannel,
    enumName: 'plat_msg_channel_enum',
    comment: 'Dispatch channel (EMAIL, SMS, WHATSAPP, IN_APP)',
  })
  channel!: PlatformMessageChannel;

  @Column({
    name: 'recipient',
    type: 'varchar',
    length: 254,
    comment: 'Server-derived destination contact (never returned raw in API responses)',
  })
  recipient!: string;

  @Column({
    name: 'subject',
    type: 'varchar',
    length: 200,
    default: '',
    comment: 'Message subject headline shown in Messaging Center table',
  })
  subject!: string;

  @Column({ name: 'body', type: 'text', comment: 'Sanitized plain-text message body' })
  body!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformMessageStatus,
    enumName: 'plat_msg_status_enum',
    default: PlatformMessageStatus.QUEUED,
    comment: 'Honest delivery state; stays QUEUED until worker confirms dispatch',
  })
  status!: PlatformMessageStatus;

  @Column({
    name: 'scheduled_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'Optional UTC scheduled send timestamp',
  })
  scheduledAt!: Date | null;

  @Column({
    name: 'sent_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC send timestamp set only after confirmed external delivery',
  })
  sentAt!: Date | null;
}
