// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.announcements (Rules 0G, 39A, 58).
// FLOW: admin-communication/communication-notices-and-announcements -> AnnouncementEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Gym-wide or branch-targeted notices and announcements. */
@Entity({ name: 'announcements' })
export class AnnouncementEntity extends BaseTenantEntity {
  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'body', type: 'text' })
  body!: string;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt!: Date | null;
}
