// RESPONSIBILITY: Renders the zero-business KPI/stat-card primitive used by Admin features, aligned with Trainer Obsidian KPI cards.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary

import type { AdminStatCardProps } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/types/AdminCommunicationNoticesAndAnnouncementsStatCardTypes';

const CARD_ACCENTS = {
  orange: {
    border: 'border-border hover:border-border-hover',
    surface: 'bg-card',
    topBar: 'from-primary via-primary-hover to-transparent',
    glow: 'bg-primary-subtle',
    stroke: 'text-primary-text',
    badge: 'bg-primary-subtle border-border text-primary-text',
    shadow: 'hover:shadow-card-hover',
  },
  sky: {
    border: 'border-border hover:border-border-hover',
    surface: 'bg-card',
    topBar: 'from-info via-info-bg to-transparent',
    glow: 'bg-info-bg',
    stroke: 'text-info-text',
    badge: 'bg-info-bg border-border text-info-text',
    shadow: 'hover:shadow-card-hover',
  },
  emerald: {
    border: 'border-border hover:border-border-hover',
    surface: 'bg-card',
    topBar: 'from-success via-success-bg to-transparent',
    glow: 'bg-success-bg',
    stroke: 'text-success-text',
    badge: 'bg-success-bg border-border text-success-text',
    shadow: 'hover:shadow-card-hover',
  },
  amber: {
    border: 'border-border hover:border-border-hover',
    surface: 'bg-card',
    topBar: 'from-warning via-warning-bg to-transparent',
    glow: 'bg-warning-bg',
    stroke: 'text-warning-text',
    badge: 'bg-warning-bg border-border text-warning-text',
    shadow: 'hover:shadow-card-hover',
  },
  rose: {
    border: 'border-border hover:border-border-hover',
    surface: 'bg-card',
    topBar: 'from-danger via-danger-bg to-transparent',
    glow: 'bg-danger-bg',
    stroke: 'text-danger-text',
    badge: 'bg-danger-bg border-border text-danger-text',
    shadow: 'hover:shadow-card-hover',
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

export default function AdminNavigationLayoutStatCard({ title, value, change, changeType = 'neutral', icon: Icon, iconBg, iconColor, testId }: AdminStatCardProps) {
  const accent = resolveAccent(iconColor, iconBg);
  return (
    <div
      data-testid={testId}
      className={`relative overflow-hidden h-full min-w-0 rounded-2xl p-5 shadow-card border flex flex-col justify-between ${accent.surface} ${accent.border} ${accent.shadow} motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5`}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${accent.topBar}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute -end-6 -bottom-6 h-24 w-24 rounded-full blur-2xl opacity-35 ${accent.glow}`} />
      <svg aria-hidden="true" viewBox="0 0 150 45" className={`pointer-events-none absolute bottom-0 end-0 h-14 w-32 opacity-25 ${accent.stroke}`}>
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-secondary uppercase tracking-wider truncate">{title}</p>
          <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-2 truncate">{value}</p>
        </div>
        <div className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 shadow-sm ${iconBg ?? ''} ${accent.badge}`}>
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
