"""Password hashing (stdlib scrypt: memory-hard, no native deps) and JWT access tokens."""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta

import jwt

from app.errors import AuthenticationError

_JWT_ALGORITHM = "HS256"

_SCRYPT_PARAMS = {"n": 2**14, "r": 8, "p": 1}


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, **_SCRYPT_PARAMS)
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    _scheme, salt_hex, digest_hex = stored.split("$")
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt_hex), **_SCRYPT_PARAMS)
    return hmac.compare_digest(digest.hex(), digest_hex)


def issue_token(user_id: int, secret: str, ttl: timedelta, now: datetime) -> str:
    payload = {"sub": str(user_id), "iat": now, "exp": now + ttl}
    return jwt.encode(payload, secret, algorithm=_JWT_ALGORITHM)


def read_token(token: str, secret: str, now: datetime) -> int:
    """Return the user id in a valid, unexpired token; raise AuthenticationError otherwise.

    Expiry is checked against the injected clock rather than the wall clock, so it is testable.
    """
    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=[_JWT_ALGORITHM],
            options={"verify_exp": False, "verify_iat": False, "require": ["exp", "sub"]},
        )
        if payload["exp"] <= now.timestamp():
            raise AuthenticationError("Invalid or expired token.")
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError) as error:
        raise AuthenticationError("Invalid or expired token.") from error
