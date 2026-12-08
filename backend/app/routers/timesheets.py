
from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.auth import get_current_user

from app.models.employee import Employee
from app.models.timesheet import Timesheet

from app.schemas.timesheet import (
    TimesheetCreate,
    TimesheetUpdate,
    TimesheetRead,
    TimesheetApproval,
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/timesheets",
    tags=["Timesheet Management"],
)


# ==========================================
# CONSTANTS
# ==========================================

VALID_STATUSES = {
    "Pending",
    "Submitted",
    "Approved",
    "Rejected",
}


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def calculate_working_hours(
    check_in: time,
    check_out: time,
    break_minutes: int,
) -> float:

    start_minutes = check_in.hour * 60 + check_in.minute
    end_minutes = check_out.hour * 60 + check_out.minute

    # Support overnight shifts
    if end_minutes < start_minutes:
        end_minutes += 24 * 60

    total_minutes = end_minutes - start_minutes - break_minutes

    if total_minutes <= 0:
        raise HTTPException(
            status_code=422,
            detail="Working hours must be greater than zero.",
        )

    return round(total_minutes / 60, 2)


def get_break_minutes(break_hours: float) -> int:
    minutes = round(break_hours * 60)

    if minutes < 0 or minutes > 1440:
        raise HTTPException(
            status_code=422,
            detail="Break hours must be between 0 and 24.",
        )

    return minutes


def serialize_timesheet(timesheet: Timesheet):
    return {
        "id": timesheet.id,
        "employeeId": timesheet.employee_id,
        "workDate": timesheet.work_date,
        "checkIn": timesheet.check_in,
        "checkOut": timesheet.check_out,
        "breakMinutes": timesheet.break_minutes,
        "breakHours": round(timesheet.break_minutes / 60, 2),
        "workingHours": timesheet.working_hours,
        "status": timesheet.status,
        "notes": timesheet.notes,
        "submittedAt": timesheet.submitted_at,
        "approvedAt": timesheet.approved_at,
        "approvedBy": timesheet.approved_by,
    }


def save_changes(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A timesheet already exists for this employee and date.",
        )
    except Exception:
        db.rollback()
        raise


def get_timesheet_or_404(
    db: Session,
    timesheet_id: int,
):
    timesheet = (
        db.query(Timesheet)
        .filter(Timesheet.id == timesheet_id)
        .first()
    )

    if not timesheet:
        raise HTTPException(
            status_code=404,
            detail="Timesheet not found.",
        )

    return timesheet


# ==========================================
# DASHBOARD SUMMARY
# ==========================================

@router.get("/summary")
def get_timesheet_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    total_employees = (
        db.query(func.count(Employee.id))
        .filter(func.lower(Employee.employment_status) == "active")
        .scalar()
        or 0
    )

    total_working_hours = (
        db.query(func.sum(Timesheet.working_hours))
        .scalar()
        or 0
    )

    pending_approvals = (
        db.query(func.count(Timesheet.id))
        .filter(Timesheet.status == "Pending")
        .scalar()
        or 0
    )

    approved_timesheets = (
        db.query(func.count(Timesheet.id))
        .filter(Timesheet.status == "Approved")
        .scalar()
        or 0
    )

    return {
        "totalEmployees": total_employees,
        "totalWorkingHours": round(float(total_working_hours), 2),
        "pendingApprovals": pending_approvals,
        "approvedTimesheets": approved_timesheets,
    }


# ==========================================
# GET ALL TIMESHEETS
# ==========================================

@router.get("/")
def get_timesheets(
    employee_id: int | None = Query(default=None, gt=0),
    department_id: int | None = Query(default=None, gt=0),
    status: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = Query(default=None, max_length=150),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = db.query(Timesheet).join(
        Employee,
        Timesheet.employee_id == Employee.id,
    )

    if employee_id is not None:
        query = query.filter(
            Timesheet.employee_id == employee_id
        )

    if department_id is not None:
        query = query.filter(
            Employee.department_id == department_id
        )

    if status:
        query = query.filter(
            func.lower(Timesheet.status) == status.lower()
        )

    if start_date:
        query = query.filter(
            Timesheet.work_date >= start_date
        )

    if end_date:
        query = query.filter(
            Timesheet.work_date <= end_date
        )

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=422,
            detail="Start date cannot be later than end date.",
        )

    if search:
        search_value = f"%{search.strip()}%"

        query = query.filter(
            Employee.employee_code.ilike(search_value)
            | Employee.first_name.ilike(search_value)
            | Employee.last_name.ilike(search_value)
        )

    timesheets = (
        query.order_by(
            Timesheet.work_date.desc(),
            Timesheet.id.desc(),
        )
        .all()
    )

    return [
        serialize_timesheet(item)
        for item in timesheets
    ]


# ==========================================
# CREATE TIMESHEET
# ==========================================

