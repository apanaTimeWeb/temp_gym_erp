import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ManagerInquiriesPipelineBulkMessageModal from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineBulkMessageModal';
import ManagerInquiriesPipelineToolbar from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineToolbar';

import inquiriesEn from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/locales/manager_inquiries_pipeline_en.json';

const mockOpenBulkMsg = vi.fn();

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) => {
    const raw = (inquiriesEn.MANAGER_INQUIRIES_PIPELINE as Record<string, string>)[key] ?? key;
    if (!values) return raw;
    return Object.entries(values).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), raw);
  },
}));

vi.mock('@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic', () => ({
  useManagerInquiriesPipelineLogic: () => ({
    inquiries: [
      { id: 'inq-1', name: 'Aarav', phone: '9876543210', email: 'aarav@example.com', interest: 'Yoga', status: 'NEW', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'inq-2', name: 'Meera', phone: '', email: '', interest: 'HIIT', status: 'FOLLOW_UP', createdAt: '2026-01-02T00:00:00.000Z' },
    ],
    search: '',
    setSearch: vi.fn(),
    statusFilter: 'ALL',
    setStatusFilter: vi.fn(),
    dateFilter: 'all',
    setDateFilter: vi.fn(),
    startDate: '',
    endDate: '',
    setStartDate: vi.fn(),
    setEndDate: vi.fn(),
    openAdd: vi.fn(),
    openBulkMsg: mockOpenBulkMsg,
    refresh: vi.fn(),
  }),
}));

vi.mock('@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown', () => ({
  default: () => <div data-testid="mock-dropdown" />,
}));

vi.mock('@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard', () => ({
  useManagerInfrastructureUnsavedChangesGuard: () => ({
    confirmAndClose: (closeFn: () => void) => closeFn(),
  }),
}));

describe('Checkbox-free Bulk WhatsApp workflow', () => {
  it('opens Bulk WhatsApp directly from Inquiries toolbar without row checkboxes', () => {
    render(<ManagerInquiriesPipelineToolbar />);
    const bulkWaBtn = screen.getByTestId('manager_inquiries-manager-inquiries-toolbar-button-action-1');
    expect(bulkWaBtn).toBeEnabled();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);

    fireEvent.click(bulkWaBtn);
    expect(mockOpenBulkMsg).toHaveBeenCalledWith('whatsapp');
  });

  it('supports presets, personalization preview, valid vs missing phone counts, and Send Next in WhatsApp modal', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(
      <ManagerInquiriesPipelineBulkMessageModal
        open={true}
        onClose={vi.fn()}
        type="whatsapp"
        defaultMessage="Hello {name}"
        recipients={[
          { name: 'Aarav', phone: '9876543210' },
          { name: 'Meera', phone: '' },
        ]}
      />,
    );

    expect(screen.getByText('Ready: 1')).toBeInTheDocument();
    expect(screen.getByText('Missing phone: 1')).toBeInTheDocument();
    expect(screen.getByText('No phone')).toBeInTheDocument();
    expect(screen.getByText('Hello Aarav')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Follow-Up/i }));
    const textarea = screen.getByTestId('manager_inquiries-manager-inquiries-bulk-message-modal-textarea-message-input') as HTMLTextAreaElement;
    expect(textarea.value).toContain('{name}');

    fireEvent.click(screen.getByTestId('manager_inquiries-bulk-send-next'));
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('https://wa.me/919876543210?text=Hi%20Aarav'),
      '_blank',
      'noopener,noreferrer',
    );
    openSpy.mockRestore();
  });
});
