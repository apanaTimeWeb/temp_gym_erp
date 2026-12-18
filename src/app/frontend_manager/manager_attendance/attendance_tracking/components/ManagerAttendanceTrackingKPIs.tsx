// RESPONSIBILITY: Renders ManagerAttendanceTrackingKPIs's feature UI using semantic tokens and zero raw colors.
'use client';
import { CalendarCheck, Users, UserCog } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';

/** @description Renders the top KPI stat cards (total check-ins, member check-ins, staff check-ins) for the Attendance module. */
export default function ManagerAttendanceTrackingKPIs() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';

  const { todayStats } = useManagerAttendanceTrackingLogic();

  const getKpiTitle = (key: 'total' | 'member' | 'staff') => {
    if (key === 'total') {
      if (range === 'last_month') return t('COPY_CHECK_INS_LAST_MONTH');
      if (range === 'last_3_months') return t('COPY_CHECK_INS_LAST_3_MONTHS');
      if (range === 'this_year') return t('COPY_CHECK_INS_THIS_YEAR');
      if (range === 'custom') return t('COPY_CHECK_INS_PERIOD');
      return t('COPY_TODAY_S_CHECK_INS');
    }
    if (key === 'member') return t('COPY_MEMBER_CHECK_INS');
    return t('COPY_STAFF_CHECK_INS');
  };

  const kpis = [
    {
      label: getKpiTitle('total'),
      value: todayStats.totalCheckIns,
      icon: CalendarCheck,
      color: 'text-warning-text',
      bg: 'bg-warning-bg',
      border: 'border-border hover:border-warning',
      topBar: 'from-warning via-warning-text to-transparent',
      glow: 'bg-warning-bg',
      stroke: 'var(--chart-warning)',
    },
    {
      label: getKpiTitle('member'),
      value: todayStats.memberCheckIns,
      icon: Users,
      color: 'text-info-text',
      bg: 'bg-info-bg',
      border: 'border-border hover:border-info',
      topBar: 'from-info via-pay-bank-text to-transparent',
      glow: 'bg-info-bg',
      stroke: 'var(--chart-info)',
    },
    {
      label: getKpiTitle('staff'),
      value: todayStats.staffCheckIns,
      icon: UserCog,
      color: 'text-success-text',
      bg: 'bg-success-bg',
      border: 'border-border hover:border-success',
      topBar: 'from-success via-pay-cash-text to-transparent',
      glow: 'bg-success-bg',
      stroke: 'var(--chart-success)',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {kpis.map((s) => (
        <div
          key={s.label}
          className={`relative overflow-hidden rounded-2xl p-5 shadow-card border bg-card flex items-start justify-between gap-3 motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5 hover:shadow-popover ${s.border}`}
        >
          <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${s.topBar}`} />
          <span aria-hidden="true" className={`pointer-events-none absolute -end-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${s.glow}`} />
          <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 end-0 h-12 w-28 opacity-20 rtl:-scale-x-100">
            <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={s.stroke} strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative min-w-0 flex-1">
            <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider truncate">{s.label}</p>
            <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-1.5">{s.value}</p>
          </div>
          <div className={`relative w-10 h-10 rounded-xl border border-border ${s.bg} flex items-center justify-center shrink-0 shadow-card`}>
            <s.icon size={18} strokeWidth={2} className={s.color} aria-hidden="true" />
          </div>
        </div>
      ))}
    </div>
  );
}
