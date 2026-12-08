
from datetime import date, datetime, time

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
)

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db

from app.models.attendance import Attendance
from app.models.employee import Employee

from app.schemas.attendance import (
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceRead,
    CheckInRequest,
    CheckOutRequest,
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"],
)


# ==========================================
# HELPER: GET EMPLOYEE
# ==========================================

def get_employee_or_404(
    employee_id: int,
    db: Session,
):
    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found.",
        )

    return employee


# ==========================================
# 1. GET ALL ATTENDANCE RECORDS
# ==========================================

@router.get(
    "",
    response_model=list[AttendanceRead],
)
def get_attendance_records(
    attendance_date: date | None = None,
    employee_id: int | None = Query(default=None, gt=0),
    attendance_status: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):

    query = db.query(Attendance)

    if attendance_date:
        query = query.filter(
            Attendance.attendance_date == attendance_date
        )

    if employee_id:
        query = query.filter(
            Attendance.employee_id == employee_id
        )

    if attendance_status:
        query = query.filter(
            Attendance.status.ilike(
                attendance_status.strip()
            )
        )

    if start_date:
        query = query.filter(
            Attendance.attendance_date >= start_date
        )

    if end_date:
        query = query.filter(
            Attendance.attendance_date <= end_date
        )

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date.",
        )

    return (
        query
        .order_by(Attendance.attendance_date.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


# ==========================================
# 2. CREATE ATTENDANCE RECORD
# ==========================================

@router.post(
    "",
    response_model=AttendanceRead,
    status_code=status.HTTP_201_CREATED,
)
def create_attendance(
    payload: AttendanceCreate,
    db: Session = Depends(get_db),
):

    get_employee_or_404(
        payload.employee_id,
        db,
    )

    existing_record = db.query(Attendance).filter(
        Attendance.employee_id == payload.employee_id,
        Attendance.attendance_date == payload.attendance_date,
    ).first()

    if existing_record:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Attendance already exists for this employee and date.",
        )

    if (
        payload.check_in
        and payload.check_out
        and payload.check_out <= payload.check_in
    ):
        raise HTTPException(
            status_code=400,
            detail="Check-out time must be after check-in time.",
        )

    attendance = Attendance(
        **payload.model_dump()
    )

    try:
        db.add(attendance)
        db.commit()
        db.refresh(attendance)

        return attendance

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Attendance record already exists.",
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to create attendance record.",
        )


# ==========================================
# 3. GET ATTENDANCE BY ID
# ==========================================

@router.get(
    "/{attendance_id}",
    response_model=AttendanceRead,
)
def get_attendance(
    attendance_id: int,
    db: Session = Depends(get_db),
):

    record = db.query(Attendance).filter(
        Attendance.id == attendance_id
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Attendance record not found.",
        )

    return record


# ==========================================
# 4. GET EMPLOYEE ATTENDANCE HISTORY
# ==========================================

@router.get(
    "/employee/{employee_id}",
    response_model=list[AttendanceRead],
)
def get_employee_attendance(
    employee_id: int,
    start_date: date | None = None,
    end_date: date | None = None,
    db: Session = Depends(get_db),
):

    get_employee_or_404(employee_id, db)

    query = db.query(Attendance).filter(
        Attendance.employee_id == employee_id
    )

    if start_date:
        query = query.filter(
            Attendance.attendance_date >= start_date
        )

    if end_date:
        query = query.filter(
            Attendance.attendance_date <= end_date
        )

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date.",
        )

    return query.order_by(
        Attendance.attendance_date.desc()
    ).all()


# ==========================================
# 5. EMPLOYEE CHECK-IN
# ==========================================

@router.post(
    "/check-in",
    response_model=AttendanceRead,
)
def employee_check_in(
    payload: CheckInRequest,
    db: Session = Depends(get_db),
):

    get_employee_or_404(payload.employee_id, db)

    today = date.today()
    current_time = datetime.now().time().replace(microsecond=0)

    record = db.query(Attendance).filter(
        Attendance.employee_id == payload.employee_id,
        Attendance.attendance_date == today,
    ).first()

    if record:
        if record.check_in:
            raise HTTPException(
                status_code=400,
                detail="Employee has already checked in today.",
            )

        record.check_in = current_time

        if record.status == "Absent":
            record.status = "Present"

    else:
        record = Attendance(
            employee_id=payload.employee_id,
            attendance_date=today,
            check_in=current_time,
            status="Present",
        )

        db.add(record)

    try:
        db.commit()
        db.refresh(record)

        return record

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Attendance record already exists.",
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to process check-in.",
        )


# ==========================================
# 6. EMPLOYEE CHECK-OUT
# ==========================================

@router.post(
    "/check-out",
    response_model=AttendanceRead,
)
def employee_check_out(
    payload: CheckOutRequest,
    db: Session = Depends(get_db),
):

    get_employee_or_404(payload.employee_id, db)

    today = date.today()

    record = db.query(Attendance).filter(
        Attendance.employee_id == payload.employee_id,
        Attendance.attendance_date == today,
    ).first()

    if record is None or record.check_in is None:
        raise HTTPException(
            status_code=400,
            detail="Employee must check in before checking out.",
        )

    if record.check_out:
        raise HTTPException(
            status_code=400,
            detail="Employee has already checked out today.",
        )

    current_time = datetime.now().time().replace(microsecond=0)

    if current_time <= record.check_in:
        raise HTTPException(
            status_code=400,
            detail="Check-out must be after check-in.",
        )

    record.check_out = current_time

    try:
        db.commit()
        db.refresh(record)

        return record

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to process check-out.",
        )


# ==========================================
# 7. UPDATE ATTENDANCE
# ==========================================

@router.put(
    "/{attendance_id}",
    response_model=AttendanceRead,
)
def update_attendance(
    attendance_id: int,
    payload: AttendanceUpdate,
    db: Session = Depends(get_db),
):

    record = db.query(Attendance).filter(
        Attendance.id == attendance_id
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Attendance record not found.",
        )

    update_data = payload.model_dump(
        exclude_unset=True
    )

    new_date = update_data.get(
        "attendance_date",
        record.attendance_date,
    )

    new_check_in = update_data.get(
        "check_in",
        record.check_in,
    )

    new_check_out = update_data.get(
        "check_out",
        record.check_out,
    )

    if (
        new_check_in is not None
        and new_check_out is not None
        and new_check_out <= new_check_in
    ):
        raise HTTPException(
            status_code=400,
            detail="Check-out must be after check-in.",
        )

    if "attendance_date" in update_data:
        duplicate = db.query(Attendance).filter(
            Attendance.employee_id == record.employee_id,
            Attendance.attendance_date == new_date,
            Attendance.id != attendance_id,
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Attendance already exists for this date.",
            )

    for field, value in update_data.items():
        setattr(record, field, value)

    try:
        db.commit()
        db.refresh(record)

        return record

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Attendance record conflicts with another record.",
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update attendance.",
        )


# ==========================================
# 8. DELETE ATTENDANCE RECORD
# ==========================================

@router.delete(
    "/{attendance_id}",
)
def delete_attendance(
    attendance_id: int,
    db: Session = Depends(get_db),
):

    record = db.query(Attendance).filter(
        Attendance.id == attendance_id
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Attendance record not found.",
        )

    try:
        db.delete(record)
        db.commit()

        return {
            "message": "Attendance record deleted successfully.",
            "attendance_id": attendance_id,
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete attendance record.",
        )
