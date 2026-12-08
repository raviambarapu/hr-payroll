
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db

from app.models.employee import Employee
from app.models.department import Department
from app.models.attendance import Attendance
from app.models.leave import LeaveRequest
from app.models.payroll import Payroll


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


# ==========================================
# DASHBOARD SUMMARY
# ==========================================

@router.get("/summary")
def dashboard_summary(
    db: Session = Depends(get_db)
):
    """
    Returns overall HR and payroll dashboard statistics.
    """

    today = date.today()

    current_month = today.month
    current_year = today.year

    # --------------------------------------
    # 1. EMPLOYEE STATISTICS
    # --------------------------------------

    total_employees = (
        db.query(func.count(Employee.id))
        .scalar() or 0
    )

    active_employees = (
        db.query(func.count(Employee.id))
        .filter(Employee.employment_status == "Active")
        .scalar() or 0
    )

    inactive_employees = (
        db.query(func.count(Employee.id))
        .filter(Employee.employment_status != "Active")
        .scalar() or 0
    )

    # --------------------------------------
    # 2. DEPARTMENT STATISTICS
    # --------------------------------------

    total_departments = (
        db.query(func.count(Department.id))
        .scalar() or 0
    )

    # --------------------------------------
    # 3. ATTENDANCE STATISTICS
    # --------------------------------------

    present_today = (
        db.query(func.count(Attendance.id))
        .filter(
            Attendance.attendance_date == today,
            Attendance.status == "Present"
        )
        .scalar() or 0
    )

    absent_today = (
        db.query(func.count(Attendance.id))
        .filter(
            Attendance.attendance_date == today,
            Attendance.status == "Absent"
        )
        .scalar() or 0
    )

    late_today = (
        db.query(func.count(Attendance.id))
        .filter(
            Attendance.attendance_date == today,
            Attendance.status == "Late"
        )
        .scalar() or 0
    )

    # --------------------------------------
    # 4. LEAVE STATISTICS
    # --------------------------------------

    pending_leaves = (
        db.query(func.count(LeaveRequest.id))
        .filter(LeaveRequest.status == "Pending")
        .scalar() or 0
    )

    approved_leaves = (
        db.query(func.count(LeaveRequest.id))
        .filter(LeaveRequest.status == "Approved")
        .scalar() or 0
    )

    rejected_leaves = (
        db.query(func.count(LeaveRequest.id))
        .filter(LeaveRequest.status == "Rejected")
        .scalar() or 0
    )

    # --------------------------------------
    # 5. PAYROLL STATISTICS
    # --------------------------------------

    payroll_records = (
        db.query(Payroll)
        .filter(
            Payroll.month == current_month,
            Payroll.year == current_year
        )
        .all()
    )

    monthly_gross_salary = sum(
        float(record.gross_salary or 0)
        for record in payroll_records
    )

    monthly_deductions = sum(
        float(record.total_deductions or 0)
        for record in payroll_records
    )

    monthly_net_salary = sum(
        float(record.net_salary or 0)
        for record in payroll_records
    )

    payroll_processed = sum(
        1 for record in payroll_records
        if record.status == "Processed"
    )

    payroll_paid = sum(
        1 for record in payroll_records
        if record.status == "Paid"
    )

    payroll_draft = sum(
        1 for record in payroll_records
        if record.status == "Draft"
    )

    # --------------------------------------
    # 6. RECENT EMPLOYEES
    # --------------------------------------

    recent_employees = (
        db.query(Employee)
        .order_by(Employee.id.desc())
        .limit(5)
        .all()
    )

    recent_employee_list = []

    for employee in recent_employees:
        recent_employee_list.append({
            "id": employee.id,
            "employee_code": employee.employee_code,
            "name": (
                f"{employee.first_name} "
                f"{employee.last_name}"
            ),
            "email": employee.email,
            "designation": employee.designation,
            "status": employee.employment_status
        })

    # --------------------------------------
    # 7. RECENT LEAVE REQUESTS
    # --------------------------------------

    recent_leave_records = (
        db.query(LeaveRequest, Employee)
        .join(
            Employee,
            LeaveRequest.employee_id == Employee.id
        )
        .order_by(LeaveRequest.id.desc())
        .limit(5)
        .all()
    )

    recent_leaves = []

    for leave, employee in recent_leave_records:
        recent_leaves.append({
            "id": leave.id,
            "employee_id": employee.id,
            "employee_name": (
                f"{employee.first_name} "
                f"{employee.last_name}"
            ),
            "start_date": str(leave.start_date),
            "end_date": str(leave.end_date),
            "status": leave.status
        })

    # --------------------------------------
    # FINAL DASHBOARD RESPONSE
    # --------------------------------------

    return {
        "success": True,

        "date": str(today),

        "employees": {
            "total": total_employees,
            "active": active_employees,
            "inactive": inactive_employees
        },

        "departments": {
            "total": total_departments
        },

        "attendance": {
            "present_today": present_today,
            "absent_today": absent_today,
            "late_today": late_today
        },

        "leaves": {
            "pending": pending_leaves,
            "approved": approved_leaves,
            "rejected": rejected_leaves
        },

        "payroll": {
            "month": current_month,
            "year": current_year,
            "total_records": len(payroll_records),
            "gross_salary": round(monthly_gross_salary, 2),
            "total_deductions": round(monthly_deductions, 2),
            "net_salary": round(monthly_net_salary, 2),
            "processed": payroll_processed,
            "paid": payroll_paid,
            "draft": payroll_draft
        },

        "recent_employees": recent_employee_list,

        "recent_leaves": recent_leaves
    }


