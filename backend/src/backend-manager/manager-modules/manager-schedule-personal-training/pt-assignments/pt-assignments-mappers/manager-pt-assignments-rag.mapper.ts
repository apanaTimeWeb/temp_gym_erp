// RESPONSIBILITY: Local markdown RAG mappers for ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type {
  PtAssignmentWire,
  PtDashboardKpisWire,
  PtPackageWire,
  PtTrainerWorkloadWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';

export function mapPtKpisToRag(kpis: PtDashboardKpisWire): string {
  return [
    '# PT Dashboard KPIs',
    `- Active Assignments: ${kpis.totalActiveAssignments}`,
    `- Sessions Scheduled Today: ${kpis.sessionsScheduledToday}`,
    `- Packages Expiring Soon: ${kpis.packagesExpiringSoon}`,
    `- Monthly PT Revenue (minor ${kpis.currency}): ${kpis.monthlyPtRevenue}`,
  ].join('\n');
}

export function mapPtWorkloadToRag(items: PtTrainerWorkloadWire[]): string {
  if (items.length === 0) return '# PT Trainer Workload\nNo trainers found.';
  const rows = items.map(
    (t) => `| ${t.trainerName} | ${t.activeClients} | ${t.totalSessionsConducted} | ${t.rating} | ${t.status} |`,
  );
  return ['# PT Trainer Workload', '| Trainer | Active Clients | Sessions | Rating | Status |', '|---|---|---|---|---|', ...rows].join('\n');
}

export function mapPtPackagesToRag(items: PtPackageWire[]): string {
  if (items.length === 0) return '# PT Packages\nNo packages found.';
  const rows = items.map(
    (p) => `| ${p.name} | ${p.sessionCount} | ${p.durationDays}d | ${p.price} ${p.currency} |`,
  );
  return ['# PT Packages', '| Package | Sessions | Validity | Price (minor) |', '|---|---|---|---|', ...rows].join('\n');
}

export function mapPtAssignmentsListToRag(payload: {
  readonly assignments: PtAssignmentWire[];
  readonly total: number;
}): string {
  if (payload.assignments.length === 0) return '# PT Assignments\nNo assignments found.';
  const rows = payload.assignments.map(
    (a) => `| ${a.memberName} | ${a.trainerName} | ${a.packageName} | ${a.completedSessions}/${a.totalSessions} | ${a.endDate} | ${a.status} |`,
  );
  return [`# PT Assignments (${payload.total})`, '| Member | Trainer | Package | Progress | End Date | Status |', '|---|---|---|---|---|---|', ...rows].join('\n');
}

export function mapPtAssignmentDetailToRag(a: PtAssignmentWire): string {
  return [
    `# PT Assignment ${a.id}`,
    `- Member: ${a.memberName}`,
    `- Trainer: ${a.trainerName}`,
    `- Package: ${a.packageName}`,
    `- Progress: ${a.completedSessions}/${a.totalSessions} (${a.sessionsRemaining} remaining)`,
    `- Window: ${a.startDate} to ${a.endDate}`,
    `- Payment: ${a.paymentStatus} (${a.amountPaid}/${a.totalAmount} ${a.currency})`,
    `- Status: ${a.status}`,
  ].join('\n');
}
