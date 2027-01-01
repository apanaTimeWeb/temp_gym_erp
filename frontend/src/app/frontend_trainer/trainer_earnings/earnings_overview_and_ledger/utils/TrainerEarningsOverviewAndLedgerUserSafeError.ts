// RESPONSIBILITY: Maps caught earnings errors to safe plain-text user messages without leaking raw error internals.
import { StatusCodes } from 'http-status-codes';
import { TrainerEarningsApiError } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/api/TrainerEarningsOverviewAndLedgerEarningsApi';

export interface TrainerEarningsErrorFallbackMessages {
  network: string;
  timeout: string;
  unexpected: string;
}

export function getTrainerEarningsUserSafeError(
  error: unknown,
  fallbacks: TrainerEarningsErrorFallbackMessages,
): string {
  if (error instanceof TrainerEarningsApiError) {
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
