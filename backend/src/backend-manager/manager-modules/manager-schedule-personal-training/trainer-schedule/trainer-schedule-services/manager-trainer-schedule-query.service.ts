// RESPONSIBILITY: Read-only query service assembling trainer schedules, weekly hours & live KPIs (Rules 12, 39).
// FLOW: QueryController -> QueryService -> ReadRepo -> Mapper -> ApiSuccess<T>.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { SHIFT_PATTERNS } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';
import {
  computeShiftHours,
  dayWireToDow,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-domain/manager-trainer-schedule.domain';
import {
  ShiftInvalidIdException,
  ShiftNotFoundException,
  ShiftQueryFailedException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-exceptions/manager-trainer-schedule.exceptions';
import { toTrainerShiftWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-mappers/manager-trainer-schedule.mapper';
import { ManagerTrainerScheduleReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/manager-trainer-schedule-read.repository';
import { TrainerShiftStatus } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';

import type { ManagerTrainerScheduleQueryDto } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-dto/manager-trainer-schedule.dto';
import type {
  ScheduleOverviewWire,
  TrainerScheduleSummaryWire,
  TrainerShiftWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';

/** Read-only query service computing live trainer schedule summaries and KPIs. */
@Injectable()
export class ManagerTrainerScheduleQueryService {
  private readonly logger = new Logger(ManagerTrainerScheduleQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerTrainerScheduleReadRepository,
  ) {}

  /** Fetches branch trainer schedule summaries + live KPIs (optional day & search filters). */
  async fetchSchedule(query: ManagerTrainerScheduleQueryDto): Promise<ScheduleOverviewWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const dowFilter = query.day ? dayWireToDow(query.day) : undefined;
    const todayDow = new Date().getUTCDay();

    try {
      const trainers = await this.readRepo.findBranchTrainers(gymId, branchId, query.search);
      const allShifts = await this.readRepo.findShifts(gymId, branchId, undefined);
      const metrics = await this.readRepo.fetchWeeklySessionMetrics(gymId, branchId);
      const effectiveTodayDow = metrics.todayDow ?? todayDow;

      const onDutySet = new Set<string>();
      const onLeaveSet = new Set<string>();
      const shiftsByTrainer = new Map<string, TrainerShiftWire[]>();
      const hoursByTrainer = new Map<string, number>();

      for (const row of allShifts) {
        if (Number(row.day_of_week) === effectiveTodayDow) {
          if (row.status === TrainerShiftStatus.ACTIVE) onDutySet.add(row.staff_id);
          else if (row.status === TrainerShiftStatus.LEAVE) onLeaveSet.add(row.staff_id);
        }
        if (dowFilter !== undefined && Number(row.day_of_week) !== dowFilter) continue;
        const wire = toTrainerShiftWire(row);
        const list = shiftsByTrainer.get(row.staff_id) ?? [];
        list.push(wire);
        shiftsByTrainer.set(row.staff_id, list);
        hoursByTrainer.set(
          row.staff_id,
          Math.round(((hoursByTrainer.get(row.staff_id) ?? 0) + computeShiftHours(row.start_time, row.end_time)) * 100) / 100,
        );
      }

      const summaries: TrainerScheduleSummaryWire[] = trainers.map((t) => {
        const shifts = shiftsByTrainer.get(t.trainer_id) ?? [];
        return {
          trainerId: t.trainer_id,
          trainerName: t.trainer_name,
          trainerRole: t.trainer_role,
          isActive: t.staff_status === 'ACTIVE',
          shifts,
          totalShiftsPerWeek: shifts.length,
          totalHoursPerWeek: hoursByTrainer.get(t.trainer_id) ?? 0,
        };
      });

      const activeTrainerCount = trainers.filter((t) => t.staff_status === 'ACTIVE').length;
      const occupancy =
        activeTrainerCount > 0 && metrics.totalClassesThisWeek > 0
          ? Math.min(100, Math.round((metrics.totalEnrolledMembers / (activeTrainerCount * 10)) * 1000) / 10)
          : 0;

      return {
        trainers: summaries,
        kpis: {
          totalTrainers: trainers.length,
          trainersOnDutyToday: onDutySet.size,
          trainersOnLeaveToday: onLeaveSet.size,
          totalShiftsThisWeek: allShifts.length,
          totalClassesThisWeek: metrics.totalClassesThisWeek,
          avgOccupancyRate: occupancy,
          totalEnrolledMembers: metrics.totalEnrolledMembers,
        },
      };
    } catch (error) {
      this.logger.error(`Schedule fetch failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ShiftQueryFailedException();
    }
  }

  /** Fetches a single trainer shift by UUID inside caller branch scope. */
  async findShiftByIdOrThrow(id: string): Promise<TrainerShiftWire> {
    if (!SHIFT_PATTERNS.UUID.test(id)) throw new ShiftInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const row = await this.readRepo.findShiftById(gymId, branchId, id);
      if (!row) throw new ShiftNotFoundException();
      return toTrainerShiftWire(row);
    } catch (error) {
      if (error instanceof ShiftNotFoundException) throw error;
      this.logger.error(`Shift detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ShiftQueryFailedException();
    }
  }
}
