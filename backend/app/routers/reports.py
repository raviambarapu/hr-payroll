
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.payroll import Payroll
from app.models.employee import Employee

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/payroll")
def payroll_report(db: Session = Depends(get_db)):

    records = (
        db.query(Payroll, Employee)
        .join(Employee, Payroll.employee_id == Employee.id)
        .order_by(Payroll.year.desc(), Payroll.month.desc())
        .all()
    )

    items = []

    for payroll, employee in records:
        items.append({
            "payroll_id": payroll.id,
            "employee_id": employee.id,
            "employee_code": employee.employee_code,
            "employee_name": (
                f"{employee.first_name} {employee.last_name}"
            ),
            "month": payroll.month,
            "year": payroll.year,
            "gross_salary": float(payroll.gross_salary),
            "total_deductions": float(payroll.total_deductions),
            "net_salary": float(payroll.net_salary),
            "status": payroll.status
        })

    return {
        "total_records": len(items),
        "total_gross_salary": sum(
            item["gross_salary"] for item in items
        ),
        "total_deductions": sum(
            item["total_deductions"] for item in items
        ),
        "total_net_salary": sum(
            item["net_salary"] for item in items
        ),
        "items": items
    }

