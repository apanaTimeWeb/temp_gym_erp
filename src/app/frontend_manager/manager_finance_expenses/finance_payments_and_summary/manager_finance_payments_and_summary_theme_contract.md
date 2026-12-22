# Manager Finance — Finance Payments And Summary Theme Contract

## Leaf styling boundary
The Tier3 root renders no independent business UI. Styling ownership belongs to `manager_finance/finance_payments_and_summary/`.

## Semantic design rules
- Use approved semantic design tokens rather than raw hex/RGB/HSL or arbitrary palette values.
- Keep visible keyboard focus and accessible labels; honor reduced-motion preferences.
- Preserve responsive behavior at 320, 375, 425, 768, 1024, 1440 and 1920 CSS-pixel widths.
- Do not introduce inline styles or rely on unverified global host token behavior.

# Manager Finance Module Theme Contract

This contract belongs only to `src/app/frontend_manager/manager_finance`. It records the exact global semantic theme variables consumed by the current implementation. The global design system remains the visual source of truth.

## Consumed Global Semantic Tokens

| CSS Variable | Current Usage |
| --- | --- |
| `--bg-card` | card/panel surface |
| `--bg-input` | input surface |
| `--bg-overlay` | dialog/drawer surface |
| `--bg-page` | page surface |
| `--border` | standard borders/dividers |
| `--chart-grid` | semantic token consumed by the feature |
| `--chart-primary` | semantic token consumed by the feature |
| `--danger-bg` | subtle danger surface |
| `--danger-text` | danger text |
| `--focus-ring` | keyboard focus ring |
| `--info` | solid info surface |
| `--info-bg` | subtle info surface |
| `--info-text` | info text |
| `--primary` | primary brand/active controls |
| `--primary-hover` | primary hover state |
| `--primary-subtle` | subtle primary surfaces |
| `--shadow-card` | card elevation |
| `--shadow-dialog` | dialog elevation |
| `--skeleton-base` | skeleton base |
| `--skeleton-highlight` | skeleton highlight |
| `--success-bg` | subtle success surface |
| `--success-text` | success text |
| `--text-on-info` | text on solid info |
| `--text-on-primary` | text on solid primary |
| `--text-primary` | primary text |
| `--text-secondary` | secondary text/labels |
| `--warning-bg` | subtle warning surface |
| `--warning-text` | warning text |

## Binding Rules

- No raw hex colors, arbitrary Tailwind color values, or raw RGBA colors may be introduced into module JSX.
- Semantic background opacity modifiers such as `bg-success/10` and `bg-primary/20` are forbidden.
- Solid semantic backgrounds require the appropriate documented on-color; otherwise use the subtle `*-bg` variant.
- Feature-specific business status mappings remain local to this feature.
- No feature-local CSS variable is defined by this module unless explicitly documented here.

## Portability

When this feature is copied to another compatible application, define the listed semantic variables through that application's canonical global theme stylesheet and preserve the same semantic meanings.

## Additional Consumed Global Tokens (Deep Audit)

| CSS Variable | Current Usage |
| --- | --- |
| `--overlay-backdrop` | modal/drawer backdrop |
| `--surface-hover` | interactive hover surface |
## Additional Consumed Tokens (Static Source Audit)

| CSS Variable | Current Usage |
| --- | --- |
| `--danger` | Solid danger border/outline color |
| `--primary-text` | AA-compliant gold text/icon accent on subtle/dark surfaces |
| `--border-input` | AA-compliant form control border (`>=3:1`) |
| `--surface-highlight` | Sticky table headers (`z-10`) and report headers |
| `--surface` | Secondary surface container for KPI strips |
| `--success` | Solid success accent bar |
| `--warning` | Solid warning accent bar |
| `--text-on-danger` | Text on solid danger overdue badge |
| `--text-on-success` | Text on solid success reminder action |
| `--text-on-warning` | Text on solid warning collect-due hover |

## Z-Index Layer Alignment

- Sticky table headers (`thead`, first `th`) and sticky first column (`td`) use `z-10`.
- Payment modal overlay uses `z-30`.
- Aggressive `bg-gradient-to-r` strips and decorative `blur-2xl` glows are replaced with solid semantic accent bars (`bg-primary`, `bg-success`, `bg-info`, `bg-warning`, `bg-danger`).

## Additional Consumed Motion Tokens (Static Source Audit)

| CSS Variable | Current Usage |
| --- | --- |
