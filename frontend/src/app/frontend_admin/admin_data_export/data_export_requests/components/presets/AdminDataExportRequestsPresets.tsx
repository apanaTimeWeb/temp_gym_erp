"use client";
// RESPONSIBILITY: Renders preset dataset quick-export cards backed by live Admin Data Export API actions.
// DATA FLOW: preset card action -> onExportPreset handler -> useAdminDataExportRequestsLogic -> AdminDataExportApi.

import { Database, Download, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ADMIN_DATA_EXPORT_PRESET_DATASETS } from '@/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants';

export interface AdminDataExportRequestsPresetsProps {
  downloadingPreset: string | null;
  isBusy?: boolean;
  onExportPreset: (presetId: string) => void;
}

/** Renders preset dataset export triggers without hardcoded mock rows. */
export function AdminDataExportRequestsPresets({
  downloadingPreset,
  isBusy = false,
  onExportPreset,
}: AdminDataExportRequestsPresetsProps) {
  const t = useTranslations('data-export');

  return (
    <section className="space-y-3" aria-labelledby="quick-presets-heading">
      <h2 id="quick-presets-heading" className="text-sm font-bold uppercase tracking-wider text-secondary">
        {t('AdminDataExportPage.quickPresets')}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ADMIN_DATA_EXPORT_PRESET_DATASETS.map((ds) => {
          const isDownloading = downloadingPreset === ds.id;
          return (
            <div key={ds.id} className="rounded-xl border border-border bg-card p-5 shadow-card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Database size={18} className="text-primary-text shrink-0" aria-hidden="true" strokeWidth={2} />
                  <h3 className="font-semibold text-text-primary">{t(`AdminDataExportPage.${ds.labelKey}`)}</h3>
                </div>
                <p className="text-xs text-secondary leading-relaxed">{t(`AdminDataExportPage.${ds.descriptionKey}`)}</p>
              </div>
              <button
                type="button"
                onClick={() => onExportPreset(ds.id)}
                disabled={isDownloading || isBusy}
                aria-busy={isDownloading}
                className="inline-flex min-h-11 min-w-44 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
              >
                {isDownloading ? (
                  <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" strokeWidth={2} />
                ) : (
                  <Download size={18} aria-hidden="true" strokeWidth={2} />
                )}
                <span>{isDownloading ? t('AdminDataExportPage.generating') : t('AdminDataExportPage.instantExportCsv')}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export const AdminDataExportPresets = AdminDataExportRequestsPresets;
