// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_release_notes (Rules 39A, 58).
// FLOW: platform-configuration-release-notes -> PlatformReleaseNoteEntity.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Platform changelog and release notes table. */
@Entity({ name: 'platform_release_notes' })
export class PlatformReleaseNoteEntity extends BaseMasterEntity {
  @Column({ name: 'version', type: 'varchar', length: 32 })
  version!: string;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'body', type: 'text' })
  body!: string;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt!: Date | null;
}
