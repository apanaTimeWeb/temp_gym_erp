// RESPONSIBILITY: Renders ManagerAttendanceTrackingKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { CalendarCheck, Users, UserCog } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';


/** @description Renders the top KPI stat cards (total check-ins, member check-ins, staff check-ins) for the Attendance module. @dependencies Local dependencies are owned by this feature module (1 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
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
      border: 'border-amber-500/40 hover:border-amber-400/75',
      surface: 'bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#151B2C] dark:to-[#0C1220]',
      topBar: 'from-[#F59E0B] via-[#FACC15] to-transparent',
      glow: 'bg-amber-400',
      stroke: '#FBBF24',
    },
    {
      label: getKpiTitle('member'),
      value: todayStats.memberCheckIns,
      icon: Users,
      color: 'text-info-text',
      bg: 'bg-info-bg',
      border: 'border-sky-500/40 hover:border-sky-400/75',
      surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#131D2E] dark:to-[#0C1220]',
      topBar: 'from-[#38BDF8] via-[#22D3EE] to-transparent',
      glow: 'bg-sky-400',
      stroke: '#38BDF8',
    },
    {
      label: getKpiTitle('staff'),
      value: todayStats.staffCheckIns,
      icon: UserCog,
      color: 'text-success-text',
      bg: 'bg-success-bg',
      border: 'border-emerald-500/40 hover:border-emerald-400/75',
      surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#121E2D] dark:to-[#0C1220]',
      topBar: 'from-[#10B981] via-[#34D399] to-transparent',
      glow: 'bg-emerald-400',
      stroke: '#34D399',
    },
  ];

 return (
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
 {kpis.map((s) => (
 <div key={s.label} className={`relative overflow-hidden rounded-2xl p-5 shadow-card border flex items-start justify-between gap-3 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${s.surface} ${s.border}`}>
 <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${s.topBar}`} />
 <span aria-hidden="true" className={`pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${s.glow}`} />
 <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-12 w-28 opacity-20">
   <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={s.stroke} strokeWidth="2.5" strokeLinecap="round" />
 </svg>
 <div className="relative min-w-0 flex-1">
 <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider truncate">{s.label}</p>
 <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-1.5">{s.value}</p>
 </div>
 <div className={`relative w-10 h-10 rounded-xl border border-white/10 ${s.bg} flex items-center justify-center shrink-0 shadow-sm`}>
 <s.icon size={18} className={s.color} />
 </div>
 </div>
 ))}
 </div>
 );
}
