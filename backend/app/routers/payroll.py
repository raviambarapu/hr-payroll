
from datetime import date
from calendar import monthrange

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database import get_db
from app.models.payroll import Payroll
from app.models.salary import SalaryStructure
from app.models.employee import Employee

router = APIRouter(prefix="/payroll", tags=["Payroll"])


class PayrollRunRequest(BaseModel):
    month: int = Field(ge=1, le=12)
    year: int = Field(ge=2000, le=2100)


def payroll_response(record, employee):
    return {
        "id": record.id,
        "employee_id": record.employee_id,
        "employee_name": (
            f"{employee.first_name} {employee.last_name}"
        ),
        "month": record.month,
        "year": record.year,
        "gross_salary": float(record.gross_salary),
        "total_deductions": float(record.total_deductions),
        "net_salary": float(record.net_salary),
        "status": record.status
    }


@router.get("")
def list_payroll(db: Session = Depends(get_db)):
    records = (
        db.query(Payroll, Employee)
        .join(Employee, Payroll.employee_id == Employee.id)
        .order_by(Payroll.year.desc(), Payroll.month.desc())
        .all()
    )

    return {
        "items": [
            payroll_response(record, employee)
            for record, employee in records
        ]
    }


@router.post("/run")
def run_payroll(
    payload: PayrollRunRequest,
    db: Session = Depends(get_db)
):
    try:
        last_day = monthrange(payload.year, payload.month)[1]
        period_end = date(
            payload.year, payload.month, last_day
        )

        employees = db.query(Employee).all()

        if not employees:
            raise HTTPException(
                status_code=404,
                detail="No employees found."
            )

        created_records = []
        skipped_employees = []

        for employee in employees:

            # Prevent duplicate payroll for this month
            existing = db.query(Payroll).filter(
                Payroll.employee_id == employee.id,
                Payroll.month == payload.month,
                Payroll.year == payload.year
            ).first()

            if existing:
                skipped_employees.append(employee.id)
                continue

            # Find the latest salary structure effective
            # on or before the selected payroll month end.
            salary = (
                db.query(SalaryStructure)
                .filter(
                    SalaryStructure.employee_id == employee.id,
                    SalaryStructure.effective_from <= period_end
                )
                .order_by(
                    SalaryStructure.effective_from.desc(),
                    SalaryStructure.id.desc()
                )
                .first()
            )

            if not salary:
                skipped_employees.append(employee.id)
                continue

            basic = float(salary.basic_salary or 0)
            hra = float(salary.hra or 0)
            allowances = float(salary.other_allowances or 0)

            gross_salary = basic + hra + allowances

            # Current SalaryStructure model has no
            # deduction fields, so deductions are zero.
            total_deductions = 0.0
            net_salary = gross_salary - total_deductions

            record = Payroll(
                employee_id=employee.id,
                month=payload.month,
                year=payload.year,
                gross_salary=gross_salary,
                total_deductions=total_deductions,
                net_salary=net_salary,
                status="Processed"
            )

            db.add(record)
            created_records.append(employee.id)

        db.commit()

        return {
            "message": "Payroll processing completed.",
            "month": payload.month,
            "year": payload.year,
            "created_count": len(created_records),
            "skipped_count": len(skipped_employees),
            "created_employee_ids": created_records,
            "skipped_employee_ids": skipped_employees
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Duplicate payroll record or database constraint error."
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while processing payroll."
        )


@router.get("/{payroll_id}")
def get_payroll(
    payroll_id: int,
    db: Session = Depends(get_db)
):
    result = (
        db.query(Payroll, Employee)
        .join(Employee, Payroll.employee_id == Employee.id)
        .filter(Payroll.id == payroll_id)
        .first()
    )

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Payroll record not found."
        )

    record, employee = result
    return payroll_response(record, employee)
