# superadmin-platform-configuration — Forbidden Violations

- Zero `exports:` on `SuperadminPlatformConfigurationModule` or child submodules.
- Zero cross-submodule writes or duplicate DDL across `platform_feature_flags`, `platform_integrations`, `platform_release_notes`, `platform_settings`, and `platform_custom_domains` (`Rule 39A`).
- Zero unencrypted integration secrets or raw user PII exposed over APIs or RAG markdown (`Rule 53` / `Rule 117`).
