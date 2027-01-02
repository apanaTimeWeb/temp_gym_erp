// RESPONSIBILITY: Regression tests for PublicLeadsPanel (scoped query keys, 500 masking, retry-safe Idempotency-Key, dot-segment URL guard).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SuperadminCommunicationMessagingCenterPublicLeadsPanel } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_tabs/SuperadminCommunicationMessagingCenterPublicLeadsPanel';
import { SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/config/superadmin_communication_messaging_center.url_config';

const fetchBookingsMock = vi.fn();
const fetchContactsMock = vi.fn();
const updateBookingMock = vi.fn();
const updateContactMock = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'sa-1', tenantId: 'platform', role: 'SUPERADMIN' } }) }));
vi.mock('@/lib/toast', () => ({ toast: { success: (...args: unknown[]) => toastSuccess(...args), error: (...args: unknown[]) => toastError(...args) } }));
vi.mock('@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center_leads.api', () => ({
  fetchPublicBookings: (...args: unknown[]) => fetchBookingsMock(...args),
  fetchPublicContacts: (...args: unknown[]) => fetchContactsMock(...args),
  updatePublicBookingStatus: (...args: unknown[]) => updateBookingMock(...args),
  updatePublicContactStatus: (...args: unknown[]) => updateContactMock(...args),
}));

describe('SuperadminCommunicationMessagingCenterPublicLeadsPanel', () => {
  beforeEach(() => {
    fetchBookingsMock.mockReset().mockResolvedValue({
      success: true,
      message: 'ok',
      data: [{
        id: 'bk-1', name: 'Aman', email: 'aman@example.com', phone: '9000000001',
        bookingDate: '2027-01-10', bookingType: 'DEMO', status: 'NEW', createdAt: '2027-01-01T00:00:00.000Z',
      }],
    });
    fetchContactsMock.mockReset().mockResolvedValue({ success: true, message: 'ok', data: [] });
    updateBookingMock.mockReset();
    updateContactMock.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
  });

  it('scopes query keys, masks raw 500 errors, and reuses Idempotency-Key on retry', async () => {
    updateBookingMock.mockResolvedValue({ success: false, statusCode: 500, message: 'SELECT * FROM public_bookings', data: null });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <SuperadminCommunicationMessagingCenterPublicLeadsPanel />
      </QueryClientProvider>,
    );

    const statusSelect = await screen.findByTestId('sa-booking-status-bk-1');
    fireEvent.change(statusSelect, { target: { value: 'CONTACTED' } });
    await waitFor(() => expect(updateBookingMock).toHaveBeenCalledTimes(1));
    expect(toastError).toHaveBeenCalledWith('error', { id: 'lead-b-err' });

    fireEvent.change(statusSelect, { target: { value: 'CONTACTED' } });
    await waitFor(() => expect(updateBookingMock).toHaveBeenCalledTimes(2));
    expect(updateBookingMock.mock.calls[0]?.[2]).toBeTruthy();
    expect(updateBookingMock.mock.calls[0]?.[2]).toBe(updateBookingMock.mock.calls[1]?.[2]);

    const keys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(keys).toContainEqual(['superadmin_communication_messaging', 'messaging', 'platform:sa-1:SUPERADMIN', 'public-bookings']);
    expect(keys).toContainEqual(['superadmin_communication_messaging', 'messaging', 'platform:sa-1:SUPERADMIN', 'public-contacts']);
  });

  it('fails closed on empty or dot-segment identifiers in url_config', () => {
    for (const bad of ['', '   ', '.', '..']) {
      expect(() => SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API.PUBLIC_BOOKING_BY_ID(bad)).toThrow(TypeError);
      expect(() => SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API.PUBLIC_CONTACT_BY_ID(bad)).toThrow(TypeError);
    }
  });
});
