// RESPONSIBILITY: Dedicated empty state for the Affiliates Management table with CTA to add first affiliate.
'use client';

import { Plus, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAffiliatesEmptyStateProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_empty_state.types';

/**
 * @description Renders localized empty state UI when no affiliates match current filters.
 * @dependencies Uses semantic design tokens and next-intl translations.
 * @edge-case Maintains 44px touch target on CTA button and keyboard focus visibility.
 */
export default function SuperadminAffiliatesManagementEmptyState({ onAddClick }: SuperadminAffiliatesEmptyStateProps) {
  const t = useTranslations('superadmin_affiliates');
  return (
    <div
      className="flex flex-col items-center justify-center py-12 px-4 text-center"
      data-testid="superadmin_affiliates-superadmin-affiliates-empty-state-affiliates-empty-state-empty"
    >
      <div
        className="w-16 h-16 rounded-full bg-floating border border-border flex items-center justify-center mb-4"
        data-testid="superadmin_affiliates-affiliatesemptystate-state"
      >
        <Users size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-text-primary">{t('ui.no_affiliates_yet_87b9801')}</h3>
      <p className="text-sm text-text-secondary mt-1 max-w-xs">
        {t('ui.add_your_first_affiliate_partner_to_start_tracki_0e61f8c')}
      </p>
      <button
        type="button"
        onClick={onAddClick}
        className="min-h-11 mt-4 inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary text-sm font-medium rounded-lg motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        data-testid="superadmin_affiliates-superadmin-affiliates-empty-state-affiliates-empty-state-add"
      >
        <Plus size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.add_first_affiliate_944fe87')}
      </button>
    </div>
  );
}
