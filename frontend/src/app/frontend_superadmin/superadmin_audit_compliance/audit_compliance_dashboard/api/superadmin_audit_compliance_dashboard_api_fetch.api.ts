import { apiFetch } from '@/lib/api';

import type { ApiFetchOptions, ApiResponse } from '@/lib/api';

/** Feature-local thin adapter: forwards the global API transport and supplies the active browser locale. */
export async function superadminComplianceApiFetch<T>(
  url: string,
  options: ApiFetchOptions = {},
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);
  if (!headers.has('Accept-Language')) {
    const locale = typeof document !== 'undefined' ? (document.documentElement.lang || 'en') : 'en';
    headers.set('Accept-Language', locale);
  }
  return apiFetch<T>(url, { ...options, headers });
}
