// RESPONSIBILITY: Renders the zero-business KPI/stat-card primitive used by Admin Dashboard, aligned with Trainer Obsidian KPI cards.

import Link from 'next/link';
import type { AdminStatCardProps } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/AdminDashboardOverviewStatCardTypes';

const CARD_ACCENTS = {
  primary: {
    border: 'border-border hover:border-primary',
    topBar: 'bg-primary',
    stroke: 'var(--chart-primary)',
    badge: 'bg-primary-subtle border-border text-primary-text',
  },
  info: {
    border: 'border-border hover:border-primary',
    topBar: 'bg-info',
    stroke: 'var(--chart-info)',
    badge: 'bg-info-bg border-border text-info-text',
  },
  success: {
    border: 'border-border hover:border-primary',
    topBar: 'bg-success',
    stroke: 'var(--chart-success)',
    badge: 'bg-success-bg border-border text-success-text',
  },
  warning: {
    border: 'border-border hover:border-primary',
    topBar: 'bg-warning',
    stroke: 'var(--chart-warning)',
    badge: 'bg-warning-bg border-border text-warning-text',
  },
  danger: {
    border: 'border-border hover:border-primary',
    topBar: 'bg-danger',
    stroke: 'var(--chart-danger)',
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

export default function AdminDashboardOverviewStatCard({ title, value, change, changeType = 'neutral', icon: Icon, iconBg, iconColor, testId, href }: AdminStatCardProps) {
  const accent = resolveAccent(iconColor, iconBg);
  const card = (
    <div
      data-testid={testId}
      className={`relative overflow-hidden h-full min-w-0 rounded-2xl p-5 shadow-card border flex flex-col justify-between bg-card ${accent.border} motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${href ? 'cursor-pointer' : ''}`}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
      <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 end-0 h-14 w-32 opacity-25">
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={accent.stroke} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 flex-1 text-xs font-semibold text-secondary uppercase tracking-wider leading-tight">{title}</p>
          <div className={`p-2 rounded-xl border flex items-center justify-center shrink-0 ${iconBg ?? ''} ${accent.badge}`}>
            <Icon size={18} strokeWidth={2} className={iconColor} aria-hidden="true" />
          </div>
        </div>
        <p className="text-xl 2xl:text-kpi font-extrabold text-text-primary tabular-nums leading-tight break-words">{value}</p>
      </div>
      {change ? (
        <p className={`relative text-xs mt-3 pt-2.5 border-t border-border font-medium truncate ${changeType === 'up' ? 'text-success-text' : changeType === 'down' ? 'text-danger-text' : 'text-secondary'}`}>
          {changeType === 'up' ? '↑' : changeType === 'down' ? '↓' : ''} {change}
        </p>
      ) : null}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full min-w-0 no-underline rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">
        {card}
      </Link>
    );
  }

  return card;
}
