import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

import * as moduleUnderTest from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryPrintLogic';
import { useManagerMembersDirectoryUiStore } from '@/app/frontend_manager/manager_members/members_directory/state/useManagerMembersDirectoryUiStore';
import type { Member } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory.types';
import type { PaymentSnapshot } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory_snapshot.types';

const SAMPLE_MEMBER = {
  id: 'm-1',
  name: 'Aarav Sharma',
  phone: '9876543210',
  plan: { id: 'p-1', name: 'Gold Monthly', price1Month: 300000, price3Month: 800000, price6Month: 1500000, price12Month: 2800000 },
} as unknown as Member;

const SAMPLE_PAYMENT: PaymentSnapshot = {
  id: 'pay-1',
  amount: 300000,
  paidAt: '2027-01-01T00:00:00.000Z',
  method: 'UPI',
  status: 'PAID',
  invoiceNumber: 'INV-P59-001',
};

describe('useManagerMembersDirectoryPrintLogic co-located hook contract', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    useManagerMembersDirectoryUiStore.getState().setPrintData(null);
  });

  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerMembersDirectoryPrintLogic).toBe('function');
  });

  it('populates exact minor-unit printData and invokes window.print()', () => {
    vi.useFakeTimers();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const { result } = renderHook(() => moduleUnderTest.useManagerMembersDirectoryPrintLogic(SAMPLE_MEMBER));

    act(() => {
      result.current.handlePrint(SAMPLE_PAYMENT);
    });

    const data = result.current.printData;
    expect(data?.receiptNo).toBe('INV-P59-001');
    expect(data?.total).toBe(300000);
    expect(data?.items[0]?.price).toBe(300000);
    expect(data?.items[0]?.amount).toBe(300000);
    expect(printSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('shares receipt via wa.me with decoded anti-100x INR total and noopener,noreferrer', () => {
    const popup = { opener: {} as unknown } as Window;
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(popup);
    const { result } = renderHook(() => moduleUnderTest.useManagerMembersDirectoryPrintLogic(SAMPLE_MEMBER));

    act(() => {
      result.current.handleSharePaymentWhatsApp(SAMPLE_PAYMENT);
    });

    expect(openSpy).toHaveBeenCalledTimes(1);
    const [url, target, features] = openSpy.mock.calls[0]!;
    expect(String(url)).toContain('https://wa.me/919876543210?text=');
    expect(target).toBe('_blank');
    expect(features).toBe('noopener,noreferrer');
    expect(popup.opener).toBeNull();
    const decoded = decodeURIComponent(String(url).split('?text=')[1] ?? '');
    expect(decoded).toContain('INV-P59-001');
    expect(decoded).toContain('3,000.00');
    expect(decoded).not.toContain('3,00,000');
  });

  it('shows error toast when popup is blocked', () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    const toastSpy = vi.fn();
    const { result } = renderHook(() => moduleUnderTest.useManagerMembersDirectoryPrintLogic(SAMPLE_MEMBER, toastSpy));

    act(() => {
      result.current.handleSharePaymentWhatsApp(SAMPLE_PAYMENT);
    });
    expect(toastSpy).toHaveBeenCalledWith('TEXT_GENERIC_ERROR', 'error');
  });
});
