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
        --table-bg-normal: var(--bg-card);
        --table-bg-hover: var(--surface-hover);
        --table-header-bg: var(--surface-highlight);
        --table-header-text: var(--text-text-secondary);
        --table-header-border: var(--border);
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
        inset-inline-start: 0;
        background-color: var(--current-row-bg);
      }
      .sticky-right-cell {
        position: sticky;
        inset-inline-end: 0;
        background-color: var(--current-row-bg);
      }
      .sticky-header-cell {
        position: sticky;
        top: 0;
        background-color: var(--table-header-bg);
        color: var(--table-header-text);
        border-bottom-color: var(--table-header-border);
      }
      .sticky-header-corner-left {
        position: sticky;
        inset-inline-start: 0;
        top: 0;
        background-color: var(--table-header-bg);
        color: var(--table-header-text);
        border-bottom-color: var(--table-header-border);
      }
      .sticky-header-corner-right {
        position: sticky;
        inset-inline-end: 0;
        top: 0;
        background-color: var(--table-header-bg);
        color: var(--table-header-text);
        border-bottom-color: var(--table-header-border);
      }
    `}</style>
  );
}

export default SuperadminGymsDirectoryTableStyles;
