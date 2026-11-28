"""
Admin access lockdown: trusted devices, authenticator-app 2FA, login lockout and
device-bound sessions. Runs on the isolated SQLite database of test_health_and_routes.
"""

import time

import pytest

from test_health_and_routes import client  # noqa: F401

from app.core import totp as totp_module
from app.core.config import get_settings
from app.core.totp import TOTP_STEP_SECONDS, totp_code, verify_totp
from app.database.connection import SessionLocal
from app.models.trusted_device_model import TrustedDevice
from app.services import admin_security
from app.services.admin_security import login_throttle

EMAIL = "admin-test@example.org"
PASSWORD = "test-admin-password-123"
TOTP_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"  # RFC 6238 test key
ENROLL_CODE = "enroll-code-for-tests-only"


@pytest.fixture(autouse=True)
def lockdown(monkeypatch):
    """Device lock on, enrollment open, no 2FA; fresh devices, lockouts and TOTP replay state."""
    db = SessionLocal()
    db.query(TrustedDevice).delete()
    db.commit()
    db.close()
    login_throttle.reset()
    totp_module._last_totp_counter.clear()
    settings = get_settings()
    monkeypatch.setattr(settings, "ADMIN_DEVICE_LOCK", "true")
    monkeypatch.setattr(settings, "ADMIN_ENROLLMENT_CODE", ENROLL_CODE)
    monkeypatch.setattr(settings, "ADMIN_TOTP_SECRET", "")
    yield
    login_throttle.reset()


def _login(client, device_key=None, **extra):  # noqa: F811
    headers = {"X-Admin-Device": device_key} if device_key else {}
    return client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD, **extra}, headers=headers)


def _enroll(client, code=ENROLL_CODE, name="Test laptop", **extra):  # noqa: F811
    return client.post("/auth/devices/enroll", json={
        "email": EMAIL, "password": PASSWORD, "enrollment_code": code, "device_name": name, **extra})


def _auth(token, device_key=None):
    headers = {"Authorization": f"Bearer {token}"}
    if device_key:
        headers["X-Admin-Device"] = device_key
    return headers


