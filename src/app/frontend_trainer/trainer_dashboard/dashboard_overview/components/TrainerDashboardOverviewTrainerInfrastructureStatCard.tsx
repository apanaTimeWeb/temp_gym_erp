// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
// RESPONSIBILITY: Renders a single KPI stat card (icon, label, big number, trend). Used in dashboard and module KPI rows.
import Link from 'next/link';
import type { TrainerInfrastructureStatCardProps } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/types/TrainerDashboardOverviewTrainerInfrastructureStatCardProps';

const CARD_ACCENTS = {
  primary: {
    topBar: 'bg-primary',
    stroke: 'stroke-primary',
    badge: 'bg-primary-subtle border-border text-primary-text',
  },
  info: {
    topBar: 'bg-info',
    stroke: 'stroke-info',
    badge: 'bg-info-bg border-border text-info-text',
  },
  success: {
    topBar: 'bg-success',
    stroke: 'stroke-success',
    badge: 'bg-success-bg border-border text-success-text',
  },
  warning: {
    topBar: 'bg-warning',
    stroke: 'stroke-warning',
    badge: 'bg-warning-bg border-border text-warning-text',
  },
} as const;

function resolveAccent(iconColor?: string) {
  if (iconColor?.includes('info')) return CARD_ACCENTS.info;
  if (iconColor?.includes('success')) return CARD_ACCENTS.success;
  if (iconColor?.includes('warning')) return CARD_ACCENTS.warning;
  return CARD_ACCENTS.primary;
}

export default function TrainerInfrastructureStatCard({
  title,
  value,
  change,
  changeType = 'neutral',
  icon: Icon,
  iconBg,
  iconColor,
  href,
}: TrainerInfrastructureStatCardProps) {
  const accent = resolveAccent(iconColor);
  const card = (
    <div
      className={`relative overflow-hidden h-full min-w-0 rounded-2xl p-5 shadow-card border border-border bg-card flex flex-col justify-between motion-safe:transition-all motion-safe:duration-base hover:border-border-hover ${
        href ? 'cursor-pointer motion-safe:hover:-translate-y-0.5' : ''
      }`}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
      <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-14 w-32 opacity-20">
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" className={accent.stroke} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">{title}</p>
          <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-2">{value}</p>
        </div>
        <div className={`p-2.5 rounded-xl border border-border flex items-center justify-center shrink-0 ${iconBg || accent.badge}`}>
          <Icon size={18} strokeWidth={2} className={iconColor} aria-hidden="true" />
        </div>
      </div>
      {change && (
        <p
          className={`relative text-xs mt-3 pt-2.5 border-t border-border font-medium ${
            changeType === 'up' ? 'text-success-text' : changeType === 'down' ? 'text-danger-text' : 'text-text-secondary'
          }`}
        >
          {changeType !== 'neutral' && <span aria-hidden="true">{changeType === 'up' ? '↑ ' : '↓ '}</span>}
          {change}
        </p>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full min-w-0 no-underline rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        {card}
      </Link>
    );
  }

  return card;
}
