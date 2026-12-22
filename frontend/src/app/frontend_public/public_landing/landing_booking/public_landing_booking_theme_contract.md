# Public Landing Booking — Source-bound UI Theme Contract

The web UI uses `WEB_FRONTEND_UI_UX_DESIGN.md` (Inter, semantic Tailwind v4 classes, premium dark/gold default, WCAG 2.2 AA, reduced-motion and RTL-safe layout). Auth and public landing routes must preserve the existing visual presentation after migration.

- Page/card: `bg-page`, `bg-card`, `border-border`, inputs `border-border-input`; text `text-text-primary`, `text-text-secondary`, accent `text-primary-text`.
- Main CTA: `landing-hero-primary-cta` (Landing hero CTA exception) / `bg-primary text-on-primary`, hover `bg-primary-hover`; error `bg-danger-bg text-danger-text`.
- Focus: `focus-visible:ring-focus-ring`; minimum 44px touch targets (`min-h-11`).
- Use `globals.css` `@theme inline` mapping provided by the host, never inline hardcoded hex or arbitrary bracket values.
- Preserve locale parity and feature-specific design labels/data from `public_landing_booking` component sources.
- Browser contrast/accessibility runtime validation remains `DEFERRED_TO_HOST_RUNTIME`.
