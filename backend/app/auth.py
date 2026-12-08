
from datetime import datetime, timedelta, timezone

import jwt

from pwdlib import PasswordHash

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.user import User


# ==========================================
# 1. PASSWORD HASHING CONFIGURATION
# ==========================================

password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """
    Generate a secure password hash.
    Never store plain-text passwords.
    """

    return password_hash.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    """
    Verify the entered password against
    the stored password hash.
    """

    try:
        return password_hash.verify(
            plain_password,
            hashed_password,
        )

    except Exception:
        return False


# ==========================================
# 2. JWT CONFIGURATION
# ==========================================

SECRET_KEY = settings.jwt_secret_key

ALGORITHM = settings.jwt_algorithm

ACCESS_TOKEN_EXPIRE_MINUTES = (
    settings.access_token_expire_minutes
)


# ==========================================
# 3. CREATE ACCESS TOKEN
# ==========================================

def create_access_token(user_id: int) -> str:
    """
    Generate JWT access token for an authenticated user.
    """

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )

    return token


# ==========================================
# 4. OAUTH2 CONFIGURATION
# ==========================================

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/token"
)


# ==========================================
# 5. GET CURRENT LOGGED-IN USER
# ==========================================

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """
    Decode JWT, validate authentication
    and retrieve the logged-in user.
    """

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token.",
        headers={
            "WWW-Authenticate": "Bearer"
        },
    )

    # --------------------------------------
    # Decode and validate JWT
    # --------------------------------------

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = payload.get("sub")

        if user_id is None:
            raise credentials_exception

        user_id = int(user_id)

    except (
        jwt.InvalidTokenError,
        ValueError,
        TypeError,
    ):
        raise credentials_exception

    # --------------------------------------
    # Retrieve user from database
    # --------------------------------------

    try:
        user = db.query(User).filter(
            User.id == user_id
        ).first()

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while retrieving user.",
        )

    if user is None:
        raise credentials_exception

    return user
