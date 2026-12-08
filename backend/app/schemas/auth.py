
from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    field_validator,
)


# ==========================================
# 1. REGISTRATION REQUEST
# ==========================================

class RegisterRequest(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=150,
        description="User's full name",
    )

    email: EmailStr

    password: str = Field(
        min_length=8,
        max_length=128,
        description="Password must contain at least 8 characters",
    )

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Full name cannot be empty")

        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


# ==========================================
# 2. LOGIN REQUEST
# ==========================================

class LoginRequest(BaseModel):

    email: EmailStr

    password: str = Field(
        min_length=1,
        max_length=128,
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


# ==========================================
# 3. USER RESPONSE
# ==========================================

class UserResponse(BaseModel):

    id: int

    full_name: str

    email: EmailStr

    model_config = ConfigDict(
        from_attributes=True,
    )


# ==========================================
# 4. TOKEN RESPONSE
# ==========================================

class TokenResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"

    user: UserResponse
