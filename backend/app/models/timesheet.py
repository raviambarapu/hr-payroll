
from datetime import date, datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    Date,
    DateTime,
    Time,
    Text,
    ForeignKey,
    UniqueConstraint,
    Index,
    CheckConstraint,
    Float,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


# ==========================================
# TIMESHEET MODEL
# ==========================================

class Timesheet(Base):
    __tablename__ = "timesheets"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
        autoincrement=True,
    )

    employee_id: Mapped[int] = mapped_column(
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    work_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
    )

    check_in: Mapped[Time] = mapped_column(
        Time,
        nullable=False,
    )

    check_out: Mapped[Time] = mapped_column(
        Time,
        nullable=False,
    )

    break_minutes: Mapped[int] = mapped_column(
        Integer,
        default=60,
        nullable=False,
    )

    working_hours: Mapped[float] = mapped_column(
        Float,
        default=0.0,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="Pending",
        nullable=False,
        index=True,
    )

    notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    approved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    approved_by: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    employee = relationship(
        "Employee",
        backref="timesheets",
    )

    __table_args__ = (
        UniqueConstraint(
            "employee_id",
            "work_date",
            name="uq_timesheet_employee_work_date",
        ),
        CheckConstraint(
            "break_minutes >= 0",
            name="ck_timesheet_break_nonnegative",
        ),
        CheckConstraint(
            "working_hours >= 0",
            name="ck_timesheet_hours_nonnegative",
        ),
        Index(
            "ix_timesheets_date_status",
            "work_date",
            "status",
        ),
    )
