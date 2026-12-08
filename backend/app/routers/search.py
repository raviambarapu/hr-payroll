
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, cast, String

from app.database import get_db
from app.auth import get_current_user

from app.models.employee import Employee
from app.models.department import Department
from app.models.attendance import Attendance
from app.models.leave import LeaveRequest, LeaveType
from app.models.payroll import Payroll
from app.models.payslip import Payslip


router = APIRouter(
    prefix="/search",
    tags=["Global Search"]
)


# --------------------------------------------------
# GLOBAL SEARCH
# --------------------------------------------------

@router.get("/global")
def global_search(
    q: str = Query(
        ...,
        min_length=2,
        max_length=100,
        description="Enter employee, department, attendance, leave, payroll or payslip details"
    ),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    """
    Search across the complete PayFlow HR & Payroll application.

    Search modules:
    1. Employees
    2. Departments
    3. Attendance
    4. Leave Requests
    5. Leave Types
    6. Payroll
    7. Payslips
    """

    # Validate search input
    query = q.strip()

    if len(query) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter at least 2 characters to search."
        )

    pattern = f"%{query}%"

    results = []

    # --------------------------------------------------
    # 1. EMPLOYEE SEARCH
    # --------------------------------------------------

    employees = (
        db.query(Employee)
        .outerjoin(
            Department,
            Employee.department_id == Department.id
        )
        .filter(
            or_(
                Employee.employee_code.ilike(pattern),
                Employee.first_name.ilike(pattern),
                Employee.last_name.ilike(pattern),
                Employee.email.ilike(pattern),
                Employee.phone.ilike(pattern),
                Employee.designation.ilike(pattern),
                Employee.employment_status.ilike(pattern),
                cast(Employee.id, String).ilike(pattern),
                Department.department_name.ilike(pattern)
            )
        )
        .order_by(Employee.id.desc())
        .limit(10)
        .all()
    )

    for employee in employees:

        results.append({
            "id": employee.id,
            "title": (
                f"{employee.first_name} "
                f"{employee.last_name}"
            ),
            "subtitle": (
                f"{employee.employee_code} | "
                f"{employee.email} | "
                f"{employee.phone or 'No phone'}"
            ),
            "type": "Employee",
            "path": "/employees"
        })

    # --------------------------------------------------
    # 2. DEPARTMENT SEARCH
    # --------------------------------------------------

    departments = (
        db.query(Department)
        .filter(
            or_(
                Department.department_name.ilike(pattern),
                Department.description.ilike(pattern),
                cast(Department.id, String).ilike(pattern)
            )
        )
        .order_by(Department.id.desc())
        .limit(10)
        .all()
    )

    for department in departments:

        results.append({
            "id": department.id,
            "title": department.department_name,
            "subtitle": (
                department.description or "Department"
            ),
            "type": "Department",
            "path": "/departments"
        })

    # --------------------------------------------------
    # 3. ATTENDANCE SEARCH
    # --------------------------------------------------

    attendance_records = (
        db.query(Attendance, Employee)
        .join(
            Employee,
            Attendance.employee_id == Employee.id
        )
        .filter(
            or_(
                Employee.employee_code.ilike(pattern),
                Employee.first_name.ilike(pattern),
                Employee.last_name.ilike(pattern),
                Employee.email.ilike(pattern),
                Attendance.status.ilike(pattern),
                Attendance.remarks.ilike(pattern),
                cast(Attendance.id, String).ilike(pattern),
                cast(
                    Attendance.attendance_date,
                    String
                ).ilike(pattern)
            )
        )
        .order_by(Attendance.id.desc())
        .limit(10)
        .all()
    )

    for attendance, employee in attendance_records:

        results.append({
            "id": attendance.id,
            "title": (
                f"{employee.first_name} "
                f"{employee.last_name}"
            ),
            "subtitle": (
                f"{attendance.attendance_date} | "
                f"{attendance.status}"
            ),
            "type": "Attendance",
            "path": "/attendance"
        })

    # --------------------------------------------------
    # 4. LEAVE REQUEST SEARCH
    # --------------------------------------------------

    leave_records = (
        db.query(
            LeaveRequest,
            Employee,
            LeaveType
        )
        .join(
            Employee,
            LeaveRequest.employee_id == Employee.id
        )
        .join(
            LeaveType,
            LeaveRequest.leave_type_id == LeaveType.id
        )
        .filter(
            or_(
                Employee.employee_code.ilike(pattern),
                Employee.first_name.ilike(pattern),
                Employee.last_name.ilike(pattern),
                Employee.email.ilike(pattern),
                LeaveType.leave_name.ilike(pattern),
                LeaveRequest.status.ilike(pattern),
                LeaveRequest.reason.ilike(pattern),
                cast(LeaveRequest.id, String).ilike(pattern),
                cast(
                    LeaveRequest.start_date,
                    String
                ).ilike(pattern),
                cast(
                    LeaveRequest.end_date,
                    String
                ).ilike(pattern)
            )
        )
        .order_by(LeaveRequest.id.desc())
        .limit(10)
        .all()
    )

    for leave, employee, leave_type in leave_records:

        results.append({
            "id": leave.id,
            "title": (
                f"{employee.first_name} "
                f"{employee.last_name}"
            ),
            "subtitle": (
                f"{leave_type.leave_name} | "
                f"{leave.status} | "
                f"{leave.start_date}"
            ),
            "type": "Leave",
            "path": "/leaves"
        })

    # --------------------------------------------------
    # 5. LEAVE TYPE SEARCH
    # --------------------------------------------------

    leave_types = (
        db.query(LeaveType)
        .filter(
            or_(
                LeaveType.leave_name.ilike(pattern),
                cast(LeaveType.id, String).ilike(pattern)
            )
        )
        .order_by(LeaveType.id.desc())
        .limit(5)
        .all()
    )

    for leave_type in leave_types:

        results.append({
            "id": leave_type.id,
            "title": leave_type.leave_name,
            "subtitle": (
                f"Annual limit: "
                f"{leave_type.annual_limit}"
            ),
            "type": "Leave Type",
            "path": "/leaves"
        })

    # --------------------------------------------------
    # 6. PAYROLL SEARCH
    # --------------------------------------------------

    payroll_records = (
        db.query(Payroll, Employee)
        .join(
            Employee,
            Payroll.employee_id == Employee.id
        )
        .filter(
            or_(
                Employee.employee_code.ilike(pattern),
                Employee.first_name.ilike(pattern),
                Employee.last_name.ilike(pattern),
                Employee.email.ilike(pattern),
                Payroll.status.ilike(pattern),
                cast(Payroll.id, String).ilike(pattern),
                cast(Payroll.month, String).ilike(pattern),
                cast(Payroll.year, String).ilike(pattern)
            )
        )
        .order_by(Payroll.id.desc())
        .limit(10)
        .all()
    )

    for payroll, employee in payroll_records:

        results.append({
            "id": payroll.id,
            "title": (
                f"{employee.first_name} "
                f"{employee.last_name}"
            ),
            "subtitle": (
                f"Payroll "
                f"{payroll.month}/{payroll.year} | "
                f"{payroll.status}"
            ),
            "type": "Payroll",
            "path": "/payroll"
        })

    # --------------------------------------------------
    # 7. PAYSLIP SEARCH
    # --------------------------------------------------

    payslip_records = (
        db.query(
            Payslip,
            Payroll,
            Employee
        )
        .join(
            Payroll,
            Payslip.payroll_id == Payroll.id
        )
        .join(
            Employee,
            Payroll.employee_id == Employee.id
        )
        .filter(
            or_(
                Employee.employee_code.ilike(pattern),
                Employee.first_name.ilike(pattern),
                Employee.last_name.ilike(pattern),
                Employee.email.ilike(pattern),
                cast(Payslip.id, String).ilike(pattern),
                cast(
                    Payslip.payroll_id,
                    String
                ).ilike(pattern),
                cast(
                    Payslip.generated_date,
                    String
                ).ilike(pattern)
            )
        )
        .order_by(Payslip.id.desc())
        .limit(10)
        .all()
    )

    for payslip, payroll, employee in payslip_records:

        results.append({
            "id": payslip.id,
            "title": (
                f"{employee.first_name} "
                f"{employee.last_name}"
            ),
            "subtitle": (
                f"Payslip ID: {payslip.id} | "
                f"Generated: {payslip.generated_date}"
            ),
            "type": "Payslip",
            "path": "/payslips"
        })

    # --------------------------------------------------
    # FINAL RESPONSE
    # --------------------------------------------------

    return {
        "success": True,
        "query": query,
        "total": len(results),
        "results": results
    }
