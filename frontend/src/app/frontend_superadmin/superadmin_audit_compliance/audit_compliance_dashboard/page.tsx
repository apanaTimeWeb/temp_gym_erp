// RESPONSIBILITY: Server route entry for audit_compliance_dashboard with Metadata and Suspense boundary.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import SuperadminAuditComplianceMain from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_main/SuperadminAuditComplianceDashboardMain';
import SuperadminAuditComplianceLoadingSkeleton from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_states_and_feedback/SuperadminAuditComplianceDashboardLoadingSkeleton';

export const metadata: Metadata = {
  title: 'Tax & Compliance | Superadmin',
  description: 'Registration coverage, tax configuration, and compliance document readiness.',
};

export default function SuperadminAuditCompliancePage() {
  return (
    <Suspense fallback={<SuperadminAuditComplianceLoadingSkeleton />}>
      <SuperadminAuditComplianceMain />
    </Suspense>
  );
}
