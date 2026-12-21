"use client";
// RESPONSIBILITY: Redacts untrusted infrastructure, network, 5xx, and technical error messages while preserving safe plain-text 4xx domain messages for finance_branch_profit_and_loss.
// DATA FLOW: caught query error -> resolveAdminFinancePnlSafeErrorMessage -> safe plain-text UI string (admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossSafeError.ts)

import { StatusCodes } from 'http-status-codes';
import { AdminFinanceBranchProfitAndLossApiResponseError } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossApiResponse';

const UNSAFE_TECHNICAL_PATTERN =
  /(?:select\s+|insert\s+|update\s+|delete\s+|drop\s+|password\s*=|secret|token|jwt|bearer\s+|stack|trace|econnrefused|etimedout|socket|failed to fetch|internal server|prisma|postgres|sql|syntaxerror|typeerror|referenceerror)/i;

const MAX_SAFE_DOMAIN_MESSAGE_LENGTH = 240;

/**
 * Returns a plain-text backend domain message only for canonical 4xx API failures free of HTML or technical/secret markers.
 * All 5xx errors, raw JS Error objects, malformed envelopes, and suspicious messages fall back to the localized string.
 */
export function resolveAdminFinancePnlSafeErrorMessage(error: unknown, fallbackMessage: string): string {
  if (!(error instanceof AdminFinanceBranchProfitAndLossApiResponseError)) {
    return fallbackMessage;
  }
  if (
    !Number.isInteger(error.statusCode) ||
    error.statusCode < StatusCodes.BAD_REQUEST ||
    error.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR
  ) {
    return fallbackMessage;
  }
  const message = error.message.trim();
  if (!message || message.length > MAX_SAFE_DOMAIN_MESSAGE_LENGTH) {
    return fallbackMessage;
  }
  if (/[<>]/.test(message) || UNSAFE_TECHNICAL_PATTERN.test(message)) {
    return fallbackMessage;
  }
  return message;
}
