/** Route-level error-boundary contract owned by Superadmin Compliance. */
export interface SuperadminAuditComplianceRouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}
