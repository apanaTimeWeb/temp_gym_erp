// RESPONSIBILITY: Pure mappers converting SQL rows and ORM entities to strict frontend wire DTOs (Rules 34, 95, 109).
// FLOW: QueryService/Orchestrator -> Mapper -> ApiSuccess<T> response payload.

import { WIN_BACK_CAMPAIGN_LABELS } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';
import {
  computeAverageDays,
  computeDaysSinceExit,
  computeRecoveryRate,
  toWinBackChannelWire,
  toWinBackStatusWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-domain/manager-communications-churn-recovery.domain';

import type { WinBackOutreachEntity } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/win-back-outreach.entity';
import type {
  ChurnedMemberDbRow,
  ChurnedMemberWire,
  ChurnKpiWire,
  WinBackCampaignWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

/** Maps a churned-member SQL row into the canonical wire DTO using integer minor units (Rule 109). */
export function toChurnedMemberWire(
  row: ChurnedMemberDbRow,
  todayInTenantTz: string,
): ChurnedMemberWire {
  const exitDate = String(row.exit_date).slice(0, 10);
  const lifetimeMinor = Math.max(0, Math.trunc(Number(row.lifetime_value_minor) || 0));
  const lastContacted =
    row.last_contacted_at instanceof Date
      ? row.last_contacted_at.toISOString()
      : row.last_contacted_at
        ? new Date(row.last_contacted_at).toISOString()
        : null;

  return {
    memberId: row.member_id,
    name: row.name,
    phone: row.phone,
    email: row.email ?? '',
    plan: row.plan || WIN_BACK_CAMPAIGN_LABELS.UNSPECIFIED_PLAN,
    exitDate,
    daysSinceExit: computeDaysSinceExit(exitDate, todayInTenantTz),
    // CONTRACT_MISSING: no structured churn_reason enum column exists on members/subscriptions.
    reason: 'unknown',
    lastContactedAt: lastContacted,
    recovered: Boolean(row.recovered),
    lifetimeValue: lifetimeMinor,
    lifetimeValueMinor: lifetimeMinor,
    currency: (row.currency || 'INR').toUpperCase(),
  };
}

/** Computes churn recovery KPIs from authoritative tenant-scoped churn rows and tenant local date. */
export function toChurnKpiWire(
  rows: readonly ChurnedMemberDbRow[],
  todayInTenantTz: string,
): ChurnKpiWire {
  const totalChurned = rows.length;
  const currentMonthPrefix = todayInTenantTz.slice(0, 7);
  let churnedThisMonth = 0;
  let recoveredCount = 0;
  const daysList: number[] = [];

  for (const row of rows) {
    const exitDate = String(row.exit_date).slice(0, 10);
    if (exitDate.startsWith(currentMonthPrefix)) churnedThisMonth += 1;
    if (row.recovered) recoveredCount += 1;
    daysList.push(computeDaysSinceExit(exitDate, todayInTenantTz));
  }

  return {
    totalChurned,
    churnedThisMonth,
    recoveryRate: computeRecoveryRate(recoveredCount, totalChurned),
    avgDaysSinceExit: computeAverageDays(daysList),
  };
}

/** Maps a persisted WinBackOutreachEntity to the frontend CommCampaign wire schema (honest delivery counts). */
export function toWinBackCampaignWire(entity: WinBackOutreachEntity): WinBackCampaignWire {
  return {
    id: entity.id,
    title: `${WIN_BACK_CAMPAIGN_LABELS.TITLE_PREFIX}${entity.memberName}`,
    channel: toWinBackChannelWire(entity.channel),
    segment: WIN_BACK_CAMPAIGN_LABELS.SEGMENT,
    segmentLabel: WIN_BACK_CAMPAIGN_LABELS.SEGMENT_LABEL,
    message: entity.message,
    ...(entity.subject ? { subject: entity.subject } : {}),
    recipientCount: entity.recipientCount,
    sentCount: entity.sentCount,
    status: toWinBackStatusWire(entity.status),
    sentAt: entity.sentAt.toISOString(),
    sentBy: entity.sentByName,
    failedCount: entity.failedCount,
    deliveredCount: entity.deliveredCount,
    ...(entity.scheduledAt ? { scheduledAt: entity.scheduledAt.toISOString() } : {}),
  };
}
