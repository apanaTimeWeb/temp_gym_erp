// RESPONSIBILITY: Builds stable Plans route query strings while resetting pagination when a filter changes.
// DATA FLOW: verified feature data → focused utility → formatted/normalized result → owning component or hook (admin_plans/plans_catalog/utils/AdminBillingPlansCatalogUrlState.ts)

import type { ReadonlyURLSearchParams } from 'next/navigation';
import type { AdminPlansUrlUpdate } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/types/AdminBillingPlansCatalogTypes';

/** buildAdminPlansQueryString provides a feature-local utility used by the Admin module without introducing cross-feature business dependencies. */
export function buildAdminPlansQueryString(searchParams: ReadonlyURLSearchParams | URLSearchParams, update: AdminPlansUrlUpdate): string {
  const params = new URLSearchParams(searchParams.toString());
  if ('search' in update) {
    if (update.search) params.set('search', update.search);
    else params.delete('search');
    params.set('page', '1');
  }
  if ('tier' in update) {
    if (update.tier && update.tier !== 'All') params.set('tier', update.tier);
    else params.delete('tier');
    params.set('page', '1');
  }
  if (update.page !== undefined) params.set('page', String(update.page));
  return `?${params.toString()}`;
}
