// RESPONSIBILITY: Local markdown RAG mappers for ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type {
  ScheduleOverviewWire,
  TrainerShiftWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';

export function mapScheduleOverviewToRag(payload: ScheduleOverviewWire): string {
  const lines = [
    '# Trainer Schedule Overview',
    `- Total Trainers: ${payload.kpis.totalTrainers}`,
    `- On Duty Today: ${payload.kpis.trainersOnDutyToday}`,
    `- On Leave Today: ${payload.kpis.trainersOnLeaveToday}`,
    `- Total Shifts This Week: ${payload.kpis.totalShiftsThisWeek}`,
    `- Total Classes This Week: ${payload.kpis.totalClassesThisWeek}`,
  ];
  if (payload.trainers.length === 0) return [...lines, 'No trainers found.'].join('\n');
  lines.push('| Trainer | Role | Active | Shifts | Hours |', '|---|---|---|---|---|');
  for (const t of payload.trainers) {
    lines.push(`| ${t.trainerName} | ${t.trainerRole} | ${t.isActive ? 'Yes' : 'No'} | ${t.totalShiftsPerWeek} | ${t.totalHoursPerWeek} |`);
  }
  return lines.join('\n');
}

export function mapTrainerShiftDetailToRag(shift: TrainerShiftWire): string {
  return [
    `# Shift ${shift.id}`,
    `- Trainer: ${shift.trainerName} (${shift.trainerRole})`,
    `- Day: ${shift.day}`,
    `- Window: ${shift.startTime} - ${shift.endTime}`,
    `- Status: ${shift.status}`,
    ...(shift.location ? [`- Location: ${shift.location}`] : []),
  ].join('\n');
}
