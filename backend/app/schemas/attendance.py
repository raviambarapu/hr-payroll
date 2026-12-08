
from datetime import date, time
from pydantic import BaseModel, ConfigDict, Field, field_validator


# ==========================================
# 1. CREATE ATTENDANCE
# ==========================================

class AttendanceCreate(BaseModel):

    employee_id: int = Field(gt=0)

    attendance_date: date

    check_in: time | None = None

    check_out: time | None = None

    status: str = "Present"

    remarks: str | None = Field(
        default=None,
        max_length=500,
    )

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        allowed_statuses = {
            "Present",
            "Absent",
            "Late",
            "Half Day",
            "Work From Home",
            "On Leave",
        }

        value = value.strip()

        if value not in allowed_statuses:
            raise ValueError("Invalid attendance status")

        return value


# ==========================================
# 2. UPDATE ATTENDANCE
# ==========================================

class AttendanceUpdate(BaseModel):

    attendance_date: date | None = None

    check_in: time | None = None

    check_out: time | None = None

    status: str | None = None

    remarks: str | None = Field(
        default=None,
        max_length=500,
    )

    model_config = ConfigDict(
        extra="forbid",
    )

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str | None):
        if value is None:
            return None

        allowed_statuses = {
            "Present",
            "Absent",
            "Late",
            "Half Day",
            "Work From Home",
            "On Leave",
        }

        value = value.strip()

        if value not in allowed_statuses:
            raise ValueError("Invalid attendance status")

        return value


# ==========================================
# 3. ATTENDANCE RESPONSE
# ==========================================

class AttendanceRead(BaseModel):

    id: int

    employee_id: int

    attendance_date: date

    check_in: time | None = None

    check_out: time | None = None

    status: str

    remarks: str | None = None

    model_config = ConfigDict(
        from_attributes=True,
    )


# ==========================================
# 4. CHECK-IN REQUEST
# ==========================================

class CheckInRequest(BaseModel):

    employee_id: int = Field(gt=0)


# ==========================================
# 5. CHECK-OUT REQUEST
# ==========================================

class CheckOutRequest(BaseModel):

    employee_id: int = Field(gt=0)
