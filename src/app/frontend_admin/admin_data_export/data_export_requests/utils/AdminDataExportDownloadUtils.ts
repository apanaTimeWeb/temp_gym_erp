// RESPONSIBILITY: Browser download & safe URL helpers for Admin Data Export (zero hardcoded mock data).
// DATA FLOW: verified backend export payload -> safe blob/link download trigger -> browser.

export {
  DATA_TYPES,
  EXPORT_FORMATS,
  TARGET_GYMS,
  type DataType,
  type ExportFormat,
  type TargetGym,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants';

/** Validates an external download URL before opening in a safe detached tab. */
export function isSafeExportDownloadUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Triggers a Blob file download for server-returned export content. */
export function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
