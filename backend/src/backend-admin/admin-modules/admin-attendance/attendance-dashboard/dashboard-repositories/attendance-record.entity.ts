// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.attendance_records (Rules 0G, 39A, 58, 71, 95).
// FLOW: admin-attendance/attendance-dashboard -> AttendanceRecordEntity (single owner for admin/manager/trainer).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Subject category discriminator for attendance check-ins. */
export enum AttendanceSubjectType {
  MEMBER = 'MEMBER',
  STAFF = 'STAFF',
}

/** Attendance check-in status enum. */
export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
}

/** Authoritative tenant attendance entity anchored on tenant-TZ attendance_date YYYY-MM-DD (Rule 71). */
@Entity({ name: 'attendance_records' })
export class AttendanceRecordEntity extends BaseBranchEntity {
  @Column({
    name: 'subject_type',
    type: 'enum',
    enum: AttendanceSubjectType,
    enumName: 'attend_subject_type_enum',
  })
  subjectType!: AttendanceSubjectType;

  @Column({ name: 'subject_id', type: 'uuid' })
  subjectId!: string;

  @Column({ name: 'attendance_date', type: 'date' })
  attendanceDate!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: AttendanceStatus,
    enumName: 'attend_status_enum',
    default: AttendanceStatus.PRESENT,
  })
  status!: AttendanceStatus;

  @Column({ name: 'check_in_at', type: 'timestamptz', nullable: true })
  checkInAt!: Date | null;

  @Column({ name: 'check_out_at', type: 'timestamptz', nullable: true })
  checkOutAt!: Date | null;
}
