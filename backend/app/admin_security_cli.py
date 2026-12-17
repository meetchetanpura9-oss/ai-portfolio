"""
Generate admin security secrets. Nothing is stored or sent anywhere; values are printed once.

    python -m app.admin_security_cli totp-secret [account-email]
        -> ADMIN_TOTP_SECRET plus an otpauth:// link to add to your authenticator app
    python -m app.admin_security_cli enrollment-code
        -> a one-time ADMIN_ENROLLMENT_CODE for trusting a new device
"""

import secrets
import sys

from app.core.totp import generate_totp_secret, totp_uri


def main(argv: list[str]) -> int:
    command = argv[0] if argv else ""
    if command == "totp-secret":
        account = argv[1] if len(argv) > 1 else "admin"
        secret = generate_totp_secret()
        print(f"ADMIN_TOTP_SECRET={secret}")
        print()
        print("Add it to your authenticator app: choose 'Enter a setup key', type the secret above")
        print("(time-based), or open/convert this link to a QR code:")
        print(totp_uri(secret, account))
        return 0
    if command == "enrollment-code":
        print(f"ADMIN_ENROLLMENT_CODE={secrets.token_urlsafe(18)}")
        return 0
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
    