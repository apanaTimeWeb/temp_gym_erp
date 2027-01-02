"use client";
// RESPONSIBILITY: Client entry point for Plans; owns the single query/hook instance and passes its controlled view state to children.
// DATA FLOW: feature data/state and user input → AdminBillingPlansCatalogMain → accessible UI/events routed to owning hooks (admin_plans/plans_catalog/components/main_view/AdminBillingPlansCatalogMain.tsx)

import { useAdminPlansLogic } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/hooks/useAdminBillingPlansCatalogLogic';
import AdminPlansToolbar from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/toolbar/AdminBillingPlansCatalogToolbar';
import AdminBillingPlansCatalogChangeRequestsPanel from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/change_requests/AdminBillingPlansCatalogChangeRequestsPanel';
import AdminPlansGrid from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/grid/AdminBillingPlansCatalogGrid';
import AdminPlansModal from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/modal/AdminBillingPlansCatalogModal';
import { AdminBillingPlansCatalogSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/shell/AdminBillingPlansCatalogSectionErrorBoundary';
import AdminBillingPlansCatalogToastViewport from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/feedback/AdminBillingPlansCatalogToastViewport';

/**
 * AdminBillingPlansCatalogMain renders the admin plans main UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminBillingPlansCatalogMain() {
  const logic = useAdminPlansLogic();
  return (
    <div className="min-h-full pb-10">
      <div className="space-y-5 p-4 sm:p-6">
        <AdminBillingPlansCatalogSectionErrorBoundary sectionName="toolbar">
          <AdminPlansToolbar logic={logic} />
        </AdminBillingPlansCatalogSectionErrorBoundary>
        <AdminBillingPlansCatalogSectionErrorBoundary sectionName="grid">
          <AdminPlansGrid logic={logic} />
        </AdminBillingPlansCatalogSectionErrorBoundary>
        <AdminBillingPlansCatalogSectionErrorBoundary sectionName="change-requests">
          <AdminBillingPlansCatalogChangeRequestsPanel />
        </AdminBillingPlansCatalogSectionErrorBoundary>
      </div>
      <AdminBillingPlansCatalogSectionErrorBoundary sectionName="modal">
        <AdminPlansModal logic={logic} />
      </AdminBillingPlansCatalogSectionErrorBoundary>
      <AdminBillingPlansCatalogToastViewport />
    </div>
  );
}

