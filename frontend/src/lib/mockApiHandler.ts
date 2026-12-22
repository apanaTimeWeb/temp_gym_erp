import type { ApiResponse } from '@/lib/api';
import { buildMockSuccess } from '@/lib/mock_response';
import { handleAdminMockApiRequest } from '@/lib/adminMockHandlers';
import { handleManagerMockApiRequest } from '@/lib/managerMockHandlers';
import { handleSuperadminMockApiRequest } from '@/lib/superadminMockHandlers';
import { handleTrainerMockApiRequest } from '@/lib/trainerMockHandlers';

export function handleMockApiRequest(endpoint: string, options: RequestInit = {}): ApiResponse<unknown> | null {
  // Defence in depth: the production API path cannot dispatch local fixtures.
  if (process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'test') return null;
  const method = (options.method || 'GET').toUpperCase();
  const separator = endpoint.indexOf('?');
  const urlPath = separator < 0 ? endpoint : endpoint.slice(0, separator);
  if (!urlPath) return null;
  // Authentication and session issuance always belong to the mounted server routes.
  if (/(?:^|\/)auth(?:\/|$)/i.test(urlPath)) return null;
  const queryStr = separator < 0 ? '' : endpoint.slice(separator + 1);
  const searchParams = new URLSearchParams(queryStr);

  // SUPERADMIN ENDPOINTS
  if (urlPath.startsWith('/superadmin') || urlPath.startsWith('/api/v1/superadmin') || urlPath.startsWith('/frontend_superadmin')) {
    const superadminResponse = handleSuperadminMockApiRequest(urlPath, method, searchParams, options);
    if (superadminResponse) return superadminResponse;
  }

  // GLOBAL EXPORT
  if (urlPath === '/export-data' || urlPath.endsWith('/export-data')) {
    return buildMockSuccess({ downloadUrl: '/__mocks__/superadmin/export.csv', jobId: `job_${Date.now()}` }, 'Export generated successfully');
  }
  // PUBLIC LANDING ENDPOINTS
  if (urlPath === '/landing/bookings' && method === 'POST') {
    return buildMockSuccess(null, 'Booking submitted successfully. Our team will contact you shortly.');
  }
  if (urlPath === '/landing/contact' && method === 'POST') {
    return buildMockSuccess(null, 'Message sent successfully. We will get back to you shortly.');
  }

  // MANAGER ENDPOINTS
  if (urlPath.startsWith('/api/v1/manager') || urlPath.startsWith('/manager')) {
    const managerResponse = handleManagerMockApiRequest(urlPath, method, searchParams, options);
    if (managerResponse) return managerResponse;
  }

  // TRAINER ENDPOINTS
  if (
    urlPath.startsWith('/trainer') ||
    urlPath.startsWith('/frontend_trainer') ||
    urlPath.startsWith('/api/v1/trainer') ||
    urlPath.startsWith('/api/trainer')
  ) {
    const trainerResponse = handleTrainerMockApiRequest(urlPath, method, searchParams, options);
    if (trainerResponse) return trainerResponse;
  }

  // 2. ADMIN ENDPOINTS
  if (
    urlPath.startsWith('/admin') ||
    urlPath.startsWith('/frontend_admin') ||
    urlPath.startsWith('/api/v1/admin') ||
    urlPath.startsWith('/api/admin')
  ) {
    const adminResponse = handleAdminMockApiRequest(urlPath, method, searchParams, options);
    if (adminResponse) return adminResponse;
  }

  // Fallback for Admin Endpoints
  const adminFallback = handleAdminMockApiRequest(urlPath, method, searchParams, options);
  if (adminFallback) return adminFallback;

  // Fallback for Trainer Endpoints
  const trainerResponse = handleTrainerMockApiRequest(urlPath, method, searchParams, options);
  if (trainerResponse) return trainerResponse;

  return null;
}
