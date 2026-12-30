'use client';

import React, { createContext, useContext, useState, useCallback, useRef, useEffect, useId } from 'react';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import type { ManagerConfirmOptions, ManagerConfirmContextValue } from '@/components/ui/manager_confirm_modal/ManagerConfirmModalTypes';

export const ManagerConfirmContext = createContext<ManagerConfirmContextValue | undefined>(undefined);

export function useConfirm(): ManagerConfirmContextValue {
  const context = useContext(ManagerConfirmContext);
  if (!context) {
    return {
      confirm: async () => true,
    };
  }
  return context;
}

export function useManagerConfirm(): ManagerConfirmContextValue {
  return useConfirm();
}

export function ManagerConfirmProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ManagerConfirmOptions | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const messageId = useId();
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    resolve?.(result);
    setOptions(null);
    setIsOpen(false);
  }, []);

  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen, onClose: () => settle(false) });

  const confirm = useCallback((nextOptions: ManagerConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current?.(false);
      resolverRef.current = resolve;
      setOptions(nextOptions);
      setIsOpen(true);
    });
  }, []);

  useEffect(() => () => {
    resolverRef.current?.(false);
  }, []);

  return (
    <ManagerConfirmContext.Provider value={{ confirm }}>
      {children}
      {isOpen && options && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto">
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={messageId} className="manager-confirm-panel my-auto w-full max-w-md rounded-xl border border-border bg-card p-4 sm:p-6 shadow-dialog">
            <h3 id={titleId} className="text-lg font-bold text-text-primary">{options.title}</h3>
            <p id={messageId} className="mt-2 text-sm text-secondary break-words">{options.message}</p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => settle(false)}
                className="min-h-11 rounded-lg border border-border bg-input px-4 text-sm font-medium text-text-primary hover:bg-surface-hover"
              >
                {options.cancelText || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => settle(true)}
                className={`min-h-11 rounded-lg px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  options.type === 'danger' ? 'bg-danger text-on-danger hover:opacity-90' : 'bg-primary text-on-primary hover:bg-primary-hover'
                }`}
              >
                {options.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ManagerConfirmContext.Provider>
  );
}

