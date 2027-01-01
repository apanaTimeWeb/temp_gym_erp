'use client';
// RESPONSIBILITY: Generic Superadmin layout transport delegate wrapping the canonical host apiFetch adapter.
// DATA FLOW: Caller options -> SuperadminPlatformShellLayoutApiFetch -> @/lib/api apiFetch -> ApiResponse<T>.
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';

/**
 * @description Delegates the role transport to the canonical host API client.
 * @dependencies The host owns request headers, endpoint safety and envelope validation.
 * @edge-case Explicit caller headers and data/response schemas are forwarded unchanged; never double-wraps ApiResponse<T>.
 */
export async function SuperadminPlatformShellLayoutApiFetch<T>(
  url: string,
  options: Parameters<typeof apiFetch>[1] = {},
): Promise<ApiResponse<T>> {
  return apiFetch<T>(url, options);
}
