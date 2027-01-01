// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
// RESPONSIBILITY: Sanitizes unknown request failures before they reach Trainer user-facing feedback surfaces.
const MAX_MESSAGE_LENGTH = 180;

/**
 * @description Typed error wrapper exclusively for verified backend ApiFailure domain messages.
 * @dependencies Thrown by module API functions when !response.success on a validated ApiResponse envelope.
 * @edge-case Allows Rule 14 separation between safe backend domain messages and raw JS/network errors.
 */
export class TrainerNotificationsDomainError extends Error {
  public readonly isDomainError = true;
  public readonly errorCode: string;
  public readonly statusCode: number;

  constructor(message: string, errorCode: string, statusCode: number) {
    super(message);
    this.name = 'TrainerNotificationsDomainError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
  }
}

function isSafeDomainMessage(raw: string): boolean {
  const message = raw.trim();
  if (!message || message.length > MAX_MESSAGE_LENGTH) return false;
  if (/https?:\/\//i.test(message) || /[{}<>\\]/.test(message)) return false;
  if (
    /\b(?:authorization|bearer|token|stack|trace|request id|digest|TypeError|ReferenceError|SyntaxError|RangeError|Unhandled|undefined|null|NaN|node_modules|webpack|next\.js|react-dom|prisma|sql|ECONN[A-Z]*|ETIMEDOUT|ENOTFOUND|ERR_[A-Z_]+)\b/i.test(
      message,
    )
  ) {
    return false;
  }
  if (/\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/|\bat\s+[\w.$]+\s*\(/i.test(message)) return false;
  if (/\b(?:file|line|column)\s*:\s*\d+/i.test(message)) return false;
  return true;
}

/**
 * @description Surfaces verified backend domain errors as plain text; always falls back for raw JS/network errors (Rule 14).
 * @dependencies TrainerNotificationsDomainError from module API boundary.
 * @edge-case Raw Error instances such as "Failed to fetch", timeouts, or Zod failures never leak to UI.
 */
export function TrainerInfrastructureUserSafeError(error: unknown, fallbackMessage: string): string {
  if (error instanceof TrainerNotificationsDomainError) {
    return isSafeDomainMessage(error.message) ? error.message.trim() : fallbackMessage;
  }
  return fallbackMessage;
}
