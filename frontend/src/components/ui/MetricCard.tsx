'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface MetricCardProps {
  label?: string;
  title?: string;
  value: string | number;
  helper?: string;
  subtitle?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'default';
  icon?: LucideIcon | React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; 'aria-hidden'?: boolean }>;
  className?: string;
  'data-testid'?: string;
  testId?: string;
  onClick?: () => void;
  href?: string;
}

const TONE_STYLES = {
  primary: {
    border: 'border-border hover:border-border-focus',
    surface: 'bg-card',
    topBar: 'bg-primary',
    stroke: 'var(--chart-primary)',
    pill: 'bg-primary-subtle border border-border text-primary-text',
  },
  success: {
    border: 'border-border hover:border-success',
    surface: 'bg-card',
    topBar: 'bg-success',
    stroke: 'var(--chart-success)',
    pill: 'bg-success-bg border border-border text-success-text',
  },
  warning: {
    border: 'border-border hover:border-warning',
    surface: 'bg-card',
    topBar: 'bg-warning',
    stroke: 'var(--chart-warning)',
    pill: 'bg-warning-bg border border-border text-warning-text',
  },
  danger: {
    border: 'border-border hover:border-danger',
    surface: 'bg-card',
    topBar: 'bg-danger',
    stroke: 'var(--chart-danger)',
    pill: 'bg-danger-bg border border-border text-danger-text',
  },
  info: {
    border: 'border-border hover:border-info',
    surface: 'bg-card',
    topBar: 'bg-info',
    stroke: 'var(--chart-info)',
    pill: 'bg-info-bg border border-border text-info-text',
  },
  default: {
    border: 'border-border hover:border-border-focus',
    surface: 'bg-card',
    topBar: 'bg-chart-secondary',
    stroke: 'var(--chart-secondary)',
    pill: 'bg-surface-hover border border-border text-text-secondary',
  },
} as const;

export function MetricCard({
  label,
  title,
  value,
  helper,
  subtitle,
  tone = 'default',
  icon: Icon,
  className = '',
  'data-testid': dataTestId,
  testId,
  onClick,
  href,
}: MetricCardProps) {
  const displayTitle = label || title || '';
  const displaySubtitle = helper || subtitle;
  const accent = TONE_STYLES[tone] ?? TONE_STYLES.default;

  const cardContent = (
    <article
      tabIndex={onClick && !href ? 0 : undefined}
      role={onClick && !href ? 'button' : undefined}
      onClick={href ? undefined : onClick}
      onKeyDown={
        onClick && !href
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative overflow-hidden h-full min-w-0 rounded-2xl border p-5 shadow-card flex flex-col justify-between ${accent.surface} ${accent.border} motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${onClick || href ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page' : ''} ${className}`}
      data-testid={dataTestId || testId}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
      <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-14 w-32 opacity-20">
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={accent.stroke} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider break-words text-text-secondary">{displayTitle}</p>
          <p className="mt-2 break-words text-2xl font-extrabold tracking-tight text-text-primary tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${accent.pill}`}>
            <Icon size={18} strokeWidth={2.2} aria-hidden={true} />
          </div>
        )}
      </div>
      {displaySubtitle && (
        <p className="relative mt-3 pt-2.5 border-t border-border break-words text-xs font-medium text-text-secondary">{displaySubtitle}</p>
      )}
    </article>
  );

  if (href) {
    return (
      <a href={href} onClick={onClick} className="block h-full min-w-0 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page rounded-2xl">
        {cardContent}
      </a>
    );
  }

  return cardContent;
}

export default MetricCard;
