
import logging
from datetime import date, time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database import get_db
from app.models.attendance import Attendance
from app.models.employee import Employee

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)


def attendance_response(record, employee):
    return {
        "id": record.id,
        "employee_id": record.employee_id,
        "employee_name": (
            f"{employee.first_name} {employee.last_name}"
        ),
        "employee_code": employee.employee_code,
        "attendance_date": record.attendance_date.isoformat(),
        "check_in": (
            record.check_in.strftime("%H:%M:%S")
            if record.check_in else None
        ),
        "check_out": (
            record.check_out.strftime("%H:%M:%S")
            if record.check_out else None
        ),
        "status": record.status,
        "remarks": record.remarks
    }


# GET: List all attendance records
@router.get("")
def list_attendance(db: Session = Depends(get_db)):
    records = (
        db.query(Attendance, Employee)
        .join(Employee, Attendance.employee_id == Employee.id)
        .order_by(Attendance.attendance_date.desc())
        .all()
    )

    return [
        attendance_response(record, employee)
        for record, employee in records
    ]


# POST: Create attendance
@router.post("", status_code=201)
def create_attendance(
    payload: dict,
    db: Session = Depends(get_db)
):
    try:
        employee_id = int(payload["employee_id"])

        attendance_date = date.fromisoformat(
            payload["attendance_date"]
        )

        check_in = (
            time.fromisoformat(payload["check_in"])
            if payload.get("check_in") else None
        )

        check_out = (
            time.fromisoformat(payload["check_out"])
            if payload.get("check_out") else None
        )

    except (KeyError, ValueError, TypeError):
        raise HTTPException(
            status_code=422,
            detail="Provide a valid employee_id, attendance_date and time."
        )

    status = payload.get("status", "Present")

    allowed_statuses = [
        "Present",
        "Absent",
        "Half Day",
        "On Leave"
    ]

    if status not in allowed_statuses:
        raise HTTPException(
            status_code=422,
            detail="Invalid attendance status."
        )

    employee = (
        db.query(Employee)
        .filter(Employee.id == employee_id)
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found."
        )

    existing = (
        db.query(Attendance)
        .filter(
            Attendance.employee_id == employee_id,
            Attendance.attendance_date == attendance_date
        )
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Attendance already exists for this employee on this date."
        )

    if check_in and check_out and check_out < check_in:
        raise HTTPException(
            status_code=422,
            detail="Check-out time cannot be earlier than check-in time."
        )

    record = Attendance(
        employee_id=employee_id,
        attendance_date=attendance_date,
        check_in=check_in,
        check_out=check_out,
        status=status,
        remarks=payload.get("remarks")
    )

    try:
        db.add(record)
        db.commit()
        db.refresh(record)

    except IntegrityError as e:
        db.rollback()
        logger.exception("Attendance integrity error")

        raise HTTPException(
            status_code=409,
            detail="Database constraint error. Check whether attendance already exists."
        )

    except SQLAlchemyError as e:
        db.rollback()
        logger.exception("Attendance database error")

        raise HTTPException(
            status_code=500,
            detail=str(e.orig)
        )

    return attendance_response(record, employee)


# GET: Attendance records for a particular date
@router.get("/date/{attendance_date}")
def attendance_by_date(
    attendance_date: date,
    db: Session = Depends(get_db)
):
    records = (
        db.query(Attendance, Employee)
        .join(Employee, Attendance.employee_id == Employee.id)
        .filter(Attendance.attendance_date == attendance_date)
        .order_by(Employee.first_name)
        .all()
    )

    return [
        attendance_response(record, employee)
        for record, employee in records
    ]
