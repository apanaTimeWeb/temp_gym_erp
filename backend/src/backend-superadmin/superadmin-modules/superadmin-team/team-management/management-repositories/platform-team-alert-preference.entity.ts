// RESPONSIBILITY: Authoritative TypeORM entity for MASTER_DB.platform_team_alert_preferences (Rules 39A, 58, 60, 100).
// FLOW: team-management read/write repos -> PlatformTeamAlertPreferenceEntity.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Durable operational alert preferences table backing GET/PATCH /api/v1/superadmin/team(/alerts). */
@Entity({ name: 'platform_team_alert_preferences' })
export class PlatformTeamAlertPreferenceEntity extends BaseMasterEntity {
  @Column({
    name: 'name',
    type: 'varchar',
    length: 120,
    comment: 'Unique stable alert rule name.',
  })
  name!: string;

  @Column({
    name: 'channel',
    type: 'varchar',
    length: 40,
    comment: 'Notification delivery channel label.',
  })
  channel!: string;

  @Column({
    name: 'threshold',
    type: 'varchar',
    length: 80,
    comment: 'Trigger threshold label shown in operator console.',
  })
  threshold!: string;

  @Column({
    name: 'enabled',
    type: 'boolean',
    default: true,
    comment: 'Whether this operational alert rule is enabled.',
  })
  enabled!: boolean;
}
