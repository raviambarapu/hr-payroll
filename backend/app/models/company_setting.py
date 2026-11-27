from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

class CompanySetting(Base):
    __tablename__ = "company_settings"
    id: Mapped[int] = mapped_column(primary_key=True)
    company_name: Mapped[str] = mapped_column(String(150), default="PayFlow Company")
    address: Mapped[str | None] = mapped_column(String(500))
    currency: Mapped[str] = mapped_column(String(10), default="INR")
