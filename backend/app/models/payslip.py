from datetime import date
from sqlalchemy import Date, String, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

class Payslip(Base):
    __tablename__ = "payslips"
    id: Mapped[int] = mapped_column(primary_key=True)
    payroll_id: Mapped[int] = mapped_column(ForeignKey("payroll.id"), unique=True, nullable=False)
    pdf_path: Mapped[str | None] = mapped_column(String(500))
    generated_date: Mapped[date | None] = mapped_column(Date)
