'use client';

// RESPONSIBILITY: Provides sticky table CSS that reads semantic theme tokens only.

import React from 'react';

/**
 * @description Sticky row/header styles built from the global semantic token set.
 * @dependencies Reads only tokens declared in globals.css, so light and dark stay in sync.
 * @edge-case Falls back to surface tokens when a dedicated table token is absent.
 */
export function SuperadminGymsDirectoryTableStyles() {
  return (
    <style>{`
      .gym-table-container {
        --table-bg-normal: var(--color-card, var(--bg-card));
        --table-bg-hover: var(--color-surface-hover, var(--surface-hover));
        --table-header-bg: var(--color-surface-highlight, var(--surface-highlight));
        --table-header-text: var(--color-text-secondary, var(--text-secondary));
        --table-header-border: var(--color-border, var(--border));
      }
      .gym-row {
        --current-row-bg: var(--table-bg-normal);
        background-color: var(--current-row-bg);
      }
      .gym-row:hover {
        --current-row-bg: var(--table-bg-hover);
        background-color: var(--current-row-bg);
      }
      .sticky-left-cell {
        position: sticky;
        left: 0;
        background-color: var(--current-row-bg);
      }
      .sticky-right-cell {
        position: sticky;
        right: 0;
        background-color: var(--current-row-bg);
      }
      .sticky-header-cell {
        position: sticky;
        top: 0;
        background-color: var(--table-header-bg);
        color: var(--table-header-text);
        border-bottom-color: var(--table-header-border) !important;
      }
      .sticky-header-corner-left {
        position: sticky;
        left: 0;
        top: 0;
        background-color: var(--table-header-bg);
        color: var(--table-header-text);
        border-bottom-color: var(--table-header-border) !important;
      }
      .sticky-header-corner-right {
        position: sticky;
        right: 0;
        top: 0;
        background-color: var(--table-header-bg);
        color: var(--table-header-text);
        border-bottom-color: var(--table-header-border) !important;
      }
    `}</style>
  );
}

export default SuperadminGymsDirectoryTableStyles;
