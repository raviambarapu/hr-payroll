
from datetime import date
from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
)


# ==========================================
# 1. CREATE EMPLOYEE
# ==========================================

class EmployeeCreate(BaseModel):

    employee_code: str = Field(
        min_length=2,
        max_length=30,
    )

    first_name: str = Field(
        min_length=1,
        max_length=80,
    )

    last_name: str = Field(
        min_length=1,
        max_length=80,
    )

    email: EmailStr

    phone: str | None = Field(
        default=None,
        max_length=25,
    )

    joining_date: date | None = None

    department_id: int | None = None

    designation: str | None = Field(
        default=None,
        max_length=100,
    )

    @field_validator(
        "employee_code",
        "first_name",
        "last_name",
    )
    @classmethod
    def remove_extra_spaces(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


# ==========================================
# 2. UPDATE EMPLOYEE
# ==========================================

class EmployeeUpdate(BaseModel):

    employee_code: str | None = Field(
        default=None,
        min_length=2,
        max_length=30,
    )

    first_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=80,
    )

    last_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=80,
    )

    email: EmailStr | None = None

    phone: str | None = Field(
        default=None,
        max_length=25,
    )

    joining_date: date | None = None

    department_id: int | None = None

    designation: str | None = Field(
        default=None,
        max_length=100,
    )

    employment_status: str | None = Field(
        default=None,
        max_length=30,
    )

    model_config = ConfigDict(
        extra="forbid",
    )

    @field_validator(
        "employee_code",
        "first_name",
        "last_name",
        "employment_status",
    )
    @classmethod
    def clean_text_fields(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr | None):
        if value is None:
            return None

        return str(value).strip().lower()


# ==========================================
# 3. EMPLOYEE RESPONSE
# ==========================================

class EmployeeRead(BaseModel):

    id: int

    employee_code: str

    first_name: str

    last_name: str

    email: EmailStr

    phone: str | None = None

    joining_date: date | None = None

    department_id: int | None = None

    designation: str | None = None

    employment_status: str

    model_config = ConfigDict(
        from_attributes=True,
    )
