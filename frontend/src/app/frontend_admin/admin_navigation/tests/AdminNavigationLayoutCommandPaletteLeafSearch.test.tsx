// RESPONSIBILITY: Verifies AdminNavigationLayoutCommandPalette secondary leaf search and localized empty-state key.
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminNavigationLayoutCommandPalette from '@/app/frontend_admin/admin_navigation/components/command_palette/AdminNavigationLayoutCommandPalette';
import { appMessages } from '@/i18n/messages';

const pushMock = vi.fn();

function resolveMessage(key: string): string {
  const parts = key.split('.');
  let current: unknown = appMessages;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === 'string' ? current : key;
}

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => resolveMessage(key) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: pushMock }) }));

describe('AdminNavigationLayoutCommandPalette leaf route search', () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it('finds secondary leaf destinations such as Gyms Comparison and navigates cleanly', () => {
    render(<AdminNavigationLayoutCommandPalette />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const search = screen.getByTestId('admin_navigation-admin-command-palette-search');
    fireEvent.change(search, { target: { value: 'Gyms Comparison' } });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(pushMock).toHaveBeenCalledWith('/frontend_admin/admin_gyms/gyms_comparison');
  });

  it('shows localized "No matches found" when no Admin route matches', () => {
    render(<AdminNavigationLayoutCommandPalette />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const search = screen.getByTestId('admin_navigation-admin-command-palette-search');
    fireEvent.change(search, { target: { value: 'nonexistent-xyz-route' } });
    expect(screen.getByText('No matches found')).toBeInTheDocument();
  });
});
