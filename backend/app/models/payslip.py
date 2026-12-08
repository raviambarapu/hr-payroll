
from datetime import date

from sqlalchemy import Date, String, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Payslip(Base):
    __tablename__ = "payslips"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    payroll_id: Mapped[int] = mapped_column(
        ForeignKey("payroll.id"),
        unique=True,
        nullable=False,
        index=True
    )

    pdf_path: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )

    generated_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True
    )

    payroll = relationship("Payroll")
