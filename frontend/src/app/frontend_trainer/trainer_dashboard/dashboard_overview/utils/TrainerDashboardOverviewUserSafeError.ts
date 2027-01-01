// RESPONSIBILITY: Maps caught dashboard errors to safe plain-text user messages without leaking raw error internals.
import { StatusCodes } from 'http-status-codes';
import { TrainerDashboardApiError } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/api/TrainerDashboardOverviewApi';

export interface TrainerDashboardErrorFallbackMessages {
  network: string;
  timeout: string;
  unexpected: string;
}

export function getTrainerDashboardUserSafeError(
  error: unknown,
  fallbacks: TrainerDashboardErrorFallbackMessages,
): string {
  if (error instanceof TrainerDashboardApiError) {
    if (error.errorCode === 'NETWORK_ERROR' || error.statusCode === 0) return fallbacks.network;
    if (
      error.errorCode === 'TIMEOUT' ||
      error.errorCode === 'MOCK_NETWORK_TIMEOUT' ||
      error.statusCode === StatusCodes.GATEWAY_TIMEOUT
    ) {
      return fallbacks.timeout;
    }
    const safeMessage = error.message.trim();
    return safeMessage.length > 0 ? safeMessage : fallbacks.unexpected;
  }
  return fallbacks.unexpected;
}
