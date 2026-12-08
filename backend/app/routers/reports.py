
from decimal import Decimal, ROUND_HALF_UP
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.payroll import Payroll
from app.models.employee import Employee


router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)


# =========================================
# MONEY FORMAT
# =========================================

def money(value):
    return Decimal(str(value or 0)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


# =========================================
# PAYROLL REPORT
# =========================================

@router.get("/payroll")
def payroll_report(
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000, le=2100),
    employee_id: int | None = Query(default=None, gt=0),
    status: Literal["Draft", "Processed", "Paid"] | None = None,
    db: Session = Depends(get_db)
):

    try:
        query = (
            db.query(Payroll, Employee)
            .join(
                Employee,
                Payroll.employee_id == Employee.id
            )
        )

        # Filter by month
        if month is not None:
            query = query.filter(
                Payroll.month == month
            )

        # Filter by year
        if year is not None:
            query = query.filter(
                Payroll.year == year
            )

        # Filter by employee
        if employee_id is not None:
            query = query.filter(
                Payroll.employee_id == employee_id
            )

        # Filter by payroll status
        if status is not None:
            query = query.filter(
                Payroll.status == status
            )

        records = (
            query
            .order_by(
                Payroll.year.desc(),
                Payroll.month.desc(),
                Payroll.id.desc()
            )
            .all()
        )

        items = []

        total_gross_salary = Decimal("0.00")
        total_deductions = Decimal("0.00")
        total_net_salary = Decimal("0.00")

        for payroll, employee in records:

            gross = money(payroll.gross_salary)
            deductions = money(payroll.total_deductions)
            net = money(payroll.net_salary)

            total_gross_salary += gross
            total_deductions += deductions
            total_net_salary += net

            items.append({
                "payroll_id": payroll.id,
                "employee_id": employee.id,
                "employee_code": employee.employee_code,

                "employee_name": (
                    f"{employee.first_name} "
                    f"{employee.last_name}"
                ),

                "month": payroll.month,
                "year": payroll.year,

                "gross_salary": float(gross),
                "total_deductions": float(deductions),
                "net_salary": float(net),

                "status": payroll.status
            })

        return {
            "total_records": len(items),

            "filters": {
                "month": month,
                "year": year,
                "employee_id": employee_id,
                "status": status
            },

            "total_gross_salary": float(
                total_gross_salary
            ),

            "total_deductions": float(
                total_deductions
            ),

            "total_net_salary": float(
                total_net_salary
            ),

            "items": items
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Database error while generating payroll report."
        )


# =========================================
# PAYROLL SUMMARY
# =========================================

@router.get("/payroll/summary")
def payroll_summary(
    month: int = Query(ge=1, le=12),
    year: int = Query(ge=2000, le=2100),
    db: Session = Depends(get_db)
):

    try:
        records = (
            db.query(Payroll)
            .filter(
                Payroll.month == month,
                Payroll.year == year
            )
            .all()
        )

        total_gross = Decimal("0.00")
        total_deductions = Decimal("0.00")
        total_net = Decimal("0.00")

        status_counts = {
            "Draft": 0,
            "Processed": 0,
            "Paid": 0
        }

        for record in records:

            total_gross += money(record.gross_salary)
            total_deductions += money(
                record.total_deductions
            )
            total_net += money(record.net_salary)

            if record.status in status_counts:
                status_counts[record.status] += 1

        return {
            "month": month,
            "year": year,
            "total_employees": len(records),

            "total_gross_salary": float(total_gross),
            "total_deductions": float(total_deductions),
            "total_net_salary": float(total_net),

            "draft_count": status_counts["Draft"],
            "processed_count": status_counts["Processed"],
            "paid_count": status_counts["Paid"]
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Database error while generating payroll summary."
        )
