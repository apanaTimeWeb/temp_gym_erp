import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminTeamRolesAndAlertPreferencesPanel from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_dashboard_widgets/SuperadminTeamManagementRolesAndAlertPreferencesPanel';
import {
  SuperadminTeamAlertPreferenceApiError,
  useSuperadminTeamManagementAlertPreferences,
} from '@/app/frontend_superadmin/superadmin_team/team_management/hooks/useSuperadminTeamManagementAlertPreferences';
import { SUPERADMIN_TEAM_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_team/team_management/mocks/fixtures/SuperadminTeamManagementMockFixtures';

vi.mock('next-intl', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next-intl')>()),
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock(
  '@/app/frontend_superadmin/superadmin_team/team_management/hooks/useSuperadminTeamManagementAlertPreferences',
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import('@/app/frontend_superadmin/superadmin_team/team_management/hooks/useSuperadminTeamManagementAlertPreferences')
      >();
    return {
      ...actual,
      useSuperadminTeamManagementAlertPreferences: vi.fn(),
    };
  },
);

const mockSave = vi.mocked(useSuperadminTeamManagementAlertPreferences);
const data = SUPERADMIN_TEAM_MOCK_FIXTURE;

describe('SuperadminTeamRolesAndAlertPreferencesPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSave.mockReturnValue({
      savePreferences: vi.fn().mockResolvedValue({
        success: true,
        message: 'saved',
        data: null,
        requestId: crypto.randomUUID(),
      }),
      isSaving: false,
      error: null,
    });
  });

  it('preserves a dirty checkbox draft when the server alert array refetches', () => {
    const { rerender } = render(<SuperadminTeamRolesAndAlertPreferencesPanel data={data} />);
    const checkbox = screen.getByTestId(
      'superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-checkbox-payment-recovery-failure',
    );
    const initial = (checkbox as HTMLInputElement).checked;
    fireEvent.click(checkbox);
    expect((checkbox as HTMLInputElement).checked).toBe(!initial);
    rerender(
      <SuperadminTeamRolesAndAlertPreferencesPanel
        data={{ ...data, alerts: data.alerts.map((alert) => ({ ...alert })) }}
      />,
    );
    expect(
      (
        screen.getByTestId(
          'superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-checkbox-payment-recovery-failure',
        ) as HTMLInputElement
      ).checked,
    ).toBe(!initial);
  });

  it('preserves the submitted draft if an older cached response arrives before the refetch', async () => {
    const savePreferences = vi.fn().mockResolvedValue({
      success: true,
      message: 'saved',
      data: null,
      requestId: crypto.randomUUID(),
    });
    mockSave.mockReturnValue({ savePreferences, isSaving: false, error: null });
    const { rerender } = render(<SuperadminTeamRolesAndAlertPreferencesPanel data={data} />);
    const testId =
      'superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-checkbox-payment-recovery-failure';
    const checkbox = screen.getByTestId(testId) as HTMLInputElement;
    const initial = checkbox.checked;
    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: 'ui.save_preferences' }));
    await vi.waitFor(() => expect(savePreferences).toHaveBeenCalledTimes(1));
    rerender(
      <SuperadminTeamRolesAndAlertPreferencesPanel
        data={{ ...data, alerts: data.alerts.map((alert) => ({ ...alert })) }}
      />,
    );
    expect((screen.getByTestId(testId) as HTMLInputElement).checked).toBe(!initial);
  });

  it('disables alert controls while the save mutation is in flight and exposes aria-busy', () => {
    mockSave.mockReturnValue({ savePreferences: vi.fn(), isSaving: true, error: null });
    render(<SuperadminTeamRolesAndAlertPreferencesPanel data={data} />);
    expect(
      screen.getByTestId(
        'superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-checkbox-payment-recovery-failure',
      ),
    ).toBeDisabled();
    expect(
      screen.getByTestId(
        'superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-button',
      ),
    ).toHaveAttribute('aria-busy', 'true');
  });

  it('masks raw 500 error messages in the inline alert banner', () => {
    mockSave.mockReturnValue({
      savePreferences: vi.fn(),
      isSaving: false,
      error: new SuperadminTeamAlertPreferenceApiError(
        'TypeError: Cannot read properties of undefined',
        StatusCodes.INTERNAL_SERVER_ERROR,
      ),
    });
    render(<SuperadminTeamRolesAndAlertPreferencesPanel data={data} />);
    expect(screen.getByRole('alert')).toHaveTextContent('ui.alert_preferences_save_failed');
  });

  it('disables Save Preferences when alert list is empty so empty array 400 is never sent (BUG-0330)', () => {
    const savePreferences = vi.fn();
    mockSave.mockReturnValue({ savePreferences, isSaving: false, error: null });
    render(<SuperadminTeamRolesAndAlertPreferencesPanel data={{ ...data, alerts: [] }} />);
    const btn = screen.getByTestId(
      'superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-button',
    );
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(savePreferences).not.toHaveBeenCalled();
  });
});
