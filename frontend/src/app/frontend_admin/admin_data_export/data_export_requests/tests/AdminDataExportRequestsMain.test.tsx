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

const LIVE_BRANCHES = [
  { id: 'b1000000-0000-4000-8000-000000000001', name: 'Bandra Flagship', isPrimary: true },
  { id: 'b1000000-0000-4000-8000-000000000002', name: 'Andheri Express', isPrimary: false },
];

describe('AdminDataExportMain', () => {
  beforeEach(() => {
    activeLocale = 'en';
    vi.clearAllMocks();
    vi.mocked(apiFetch).mockImplementation(async (endpoint: string) => {
      if (endpoint === '/api/v1/admin/data-export/branches') {
        return { success: true, message: 'ok', requestId: 'req-branches', data: LIVE_BRANCHES } as never;
      }
      return { success: true, message: 'Queued', requestId: 'req-1', data: { requestId: 'exp-123', status: 'QUEUED' } } as never;
    });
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
    expect(screen.getByRole('button', { name: hiMessages['data-export'].AdminDataExportPage.dataTypeMembers })).toBeTruthy();
    expect(screen.getByRole('button', { name: hiMessages['data-export'].AdminDataExportPage.dataTypeFullReport })).toBeTruthy();
  });

  it('loads live branches and sends real branchId on export submission', async () => {
    render(<AdminDataExportMain />);

    const bandraButton = await screen.findByRole('button', { name: 'Bandra Flagship' });
    expect(screen.getByRole('button', { name: 'Andheri Express' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Powai' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Thane' })).toBeNull();

    fireEvent.click(bandraButton);
    fireEvent.click(screen.getByRole('button', { name: 'Generate & Download CSV' }));

    await waitFor(() => {
      const postCalls = vi.mocked(apiFetch).mock.calls.filter(([ep]) => ep === '/api/v1/admin/data-export/requests');
      expect(postCalls).toHaveLength(1);
    });
    const postCall = vi.mocked(apiFetch).mock.calls.find(([ep]) => ep === '/api/v1/admin/data-export/requests');
    const [endpoint, init] = postCall ?? [];
    expect(endpoint).toBe('/api/v1/admin/data-export/requests');
    expect((init?.headers as Record<string, string>)['Idempotency-Key']).toBeTruthy();
    const parsedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(parsedBody['branchId']).toBe('b1000000-0000-4000-8000-000000000001');
    expect(parsedBody['targetGym']).toBe('Bandra Flagship');
    expect(await screen.findByRole('status')).toHaveTextContent('exp-123');
  });

  it('reuses Idempotency-Key on retry of same payload and generates a new key when intent changes', async () => {
    const postResponses = [
      {
        success: false,
        message: 'Export service offline',
        data: null,
        errorCode: 'SERVICE_UNAVAILABLE',
        statusCode: StatusCodes.SERVICE_UNAVAILABLE,
        requestId: 'req-retry-1',
      },
      {
        success: false,
        message: 'Still unavailable',
        data: null,
        errorCode: 'SERVICE_UNAVAILABLE',
        statusCode: StatusCodes.SERVICE_UNAVAILABLE,
        requestId: 'req-retry-2',
      },
      {
        success: true,
        message: 'Queued',
        requestId: 'req-new-intent',
        data: { requestId: 'exp-999', status: 'QUEUED' },
      },
    ];
    let postIdx = 0;
    vi.mocked(apiFetch).mockImplementation(async (endpoint: string) => {
      if (endpoint === '/api/v1/admin/data-export/branches') {
        return { success: true, message: 'ok', requestId: 'req-branches', data: LIVE_BRANCHES } as never;
      }
      return postResponses[postIdx++] as never;
    });

    render(<AdminDataExportMain />);

    const submitButton = screen.getByRole('button', { name: 'Generate & Download CSV' });
    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent(enMessages['data-export'].AdminDataExportPage.exportFailedFallback);

    fireEvent.click(submitButton);
    await waitFor(() => {
      const postCalls = vi.mocked(apiFetch).mock.calls.filter(([ep]) => ep === '/api/v1/admin/data-export/requests');
      expect(postCalls).toHaveLength(2);
    });
    const postCalls2 = vi.mocked(apiFetch).mock.calls.filter(([ep]) => ep === '/api/v1/admin/data-export/requests');
    const key1 = (postCalls2[0]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    const key2 = (postCalls2[1]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    expect(key2).toBe(key1);

    fireEvent.click(screen.getByRole('button', { name: 'Payments' }));
    fireEvent.click(submitButton);
    await waitFor(() => {
      const postCalls = vi.mocked(apiFetch).mock.calls.filter(([ep]) => ep === '/api/v1/admin/data-export/requests');
      expect(postCalls).toHaveLength(3);
    });
    const postCalls3 = vi.mocked(apiFetch).mock.calls.filter(([ep]) => ep === '/api/v1/admin/data-export/requests');
    const key3 = (postCalls3[2]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    expect(key3).not.toBe(key1);
  });

  it('surfaces safe 4xx domain message while redacting 5xx and sensitive failure messages', async () => {
    const postResponses = [
      {
        success: false,
        message: 'Date range exceeds the 90-day export limit.',
        data: null,
        errorCode: 'EXPORT_LIMIT_EXCEEDED',
        statusCode: StatusCodes.BAD_REQUEST,
        requestId: 'req-400',
      },
      {
        success: false,
        message: 'SELECT * FROM members WHERE password=secret',
        data: null,
        errorCode: 'ERR_BAD_REQUEST',
        statusCode: StatusCodes.BAD_REQUEST,
        requestId: 'req-sql',
      },
    ];
    let postIdx = 0;
    vi.mocked(apiFetch).mockImplementation(async (endpoint: string) => {
      if (endpoint === '/api/v1/admin/data-export/branches') {
        return { success: true, message: 'ok', requestId: 'req-branches', data: LIVE_BRANCHES } as never;
      }
      return postResponses[postIdx++] as never;
    });

    render(<AdminDataExportMain />);
    const submitButton = screen.getByRole('button', { name: 'Generate & Download CSV' });

    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent('Date range exceeds the 90-day export limit.');

    fireEvent.click(submitButton);
    await waitFor(() => {
      const postCalls = vi.mocked(apiFetch).mock.calls.filter(([ep]) => ep === '/api/v1/admin/data-export/requests');
      expect(postCalls).toHaveLength(2);
    });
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
    const postCalls = vi.mocked(apiFetch).mock.calls.filter(([ep]) => ep === '/api/v1/admin/data-export/requests');
    expect(postCalls).toHaveLength(0);
  });
});
