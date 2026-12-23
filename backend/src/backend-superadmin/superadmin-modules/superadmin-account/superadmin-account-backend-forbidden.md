# superadmin-account — Domain Forbidden Invariants

- Zero business logic, entities, or controllers directly under `superadmin-account/` root.
- Zero cross-submodule imports between `account-profile-overview/` and `account-security/`.
- Zero cross-role imports into `backend-auth/` (`users` & `auth_device_sessions` accessed strictly via local parameterized SQL).
- Zero `common/` or `shared/` folders.
