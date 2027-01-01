// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.announcements (Rules 0G, 39A, 58).
// FLOW: admin-communication/communication-notices-and-announcements -> AnnouncementEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Canonical announcement priority enum (Rule 95). */
export enum AnnouncementPriority {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

/** Canonical announcement lifecycle status enum (Rule 95). */
export enum AnnouncementStatus {
  ACTIVE = 'ACTIVE',
  SCHEDULED = 'SCHEDULED',
  EXPIRED = 'EXPIRED',
  DRAFT = 'DRAFT',
}

/** Allowed admin-scoped audiences (cross-gym MANAGERS explicitly forbidden). */
export enum AnnouncementAudience {
  ALL = 'ALL',
  MEMBERS = 'MEMBERS',
  TRAINERS = 'TRAINERS',
  STAFF = 'STAFF',
}

/** Gym-wide or branch-targeted notices and announcements. */
@Entity({ name: 'announcements' })
export class AnnouncementEntity extends BaseTenantEntity {
  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'body', type: 'text' })
  body!: string;

  @Column({ name: 'priority', type: 'varchar', length: 16, default: AnnouncementPriority.MEDIUM })
  priority!: AnnouncementPriority;

  @Column({ name: 'status', type: 'varchar', length: 16, default: AnnouncementStatus.ACTIVE })
  status!: AnnouncementStatus;

  @Column({ name: 'audience', type: 'text', array: true, default: () => "ARRAY['ALL']::text[]" })
  audience!: AnnouncementAudience[];

  @Column({ name: 'target_branch_ids', type: 'uuid', array: true, default: () => 'ARRAY[]::uuid[]' })
  targetBranchIds!: string[];

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt!: Date | null;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @Column({ name: 'is_pinned', type: 'boolean', default: false })
  isPinned!: boolean;

  @Column({ name: 'view_count', type: 'integer', default: 0 })
  viewCount!: number;

  @Column({ name: 'acknowledged_count', type: 'integer', default: 0 })
  acknowledgedCount!: number;

  @Column({ name: 'created_by_user_id', type: 'uuid', nullable: true })
  createdByUserId!: string | null;

  @Column({ name: 'created_by_name', type: 'varchar', length: 120, nullable: true })
  createdByName!: string | null;
}
