# Trainer coaching_sessions — Theme Contract

Global `globals.css` remains the single design-token source. This submodule consumes semantic Tailwind v4 tokens in dark default and light override modes. No hardcoded colors, `hover:opacity-*`, or opacity modifiers on semantic backgrounds.

- Surfaces: `bg-page`, `bg-card`, `bg-input`, `bg-floating`, `bg-header`, `bg-overlay`, `bg-overlay-backdrop`, `bg-popover`, `bg-surface-highlight`, `bg-skeleton-base`.
- Text: `text-text-primary`, `text-text-secondary`, `text-text-disabled`, `text-primary-text`, `text-on-primary`, `text-on-danger`, `text-on-success`, `text-on-info`.
- Feedback: `bg-success-bg` + `text-success-text`, `bg-warning-bg` + `text-warning-text`, `bg-danger-bg` + `text-danger-text`, `bg-info-bg` + `text-info-text`, `bg-primary-subtle` + `text-primary-text`.
- Focus & borders: `border-border`, `border-border-input`, `border-border-focus`, `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`; touch controls `min-h-11`, `min-w-11`.
- Layering: `z-10` sticky footers/closed dropdown, `z-30` modals/dialogs (`Schedule`, `Edit`, `Attendance`, `LiveWorkout`, `ConfirmModal`), `z-40` tooltips & open dropdowns. Zero arbitrary `z-[*]` values.
- Motion: `motion-safe:` animations + `motion-reduce:hidden` spinner fallbacks.
- Logical CSS: `start-*`, `end-*`, `ps-*`, `pe-*`, `ms-*`, `me-*` for RTL compatibility.

Browser color contrast, 7-width rendering, and RTL remain `DEFERRED_TO_HOST_RUNTIME`.
