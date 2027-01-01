// RESPONSIBILITY: Renders a semantic-token KPI/stat-card primitive for finance_payouts_management.
// DATA FLOW: feature data props → AdminNavigationLayoutStatCard → token-aligned KPI card surface

import type { AdminStatCardProps } from '@/app/frontend_admin/admin_finance/finance_payouts_management/types/AdminFinancePayoutsManagementStatCardTypes';

const CARD_ACCENTS = {
  primary: {
    border: 'border-border hover:border-primary',
    topBar: 'bg-primary',
    text: 'text-primary-text',
    badge: 'bg-primary-subtle border-border text-primary-text',
  },
  info: {
    border: 'border-border hover:border-info',
    topBar: 'bg-info',
    text: 'text-info-text',
    badge: 'bg-info-bg border-border text-info-text',
  },
  success: {
    border: 'border-border hover:border-success',
    topBar: 'bg-success',
    text: 'text-success-text',
    badge: 'bg-success-bg border-border text-success-text',
  },
  warning: {
    border: 'border-border hover:border-warning',
    topBar: 'bg-warning',
    text: 'text-warning-text',
    badge: 'bg-warning-bg border-border text-warning-text',
  },
  danger: {
    border: 'border-border hover:border-danger',
    topBar: 'bg-danger',
    text: 'text-danger-text',
    badge: 'bg-danger-bg border-border text-danger-text',
  },
} as const;

function resolveAccent(iconColor?: string, iconBg?: string) {
  const token = `${iconColor ?? ''} ${iconBg ?? ''}`;
  if (token.includes('danger')) return CARD_ACCENTS.danger;
  if (token.includes('info')) return CARD_ACCENTS.info;
  if (token.includes('success')) return CARD_ACCENTS.success;
  if (token.includes('warning')) return CARD_ACCENTS.warning;
  return CARD_ACCENTS.primary;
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
  const accent = resolveAccent(iconColor, iconBg);
  return (
    <div
      data-testid={testId}
      className={`relative overflow-hidden h-full min-w-0 rounded-2xl p-5 bg-card shadow-card border flex flex-col justify-between ${accent.border} motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5`}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
      <svg aria-hidden="true" viewBox="0 0 150 45" className={`pointer-events-none absolute bottom-0 end-0 h-14 w-32 opacity-20 ${accent.text}`}>
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold text-secondary uppercase tracking-wider leading-snug">{title}</p>
          <div className={`p-2 rounded-xl border flex items-center justify-center shrink-0 ${iconBg ?? ''} ${accent.badge}`}>
            <Icon size={18} strokeWidth={2} className={iconColor} aria-hidden="true" />
          </div>
        </div>
        <p className="text-2xl font-extrabold text-text-primary tabular-nums leading-tight break-words">{value}</p>
      </div>
      {change ? (
        <p
          className={`relative text-xs mt-3 pt-2.5 border-t border-border font-medium truncate ${
            changeType === 'up' ? 'text-success-text' : changeType === 'down' ? 'text-danger-text' : 'text-secondary'
          }`}
        >
          {changeType === 'up' ? '↑' : changeType === 'down' ? '↓' : ''} {change}
        </p>
      ) : null}
    </div>
  );
}