def _current_code(offset_steps=0):
    return totp_code(TOTP_SECRET, int(time.time() // TOTP_STEP_SECONDS) + offset_steps)


# --- TOTP ----------------------------------------------------------------------------
def test_totp_matches_rfc_6238_vector_and_refuses_replays():
    assert totp_code(TOTP_SECRET, 1) == "287082"  # RFC 6238, T=59s, truncated to 6 digits
    assert verify_totp(TOTP_SECRET, "287082", account="x", now=59)
    assert not verify_totp(TOTP_SECRET, "287082", account="x", now=59)  # same code twice
    assert not verify_totp(TOTP_SECRET, "abc123", account="y", now=59)
    assert not verify_totp(TOTP_SECRET, "", account="y", now=59)


# --- device lock ---------------------------------------------------------------------
def test_untrusted_device_is_sent_to_enrollment_even_with_the_right_password(client):  # noqa: F811
    r = _login(client)
    assert r.status_code == 403
    assert r.json()["step"] == "enroll"
    assert "access_token" not in r.json()


def test_wrong_password_never_reveals_the_device_step(client):  # noqa: F811
    r = client.post("/auth/login", json={"email": EMAIL, "password": "wrong-password"})
    assert r.status_code == 401
    assert "step" not in r.json()


def test_enrollment_issues_a_device_key_that_unlocks_the_admin(client):  # noqa: F811
    r = _enroll(client)
    assert r.status_code == 200, r.text
    body = r.json()
    key, token = body["device_key"], body["access_token"]
    assert key and token

    # Only the hash is stored.
    db = SessionLocal()
    device = db.query(TrustedDevice).one()
    assert device.name == "Test laptop" and device.key_hash != key and len(device.key_hash) == 64
    db.close()

    assert client.get("/admin/contacts", headers=_auth(token, key)).status_code == 200
    # The same token without the device key (e.g. stolen) is refused.
    assert client.get("/admin/contacts", headers=_auth(token)).status_code == 401
    assert client.get("/admin/contacts", headers=_auth(token, "some-other-key")).status_code == 401

    # Later logins from this device succeed directly and are bound to it.
    again = _login(client, device_key=key)
    assert again.status_code == 200 and again.json()["device_key"] is None
    assert client.get("/admin/newsletter/overview", headers=_auth(again.json()["access_token"], key)).status_code == 200


def test_enrollment_code_is_single_use_and_must_match(client):  # noqa: F811
    assert _enroll(client, code="not-the-code").status_code == 403
    assert _enroll(client).status_code == 200
    reused = _enroll(client, name="Someone else")
    assert reused.status_code == 403
    assert "already used" in reused.json()["detail"]


def test_enrollment_is_closed_without_a_configured_code(client, monkeypatch):  # noqa: F811
    monkeypatch.setattr(get_settings(), "ADMIN_ENROLLMENT_CODE", "")
    r = _enroll(client, code="anything")
    assert r.status_code == 403 and "closed" in r.json()["detail"]


def test_revoking_a_device_ends_its_session_immediately(client):  # noqa: F811
    body = _enroll(client).json()
    headers = _auth(body["access_token"], body["device_key"])

    listing = client.get("/auth/devices", headers=headers).json()
    assert listing["device_lock"] is True and listing["enrollment_open"] is True
    assert [d["current"] for d in listing["devices"]] == [True]

    device_id = listing["devices"][0]["id"]
    assert client.delete(f"/auth/devices/{device_id}", headers=headers).status_code == 200
    assert client.get("/admin/contacts", headers=headers).status_code == 401
    assert _login(client, device_key=body["device_key"]).json()["step"] == "enroll"


def test_device_lock_off_keeps_plain_password_login_working(client, monkeypatch):  # noqa: F811
    monkeypatch.setattr(get_settings(), "ADMIN_DEVICE_LOCK", "false")
    r = _login(client)
    assert r.status_code == 200
    assert client.get("/admin/contacts", headers=_auth(r.json()["access_token"])).status_code == 200


def test_device_lock_defaults_to_on_only_in_production(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ADMIN_DEVICE_LOCK", "")
    monkeypatch.setattr(settings, "APP_ENV", "production")
    assert settings.device_lock_enabled is True
    monkeypatch.setattr(settings, "APP_ENV", "development")
    assert settings.device_lock_enabled is False


# --- 2FA -----------------------------------------------------------------------------
def test_two_factor_is_asked_after_enrollment_check_and_only_once(client, monkeypatch):  # noqa: F811
    monkeypatch.setattr(get_settings(), "ADMIN_TOTP_SECRET", TOTP_SECRET)

    # New device: the enrollment step comes first, so no code is consumed yet.
    assert _login(client).json()["step"] == "enroll"
    asked = _enroll(client)
    assert asked.status_code == 401 and asked.json()["step"] == "totp"
    assert _enroll(client, totp_code="000000").json()["step"] == "totp"
    enrolled = _enroll(client, totp_code=_current_code())
    assert enrolled.status_code == 200, enrolled.text
    key = enrolled.json()["device_key"]

    # Trusted device: password, then code.
    assert _login(client, device_key=key).json()["step"] == "totp"
    ok = _login(client, device_key=key, totp_code=_current_code(1))
    assert ok.status_code == 200, ok.text


# --- lockout -------------------------------------------------------------------------
def test_repeated_wrong_passwords_lock_the_account(client, monkeypatch):  # noqa: F811
    monkeypatch.setattr(get_settings(), "ADMIN_LOGIN_MAX_FAILURES", 3)
    for _ in range(3):
        assert client.post("/auth/login", json={"email": EMAIL, "password": "wrong-password"}).status_code == 401
    locked = _login(client)  # even the right password is refused while locked
    assert locked.status_code == 429


def test_lockout_from_elsewhere_does_not_lock_out_the_trusted_device(client, monkeypatch):  # noqa: F811
    key = _enroll(client).json()["device_key"]
    monkeypatch.setattr(get_settings(), "ADMIN_LOGIN_MAX_FAILURES", 3)
    for _ in range(3):
        client.post("/auth/login", json={"email": EMAIL, "password": "wrong-password"})
    assert _login(client).status_code == 429
    assert _login(client, device_key=key).status_code == 200


def test_client_ip_uses_the_proxy_added_forwarded_entry():
    class FakeRequest:
        headers = {"X-Forwarded-For": "1.1.1.1, 203.0.113.7"}
        client = None

    assert admin_security.client_ip(FakeRequest()) == "203.0.113.7"
