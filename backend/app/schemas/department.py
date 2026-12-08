
from pydantic import BaseModel, ConfigDict, Field, field_validator


# ==========================================
# 1. CREATE DEPARTMENT
# ==========================================

class DepartmentCreate(BaseModel):

    department_name: str = Field(
        min_length=2,
        max_length=100,
    )

    description: str | None = Field(
        default=None,
        max_length=500,
    )

    @field_validator("department_name")
    @classmethod
    def validate_department_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Department name cannot be empty")

        return value

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None):
        if value is not None:
            value = value.strip()

        return value or None


# ==========================================
# 2. UPDATE DEPARTMENT
# ==========================================

class DepartmentUpdate(BaseModel):

    department_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    description: str | None = Field(
        default=None,
        max_length=500,
    )

    model_config = ConfigDict(
        extra="forbid",
    )

    @field_validator("department_name")
    @classmethod
    def validate_department_name(cls, value: str | None):
        if value is not None:
            value = value.strip()

            if not value:
                raise ValueError("Department name cannot be empty")

        return value

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None):
        if value is not None:
            value = value.strip()

        return value or None


# ==========================================
# 3. DEPARTMENT RESPONSE
# ==========================================

class DepartmentRead(BaseModel):

    id: int

    department_name: str

    description: str | None = None

    model_config = ConfigDict(
        from_attributes=True,
    )
