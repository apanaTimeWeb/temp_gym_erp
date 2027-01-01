# RESPONSIBILITY: Black-box API E2E tests for GET /api/v1/admin/branches/* (Rules 9, 27, 43, 101, 112).
# FLOW: pytest -> live HTTP requests via httpx -> verifies canonical envelope, auth, RBAC, tenant isolation, custom range & RAG.
# MODULE: admin-gyms-branches-directory
# RULE: Rule 112 — Complete E2E isolation

from http import HTTPStatus
import os

import httpx
import pytest

from admin_gyms_branches_directory_auth_helper import get_api_base_url, get_auth_headers

pytestmark = pytest.mark.skipif(
    not os.environ.get("E2E_ADMIN_JWT"),
    reason="DEFERRED_TO_HOST_RUNTIME: Requires live NestJS API, isolated test TENANT_DB, and E2E_ADMIN_JWT.",
)

LIST_ENDPOINT = "/api/v1/admin/branches/fetchBranches"
DETAIL_ENDPOINT = "/api/v1/admin/branches/{branch_id}"


def test_list_branches_requires_authentication() -> None:
    """Unauthenticated GET must fail closed with HTTP 401 and canonical ApiFailure envelope."""
    response = httpx.get(f"{get_api_base_url()}{LIST_ENDPOINT}", timeout=10.0)
    assert response.status_code == HTTPStatus.UNAUTHORIZED
    body = response.json()
    assert body["success"] is False
    assert body["data"] is None
    assert isinstance(body["errorCode"], str)
    assert isinstance(body["requestId"], str)


def test_list_branches_forbids_non_admin_role() -> None:
    """Non-ADMIN JWT must be rejected with HTTP 403 AUTH.ROLE.FORBIDDEN when E2E_TRAINER_JWT is set."""
    if not os.environ.get("E2E_TRAINER_JWT"):
        pytest.skip("DEFERRED_TO_HOST_RUNTIME: Set E2E_TRAINER_JWT to run RBAC negative check.")
    response = httpx.get(
        f"{get_api_base_url()}{LIST_ENDPOINT}",
        headers=get_auth_headers("E2E_TRAINER_JWT"),
        timeout=10.0,
    )
    assert response.status_code == HTTPStatus.FORBIDDEN
    body = response.json()
    assert body["success"] is False
    assert body["data"] is None


def test_list_branches_returns_canonical_envelope_and_masked_contact_pii() -> None:
    """Valid ADMIN request returns canonical ApiSuccess<Branch[]> with minor-unit money and masked list PII."""
    response = httpx.get(
        f"{get_api_base_url()}{LIST_ENDPOINT}",
        params={"range": "monthly"},
        headers=get_auth_headers(),
        timeout=10.0,
    )
    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert body["success"] is True
    assert isinstance(body["requestId"], str)
    assert isinstance(body["data"], list)
    for branch in body["data"]:
        assert isinstance(branch["id"], str)
        assert isinstance(branch["name"], str)
        assert isinstance(branch["currency"], str) and len(branch["currency"]) == 3
        assert branch["status"] in ("ACTIVE", "INACTIVE")
        assert isinstance(branch["revenue"], int)
        assert isinstance(branch["expenses"], int)
        assert isinstance(branch["studentsCount"], int) and branch["studentsCount"] >= 0
        assert isinstance(branch["staffCount"], int) and branch["staffCount"] >= 0
        if "contactPhone" in branch:
            assert branch["contactPhone"].startswith("***")
        if "contactEmail" in branch:
            assert "***@" in branch["contactEmail"]


def test_list_branches_rejects_inverted_custom_date_range() -> None:
    """Inverted custom range must return HTTP 400 ApiFailure without silent fallback."""
    response = httpx.get(
        f"{get_api_base_url()}{LIST_ENDPOINT}",
        params={"range": "custom", "startDate": "2026-09-20", "endDate": "2026-09-10"},
        headers=get_auth_headers(),
        timeout=10.0,
    )
    assert response.status_code == HTTPStatus.BAD_REQUEST
    body = response.json()
    assert body["success"] is False
    assert body["data"] is None
    assert body["errorCode"] == "GYMS.BRANCH.INVALID_DATE_RANGE"


def test_list_branches_supports_rag_markdown_projection() -> None:
    """?format=rag must return text/markdown containing masked branch summary."""
    response = httpx.get(
        f"{get_api_base_url()}{LIST_ENDPOINT}",
        params={"range": "monthly", "format": "rag"},
        headers=get_auth_headers(),
        timeout=10.0,
    )
    assert response.status_code == HTTPStatus.OK
    assert "text/markdown" in response.headers.get("content-type", "")
    assert "# Branches Directory" in response.text


def test_branch_detail_validates_uuid_and_enforces_tenant_isolation() -> None:
    """Invalid UUID yields 400; cross-tenant/missing UUID yields 404 (prevents enumeration)."""
    invalid_res = httpx.get(
        f"{get_api_base_url()}{DETAIL_ENDPOINT.format(branch_id='invalid-id')}",
        headers=get_auth_headers(),
        timeout=10.0,
    )
    assert invalid_res.status_code == HTTPStatus.BAD_REQUEST
    assert invalid_res.json()["errorCode"] == "GYMS.BRANCH.INVALID_ID"

    missing_id = os.environ.get("E2E_OTHER_TENANT_BRANCH_ID", "00000000-0000-4000-8000-000000000000")
    missing_res = httpx.get(
        f"{get_api_base_url()}{DETAIL_ENDPOINT.format(branch_id=missing_id)}",
        headers=get_auth_headers(),
        timeout=10.0,
    )
    assert missing_res.status_code == HTTPStatus.NOT_FOUND
    assert missing_res.json()["errorCode"] == "GYMS.BRANCH.NOT_FOUND"
