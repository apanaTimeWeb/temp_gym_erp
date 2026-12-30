import React from 'react';
import Link from 'next/link';

export interface ManagerStatCardProps {
  title: string;
  value: string | number;
  icon?: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; 'aria-hidden'?: boolean }>;
  iconBg?: string;
  iconColor?: string;
  subtitle?: string;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  className?: string;
  testId?: string;
  'data-testid'?: string;
  href?: string;
}

const CARD_ACCENTS = {
  orange: {
    border: 'border-border hover:border-border-focus',
    surface: 'bg-card',
    topBar: 'bg-primary',
    badge: 'bg-primary-subtle border-border text-primary-text',
  },
  sky: {
    border: 'border-border hover:border-info',
    surface: 'bg-card',
    topBar: 'bg-info',
    badge: 'bg-info-bg border-border text-info-text',
  },
  emerald: {
    border: 'border-border hover:border-success',
    surface: 'bg-card',
    topBar: 'bg-success',
    badge: 'bg-success-bg border-border text-success-text',
  },
  amber: {
    border: 'border-border hover:border-warning',
    surface: 'bg-card',
    topBar: 'bg-warning',
    badge: 'bg-warning-bg border-border text-warning-text',
  },
  rose: {
    border: 'border-border hover:border-danger',
    surface: 'bg-card',
    topBar: 'bg-danger',
    badge: 'bg-danger-bg border-border text-danger-text',
  },
} as const;

function resolveAccent(iconColor?: string) {
  if (iconColor?.includes('info') || iconColor?.includes('sky') || iconColor?.includes('cyan')) return CARD_ACCENTS.sky;
  if (iconColor?.includes('success') || iconColor?.includes('emerald')) return CARD_ACCENTS.emerald;
  if (iconColor?.includes('warning') || iconColor?.includes('amber')) return CARD_ACCENTS.amber;
  if (iconColor?.includes('danger') || iconColor?.includes('rose')) return CARD_ACCENTS.rose;
  return CARD_ACCENTS.orange;
}

export default function ManagerStatCard({
  title,
  value,
  icon: Icon,
  iconBg = 'bg-primary-subtle',
  iconColor = 'text-primary-text',
  subtitle,
  change,
  changeType = 'neutral',
  className = '',
  testId,
  'data-testid': dataTestIdProp,
  href,
}: ManagerStatCardProps) {
  const accent = resolveAccent(iconColor);
  const card = (
    <div
      className={`manager-stat-card relative overflow-hidden h-full min-w-0 rounded-2xl p-4 sm:p-5 shadow-card border flex flex-col justify-between ${accent.surface} ${accent.border} motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${href ? 'cursor-pointer' : ''} ${className}`}
      data-testid={testId || dataTestIdProp}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-xs font-semibold text-text-secondary">{title}</p>
          <p className="manager-stat-value mt-2 break-words font-bold tracking-tight text-text-primary tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 shadow-sm ${iconBg ?? ''} ${accent.badge}`}>
            <Icon size={18} className={iconColor} strokeWidth={2.2} aria-hidden />
          </div>
        )}
      </div>
      {(subtitle || change) && (
        <div className="relative mt-3 pt-2.5 border-t border-border flex flex-wrap items-center gap-2 text-xs font-medium">
          {change && (
            <span
              className={`font-semibold ${
                changeType === 'up'
                  ? 'text-success-text'
                  : changeType === 'down'
                  ? 'text-danger-text'
                  : 'text-text-secondary'
              }`}
            >
              {changeType === 'up' ? '↑ ' : changeType === 'down' ? '↓ ' : ''}{change}
            </span>
          )}
          {subtitle && <span className="break-words text-text-secondary">{subtitle}</span>}
        </div>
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
