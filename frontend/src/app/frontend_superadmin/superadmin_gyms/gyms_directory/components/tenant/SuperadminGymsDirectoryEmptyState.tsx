'use client';

import React from 'react';
import { SearchX } from 'lucide-react';

export interface SuperadminGymsDirectoryEmptyStateProps {
  title?: string;
  description?: string;
  onClearFilters?: () => void;
  actionText?: string;
}

export type EmptyStateProps = SuperadminGymsDirectoryEmptyStateProps;

export function SuperadminGymsDirectoryEmptyState({
  title = 'No gyms found',
  description = 'Try adjusting your search criteria or clearing active filters.',
  onClearFilters,
  actionText = 'Clear filters',
}: SuperadminGymsDirectoryEmptyStateProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center p-12 text-center my-6"
    >
      <div className="w-14 h-14 rounded-full bg-surface-hover flex items-center justify-center text-text-secondary mb-4 border border-border">
        <SearchX size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-text-primary mb-1">{title}</h3>
      <p className="text-sm text-text-secondary max-w-sm mb-6">{description}</p>
      {onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="min-h-11 px-4 py-2 rounded-lg bg-card border border-border text-sm font-medium text-primary-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}

export const EmptyState = SuperadminGymsDirectoryEmptyState;