# ==========================================
# EMPLOYEE SUMMARY
# ==========================================

@router.get("/employees")
def employee_dashboard_summary(
    db: Session = Depends(get_db)
):
    """
    Returns employee statistics grouped by employment status.
    """

    records = (
        db.query(
            Employee.employment_status,
            func.count(Employee.id)
        )
        .group_by(Employee.employment_status)
        .all()
    )

    return {
        "success": True,
        "total": sum(count for _, count in records),
        "data": [
            {
                "status": status,
                "count": count
            }
            for status, count in records
        ]
    }


# ==========================================
# DEPARTMENT SUMMARY
# ==========================================

@router.get("/departments")
def department_dashboard_summary(
    db: Session = Depends(get_db)
):
    """
    Returns employee counts grouped by department.
    """

    records = (
        db.query(
            Department.id,
            Department.department_name,
            func.count(Employee.id).label("employee_count")
        )
        .outerjoin(
            Employee,
            Employee.department_id == Department.id
        )
        .group_by(
            Department.id,
            Department.department_name
        )
        .order_by(Department.department_name)
        .all()
    )

    return {
        "success": True,
        "data": [
            {
                "department_id": record.id,
                "department_name": record.department_name,
                "employee_count": record.employee_count
            }
            for record in records
        ]
    }


# ==========================================
# ATTENDANCE SUMMARY
# ==========================================

@router.get("/attendance")
def attendance_dashboard_summary(
    db: Session = Depends(get_db)
):
    """
    Returns today's attendance grouped by status.
    """

    today = date.today()

    records = (
        db.query(
            Attendance.status,
            func.count(Attendance.id)
        )
        .filter(
            Attendance.attendance_date == today
        )
        .group_by(Attendance.status)
        .all()
    )

    return {
        "success": True,
        "date": str(today),
        "data": [
            {
                "status": status,
                "count": count
            }
            for status, count in records
        ]
    }


# ==========================================
# LEAVE SUMMARY
# ==========================================

@router.get("/leaves")
def leave_dashboard_summary(
    db: Session = Depends(get_db)
):
    """
    Returns leave requests grouped by status.
    """

    records = (
        db.query(
            LeaveRequest.status,
            func.count(LeaveRequest.id)
        )
        .group_by(LeaveRequest.status)
        .all()
    )

    return {
        "success": True,
        "total": sum(count for _, count in records),
        "data": [
            {
                "status": status,
                "count": count
            }
            for status, count in records
        ]
    }


# ==========================================
# PAYROLL SUMMARY
# ==========================================

@router.get("/payroll")
def payroll_dashboard_summary(
    db: Session = Depends(get_db),
    month: int | None = None,
    year: int | None = None
):
    """
    Returns payroll statistics for a selected month and year.
    Defaults to the current month and year.
    """

    today = date.today()

    selected_month = month or today.month
    selected_year = year or today.year

    if not 1 <= selected_month <= 12:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=400,
            detail="Month must be between 1 and 12."
        )

    if selected_year < 2000 or selected_year > 2100:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=400,
            detail="Please provide a valid year."
        )

    records = (
        db.query(Payroll)
        .filter(
            Payroll.month == selected_month,
            Payroll.year == selected_year
        )
        .all()
    )

    return {
        "success": True,
        "month": selected_month,
        "year": selected_year,
        "total_records": len(records),
        "gross_salary": round(
            sum(float(record.gross_salary or 0) for record in records),
            2
        ),
        "total_deductions": round(
            sum(float(record.total_deductions or 0) for record in records),
            2
        ),
        "net_salary": round(
            sum(float(record.net_salary or 0) for record in records),
            2
        ),
        "status_counts": {
            "draft": sum(1 for record in records if record.status == "Draft"),
            "processed": sum(1 for record in records if record.status == "Processed"),
            "paid": sum(1 for record in records if record.status == "Paid")
        }
    }
