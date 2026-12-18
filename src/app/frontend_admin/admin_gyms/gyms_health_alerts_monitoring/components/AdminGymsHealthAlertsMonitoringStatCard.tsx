// RESPONSIBILITY: Renders the zero-business KPI/stat-card primitive used by Admin health alert KPI summaries.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary

import type { AdminStatCardProps } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/types/AdminGymsHealthAlertsMonitoringStatCardTypes';

const ACCENT_TONE_CLASSES = {
  danger: 'text-danger-text',
  info: 'text-info-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  primary: 'text-primary',
} as const;

function resolveToneClass(iconColor?: string, iconBg?: string): string {
  const token = `${iconColor ?? ''} ${iconBg ?? ''}`;
  if (token.includes('danger')) return ACCENT_TONE_CLASSES.danger;
  if (token.includes('info')) return ACCENT_TONE_CLASSES.info;
  if (token.includes('success')) return ACCENT_TONE_CLASSES.success;
  if (token.includes('warning')) return ACCENT_TONE_CLASSES.warning;
  return ACCENT_TONE_CLASSES.primary;
}

export default function AdminNavigationLayoutStatCard({
  title,
  value,
  change,
  changeType = 'neutral',
  icon: Icon,
  iconBg,
  iconColor,
  testId,
}: AdminStatCardProps) {
  const toneClass = resolveToneClass(iconColor, iconBg);
  return (
    <div
      data-testid={testId}
      className="relative overflow-hidden h-full min-w-0 rounded-2xl p-5 shadow-card border border-border hover:border-primary bg-card flex flex-col justify-between motion-safe:transition-colors motion-safe:duration-base"
    >
      <svg aria-hidden="true" viewBox="0 0 150 45" className={`pointer-events-none absolute bottom-0 end-0 h-14 w-32 opacity-20 ${toneClass}`}>
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-secondary uppercase tracking-wider truncate">{title}</p>
          <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-2 truncate">{value}</p>
        </div>
        <div className={`p-2.5 rounded-xl border border-border flex items-center justify-center shrink-0 shadow-sm ${iconBg ?? 'bg-primary-subtle'}`}>
          <Icon size={18} strokeWidth={2} className={iconColor ?? toneClass} aria-hidden="true" />
        </div>
      </div>
      {change ? (
        <p className={`relative text-xs mt-3 pt-2.5 border-t border-border font-medium truncate ${changeType === 'up' ? 'text-success-text' : changeType === 'down' ? 'text-danger-text' : 'text-secondary'}`}>
          {changeType === 'up' ? '↑' : changeType === 'down' ? '↓' : ''} {change}
        </p>
      ) : null}
    </div>
  );
}
