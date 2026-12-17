// RESPONSIBILITY: Renders one expandable Compliance Document desktop row with semantic tokens and accessible details.
'use client';
import { Fragment } from 'react';

import Tooltip from '@/components/ui/Tooltip';
import { displayValue } from '@/lib/display_value';

import { getSuperadminAuditComplianceStatusBadgeClasses } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/constants/superadmin_audit_compliance_dashboard_status_badge_config.constants';
import { formatComplianceDate } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFormatters';

import type { SuperadminAuditComplianceResponse } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/types/superadmin_audit_compliance_dashboard.types';

const TABLE_COLUMN_COUNT = 4;

interface SuperadminAuditComplianceDashboardDocumentRowProps {
  document: SuperadminAuditComplianceResponse['documents'][number];
  expanded: boolean;
  locale: string;
  onToggle: () => void;
  statusLabel: string;
  tenantLabel: string;
  documentLabel: string;
  statusHeading: string;
  expiryHeading: string;
  toggleLabel: string;
}

export function SuperadminAuditComplianceDashboardDocumentRow({
  document,
  expanded,
  locale,
  onToggle,
  statusLabel,
  documentLabel,
  statusHeading,
  expiryHeading,
  toggleLabel,
}: SuperadminAuditComplianceDashboardDocumentRowProps) {
  return (
    <Fragment>
      <tr className="group border-b border-border hover:bg-surface-hover motion-safe:transition-colors">
        <th
          scope="row"
          className="sticky start-0 z-10 border-e border-border bg-card px-4 py-3 text-start font-medium text-text-primary group-hover:bg-surface-hover group-focus-within:bg-surface-hover motion-safe:transition-colors"
        >
          <Tooltip content={displayValue(document.tenant)}>
            <button
              type="button"
              className="min-h-11 max-w-56 truncate text-start underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-expanded={expanded}
              aria-label={toggleLabel}
              onClick={onToggle}
            >
              {displayValue(document.tenant)}
            </button>
          </Tooltip>
        </th>
        <td className="px-4 py-3 text-text-secondary">{displayValue(document.document)}</td>
        <td className="px-4 py-3">
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getSuperadminAuditComplianceStatusBadgeClasses(document.status)}`}
          >
            {statusLabel}
          </span>
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-text-secondary">
          {formatComplianceDate(document.expires, locale)}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-border bg-surface-zebra">
          <td colSpan={TABLE_COLUMN_COUNT} className="px-4 py-3">
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-text-secondary">{documentLabel}</dt>
                <dd className="font-medium text-text-primary">{displayValue(document.document)}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-secondary">{statusHeading}</dt>
                <dd className="font-medium text-text-primary">{statusLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-secondary">{expiryHeading}</dt>
                <dd className="font-medium text-text-primary">
                  {formatComplianceDate(document.expires, locale)}
                </dd>
              </div>
            </dl>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
