"""
Admin access lockdown: trusted devices, authenticator-app 2FA (TOTP) and login lockout.

- Trusted devices: a browser is enrolled once with ADMIN_ENROLLMENT_CODE and receives a
  random device key. Only its SHA-256 hash is stored. When the device lock is on, every
  admin session is bound to one device and needs that key on each request (X-Admin-Device),
  so a leaked password or token is useless on any other machine.
- TOTP: RFC 6238 (SHA-1, 6 digits, 30 s), compatible with Google Authenticator, Authy,
  1Password, etc. A code is accepted once (replays are refused).
- Lockout: in-memory, per account and per IP. A request from a trusted device has its own
  bucket, so someone guessing passwords elsewhere cannot lock the owner out of their laptop.
  (In-memory is fine for the single Render instance; a restart clears it.)
"""

import hashlib
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Deque, Dict, Optional

from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.totp import generate_totp_secret, totp_code, totp_uri, verify_totp  # noqa: F401
from app.models.trusted_device_model import TrustedDevice

LAST_USED_WRITE_INTERVAL = timedelta(minutes=5)


# --- hashing -------------------------------------------------------------------------
def sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def new_device_key() -> str:
    return secrets.token_urlsafe(32)


# --- client IP -----------------------------------------------------------------------
def client_ip(request: Request) -> str:
    """Rightmost X-Forwarded-For entry: the one Render's proxy added (the left ones are client-controlled)."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


# --- lockout -------------------------------------------------------------------------
class LoginThrottle:
    def __init__(self) -> None:
        self._failures: Dict[str, Deque[float]] = defaultdict(deque)

    def _window(self) -> float:
        return get_settings().ADMIN_LOGIN_LOCKOUT_MINUTES * 60

    def _prune(self, key: str, now: float) -> Deque[float]:
        bucket = self._failures[key]
        while bucket and now - bucket[0] >= self._window():
            bucket.popleft()
        return bucket

    def check(self, *keys: str, limits: Optional[Dict[str, int]] = None) -> None:
        now = time.time()
        default_limit = get_settings().ADMIN_LOGIN_MAX_FAILURES
        for key in keys:
            limit = (limits or {}).get(key, default_limit)
            if len(self._prune(key, now)) >= limit:
                minutes = get_settings().ADMIN_LOGIN_LOCKOUT_MINUTES
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Too many failed sign-in attempts. Try again in {minutes} minutes.",
                )

    def fail(self, *keys: str) -> None:
        now = time.time()
        for key in keys:
            self._failures[key].append(now)

    def clear(self, *keys: str) -> None:
        for key in keys:
            self._failures.pop(key, None)

    def reset(self) -> None:
        self._failures.clear()


login_throttle = LoginThrottle()


# --- trusted devices -----------------------------------------------------------------
def find_device(db: Session, user_id: int, device_key: Optional[str]) -> Optional[TrustedDevice]:
    """The active (not revoked) device of this user that owns `device_key`, if any."""
    if not device_key:
        return None
    device = db.query(TrustedDevice).filter(TrustedDevice.key_hash == sha256_hex(device_key)).first()
    if device is None or device.user_id != user_id or device.revoked_at is not None:
        return None
    return device


def touch_device(db: Session, device: TrustedDevice) -> None:
    """Record use, at most every few minutes so normal browsing does not write on every call."""
    now = datetime.now(timezone.utc)
    last = device.last_used_at
    if last is not None and last.tzinfo is None:
        last = last.replace(tzinfo=timezone.utc)
    if last is None or now - last >= LAST_USED_WRITE_INTERVAL:
        device.last_used_at = now
        db.commit()


def session_device_ok(db: Session, user_id: int, device_id: Optional[int], device_key: Optional[str]) -> bool:
    """When the device lock is on: the session's device must be the one presenting its key."""
    device = find_device(db, user_id, device_key)
    if device is None or device_id is None or device.id != device_id:
        return False
    touch_device(db, device)
    return True
