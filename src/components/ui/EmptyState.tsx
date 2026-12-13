'use client';

import React from 'react';
import { type LucideIcon, Inbox } from 'lucide-react';
import { sharedEmptyStateCopy } from '@/i18n/shared_empty_state_messages';

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  actionText?: string;
  onAction?: () => void;
  action?: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export function EmptyState({
  title = sharedEmptyStateCopy.title,
  description,
  icon: Icon = Inbox,
  actionText,
  onAction,
  action,
  className = '',
  'data-testid': testId,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center ${className}`}
      data-testid={testId}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-hover text-text-secondary">
        <Icon size={28} strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-text-primary">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed break-words text-text-secondary">{description}</p>
      )}
      {action ? (
        <div className="mt-5">{action}</div>
      ) : actionText && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex min-h-11 min-w-11 max-w-full items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary shadow-sm hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors"
        >
          {actionText}
        </button>
      ) : null}
    </div>
  );
}

export default EmptyState;

