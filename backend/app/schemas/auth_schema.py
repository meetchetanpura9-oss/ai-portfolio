from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=256)
    totp_code: Optional[str] = Field(default=None, max_length=12)


class DeviceEnrollRequest(LoginRequest):
    enrollment_code: str = Field(..., min_length=1, max_length=256)
    device_name: str = Field(default="Trusted device", max_length=120)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_name: str
    user_email: str
    # Only returned once, at enrollment. The browser keeps it; the server stores its hash.
    device_key: Optional[str] = None
    session_hours: Optional[int] = None
