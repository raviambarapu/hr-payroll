
from datetime import date

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


# ==========================================
# 1. CREATE LEAVE TYPE
# ==========================================

class LeaveTypeCreate(BaseModel):

    leave_name: str = Field(
        min_length=2,
        max_length=60,
    )

    annual_limit: int = Field(
        ge=0,
        default=0,
    )

    @field_validator("leave_name")
    @classmethod
    def validate_leave_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Leave name cannot be empty")

        return value


# ==========================================
# 2. LEAVE TYPE RESPONSE
# ==========================================

class LeaveTypeRead(BaseModel):

    id: int

    leave_name: str

    annual_limit: int

    model_config = ConfigDict(
        from_attributes=True,
    )


# ==========================================
# 3. CREATE LEAVE REQUEST
# ==========================================

class LeaveRequestCreate(BaseModel):

    employee_id: int = Field(gt=0)

    leave_type_id: int = Field(gt=0)

    start_date: date

    end_date: date

    reason: str | None = Field(
        default=None,
        max_length=500,
    )

    @model_validator(mode="after")
    def validate_dates(self):

        if self.end_date < self.start_date:
            raise ValueError(
                "End date cannot be before start date"
            )

        return self


# ==========================================
# 4. UPDATE LEAVE REQUEST
# ==========================================

class LeaveRequestUpdate(BaseModel):

    leave_type_id: int | None = Field(
        default=None,
        gt=0,
    )

    start_date: date | None = None

    end_date: date | None = None

    reason: str | None = Field(
        default=None,
        max_length=500,
    )

    model_config = ConfigDict(
        extra="forbid",
    )


# ==========================================
# 5. APPROVE OR REJECT LEAVE
# ==========================================

class LeaveStatusUpdate(BaseModel):

    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:

        value = value.strip().capitalize()

        if value not in {"Approved", "Rejected"}:
            raise ValueError(
                "Status must be Approved or Rejected"
            )

        return value


# ==========================================
# 6. LEAVE REQUEST RESPONSE
# ==========================================

class LeaveRequestRead(BaseModel):

    id: int

    employee_id: int

    leave_type_id: int

    start_date: date

    end_date: date

    reason: str | None = None

    status: str

    model_config = ConfigDict(
        from_attributes=True,
    )
