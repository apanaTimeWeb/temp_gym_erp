# Boundaries for `platform_configuration_release_notes`

- No sibling business imports (including `platform_configuration_features_management` or `gyms_directory`) — cross-module navigation is strictly route-only.
- No nested feature sub-submodules inside `platform_configuration_release_notes/`.
- Rule 11 strictly enforced: all API endpoints in `config/superadmin_platform_configuration_release_notes.url_config.ts` must live strictly under `/superadmin/release-notes`.
- Zero loose components, hooks, or API files at the root; zero hardcoded mock arrays or silent fallbacks in production source; zero raw HTML/style/hex/gradient tokens in JSX; zero `window.alert`/`window.confirm`.
