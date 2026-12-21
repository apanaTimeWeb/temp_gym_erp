"use client";
// RESPONSIBILITY: Renders 4 interactive/read-only KPI stat cards for Admin Attendance using pure semantic design tokens.
// DATA FLOW: useAdminAttendanceLogic summary → AdminAttendanceDashboardKPIs → status filter actions in useAdminAttendanceStore.

import { CalendarCheck, Clock, TrendingUp, UserCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useAdminAttendanceLogic } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardLogic';
import { useAdminAttendanceStore } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/state/useAdminAttendanceDashboardStore';
import { formatNumber } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardFormatters';
import { getAdminAttendanceTrendDirection } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardTrendDirection';

type KpiCardId = 'all' | 'present' | 'late' | 'weekly';

/**
 * @description Renders 4 semantic-token KPI summary cards (interactive filters for Total, Present, Late + Weekly Average).
 * @dependencies Consumes useAdminAttendanceLogic, useAdminAttendanceStore, AdminAttendanceDashboardFormatters, getAdminAttendanceTrendDirection.
 * @edge-case Safely handles null summary during initial load and localizes zero-delta weekly trends cleanly.
 */
export default function AdminAttendanceDashboardKPIs() {
  const t = useTranslations();
  const locale = useLocale();
  const { dateRange, statusFilter, setStatusFilter } = useAdminAttendanceStore();
  const { summary, status } = useAdminAttendanceLogic();

  if (status === 'pending' && !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-hidden="true">
        {[1, 2, 3, 4].map((index) => (
          <div
            key={`kpi-skeleton-${index}`}
            className="min-h-32 rounded-2xl bg-skeleton-base border border-border motion-safe:animate-pulse motion-safe:duration-base"
          />
        ))}
      </div>
    );
  }

  if (!summary) return null;

  const trendDirection = getAdminAttendanceTrendDirection(summary.trendVsLastWeek);
  const periodTitleKey = `attendance.AdminAuditRepair.periodTotal.${dateRange}`;
  const presentTitleKey = `attendance.AdminAuditRepair.periodPresent.${dateRange}`;
  const lateTitleKey = `attendance.AdminAuditRepair.periodLate.${dateRange}`;

  const cards: Array<{
    id: KpiCardId;
    title: string;
    value: string;
    sub: string;
    subColor: string;
    icon: typeof CalendarCheck;
    iconBg: string;
    iconColor: string;
    sparkColor: string;
    active: boolean;
    onClick?: () => void;
  }> = [
    {
      id: 'all',
      title: t(periodTitleKey),
      value: formatNumber(summary.todayTotal, locale),
      sub: t('attendance.AdminAuditRepair.peakHour', { time: summary.peakHour }),
      subColor: 'text-secondary',
      icon: CalendarCheck,
      iconBg: 'bg-primary-subtle border-border',
      iconColor: 'text-primary-text',
      sparkColor: 'text-primary',
      active: statusFilter === 'all',
      onClick: () => setStatusFilter('all'),
    },
    {
      id: 'present',
      title: t(presentTitleKey),
      value: formatNumber(summary.todayPresent, locale),
      sub: t('attendance.AdminAuditRepair.attendanceRate', {
        percent: summary.todayTotal > 0 ? Math.round((summary.todayPresent / summary.todayTotal) * 100) : 0,
      }),
      subColor: 'text-success-text',
      icon: UserCheck,
      iconBg: 'bg-success-bg border-success',
      iconColor: 'text-success-text',
      sparkColor: 'text-success-text',
      active: statusFilter === 'present',
      onClick: () => setStatusFilter(statusFilter === 'present' ? 'all' : 'present'),
    },
    {
      id: 'late',
      title: t(lateTitleKey),
      value: formatNumber(summary.todayLate, locale),
      sub: t('attendance.AdminAuditRepair.lateRate', {
        percent: summary.todayTotal > 0 ? Math.round((summary.todayLate / summary.todayTotal) * 100) : 0,
      }),
      subColor: 'text-warning-text',
      icon: Clock,
      iconBg: 'bg-warning-bg border-warning',
      iconColor: 'text-warning-text',
      sparkColor: 'text-warning-text',
      active: statusFilter === 'late',
      onClick: () => setStatusFilter(statusFilter === 'late' ? 'all' : 'late'),
    },
    {
      id: 'weekly',
      title: t('attendance.AdminAuditRepair.weeklyAverage'),
      value: formatNumber(summary.weeklyAverage, locale),
      sub:
        trendDirection === 'unchanged'
          ? t('attendance.AdminAuditRepair.weeklyTrendUnchanged')
          : t('attendance.AdminAuditRepair.weeklyTrend', {
              direction: t(`attendance.AdminAuditRepair.${trendDirection}`),
              percent: Math.abs(summary.trendVsLastWeek),
            }),
      subColor:
        trendDirection === 'unchanged'
          ? 'text-secondary'
          : trendDirection === 'increased'
            ? 'text-success-text'
            : 'text-danger-text',
      icon: TrendingUp,
      iconBg: 'bg-info-bg border-info',
      iconColor: 'text-info-text',
      sparkColor: 'text-info-text',
      active: false,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="admin_attendance-adminattendancekpis-summary">
      {cards.map((card) => {
        const Icon = card.icon;
        const inner = (
          <div
            className={`relative overflow-hidden rounded-2xl p-5 bg-card border shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 text-start w-full h-full flex flex-col justify-between ${
              card.active ? 'border-primary ring-2 ring-focus-ring' : 'border-border hover:border-border-focus'
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 150 45"
              className={`pointer-events-none absolute bottom-0 end-0 h-14 w-32 opacity-25 ${card.sparkColor}`}
            >
              <path
                d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <div className="relative flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-secondary uppercase tracking-wider line-clamp-2">{card.title}</p>
                <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-2">{card.value}</p>
              </div>
              <div className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 shadow-card ${card.iconBg}`}>
                <Icon size={18} strokeWidth={2} className={card.iconColor} aria-hidden="true" />
              </div>
            </div>
            <p className={`relative text-xs mt-3 pt-2.5 border-t border-border font-medium truncate ${card.subColor}`}>
              {card.sub}
            </p>
          </div>
        );

        if (!card.onClick) {
          return (
            <div key={card.id} className="block h-full">
              {inner}
            </div>
          );
        }

        return (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            aria-pressed={card.active}
            className="block h-full min-h-11 w-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
