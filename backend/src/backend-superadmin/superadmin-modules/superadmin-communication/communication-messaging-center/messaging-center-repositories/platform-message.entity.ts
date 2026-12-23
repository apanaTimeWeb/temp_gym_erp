// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_messages (Rules 39A, 58, 95).
// FLOW: communication-messaging-center -> PlatformMessageEntity -> MASTER_DB.platform_messages.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Channels for direct platform-to-tenant messages. */
export enum PlatformMessageChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP',
}

/** Delivery statuses for direct platform messages. */
export enum PlatformMessageStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

/** Direct operational message log per gym tenant. */
@Entity({ name: 'platform_messages' })
export class PlatformMessageEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({
    name: 'channel',
    type: 'enum',
    enum: PlatformMessageChannel,
    enumName: 'plat_msg_channel_enum',
  })
  channel!: PlatformMessageChannel;

  @Column({ name: 'recipient', type: 'varchar', length: 254 })
  recipient!: string;

  @Column({ name: 'body', type: 'text' })
  body!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformMessageStatus,
    enumName: 'plat_msg_status_enum',
    default: PlatformMessageStatus.QUEUED,
  })
  status!: PlatformMessageStatus;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt!: Date | null;
}
