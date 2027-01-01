"use client";
// RESPONSIBILITY: Displays incoming client PT booking requests with accept/decline controls.
import { CalendarCheck, CheckCircle, Clock, Dumbbell, User } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ClientBookingRequest {
  id: string;
  clientName: string;
  preferredDate: string;
  preferredTime: string;
  sessionType: string;
  notes: string;
}

interface TrainerCoachingSessionsBookingRequestsProps {
  bookingRequests: ClientBookingRequest[];
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}

export function TrainerCoachingSessionsBookingRequests({
  bookingRequests,
  onAccept,
  onDecline,
}: TrainerCoachingSessionsBookingRequestsProps) {
  const t = useTranslations('TRAINER_SESSIONS');
  if (bookingRequests.length === 0) return null;

  return (
    <div className="bg-warning-bg border border-warning rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="p-1.5 rounded-lg border border-warning bg-warning-bg text-warning-text shrink-0">
            <CalendarCheck size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <h2 className="font-bold text-text-primary text-base">{t('TEXT_CS_BOOKING_REQUESTS')}</h2>
          <span className="bg-primary text-on-primary text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0">
            {t('TEXT_CS_PENDING_COUNT', { count: bookingRequests.length })}
          </span>
        </div>
        <p className="text-xs text-text-secondary hidden sm:block">
          {t('TEXT_CS_BOOKING_SUBTITLE')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bookingRequests.map((req) => (
          <div
            key={req.id}
            className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between gap-3 shadow-sm hover:border-border-focus motion-safe:transition-all"
            data-testid={`booking-request-card-${req.id}`}
          >
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="p-2 rounded-lg border border-border bg-info-bg text-info-text shrink-0">
                    <User size={18} strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-text-primary text-sm truncate">{req.clientName}</h3>
                    <p className="text-xs text-text-secondary flex items-center gap-1.5 mt-0.5">
                      <Clock size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
                      <span className="truncate">{req.preferredDate} • {req.preferredTime}</span>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold bg-primary-subtle text-primary-text px-2.5 py-0.5 rounded-full border border-border shrink-0">
                  <Dumbbell size={18} strokeWidth={2} aria-hidden="true" /> {req.sessionType}
                </span>
              </div>
              {req.notes && (
                <p className="text-xs text-text-secondary mt-2.5 bg-input p-2 rounded-lg italic">
                  &ldquo;{req.notes}&rdquo;
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => onAccept(req.id)}
                className="min-h-11 flex-1 py-1.5 px-3 border border-border bg-success-bg text-success-text hover:bg-surface-hover rounded-lg text-xs font-bold motion-safe:transition-colors inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid={`accept-booking-${req.id}`}
              >
                <CheckCircle size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CS_ACCEPT_SCHEDULE')}
              </button>
              <button
                type="button"
                onClick={() => onDecline(req.id)}
                className="min-h-11 py-1.5 px-3 border border-border bg-danger-bg text-danger-text hover:bg-surface-hover rounded-lg text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid={`decline-booking-${req.id}`}
              >
                {t('TEXT_CS_DECLINE')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
