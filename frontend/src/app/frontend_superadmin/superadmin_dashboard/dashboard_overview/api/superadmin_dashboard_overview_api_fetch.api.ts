// RESPONSIBILITY: Feature-local API transport delegate wrapping the canonical host apiFetch adapter.
// DATA FLOW: Feature API client -> superadminDashboardApiFetch -> @/lib/api apiFetch -> ApiResponse<T>.
import { apiFetch } from '@/lib/api';

import type { ApiFetchOptions, ApiResponse } from '@/lib/api';

/** Feature-local adapter over the approved global transport; avoids sibling business-module dependencies. */
export async function superadminDashboardApiFetch<T>(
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
