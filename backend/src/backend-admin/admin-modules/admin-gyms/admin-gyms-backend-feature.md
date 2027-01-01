# `admin-gyms` — Master Domain Architecture Map

## Purpose
Pure quarantined Tier-3 domain aggregator encapsulating gym branch directory, cross-branch comparison, and gym health alert monitoring for the Admin role (`TENANT_DB`).

## Child Autonomous Sub-Modules
| Sub-Module | Status | Owned Tables |
|---|---|---|
| `gyms-branches-directory/` | **Implemented (v1.0.0)** | `TENANT_DB.branches` |
| `gyms-comparison/` | **Implemented (v1.0.0)** | Read-only (zero owned tables) |
| `gyms-health-alerts-monitoring/` | **Implemented (v1.0.0)** | `TENANT_DB.gym_health_alerts` |

## Quarantine Rule
Zero controllers, services, repositories, entities, or DTOs live at `admin-gyms/` root. Only `admin-gyms.module.ts`, master docs, and `admin-gyms-collection.json` are permitted here (`Rule 0A.2`, `Rule 0G-D`, `Rule 16`).
