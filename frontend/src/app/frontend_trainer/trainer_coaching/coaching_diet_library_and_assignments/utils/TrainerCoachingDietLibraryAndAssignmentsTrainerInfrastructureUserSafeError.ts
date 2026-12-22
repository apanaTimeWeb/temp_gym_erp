// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
// RESPONSIBILITY: Sanitizes unknown request failures before they reach Trainer user-facing feedback surfaces.
import { TrainerLibraryApiError } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/api/TrainerCoachingDietLibraryAndAssignmentsApi';

const MAX_MESSAGE_LENGTH = 180;

/**
 * @description Surfaces only verified domain API error messages; arbitrary JS/network/timeout errors fall back cleanly.
 * @dependencies Uses only module-owned TrainerLibraryApiError.
 * @edge-case Prevents raw error.message, stacks, URLs, and internal error codes from reaching users.
 */
export function TrainerInfrastructureUserSafeError(error: unknown, fallbackMessage: string): string {
  if (!(error instanceof TrainerLibraryApiError)) return fallbackMessage;
  const message = error.message.trim();
  if (!message || message.length > MAX_MESSAGE_LENGTH) return fallbackMessage;
  if (/https?:\/\//i.test(message) || /[{}<>\\]/.test(message)) return fallbackMessage;
  if (/\b(?:authorization|bearer|token|stack|trace|request id|digest|TypeError|ReferenceError|SyntaxError|RangeError|Unhandled|undefined|null|NaN|node_modules|webpack|next\.js|react-dom|prisma|sql|ECONN[A-Z]*|ETIMEDOUT|ENOTFOUND|ERR_[A-Z_]+)\b/i.test(message)) return fallbackMessage;
  if (/\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/|\bat\s+[\w.$]+\s*\(/i.test(message)) return fallbackMessage;
  if (/\b(?:file|line|column)\s*:\s*\d+/i.test(message)) return fallbackMessage;
  return message;
}
