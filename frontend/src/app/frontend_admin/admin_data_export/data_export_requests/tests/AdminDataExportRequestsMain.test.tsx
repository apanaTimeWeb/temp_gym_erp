// RESPONSIBILITY: Defines behavioral regression tests for AdminDataExportRequestsMain; verifies live API dispatch, intent-scoped idempotency, EN/HI rendering, safe error redaction, and invalid date focus.
// DATA FLOW: mocked next-intl EN/HI bundles -> AdminDataExportRequestsMain -> useAdminDataExportRequestsLogic -> mocked @/lib/api transport.

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import enMessages from '@/app/frontend_admin/admin_data_export/data_export_requests/locales/admin_data_export_requests_en.json';
import hiMessages from '@/app/frontend_admin/admin_data_export/data_export_requests/locales/admin_data_export_requests_hi.json';
import AdminDataExportMain from '@/app/frontend_admin/admin_data_export/data_export_requests/components/main_view/AdminDataExportRequestsMain';
import { apiFetch } from '@/lib/api';

let activeLocale: 'en' | 'hi' = 'en';

function lookupKey(source: unknown, path: string): string {
  const parts = path.split('.');
  let current: unknown = source;
  for (const part of parts) {
    if (current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, part)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string, values?: Record<string, string | number>) => {
    const bundle = activeLocale === 'hi' ? hiMessages : enMessages;
    const fullPath = namespace ? `${namespace}.${key}` : key;
    let text = lookupKey(bundle, fullPath);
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
    activeLocale = 'en';
    vi.clearAllMocks();
  });

  it('renders New Export form and dataset options in English and Hindi', () => {
    const { rerender } = render(<AdminDataExportMain />);
    expect(screen.getByRole('heading', { level: 1, name: 'Data Export' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'New Export' })).toBeTruthy();
    expect(screen.getByText('Select data type, format, gyms, and date range')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Generate & Download CSV' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Quick Preset Datasets' })).toBeTruthy();

    activeLocale = 'hi';
    rerender(<AdminDataExportMain />);
    expect(screen.getByRole('heading', { level: 1, name: hiMessages['data-export'].AdminDataExportPage.text_title })).toBeTruthy();
    expect(screen.getByRole('heading', { name: hiMessages['data-export'].AdminDataExportPage.newExport })).toBeTruthy();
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
    expect(endpoint).toBe('/api/v1/admin/data-export/requests');
    expect((init?.headers as Record<string, string>)['Idempotency-Key']).toBeTruthy();
    expect(await screen.findByRole('status')).toHaveTextContent('exp-123');
  });

  it('reuses Idempotency-Key on retry of same payload and generates a new key when intent changes', async () => {
    vi.mocked(apiFetch)
      .mockResolvedValueOnce({
        success: false,
        message: 'Export service offline',
        data: null,
        errorCode: 'SERVICE_UNAVAILABLE',
        statusCode: StatusCodes.SERVICE_UNAVAILABLE,
        requestId: 'req-retry-1',
      } as never)
      .mockResolvedValueOnce({
        success: false,
        message: 'Still unavailable',
        data: null,
        errorCode: 'SERVICE_UNAVAILABLE',
        statusCode: StatusCodes.SERVICE_UNAVAILABLE,
        requestId: 'req-retry-2',
      } as never)
      .mockResolvedValueOnce({
        success: true,
        message: 'Queued',
        requestId: 'req-new-intent',
        data: { requestId: 'exp-999', status: 'QUEUED' },
      } as never);

    render(<AdminDataExportMain />);

    const submitButton = screen.getByRole('button', { name: 'Generate & Download CSV' });
    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent(enMessages['data-export'].AdminDataExportPage.exportFailedFallback);

    fireEvent.click(submitButton);
    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(2));
    const key1 = (vi.mocked(apiFetch).mock.calls[0]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    const key2 = (vi.mocked(apiFetch).mock.calls[1]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    expect(key2).toBe(key1);

    fireEvent.click(screen.getByRole('button', { name: 'Payments' }));
    fireEvent.click(submitButton);
    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(3));
    const key3 = (vi.mocked(apiFetch).mock.calls[2]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    expect(key3).not.toBe(key1);
  });

  it('surfaces safe 4xx domain message while redacting 5xx and sensitive failure messages', async () => {
    vi.mocked(apiFetch)
      .mockResolvedValueOnce({
        success: false,
        message: 'Date range exceeds the 90-day export limit.',
        data: null,
        errorCode: 'EXPORT_LIMIT_EXCEEDED',
        statusCode: StatusCodes.BAD_REQUEST,
        requestId: 'req-400',
      } as never)
      .mockResolvedValueOnce({
        success: false,
        message: 'SELECT * FROM members WHERE password=secret',
        data: null,
        errorCode: 'ERR_BAD_REQUEST',
        statusCode: StatusCodes.BAD_REQUEST,
        requestId: 'req-sql',
      } as never);

    render(<AdminDataExportMain />);
    const submitButton = screen.getByRole('button', { name: 'Generate & Download CSV' });

    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent('Date range exceeds the 90-day export limit.');

    fireEvent.click(submitButton);
    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('alert')).toHaveTextContent(enMessages['data-export'].AdminDataExportPage.exportFailedFallback);
  });

  it('keeps submit clickable on invalid date range, links aria-describedby, and focuses start date', async () => {
    render(<AdminDataExportMain />);
    const fromInput = screen.getByLabelText(/From Date/i);
    const toInput = screen.getByLabelText(/To Date/i);

    fireEvent.change(fromInput, { target: { value: '2026-12-30' } });
    fireEvent.change(toInput, { target: { value: '2026-12-01' } });

    expect(fromInput).toHaveAttribute('aria-invalid', 'true');
    expect(fromInput).toHaveAttribute('aria-describedby', 'export-date-range-error');

    const submitButton = screen.getByRole('button', { name: 'Generate & Download CSV' });
    expect(submitButton).not.toBeDisabled();
    fireEvent.click(submitButton);

    expect(document.activeElement).toBe(fromInput);
    expect(apiFetch).not.toHaveBeenCalled();
  });
});
