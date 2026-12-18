// RESPONSIBILITY: Defines behavioral regression tests for AdminDataExportRequestsMain; verifies live API dispatch, idempotency, and error surfacing.
// DATA FLOW: NextIntlClientProvider -> AdminDataExportRequestsMain -> useAdminDataExportRequestsLogic -> mocked @/lib/api transport.

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import enMessages from '@/app/frontend_admin/admin_data_export/data_export_requests/locales/admin_data_export_requests_en.json';
import AdminDataExportMain from '@/app/frontend_admin/admin_data_export/data_export_requests/components/main_view/AdminDataExportRequestsMain';
import { apiFetch } from '@/lib/api';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string | number>) => {
    const dict = enMessages['data-export'].AdminDataExportPage as Record<string, string>;
    let text = dict[key] ?? key;
    if (values) {
      Object.entries(values).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, String(v));
      });
    }
    return text;
  },
}));

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

describe('AdminDataExportMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders New Export form and dataset options', () => {
    render(<AdminDataExportMain />);
    expect(screen.getByRole('heading', { name: 'Data Export' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'New Export' })).toBeTruthy();
    expect(screen.getByText('Select data type, format, gyms, and date range')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Generate & Download CSV' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Quick Preset Datasets' })).toBeTruthy();
  });

  it('calls live backend export endpoint with Idempotency-Key and surfaces queued status', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      message: 'Queued',
      requestId: 'req-1',
      data: { requestId: 'exp-123', status: 'QUEUED' },
    } as never);

    render(<AdminDataExportMain />);

    fireEvent.click(screen.getByRole('button', { name: 'Generate & Download CSV' }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
    const [endpoint, init] = vi.mocked(apiFetch).mock.calls[0] ?? [];
    expect(endpoint).toBe('/admin/data-export/requests');
    expect((init?.headers as Record<string, string>)['Idempotency-Key']).toBeTruthy();
    expect(await screen.findByRole('status')).toHaveTextContent('exp-123');
  });

  it('surfaces backend error without fabricating local mock export files', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: false,
      message: 'Export service offline',
      data: null,
      errorCode: 'SERVICE_UNAVAILABLE',
      statusCode: 503,
      requestId: 'req-2',
    } as never);

    render(<AdminDataExportMain />);

    fireEvent.click(screen.getByRole('button', { name: 'Generate & Download CSV' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Export service offline');
  });
});
