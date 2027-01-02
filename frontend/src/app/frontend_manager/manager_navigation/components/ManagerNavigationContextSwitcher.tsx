"use client";
// RESPONSIBILITY: Accessible branch/gym context switcher for multi-branch and multi-gym Manager sessions.
// DATA FLOW: usePermissions() -> POST /frontend_auth/auth/switch_context -> notifyLocalSessionInvalidated() + reload.

import { useContext, useEffect, useRef, useState } from 'react';
import { QueryClientContext } from '@tanstack/react-query';
import { Building2, Check, ChevronDown, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { notifyLocalSessionInvalidated } from '@/lib/session_events';
import { toast } from '@/lib/toast';
import { usePermissions } from '@/lib/usePermissions';

interface SwitcherContextOption {
  gymId: string;
  gymName: string;
  branchId?: string;
  branchName?: string;
  role: string;
  isPrimary: boolean;
}

interface SwitcherSessionUser {
  tenantId?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  availableContexts?: SwitcherContextOption[];
}

interface ManagerNavigationContextSwitcherProps {
  fallbackBranchName?: string;
}

const SWITCH_CONTEXT_URL = '/frontend_auth/auth/switch_context' as const;
const UNSAFE_SWITCH_ERR_PATTERN = /(sql|trace|stack|exception|select\s+|postgres|typeorm|prisma|econnrefused|etimedout|<\/?[a-z])/i;

function createContextSwitchKey(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

function buildContextKey(ctx: { gymId?: string | null; branchId?: string | null }): string {
  return `${ctx.gymId ?? ''}:${ctx.branchId ?? ''}`;
}

/** Displays static badge for single-branch users, or an interactive z-40 switcher when 2+ contexts exist. */
export default function ManagerNavigationContextSwitcher({
  fallbackBranchName,
}: ManagerNavigationContextSwitcherProps) {
  const t = useTranslations('MANAGER_SHELL');
  const queryClient = useContext(QueryClientContext);
  const { user } = usePermissions();
  const sessionUser = user as SwitcherSessionUser | null;
  const [open, setOpen] = useState(false);
  const [switchingKey, setSwitchingKey] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const switchKeyRef = useRef<Map<string, string>>(new Map());

  const contexts = sessionUser?.availableContexts ?? [];
  const activeKey = buildContextKey({ gymId: sessionUser?.tenantId, branchId: sessionUser?.branchId });
  const activeLabel =
    sessionUser?.branchName ||
    fallbackBranchName ||
    contexts.find((c) => buildContextKey(c) === activeKey)?.branchName ||
    '';

  // Closes dropdown cleanly on Escape or outside pointer click.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  if (contexts.length < 2) {
    if (!activeLabel) return null;
    return (
      <span
        data-testid="manager-header-branch-badge"
        className="inline-flex shrink-0 items-center rounded-md border border-pay-upi-text bg-pay-upi-bg px-2.5 py-0.5 text-xs font-semibold text-pay-upi-text shadow-card"
      >
        {activeLabel}
      </span>
    );
  }

  const handleSelect = async (option: SwitcherContextOption) => {
    const targetKey = buildContextKey(option);
    if (targetKey === activeKey || switchingKey) {
      setOpen(false);
      return;
    }
    setSwitchingKey(targetKey);
    let idempotencyKey = switchKeyRef.current.get(targetKey);
    if (!idempotencyKey) {
      idempotencyKey = createContextSwitchKey();
      switchKeyRef.current.set(targetKey, idempotencyKey);
    }
    try {
      const response = await fetch(SWITCH_CONTEXT_URL, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          gymId: option.gymId,
          ...(option.branchId ? { branchId: option.branchId } : {}),
        }),
      });
      const payload = (await response.json().catch(() => null)) as { success?: boolean; message?: unknown } | null;
      if (!response.ok || !payload?.success) {
        const isSafeClientErr =
          response.status >= 400 &&
          response.status < 500 &&
          typeof payload?.message === 'string' &&
          payload.message.trim().length > 0 &&
          payload.message.trim().length <= 180 &&
          !UNSAFE_SWITCH_ERR_PATTERN.test(payload.message.trim());
        const safeMessage = isSafeClientErr ? (payload.message as string).trim() : t('CONTEXT_SWITCH_ERROR');
        toast.error(safeMessage, { id: 'manager-context-switch-error' });
        setSwitchingKey(null);
        return;
      }
      switchKeyRef.current.delete(targetKey);
      queryClient?.clear();
      notifyLocalSessionInvalidated();
      setOpen(false);
      window.location.reload();
    } catch {
      toast.error(t('CONTEXT_SWITCH_NETWORK_ERROR'), { id: 'manager-context-switch-error' });
      setSwitchingKey(null);
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-busy={Boolean(switchingKey)}
        disabled={Boolean(switchingKey)}
        data-testid="manager-header-context-switcher"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-primary bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:bg-surface-hover disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base cursor-pointer"
      >
        {switchingKey ? (
          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
        ) : (
          <Building2 size={18} strokeWidth={2} aria-hidden="true" />
        )}
        <span className="max-w-36 truncate">{activeLabel || t('CONTEXT_SWITCH_BRANCH')}</span>
        <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t('CONTEXT_AVAILABLE_BRANCHES_ARIA')}
          data-testid="manager-header-context-menu"
          className="absolute start-0 top-full z-40 mt-2 min-w-56 overflow-hidden rounded-xl border border-border bg-floating p-1 shadow-popover"
        >
          {contexts.map((option) => {
            const key = buildContextKey(option);
            const isSelected = key === activeKey;
            const label = option.branchName ? `${option.branchName}` : option.gymName;
            return (
              <li key={key} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  disabled={Boolean(switchingKey)}
                  onClick={() => void handleSelect(option)}
                  data-testid={`manager-context-option-${option.branchId ?? option.gymId}`}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs font-medium motion-safe:transition-colors motion-safe:duration-fast cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    isSelected
                      ? 'bg-primary-subtle text-primary-text font-semibold'
                      : 'text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate">{label}</div>
                    <div className="truncate text-xs text-secondary">
                      {option.gymName} • {option.role}
                    </div>
                  </div>
                  {isSelected && <Check size={18} strokeWidth={2} aria-hidden="true" className="shrink-0 text-primary-text" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
