/**
 * RESPONSIBILITY: Module-owned TypeScript module SuperadminBillingInvoicesQueryKeys owned by the superadmin_billing_invoices feature boundary.
 * INTENT: Keep this file’s presentation, logic, and state responsibility isolated from unrelated business modules.
 * STATE DEPENDENCIES: No React/client state primitive detected.
 * MODULE DEPENDENCIES: No static module imports; see dynamic import sites in source.
 * EDGE CASES: Preserve implemented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 * REPAIR CONSTRAINT: Cross-feature business dependencies require explicit documentation; do not move business logic into global UI infrastructure.
 */
// RESPONSIBILITY: Defines the canonical TanStack Query keys for the superadmin_billing_invoices feature.
export interface SuperadminBillingInvoicesScope {
  tenantId?: string | null;
  userId?: string | null;
}

const resolveScopeKey = (scope?: SuperadminBillingInvoicesScope) => ({
  tenantId: scope?.tenantId ?? 'global',
  userId: scope?.userId ?? 'anonymous',
});

export const SUPERADMIN_BILLING_INVOICES_QUERY_KEYS = {
  all: ['superadmin_billing_invoices'] as const,
  scoped: (scope?: SuperadminBillingInvoicesScope) =>
    ['superadmin_billing_invoices', resolveScopeKey(scope)] as const,
  list: (queryParams: Readonly<Record<string, string>>) => ['superadmin_billing_invoices', 'list', queryParams] as const,
  scopedList: (scope: SuperadminBillingInvoicesScope | undefined, queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_billing_invoices', resolveScopeKey(scope), 'list', queryParams] as const,
  tenants: ['superadmin_billing_invoices', 'tenants'] as const,
  scopedTenants: (scope?: SuperadminBillingInvoicesScope) =>
    ['superadmin_billing_invoices', resolveScopeKey(scope), 'tenants'] as const,
};
