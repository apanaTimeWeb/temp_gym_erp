"use client";
// RESPONSIBILITY: Renders the zero-business KPI/stat-card primitive using canonical semantic theme tokens only.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary

import type { AdminStatCardProps } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/types/AdminBillingSubscriptionsOverviewStatCardTypes';

const CARD_ACCENTS = {
  orange: {
    border: 'border-border border-t-2 border-t-primary hover:border-border-hover',
    badge: 'bg-primary-subtle border-border text-primary-text',
  },
  sky: {
    border: 'border-border border-t-2 border-t-info hover:border-border-hover',
    badge: 'bg-info-bg border-border text-info-text',
  },
  emerald: {
    border: 'border-border border-t-2 border-t-success hover:border-border-hover',
    badge: 'bg-success-bg border-border text-success-text',
  },
  amber: {
    border: 'border-border border-t-2 border-t-warning hover:border-border-hover',
    badge: 'bg-warning-bg border-border text-warning-text',
  },
  rose: {
    border: 'border-border border-t-2 border-t-danger hover:border-border-hover',
    badge: 'bg-danger-bg border-border text-danger-text',
  },
} as const;

function resolveAccent(iconColor?: string, iconBg?: string) {
  const token = `${iconColor ?? ''} ${iconBg ?? ''}`;
  if (token.includes('danger') || token.includes('rose')) return CARD_ACCENTS.rose;
  if (token.includes('info') || token.includes('sky')) return CARD_ACCENTS.sky;
  if (token.includes('success') || token.includes('emerald')) return CARD_ACCENTS.emerald;
  if (token.includes('warning') || token.includes('amber')) return CARD_ACCENTS.amber;
  return CARD_ACCENTS.orange;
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
      className={`relative overflow-hidden h-full min-w-0 rounded-2xl bg-card p-5 shadow-card border flex flex-col justify-between ${accent.border} motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5`}
    >
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-secondary uppercase tracking-wider truncate">{title}</p>
          <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-2 truncate">{value}</p>
        </div>
        <div className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 ${iconBg ?? ''} ${accent.badge}`}>
          <Icon size={18} strokeWidth={2.2} className={iconColor} aria-hidden="true" />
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
