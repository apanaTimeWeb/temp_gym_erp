// RESPONSIBILITY: Renders interactive KPI filter cards (total, member, staff check-ins) using semantic tokens with zero raw colors or gradients.
'use client';
import { CalendarCheck, Users, UserCog } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';
import { ManagerAttendanceTrackingFormatNumber } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingFormatters';
import type { AttendanceTab } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

/** @description Interactive KPI stat cards that filter the Attendance table below with active ring indicator (Rule 70). */
export default function ManagerAttendanceTrackingKPIs() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';

  const { todayStats, tab, setTab } = useManagerAttendanceTrackingLogic();

  const getKpiTitle = (key: 'total' | 'member' | 'staff') => {
    if (key === 'total') {
      if (range === 'last_month') return t('COPY_CHECK_INS_LAST_MONTH');
      if (range === 'last_3_months') return t('COPY_CHECK_INS_LAST_3_MONTHS');
      if (range === 'this_year') return t('COPY_CHECK_INS_THIS_YEAR');
      if (range === 'custom') return t('COPY_CHECK_INS_PERIOD');
      if (range === 'this_month') return t('COPY_CHECK_INS_THIS_MONTH');
      return t('COPY_TODAY_S_CHECK_INS');
    }
    if (key === 'member') return t('COPY_MEMBER_CHECK_INS');
    return t('COPY_STAFF_CHECK_INS');
  };

  const kpis: Array<{
    key: 'total' | 'member' | 'staff';
    targetTab: AttendanceTab;
    label: string;
    value: number;
    icon: typeof CalendarCheck;
    color: string;
    bg: string;
    border: string;
  }> = [
    {
      key: 'total',
      targetTab: 'Daily Attendance Report',
      label: getKpiTitle('total'),
      value: todayStats.totalCheckIns,
      icon: CalendarCheck,
      color: 'text-warning-text',
      bg: 'bg-warning-bg',
      border: 'border-border hover:border-warning',
    },
    {
      key: 'member',
      targetTab: 'Member Attendance',
      label: getKpiTitle('member'),
      value: todayStats.memberCheckIns,
      icon: Users,
      color: 'text-info-text',
      bg: 'bg-info-bg',
      border: 'border-border hover:border-info',
    },
    {
      key: 'staff',
      targetTab: 'Staff Attendance',
      label: getKpiTitle('staff'),
      value: todayStats.staffCheckIns,
      icon: UserCog,
      color: 'text-success-text',
      bg: 'bg-success-bg',
      border: 'border-border hover:border-success',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {kpis.map((s) => {
        const isActive = tab === s.targetTab;
        const Icon = s.icon;
        return (
          <button
            key={s.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => setTab(isActive && s.key !== 'total' ? 'Daily Attendance Report' : s.targetTab)}
            className={`relative overflow-hidden rounded-2xl p-5 shadow-card border bg-card flex items-start justify-between gap-3 text-start motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5 hover:shadow-popover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              isActive ? 'ring-2 ring-primary border-primary' : s.border
            }`}
          >
            <div className="relative min-w-0 flex-1">
              <p className="text-badge text-text-secondary font-semibold uppercase tracking-wider line-clamp-2">{s.label}</p>
              <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-1.5">
                {ManagerAttendanceTrackingFormatNumber(s.value, locale)}
              </p>
            </div>
            <div className={`relative w-10 h-10 rounded-xl border border-border ${s.bg} flex items-center justify-center shrink-0 shadow-card`}>
              <Icon size={18} strokeWidth={2} className={s.color} aria-hidden="true" />
            </div>
          </button>
        );
      })}
    </div>
  );
}