@router.post("/", status_code=201)
def create_timesheet(
    timesheet_data: TimesheetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = (
        db.query(Employee)
        .filter(Employee.id == timesheet_data.employee_id)
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found.",
        )

    if employee.employment_status != "Active":
        raise HTTPException(
            status_code=400,
            detail="Timesheets can only be created for active employees.",
        )

    break_minutes = get_break_minutes(
        timesheet_data.break_hours
    )

    working_hours = calculate_working_hours(
        timesheet_data.check_in,
        timesheet_data.check_out,
        break_minutes,
    )

    timesheet = Timesheet(
        employee_id=timesheet_data.employee_id,
        work_date=timesheet_data.work_date,
        check_in=timesheet_data.check_in,
        check_out=timesheet_data.check_out,
        break_minutes=break_minutes,
        working_hours=working_hours,
        status=timesheet_data.status,
        notes=timesheet_data.notes,
    )

    db.add(timesheet)
    save_changes(db)
    db.refresh(timesheet)

    return serialize_timesheet(timesheet)


# ==========================================
# GET SINGLE TIMESHEET
# ==========================================

@router.get("/{timesheet_id}")
def get_timesheet(
    timesheet_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    timesheet = get_timesheet_or_404(
        db,
        timesheet_id,
    )

    return serialize_timesheet(timesheet)


# ==========================================
# UPDATE TIMESHEET
# ==========================================

@router.put("/{timesheet_id}")
def update_timesheet(
    timesheet_id: int,
    timesheet_data: TimesheetUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    timesheet = get_timesheet_or_404(
        db,
        timesheet_id,
    )

    update_data = timesheet_data.model_dump(
        exclude_unset=True
    )

    for field, value in update_data.items():
        if field in {
            "employee_id",
            "work_date",
            "check_in",
            "check_out",
            "break_hours",
            "status",
        } and value is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )

    new_employee_id = update_data.get(
        "employee_id",
        timesheet.employee_id,
    )

    employee = (
        db.query(Employee)
        .filter(Employee.id == new_employee_id)
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found.",
        )

    if employee.employment_status != "Active":
        raise HTTPException(
            status_code=400,
            detail="Timesheets can only be assigned to active employees.",
        )

    check_in = update_data.get(
        "check_in",
        timesheet.check_in,
    )

    check_out = update_data.get(
        "check_out",
        timesheet.check_out,
    )

    break_hours = update_data.get(
        "break_hours",
        timesheet.break_minutes / 60,
    )

    break_minutes = get_break_minutes(break_hours)

    working_hours = calculate_working_hours(
        check_in,
        check_out,
        break_minutes,
    )

    if "status" in update_data:
        if update_data["status"] not in VALID_STATUSES:
            raise HTTPException(
                status_code=422,
                detail="Invalid timesheet status.",
            )

    for field in (
        "employee_id",
        "work_date",
        "check_in",
        "check_out",
        "status",
        "notes",
    ):
        if field in update_data:
            setattr(
                timesheet,
                field,
                update_data[field],
            )

    timesheet.break_minutes = break_minutes
    timesheet.working_hours = working_hours

    save_changes(db)
    db.refresh(timesheet)

    return serialize_timesheet(timesheet)


# ==========================================
# APPROVE OR REJECT TIMESHEET
# ==========================================

@router.patch("/{timesheet_id}/approval")
def update_timesheet_approval(
    timesheet_id: int,
    approval_data: TimesheetApproval,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    timesheet = get_timesheet_or_404(
        db,
        timesheet_id,
    )

    timesheet.status = approval_data.status

    if approval_data.status == "Approved":
        timesheet.approved_at = datetime.now(timezone.utc)

        timesheet.approved_by = (
            getattr(current_user, "email", None)
            or getattr(current_user, "username", None)
            or str(getattr(current_user, "id", ""))
            or None
        )

    else:
        timesheet.approved_at = None
        timesheet.approved_by = None

    if approval_data.remarks is not None:
        timesheet.notes = approval_data.remarks

    save_changes(db)
    db.refresh(timesheet)

    return serialize_timesheet(timesheet)


# ==========================================
# DELETE TIMESHEET
# ==========================================

@router.delete("/{timesheet_id}")
def delete_timesheet(
    timesheet_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    timesheet = get_timesheet_or_404(
        db,
        timesheet_id,
    )

    db.delete(timesheet)
    save_changes(db)

    return {
        "message": "Timesheet deleted successfully.",
        "id": timesheet_id,
    }


# ==========================================
# WEEKLY TIMESHEET VIEW
# ==========================================

@router.get("/weekly/view")
def get_weekly_timesheets(
    week_start: date | None = None,
    employee_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if week_start is None:
        today = date.today()
        week_start = today - timedelta(days=today.weekday())

    week_end = week_start + timedelta(days=6)

    query = (
        db.query(Timesheet)
        .filter(
            Timesheet.work_date >= week_start,
            Timesheet.work_date <= week_end,
        )
    )

    if employee_id is not None:
        query = query.filter(
            Timesheet.employee_id == employee_id
        )

    timesheets = query.all()

    daily_totals = {}

    for item in timesheets:
        daily_totals[item.work_date] = (
            daily_totals.get(item.work_date, 0)
            + item.working_hours
        )

    days = []

    for day_offset in range(7):
        current_date = week_start + timedelta(
            days=day_offset
        )

        days.append({
            "date": current_date,
            "day": current_date.strftime("%A"),
            "totalHours": round(
                daily_totals.get(current_date, 0),
                2,
            ),
        })

    total_hours = sum(
        item.working_hours
        for item in timesheets
    )

    return {
        "weekStart": week_start,
        "weekEnd": week_end,
        "days": days,
        "totalHours": round(total_hours, 2),
    }
