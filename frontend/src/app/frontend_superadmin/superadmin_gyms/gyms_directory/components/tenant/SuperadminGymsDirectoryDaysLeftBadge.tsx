'use client';

import React from 'react';
import { AlertCircle, Clock, Calendar } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getDaysLeft } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryTenantUtils';

export interface SuperadminGymsDirectoryDaysLeftBadgeProps {
  expiryDateStr?: string | null;
  className?: string;
}

export type DaysLeftBadgeProps = SuperadminGymsDirectoryDaysLeftBadgeProps;

export function SuperadminGymsDirectoryDaysLeftBadge({ expiryDateStr, className = '' }: SuperadminGymsDirectoryDaysLeftBadgeProps) {
  const t = useTranslations('superadmin_gyms');
  const result = getDaysLeft(expiryDateStr);
  const label = result.isExpired
    ? t('ui.badge_expired')
    : result.daysLeft === 1
      ? t('ui.days_left_one')
      : t('ui.days_left_many', { count: result.daysLeft });

  if (result.isExpired) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger ${className}`}
        title={t('ui.days_left_expired_title')}
      >
        <AlertCircle size={12} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  if (result.isExpiringSoon) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger motion-safe:animate-pulse ${className}`}
        title={t('ui.days_left_soon_title', { label })}
      >
        <Clock size={12} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-card text-text-secondary border border-border ${className}`}
      title={label}
    >
      <Calendar size={12} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export const DaysLeftBadge = SuperadminGymsDirectoryDaysLeftBadge;
