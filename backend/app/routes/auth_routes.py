"""
Admin sign-in.

Checks, in order: lockout -> password -> trusted device (if the device lock is on)
-> authenticator code (if ADMIN_TOTP_SECRET is set). An untrusted device is sent to
enrollment before the code is asked for, so the code is only typed (and used) once. Each later step is only revealed after the
earlier ones pass, and the response says which step is next ("step": "totp" | "enroll") so
the login screen can ask for it.
"""

import hmac
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.db import get_db
from app.models.admin_log_model import AdminLog
from app.models.trusted_device_model import TrustedDevice
from app.models.user_model import User
from app.schemas.auth_schema import DeviceEnrollRequest, LoginRequest, TokenResponse
from app.services.admin_security import (
    client_ip,
    find_device,
    login_throttle,
    new_device_key,
    sha256_hex,
    verify_totp,
)
from app.services.auth_service import (
    create_access_token,
    decode_access_token,
    oauth2_scheme,
    require_admin,
    verify_password,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["Authentication"])

# Per-IP budget is wider than the per-account one: it only stops broad guessing.
IP_FAILURE_LIMIT = 20


def _audit(db: Session, action: str) -> None:
    try:
        db.add(AdminLog(action=action[:255]))
        db.commit()
    except Exception:  # auditing must never break sign-in
        db.rollback()
        logger.warning("Could not write admin audit log entry")


def _step(step: str, message: str, code: int = status.HTTP_401_UNAUTHORIZED) -> JSONResponse:
    return JSONResponse(status_code=code, content={"detail": message, "step": step})


def _check_password(db: Session, request: Request, email: str, password: str, device_key: Optional[str]):
    """Lockout + password. Returns (user, trusted device or None, throttle keys)."""
    ip = client_ip(request)
    email = email.lower().strip()
    user = db.query(User).filter(User.email == email).first()

    # A request from this user's trusted device gets its own lockout bucket.
    device = find_device(db, user.id, device_key) if user else None
    account_key = f"device:{device.id}" if device else f"email:{email}"
    ip_key = f"ip:{ip}"
    login_throttle.check(account_key, ip_key, limits={ip_key: IP_FAILURE_LIMIT})

    if user is None or not verify_password(password, user.hashed_password):
        login_throttle.fail(account_key, ip_key)
        _audit(db, f"login_failed password email={email} ip={ip}")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return user, device, (account_key, ip_key)


def _check_totp(db: Session, request: Request, user: User, totp_code: Optional[str], keys) -> Optional[JSONResponse]:
    """None when 2FA is off or the code is valid; otherwise the response asking for a code."""
    secret = get_settings().totp_secret
    if not secret:
        return None
    if not totp_code:
        return _step("totp", "Enter the 6-digit code from your authenticator app.")
    if not verify_totp(secret, totp_code, account=user.email):
        login_throttle.fail(*keys)
        _audit(db, f"login_failed totp email={user.email} ip={client_ip(request)}")
        return _step("totp", "That authenticator code is not valid. Try the current one.")
    return None


def _token_response(user: User, device: Optional[TrustedDevice], device_key: Optional[str] = None) -> dict:
    claims = {"sub": user.email}
    if device is not None:
        claims["did"] = device.id
    return TokenResponse(
        access_token=create_access_token(data=claims),
        user_name=user.name,
        user_email=user.email,
        device_key=device_key,
        session_hours=get_settings().ADMIN_SESSION_HOURS,
    ).model_dump()


