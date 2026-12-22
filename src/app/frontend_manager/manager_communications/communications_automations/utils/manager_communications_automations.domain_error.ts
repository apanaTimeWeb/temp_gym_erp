// RESPONSIBILITY: Module-local safe domain error classification and message extraction for communications_automations.

export class ManagerCommunicationsAutomationsDomainError extends Error {
  readonly kind = 'manager-domain-error' as const;

  constructor(safeBackendMessage: string) {
    super(safeBackendMessage.trim());
    this.name = 'ManagerCommunicationsAutomationsDomainError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Avoid exposing raw JS/network/stack errors to end users (Rule 14). */
export function getManagerCommunicationsAutomationsErrorMessage(
  error: unknown,
  fallbackMessage: string,
): string {
  if (error instanceof ManagerCommunicationsAutomationsDomainError && error.message.trim()) {
    return error.message;
  }
  return fallbackMessage;
}
