// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.equipment (Rules 0G, 39A, 58, 72, 95).
// FLOW: admin-gyms/gyms-branches-directory -> EquipmentEntity (read by gyms-comparison under FCR-142).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical branch equipment lifecycle statuses (Rule 95). */
export enum EquipmentStatus {
  ACTIVE = 'ACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  RETIRED = 'RETIRED',
}

/** Authoritative tenant branch equipment inventory row. */
@Entity({ name: 'equipment' })
export class EquipmentEntity extends BaseBranchEntity {
  @Column({ name: 'name', type: 'varchar', length: 140 })
  name!: string;

  @Column({ name: 'asset_code', type: 'varchar', length: 64, nullable: true })
  assetCode!: string | null;

  @Column({ name: 'category', type: 'varchar', length: 64, default: 'GENERAL' })
  category!: string;

  @Column({ name: 'quantity', type: 'integer', default: 1 })
  quantity!: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: EquipmentStatus,
    enumName: 'equipment_status_enum',
    default: EquipmentStatus.ACTIVE,
  })
  status!: EquipmentStatus;
}
