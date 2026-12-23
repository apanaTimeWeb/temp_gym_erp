// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_release_notes (Rules 39A, 58, 115).
// FLOW: platform-configuration-release-notes -> PlatformReleaseNoteEntity -> MASTER_DB.platform_release_notes.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Platform changelog and release notes table in MASTER_DB. */
@Entity({ name: 'platform_release_notes' })
export class PlatformReleaseNoteEntity extends BaseMasterEntity {
  @Column({ name: 'version', type: 'varchar', length: 32, comment: 'Unique active release tag' })
  version!: string;

  @Column({ name: 'title', type: 'varchar', length: 160, comment: 'Release announcement headline' })
  title!: string;

  @Column({ name: 'body', type: 'text', comment: 'Markdown release note content' })
  body!: string;

  @Column({
    name: 'published_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC publication timestamp (NULL = draft)',
  })
  publishedAt!: Date | null;
}
