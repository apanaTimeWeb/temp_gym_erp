// RBG134 host-only RTL: queued authorizations do not share typed input state.
import React, { useEffect } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ConfirmContext, AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/feedback/AdminBillingSubscriptionsOverviewConfirmProvider';
import type { AdminConfirmContextType } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/types/AdminBillingSubscriptionsOverviewConfirmTypes';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

function Probe({ onReady }: { onReady: (context: AdminConfirmContextType | undefined) => void }) {
  const context = React.useContext(ConfirmContext);
  useEffect(() => {
    onReady(context);
  }, [context, onReady]);
  return <span>ready</span>;
}

describe('subscription plan confirmation FIFO safety', () => {
  it('clears typed authorization between queued destructive requests', async () => {
    const contextRef: { current: AdminConfirmContextType | undefined } = { current: undefined };
    render(
      <AdminNavigationLayoutConfirmProvider>
        <Probe onReady={(ctx) => { contextRef.current = ctx; }} />
      </AdminNavigationLayoutConfirmProvider>,
    );
    let a!: Promise<boolean>;
    let b!: Promise<boolean>;
    act(() => {
      a = contextRef.current!.confirm({ title: 'First plan', message: 'first', requireTyping: true, confirmationPhrase: 'REMOVE' });
      b = contextRef.current!.confirm({ title: 'Second plan', message: 'second', requireTyping: true, confirmationPhrase: 'REMOVE' });
    });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'REMOVE' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'subscriptions.AdminSubscriptionDialog.confirm' })); });
    expect(await a).toBe(true);
    expect(screen.getByText('Second plan')).toBeTruthy();
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('');
    expect((screen.getByRole('button', { name: 'subscriptions.AdminSubscriptionDialog.confirm' }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'subscriptions.AdminSubscriptionDialog.cancel' })); });
    expect(await b).toBe(false);
  });
});
