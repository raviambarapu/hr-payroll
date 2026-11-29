
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.company_setting import CompanySettings

router = APIRouter(prefix="/settings", tags=["Settings"])


class SettingsUpdate(BaseModel):
    company_name: str = Field(min_length=1, max_length=150)
    company_email: str = Field(default="", max_length=150)
    phone: str = Field(default="", max_length=20)
    address: str = Field(default="", max_length=300)
    website: str = Field(default="", max_length=150)
    country: str = Field(default="India", max_length=80)
    currency: str = Field(default="INR", max_length=10)
    currency_symbol: str = Field(default="₹", max_length=5)
    payroll_day: int = Field(default=1, ge=1, le=28)
    payment_method: str = Field(default="Bank Transfer", max_length=50)
    financial_year: str = Field(default="April-March", max_length=20)


def settings_to_dict(record):
    return {
        "id": record.id,
        "company_name": record.company_name,
        "company_email": record.company_email,
        "phone": record.phone,
        "address": record.address,
        "website": record.website,
        "country": record.country,
        "currency": record.currency,
        "currency_symbol": record.currency_symbol,
        "payroll_day": record.payroll_day,
        "payment_method": record.payment_method,
        "financial_year": record.financial_year
    }


def get_or_create_settings(db: Session):
    record = db.query(CompanySettings).first()

    if record is None:
        record = CompanySettings()
        db.add(record)
        db.commit()
        db.refresh(record)

    return record


@router.get("")
def get_settings(db: Session = Depends(get_db)):
    try:
        record = get_or_create_settings(db)
        return settings_to_dict(record)

    except SQLAlchemyError as e:
        db.rollback()
        print("SETTINGS DATABASE ERROR:", repr(e))
        raise HTTPException(
            status_code=500,
            detail="Unable to load company settings."
        )


@router.put("")
def update_settings(
    payload: SettingsUpdate,
    db: Session = Depends(get_db)
):
    try:
        record = get_or_create_settings(db)

        settings_data = payload.model_dump()

        for field, value in settings_data.items():
            setattr(record, field, value)

        db.commit()
        db.refresh(record)

        return {
            "message": "Company settings saved successfully.",
            "settings": settings_to_dict(record)
        }

    except SQLAlchemyError as e:
        db.rollback()
        print("SETTINGS DATABASE ERROR:", repr(e))
        raise HTTPException(
            status_code=500,
            detail="Unable to save company settings."
        )
