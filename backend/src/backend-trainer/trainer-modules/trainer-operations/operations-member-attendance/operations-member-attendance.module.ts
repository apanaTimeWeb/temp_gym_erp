// RESPONSIBILITY: Autonomous NestJS feature module for trainer-managed member attendance (Rules 0A.2, 0E, 0I).
// FLOW: TrainerOperationsModule -> OperationsMemberAttendanceModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { MemberAttendanceCommandController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-controllers/trainer-operations-member-attendance-command.controller';
import { MemberAttendanceQueryController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-controllers/trainer-operations-member-attendance-query.controller';
import { MemberAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-read.repository';
import { MemberAttendanceWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-write.repository';
import { MemberAttendanceOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-services/trainer-operations-member-attendance-orchestrator.service';
import { MemberAttendanceQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-services/trainer-operations-member-attendance-query.service';

/** Autonomous feature module referencing admin-owned TENANT_DB.attendance_records (zero duplicate DDL, 4/7 core slots). */
@Module({
  controllers: [MemberAttendanceQueryController, MemberAttendanceCommandController],
  providers: [
    MemberAttendanceReadRepository,
    MemberAttendanceWriteRepository,
    MemberAttendanceQueryService,
    MemberAttendanceOrchestratorService,
  ],
})
export class OperationsMemberAttendanceModule {}
