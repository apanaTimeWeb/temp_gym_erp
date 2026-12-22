// RESPONSIBILITY: Pure status badge for an affiliate using semantic tokens plus accessible icon indicators.
'use client';

import { CheckCircle2, PauseCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_AFFILIATE_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';

import type { SuperadminAffiliatesAffiliateStatusBadgeProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_affiliate_status_badge.types';

/**
 * @description Renders an accessible, non-color-only affiliate status pill.
 * @dependencies Uses SUPERADMIN_AFFILIATE_STATUS_CODES constants and next-intl translations.
 * @edge-case Returns null safely for unknown status values.
 */
export default function SuperadminAffiliatesManagementAffiliateStatusBadge({
  status,
}: SuperadminAffiliatesAffiliateStatusBadgeProps) {
  const t = useTranslations('superadmin_affiliates');
  switch (status) {
    case SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE:
      return (
        <span
          data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-status-badge-superadmin_affiliates-affiliates-superadminaffiliatestatusbadge-status"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text"
        >
          <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.active_8b4e3d3')}
        </span>
      );
    case SUPERADMIN_AFFILIATE_STATUS_CODES.INACTIVE:
      return (
        <span
          data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-status-badge-affiliates-superadminaffiliatestatusbadge-status-secondary"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-floating text-text-secondary"
        >
          <PauseCircle size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.inactive_b59b691')}
        </span>
      );
    default:
      return null;
  }
}
