# RESPONSIBILITY: Provides local JWT/HTTP auth helpers strictly for gyms-branches-directory API E2E tests (Rule 112).
# FLOW: test-admin-gyms-branches-directory-e2e.py -> reads env vars -> builds authenticated httpx headers.

import os
from typing import Dict


def get_api_base_url() -> str:
    """Returns target API origin from environment (defaults to local NestJS port 4000)."""
    return os.environ.get("E2E_API_BASE_URL", "http://localhost:4000").rstrip("/")


def get_auth_headers(token_env_var: str = "E2E_ADMIN_JWT") -> Dict[str, str]:
    """Builds Bearer Authorization headers from a test-only JWT env var without spoofing tenant headers."""
    token = os.environ.get(token_env_var, "").strip()
    if not token:
        raise RuntimeError(f"Missing required env var {token_env_var} for isolated API E2E run.")
    return {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "Accept-Language": "en",
    }
