// RESPONSIBILITY: Regression tests for EN/HI parity, RHF+Zod bloodGroup validation, and apiFetch PATCH save.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';

import MemberProfileSettingsMain from '@/app/frontend_member/member_profile/profile_settings/components/MemberProfileSettingsMain';
import enMessages from '@/app/frontend_member/member_profile/profile_settings/locales/member_profile_settings_en.json';
import hiMessages from '@/app/frontend_member/member_profile/profile_settings/locales/member_profile_settings_hi.json';

const apiFetchMock = vi.fn();
vi.mock('@/lib/api', () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
  getVerifiedSessionUser: vi.fn().mockResolvedValue({ id: 'u1', tenantId: 't1', branchId: 'b1' }),
}));

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' && !Array.isArray(v)
      ? flattenKeys(v as Record<string, unknown>, key)
      : [key];
  });
}

function renderView(locale: 'en' | 'hi' = 'en') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
        <MemberProfileSettingsMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

const SAMPLE_PROFILE = {
  id: 'm1', memberCode: 'MEM-1', fullName: 'Aarav', email: 'a@test.com', phone: '+919876543210',
  status: 'ACTIVE', joinedDate: '2026-01-01', branchName: 'Main', address: '123 Road',
  bloodGroup: 'O+', emergencyContactName: 'Priya', emergencyContactPhone: '+919876543211', photoUrl: null,
};

describe('MemberProfileSettingsMain', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('maintains EN/HI key parity', () => {
    expect(flattenKeys(enMessages).sort()).toEqual(flattenKeys(hiMessages).sort());
  });

  it('blocks invalid blood group and saves valid profile via apiFetch PATCH', async () => {
    const user = userEvent.setup();
    apiFetchMock
      .mockResolvedValueOnce({ success: true, message: 'ok', requestId: '11111111-1111-4111-8111-111111111111', data: SAMPLE_PROFILE })
      .mockResolvedValueOnce({ success: true, message: 'updated', requestId: '22222222-2222-4222-8222-222222222222', data: { ...SAMPLE_PROFILE, bloodGroup: 'A+' } });

    renderView('en');
    await waitFor(() => expect(screen.getByTestId('member-profile-blood')).toHaveValue('O+'));
    const blood = screen.getByTestId('member-profile-blood');
    await user.clear(blood);
    await user.type(blood, 'ZZ');
    await user.click(screen.getByTestId('member-profile-save-btn'));
    await waitFor(() => expect(blood).toHaveAttribute('aria-invalid', 'true'));
    expect(apiFetchMock).toHaveBeenCalledTimes(1);

    await user.clear(blood);
    await user.type(blood, 'A+');
    await user.click(screen.getByTestId('member-profile-save-btn'));
    await waitFor(() => expect(screen.getByTestId('member-profile-feedback')).toHaveTextContent(enMessages.MEMBER_PROFILE_SETTINGS.MESSAGES.SAVED));
    expect(apiFetchMock).toHaveBeenCalledTimes(2);
  });
});
