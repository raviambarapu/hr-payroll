
from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


# ==========================================
# COMMON CONFIGURATION
# ==========================================

def to_camel(value: str) -> str:
    first, *remaining = value.split("_")
    return first + "".join(
        word.capitalize() for word in remaining
    )


class TimesheetBase(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


# ==========================================
# TIMESHEET CREATE SCHEMA
# ==========================================

class TimesheetCreate(TimesheetBase):
    employee_id: int = Field(gt=0)
    work_date: date
    check_in: time
    check_out: time
    break_hours: float = Field(default=1.0, ge=0, le=24)
    status: Literal["Pending", "Submitted", "Approved", "Rejected"] = "Pending"
    notes: str | None = None

    @model_validator(mode="after")
    def validate_timesheet(self):
        if self.break_hours * 60 > 24 * 60:
            raise ValueError("Break hours cannot exceed 24 hours.")

        start_minutes = self.check_in.hour * 60 + self.check_in.minute
        end_minutes = self.check_out.hour * 60 + self.check_out.minute

        if end_minutes < start_minutes:
            end_minutes += 24 * 60

        total_minutes = end_minutes - start_minutes
        break_minutes = self.break_hours * 60

        if total_minutes <= break_minutes:
            raise ValueError(
                "Break duration must be less than the total shift duration."
            )

        return self


# ==========================================
# TIMESHEET UPDATE SCHEMA
# ==========================================

class TimesheetUpdate(TimesheetBase):
    employee_id: int | None = Field(default=None, gt=0)
    work_date: date | None = None
    check_in: time | None = None
    check_out: time | None = None
    break_hours: float | None = Field(default=None, ge=0, le=24)
    status: Literal["Pending", "Submitted", "Approved", "Rejected"] | None = None
    notes: str | None = None


# ==========================================
# TIMESHEET RESPONSE SCHEMA
# ==========================================

class TimesheetRead(TimesheetBase):
    id: int
    employee_id: int
    work_date: date
    check_in: time
    check_out: time
    break_minutes: int
    break_hours: float
    working_hours: float
    status: str
    notes: str | None
    submitted_at: datetime
    approved_at: datetime | None
    approved_by: str | None

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )


# ==========================================
# TIMESHEET APPROVAL SCHEMA
# ==========================================

class TimesheetApproval(TimesheetBase):
    status: Literal["Approved", "Rejected"]
    remarks: str | None = None


# ==========================================
# WEEKLY TIMESHEET RESPONSE
# ==========================================

class WeeklyTimesheetDay(TimesheetBase):
    date: date
    day: str
    total_hours: float


class WeeklyTimesheetRead(TimesheetBase):
    employee_id: int
    employee_name: str
    week_start: date
    week_end: date
    days: list[WeeklyTimesheetDay]
    total_hours: float


# ==========================================
# TIMESHEET DASHBOARD SUMMARY
# ==========================================

class TimesheetSummary(TimesheetBase):
    total_employees: int
    total_working_hours: float
    pending_approvals: int
    approved_timesheets: int
