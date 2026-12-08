
from sqlalchemy import String, Integer, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class CompanySettings(Base):
    __tablename__ = "company_settings"

    __table_args__ = (
        CheckConstraint(
            "payroll_day >= 1 AND payroll_day <= 28",
            name="check_payroll_day"
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    company_name: Mapped[str] = mapped_column(
        String(150),
        default="PayFlow Company",
        nullable=False
    )

    company_email: Mapped[str] = mapped_column(
        String(150),
        default="",
        nullable=False
    )

    phone: Mapped[str] = mapped_column(
        String(20),
        default="",
        nullable=False
    )

    address: Mapped[str] = mapped_column(
        String(300),
        default="",
        nullable=False
    )

    website: Mapped[str] = mapped_column(
        String(150),
        default="",
        nullable=False
    )

    country: Mapped[str] = mapped_column(
        String(80),
        default="India",
        nullable=False
    )

    currency: Mapped[str] = mapped_column(
        String(10),
        default="INR",
        nullable=False
    )

    currency_symbol: Mapped[str] = mapped_column(
        String(5),
        default="₹",
        nullable=False
    )

    payroll_day: Mapped[int] = mapped_column(
        Integer,
        default=1,
        nullable=False
    )

    payment_method: Mapped[str] = mapped_column(
        String(50),
        default="Bank Transfer",
        nullable=False
    )

    financial_year: Mapped[str] = mapped_column(
        String(20),
        default="April-March",
        nullable=False
    )