@router.post("/login", response_model=TokenResponse, summary="Admin login")
def login(
    payload: LoginRequest,
    request: Request,
    x_admin_device: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    user, device, keys = _check_password(db, request, payload.email, payload.password, x_admin_device)

    if get_settings().device_lock_enabled and device is None:
        _audit(db, f"login_blocked untrusted_device email={user.email} ip={client_ip(request)}")
        return _step("enroll", "This device is not trusted yet. Enter your enrollment code to add it.",
                     status.HTTP_403_FORBIDDEN)

    challenge = _check_totp(db, request, user, payload.totp_code, keys)
    if challenge is not None:
        return challenge

    login_throttle.clear(keys[0])
    _audit(db, f"login_ok email={user.email} device={device.id if device else '-'} ip={client_ip(request)}")
    return _token_response(user, device)


@router.post("/devices/enroll", response_model=TokenResponse, summary="Trust this device and sign in")
def enroll_device(payload: DeviceEnrollRequest, request: Request, db: Session = Depends(get_db)):
    settings = get_settings()
    user, _, keys = _check_password(db, request, payload.email, payload.password, None)

    configured = settings.ADMIN_ENROLLMENT_CODE.strip()
    if not configured:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Device enrollment is closed. Set ADMIN_ENROLLMENT_CODE on the server to add a device.",
        )
    if not hmac.compare_digest(payload.enrollment_code.strip().encode(), configured.encode()):
        login_throttle.fail(*keys)
        _audit(db, f"enroll_failed code email={user.email} ip={client_ip(request)}")
        return _step("enroll", "That enrollment code is not valid.", status.HTTP_403_FORBIDDEN)

    code_hash = sha256_hex(configured)
    if db.query(TrustedDevice).filter(TrustedDevice.enrollment_code_hash == code_hash).first():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This enrollment code was already used. Set a new ADMIN_ENROLLMENT_CODE to add another device.",
        )

    challenge = _check_totp(db, request, user, payload.totp_code, keys)
    if challenge is not None:
        return challenge

    device_key = new_device_key()
    device = TrustedDevice(
        user_id=user.id,
        name=payload.device_name.strip() or "Trusted device",
        key_hash=sha256_hex(device_key),
        enrollment_code_hash=code_hash,
        last_used_at=datetime.now(timezone.utc),
    )
    db.add(device)
    db.commit()
    db.refresh(device)

    login_throttle.clear(keys[0])
    _audit(db, f"device_enrolled id={device.id} email={user.email} ip={client_ip(request)}")
    return _token_response(user, device, device_key=device_key)


def _session_device_id(token: str = Depends(oauth2_scheme)) -> Optional[int]:
    payload = decode_access_token(token) or {}
    return payload.get("did")


def _device_row(device: TrustedDevice, current_id: Optional[int]) -> dict:
    return {
        "id": device.id,
        "name": device.name,
        "created_at": device.created_at,
        "last_used_at": device.last_used_at,
        "revoked_at": device.revoked_at,
        "current": device.id == current_id,
    }


@router.get("/devices", summary="Trusted devices and security settings")
def list_devices(
    user: User = Depends(require_admin),
    current_id: Optional[int] = Depends(_session_device_id),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    devices = (db.query(TrustedDevice).filter(TrustedDevice.user_id == user.id)
               .order_by(TrustedDevice.created_at.desc()).all())
    return {
        "device_lock": settings.device_lock_enabled,
        "totp_enabled": bool(settings.totp_secret),
        "enrollment_open": bool(settings.ADMIN_ENROLLMENT_CODE.strip()),
        "session_hours": settings.ADMIN_SESSION_HOURS,
        "devices": [_device_row(d, current_id) for d in devices],
    }


@router.delete("/devices/{device_id}", summary="Revoke a trusted device")
def revoke_device(
    device_id: int,
    request: Request,
    user: User = Depends(require_admin),
    current_id: Optional[int] = Depends(_session_device_id),
    db: Session = Depends(get_db),
):
    device = db.query(TrustedDevice).filter(TrustedDevice.id == device_id, TrustedDevice.user_id == user.id).first()
    if device is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found")
    if device.revoked_at is None:
        device.revoked_at = datetime.now(timezone.utc)
        db.commit()
        _audit(db, f"device_revoked id={device.id} email={user.email} ip={client_ip(request)}")
    return _device_row(device, current_id)
