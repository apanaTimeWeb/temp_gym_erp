// RESPONSIBILITY: Local Markdown mapper powering ?format=rag on GET /api/v1/trainer/trainer_dashboard/stats (Rule 117 — zero raw PII/IDs).
// FLOW: ResponseInterceptor (?format=rag) -> mapDashboardStatsToRag -> text/markdown; charset=utf-8.

import type { TrainerDashboardStatsWire } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-types/trainer-dashboard-overview.types';

/** Renders trainer dashboard KPIs and upcoming sessions as concise Markdown. */
export function mapDashboardStatsToRag(stats: TrainerDashboardStatsWire): string {
  const lines = [
    '# Trainer Dashboard Overview',
    '',
    `- Today's Sessions: ${stats.todaysSessions}`,
    `- Completed Sessions: ${stats.completedSessions}`,
    `- Pending Sessions: ${stats.pendingSessions}`,
    `- Assigned Members: ${stats.myMembersCount}`,
    `- Today's Attendance: ${stats.todaysAttendance}`,
    `- Pending Workout Plans: ${stats.pendingWorkoutPlans}`,
    `- Session Completion Rate: ${stats.memberGoalCompletionRate}%`,
  ];
  if (stats.upcomingSessions.length > 0) {
    lines.push('', '## Upcoming Sessions');
    for (const s of stats.upcomingSessions) lines.push(`- ${s.time} — ${s.name} (${s.type})`);
  }
  return lines.join('\n');
}
