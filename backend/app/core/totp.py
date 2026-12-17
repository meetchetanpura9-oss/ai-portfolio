"""RFC 6238 TOTP (SHA-1, 6 digits, 30 s) — works with any authenticator app. No dependencies."""

import base64
import hashlib
import hmac
import secrets
import struct
import time
from typing import Dict, Optional

TOTP_STEP_SECONDS = 30
TOTP_DIGITS = 6


def generate_totp_secret() -> str:
    return base64.b32encode(secrets.token_bytes(20)).decode("ascii").rstrip("=")


def _b32decode(secret: str) -> bytes:
    cleaned = secret.strip().replace(" ", "").upper()
    return base64.b32decode(cleaned + "=" * (-len(cleaned) % 8))


def totp_code(secret: str, counter: int) -> str:
    digest = hmac.new(_b32decode(secret), struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    number = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(number % (10 ** TOTP_DIGITS)).zfill(TOTP_DIGITS)


_last_totp_counter: Dict[str, int] = {}


def verify_totp(secret: str, code: Optional[str], account: str, now: Optional[float] = None) -> bool:
    """True when `code` matches the current 30 s window (±1 for clock drift) and is not a replay."""
    code = (code or "").strip().replace(" ", "")
    if not (code.isdigit() and len(code) == TOTP_DIGITS):
        return False
    current = int((now if now is not None else time.time()) // TOTP_STEP_SECONDS)
    for counter in (current - 1, current, current + 1):
        if hmac.compare_digest(totp_code(secret, counter), code):
            if counter <= _last_totp_counter.get(account, -1):
                return False  # already used
            _last_totp_counter[account] = counter
            return True
    return False


def totp_uri(secret: str, account: str, issuer: str = "Portfolio Admin") -> str:
    from urllib.parse import quote

    return (f"otpauth://totp/{quote(issuer)}:{quote(account)}"
            f"?secret={secret}&issuer={quote(issuer)}&digits={TOTP_DIGITS}&period={TOTP_STEP_SECONDS}")
