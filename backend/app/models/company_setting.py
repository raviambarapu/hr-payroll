
from sqlalchemy import String, Integer
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class CompanySettings(Base):
    __tablename__ = "company_settings"

    id: Mapped[int] = mapped_column(primary_key=True)
    company_name: Mapped[str] = mapped_column(
        String(150), default="PayFlow Company"
    )
    company_email: Mapped[str] = mapped_column(String(150), default="")
    phone: Mapped[str] = mapped_column(String(20), default="")
    address: Mapped[str] = mapped_column(String(300), default="")
    website: Mapped[str] = mapped_column(String(150), default="")
    country: Mapped[str] = mapped_column(String(80), default="India")
    currency: Mapped[str] = mapped_column(String(10), default="INR")
    currency_symbol: Mapped[str] = mapped_column(String(5), default="₹")
    payroll_day: Mapped[int] = mapped_column(Integer, default=1)
    payment_method: Mapped[str] = mapped_column(
        String(50), default="Bank Transfer"
    )
    financial_year: Mapped[str] = mapped_column(
        String(20), default="April-March"
    )
