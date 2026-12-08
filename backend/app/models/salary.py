
from datetime import date

from sqlalchemy import Date, Numeric, ForeignKey, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SalaryStructure(Base):
    __tablename__ = "salary_structures"

    __table_args__ = (
        CheckConstraint(
            "basic_salary >= 0",
            name="check_basic_salary_positive"
        ),
        CheckConstraint(
            "hra >= 0",
            name="check_hra_positive"
        ),
        CheckConstraint(
            "other_allowances >= 0",
            name="check_allowances_positive"
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    employee_id: Mapped[int] = mapped_column(
        ForeignKey("employees.id"),
        nullable=False,
        index=True
    )

    basic_salary: Mapped[float] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    hra: Mapped[float] = mapped_column(
        Numeric(12, 2),
        default=0,
        nullable=False
    )

    other_allowances: Mapped[float] = mapped_column(
        Numeric(12, 2),
        default=0,
        nullable=False
    )

    effective_from: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )
