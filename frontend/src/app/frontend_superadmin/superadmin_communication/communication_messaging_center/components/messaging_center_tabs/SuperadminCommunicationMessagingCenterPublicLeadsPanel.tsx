// RESPONSIBILITY: Renders Superadmin viewer & triage panel for public_bookings and public_contacts leads (Rules 15, 36, 79).
'use client';

import { useRef, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck2, Mail, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';

import {
  fetchPublicBookings,
  fetchPublicContacts,
  updatePublicBookingStatus,
  updatePublicContactStatus,
  type PublicBookingLead,
  type PublicContactLead,
} from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center_leads.api';

type LeadTab = 'BOOKINGS' | 'CONTACTS';

const BOOKING_STATUS_OPTIONS = ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'] as const;
const CONTACT_STATUS_OPTIONS = ['NEW', 'REVIEWED', 'RESOLVED'] as const;

const STATUS_BADGE: Record<string, string> = {
  NEW: 'bg-warning-bg text-warning-text',
  CONTACTED: 'bg-info-bg text-info-text',
  REVIEWED: 'bg-info-bg text-info-text',
  CONVERTED: 'bg-success-bg text-success-text',
  RESOLVED: 'bg-success-bg text-success-text',
  CLOSED: 'bg-input text-text-secondary',
};

/** Displays unauthenticated landing-page demo bookings and contact inquiries with status triage. */
export function SuperadminCommunicationMessagingCenterPublicLeadsPanel() {
  const t = useTranslations('superadmin_communication_messaging.public_leads');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<LeadTab>('BOOKINGS');
  const idemRef = useRef<Map<string, string>>(new Map());

  const bookingsQuery = useQuery({
    queryKey: ['superadmin-public-bookings'],
    queryFn: async () => {
      const res = await fetchPublicBookings();
      if (!res.success) throw new Error(res.message || t('error'));
      return res.data;
    },
  });

  const contactsQuery = useQuery({
    queryKey: ['superadmin-public-contacts'],
    queryFn: async () => {
      const res = await fetchPublicContacts();
      if (!res.success) throw new Error(res.message || t('error'));
      return res.data;
    },
  });

  const bookingMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: (typeof BOOKING_STATUS_OPTIONS)[number] }) => {
      const k = `b:${id}:${status}`;
      let idem = idemRef.current.get(k);
      if (!idem) { idem = globalThis.crypto.randomUUID(); idemRef.current.set(k, idem); }
      const res = await updatePublicBookingStatus(id, status, idem);
      if (!res.success) throw new Error(res.message || t('error'));
      idemRef.current.delete(k);
      return res;
    },
    onSuccess: (res) => {
      toast.success(res.message, { id: `lead-b-${res.data.id}` });
      void queryClient.invalidateQueries({ queryKey: ['superadmin-public-bookings'] });
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : t('error'), { id: 'lead-b-err' }),
  });

  const contactMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: (typeof CONTACT_STATUS_OPTIONS)[number] }) => {
      const k = `c:${id}:${status}`;
      let idem = idemRef.current.get(k);
      if (!idem) { idem = globalThis.crypto.randomUUID(); idemRef.current.set(k, idem); }
      const res = await updatePublicContactStatus(id, status, idem);
      if (!res.success) throw new Error(res.message || t('error'));
      idemRef.current.delete(k);
      return res;
    },
    onSuccess: (res) => {
      toast.success(res.message, { id: `lead-c-${res.data.id}` });
      void queryClient.invalidateQueries({ queryKey: ['superadmin-public-contacts'] });
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : t('error'), { id: 'lead-c-err' }),
  });

  const activeQuery = tab === 'BOOKINGS' ? bookingsQuery : contactsQuery;
  const bookings: PublicBookingLead[] = bookingsQuery.data ?? [];
  const contacts: PublicContactLead[] = contactsQuery.data ?? [];

  return (
    <section aria-labelledby="sa-public-leads-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="sa-public-leads-heading" className="text-section-title font-bold text-text-primary">{t('title')}</h2>
          <p className="text-caption text-text-secondary mt-0.5">{t('subtitle')}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="sa-leads-tab-bookings"
            onClick={() => setTab('BOOKINGS')}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold border cursor-pointer whitespace-nowrap motion-safe:transition-colors ${
              tab === 'BOOKINGS' ? 'bg-primary text-on-primary border-primary' : 'bg-input text-text-secondary border-border hover:bg-surface-hover'
            }`}
          >
            <CalendarCheck2 size={16} strokeWidth={2} aria-hidden="true" />
            {t('tabBookings')} ({bookings.length})
          </button>
          <button
            type="button"
            data-testid="sa-leads-tab-contacts"
            onClick={() => setTab('CONTACTS')}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold border cursor-pointer whitespace-nowrap motion-safe:transition-colors ${
              tab === 'CONTACTS' ? 'bg-primary text-on-primary border-primary' : 'bg-input text-text-secondary border-border hover:bg-surface-hover'
            }`}
          >
            <Mail size={16} strokeWidth={2} aria-hidden="true" />
            {t('tabContacts')} ({contacts.length})
          </button>
        </div>
      </div>

      {activeQuery.isPending ? (
        <div role="status" aria-busy="true" className="h-28 rounded-xl bg-input motion-safe:animate-pulse" />
      ) : activeQuery.isError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4">
          <p className="text-sm font-medium text-danger-text">{t('error')}</p>
          <button type="button" onClick={() => { void activeQuery.refetch(); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary cursor-pointer hover:bg-surface-hover">
            <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
            {t('retry')}
          </button>
        </div>
      ) : tab === 'BOOKINGS' ? (
        bookings.length === 0 ? (
          <p className="rounded-xl border border-border bg-input p-6 text-center text-sm text-text-secondary">{t('emptyBookings')}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-start border-collapse">
              <thead className="bg-surface-highlight border-b border-border">
                <tr>
                  <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colName')}</th>
                  <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colContact')}</th>
                  <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colType')}</th>
                  <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colDate')}</th>
                  <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colStatus')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bookings.map((b) => (
                  <tr key={b.id} data-testid={`sa-booking-row-${b.id}`} className="hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="py-3 px-4 text-sm font-medium text-text-primary whitespace-nowrap">{b.name}</td>
                    <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">{b.email} · {b.phone}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-text-primary whitespace-nowrap">{b.bookingType}</td>
                    <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap tabular-nums">{b.bookingDate.slice(0, 10)}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        aria-label={`${b.name} status`}
                        data-testid={`sa-booking-status-${b.id}`}
                        value={b.status}
                        disabled={bookingMutation.isPending}
                        onChange={(e) => bookingMutation.mutate({ id: b.id, status: e.target.value as (typeof BOOKING_STATUS_OPTIONS)[number] })}
                        className={`min-h-9 rounded-lg border border-border-input px-2.5 text-xs font-semibold cursor-pointer ${STATUS_BADGE[b.status] ?? 'bg-input text-text-primary'}`}
                      >
                        {BOOKING_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-floating text-text-primary">{opt}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : contacts.length === 0 ? (
        <p className="rounded-xl border border-border bg-input p-6 text-center text-sm text-text-secondary">{t('emptyContacts')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-highlight border-b border-border">
              <tr>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colName')}</th>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colEmail')}</th>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colMessage')}</th>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {contacts.map((c) => (
                <tr key={c.id} data-testid={`sa-contact-row-${c.id}`} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3 px-4 text-sm font-medium text-text-primary whitespace-nowrap">{c.name}</td>
                  <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">{c.email}</td>
                  <td className="py-3 px-4 text-sm text-text-secondary max-w-md break-words">{c.message}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <select
                      aria-label={`${c.name} status`}
                      data-testid={`sa-contact-status-${c.id}`}
                      value={c.status}
                      disabled={contactMutation.isPending}
                      onChange={(e) => contactMutation.mutate({ id: c.id, status: e.target.value as (typeof CONTACT_STATUS_OPTIONS)[number] })}
                      className={`min-h-9 rounded-lg border border-border-input px-2.5 text-xs font-semibold cursor-pointer ${STATUS_BADGE[c.status] ?? 'bg-input text-text-primary'}`}
                    >
                      {CONTACT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-floating text-text-primary">{opt}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
