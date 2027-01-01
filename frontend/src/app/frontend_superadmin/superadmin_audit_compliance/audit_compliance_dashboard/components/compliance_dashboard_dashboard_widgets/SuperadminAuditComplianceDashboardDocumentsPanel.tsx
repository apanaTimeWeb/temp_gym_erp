// RESPONSIBILITY: Renders compliance documents as responsive mobile cards (<768px) and an accessible desktop table.
'use client';
import { useState } from 'react';

import { useLocale, useTranslations } from 'next-intl';

import Panel from '@/components/ui/Panel';
import { displayValue } from '@/lib/display_value';

import { SuperadminAuditComplianceDashboardDocumentRow } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_dashboard_widgets/SuperadminAuditComplianceDashboardDocumentRow';
import SuperadminAuditComplianceDocumentsEmptyState from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_states_and_feedback/SuperadminAuditComplianceDashboardDocumentsEmptyState';
import {
  getSuperadminAuditComplianceStatusBadgeClasses,
  SUPERADMIN_AUDIT_COMPLIANCE_DOCUMENT_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/constants/superadmin_audit_compliance_dashboard_status_badge_config.constants';
import { formatComplianceDate } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFormatters';

import type { SuperadminAuditComplianceSectionProps } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/types/superadmin_audit_compliance_dashboard.types';

export default function SuperadminAuditComplianceDashboardDocumentsPanel({
  data,
}: SuperadminAuditComplianceSectionProps) {
  const t = useTranslations('superadmin_audit_compliance');
  const locale = useLocale();
  const [expandedDocument, setExpandedDocument] = useState<string | null>(null);

  const keyedDocuments = (() => {
    const seen = new Map<string, number>();
    return data.documents.map((doc) => {
      const base = `${doc.tenant}::${doc.document}::${doc.expires ?? 'none'}`;
      const occurrence = (seen.get(base) ?? 0) + 1;
      seen.set(base, occurrence);
      return { doc, key: occurrence === 1 ? base : `${base}#${occurrence}` };
    });
  })();
  const documentStatusLabel = (status: string) => {
    if (status === SUPERADMIN_AUDIT_COMPLIANCE_DOCUMENT_STATUS_CODES.VALID) return t('ui.document_status_valid');
    if (status === SUPERADMIN_AUDIT_COMPLIANCE_DOCUMENT_STATUS_CODES.EXPIRING) return t('ui.document_status_expiring');
    return displayValue(status);
  };

  if (keyedDocuments.length === 0) {
    return (
      <Panel
        title={t('ui.compliance_documents_02396dac')}
        description={t('ui.tenant_level_registrations_and_expiry_dates_929cfe01')}
      >
        <SuperadminAuditComplianceDocumentsEmptyState />
      </Panel>
    );
  }

  return (
    <Panel
      title={t('ui.compliance_documents_02396dac')}
      description={t('ui.tenant_level_registrations_and_expiry_dates_929cfe01')}
    >
      <div className="space-y-3 md:hidden">
        {keyedDocuments.map(({ doc, key }) => {
          const expanded = expandedDocument === key;
          const statusText = documentStatusLabel(doc.status);

          return (
            <article key={key} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-label={t(expanded ? 'ui.hide_document_details' : 'ui.show_document_details', {
                    tenant: doc.tenant,
                  })}
                  onClick={() => setExpandedDocument(expanded ? null : key)}
                  className="min-h-11 text-start font-medium text-text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {displayValue(doc.tenant)}
                </button>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${getSuperadminAuditComplianceStatusBadgeClasses(doc.status)}`}
                >
                  {statusText}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-text-secondary">{t('ui.document_09453598')}</dt>
                  <dd className="mt-0.5 font-medium text-text-primary">{displayValue(doc.document)}</dd>
                </div>
                <div>
                  <dt className="text-text-secondary">{t('ui.expiry_ad7a5dcc')}</dt>
                  <dd className="mt-0.5 font-medium text-text-primary">
                    {formatComplianceDate(doc.expires, locale)}
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-sm">
            <caption className="sr-only">{t('ui.compliance_documents_02396dac')}</caption>
            <thead>
              <tr className="border-b border-border bg-surface-zebra text-start text-xs font-bold uppercase tracking-wider text-text-secondary">
                <th
                  scope="col"
                  className="sticky start-0 z-10 border-e border-border bg-surface-zebra px-4 py-3 text-start font-bold uppercase tracking-wider text-text-secondary"
                >
                  {t('ui.tenant_6252d057')}
                </th>
                <th scope="col" className="px-4 py-3 text-start font-bold uppercase tracking-wider text-text-secondary">
                  {t('ui.document_09453598')}
                </th>
                <th scope="col" className="px-4 py-3 text-start font-bold uppercase tracking-wider text-text-secondary">
                  {t('ui.status_ec53a8c4')}
                </th>
                <th scope="col" className="px-4 py-3 text-start font-bold uppercase tracking-wider text-text-secondary">
                  {t('ui.expiry_ad7a5dcc')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {keyedDocuments.map(({ doc, key }) => {
                const expanded = expandedDocument === key;
                return (
                  <SuperadminAuditComplianceDashboardDocumentRow
                    key={key}
                    document={doc}
                    expanded={expanded}
                    locale={locale}
                    onToggle={() => setExpandedDocument(expanded ? null : key)}
                    statusLabel={documentStatusLabel(doc.status)}
                    tenantLabel={t('ui.tenant_6252d057')}
                    documentLabel={t('ui.document_09453598')}
                    statusHeading={t('ui.status_ec53a8c4')}
                    expiryHeading={t('ui.expiry_ad7a5dcc')}
                    toggleLabel={t(expanded ? 'ui.hide_document_details' : 'ui.show_document_details', {
                      tenant: doc.tenant,
                    })}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}
