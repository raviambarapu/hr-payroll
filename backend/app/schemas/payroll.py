
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PayrollCreate(BaseModel):
    employee_id: int = Field(gt=0)
    month: int = Field(ge=1, le=12)
    year: int = Field(ge=2000, le=2100)

    gross_salary: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    total_deductions: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    status: Literal["Draft", "Processed", "Paid"] = "Draft"

    @model_validator(mode="after")
    def validate_deductions(self):
        if self.total_deductions > self.gross_salary:
            raise ValueError("Deductions cannot exceed gross salary")
        return self


class PayrollUpdate(BaseModel):
    gross_salary: Decimal | None = Field(
        default=None, gt=0, max_digits=12, decimal_places=2
    )
    total_deductions: Decimal | None = Field(
        default=None, ge=0, max_digits=12, decimal_places=2
    )
    status: Literal["Draft", "Processed", "Paid"] | None = None


class PayrollRead(BaseModel):
    id: int
    employee_id: int
    month: int
    year: int
    gross_salary: Decimal
    total_deductions: Decimal
    net_salary: Decimal
    status: str

    model_config = ConfigDict(from_attributes=True)
