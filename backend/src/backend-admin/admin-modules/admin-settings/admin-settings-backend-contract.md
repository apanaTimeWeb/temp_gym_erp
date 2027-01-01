# Domain Contract: `admin-settings`

- Mounts `SettingsManagementModule` providing `/api/v1/admin/settings/*`.
- Emits `SETTINGS.TENANT.UPDATED` via transactional outbox.
