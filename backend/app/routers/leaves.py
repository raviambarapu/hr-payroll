
from datetime import date

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
)
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError, IntegrityError

from app.database import get_db

from app.models.leave import LeaveRequest, LeaveType
from app.models.employee import Employee

from app.schemas.leave import (
    LeaveTypeCreate,
    LeaveRequestCreate,
    LeaveRequestUpdate,
    LeaveStatusUpdate,
    LeaveRequestRead,
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/leaves",
    tags=["Leave Management"],
)


# ==========================================
# HELPER: VALIDATE EMPLOYEE
# ==========================================

def get_employee_or_404(employee_id: int, db: Session):

    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found.",
        )

    return employee


# ==========================================
# HELPER: VALIDATE LEAVE TYPE
# ==========================================

def get_leave_type_or_404(leave_type_id: int, db: Session):

    leave_type = db.query(LeaveType).filter(
        LeaveType.id == leave_type_id
    ).first()

    if leave_type is None:
        raise HTTPException(
            status_code=404,
            detail="Leave type not found.",
        )

    return leave_type


# ==========================================
# HELPER: CHECK OVERLAPPING LEAVE
# ==========================================

def check_overlapping_leave(
    employee_id: int,
    start_date: date,
    end_date: date,
    db: Session,
    exclude_leave_id: int | None = None,
):

    query = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id,
        LeaveRequest.status.in_(["Pending", "Approved"]),
        LeaveRequest.start_date <= end_date,
        LeaveRequest.end_date >= start_date,
    )

    if exclude_leave_id is not None:
        query = query.filter(
            LeaveRequest.id != exclude_leave_id
        )

    existing_leave = query.first()

    if existing_leave:
        raise HTTPException(
            status_code=409,
            detail=(
                "An overlapping pending or approved "
                "leave request already exists."
            ),
        )


# ==========================================
# 1. GET ALL LEAVE TYPES
# ==========================================

@router.get("/types")
def list_leave_types(
    db: Session = Depends(get_db),
):

    try:
        records = (
            db.query(LeaveType)
            .order_by(LeaveType.id.asc())
            .all()
        )

        return {
            "items": [
                {
                    "id": item.id,
                    "leave_name": item.leave_name,
                    "annual_limit": item.annual_limit,
                }
                for item in records
            ]
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Unable to load leave types.",
        )


# ==========================================
# 2. CREATE LEAVE TYPE
# ==========================================

@router.post(
    "/types",
    status_code=status.HTTP_201_CREATED,
)
def create_leave_type(
    payload: LeaveTypeCreate,
    db: Session = Depends(get_db),
):

    existing_type = db.query(LeaveType).filter(
        LeaveType.leave_name.ilike(
            payload.leave_name.strip()
        )
    ).first()

    if existing_type:
        raise HTTPException(
            status_code=409,
            detail="Leave type already exists.",
        )

    leave_type = LeaveType(
        leave_name=payload.leave_name.strip(),
        annual_limit=payload.annual_limit,
    )

    try:
        db.add(leave_type)
        db.commit()
        db.refresh(leave_type)

        return {
            "message": "Leave type created successfully.",
            "id": leave_type.id,
            "leave_name": leave_type.leave_name,
            "annual_limit": leave_type.annual_limit,
        }

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Leave type already exists.",
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to create leave type.",
        )


# ==========================================
# 3. GET ALL LEAVE REQUESTS
# ==========================================

@router.get("")
def list_leaves(
    employee_id: int | None = None,
    leave_status: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date.",
        )

    try:
        query = (
            db.query(LeaveRequest, Employee, LeaveType)
            .join(
                Employee,
                LeaveRequest.employee_id == Employee.id,
            )
            .join(
                LeaveType,
                LeaveRequest.leave_type_id == LeaveType.id,
            )
        )

        if employee_id is not None:
            query = query.filter(
                LeaveRequest.employee_id == employee_id
            )

        if leave_status:
            query = query.filter(
                LeaveRequest.status.ilike(leave_status.strip())
            )

        if start_date:
            query = query.filter(
                LeaveRequest.end_date >= start_date
            )

        if end_date:
            query = query.filter(
                LeaveRequest.start_date <= end_date
            )

        records = (
            query
            .order_by(LeaveRequest.id.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

        return {
            "items": [
                {
                    "id": leave.id,
                    "employee_id": employee.id,
                    "employee_name": (
                        f"{employee.first_name} "
                        f"{employee.last_name}"
                    ),
                    "employee_code": employee.employee_code,
                    "leave_type_id": leave_type.id,
                    "leave_type": leave_type.leave_name,
                    "start_date": leave.start_date.isoformat(),
                    "end_date": leave.end_date.isoformat(),
                    "reason": leave.reason,
                    "status": leave.status,
                }
                for leave, employee, leave_type in records
            ]
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Unable to load leave requests.",
        )


# ==========================================
# 4. APPLY FOR LEAVE
# ==========================================

@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
)
def create_leave(
    payload: LeaveRequestCreate,
    db: Session = Depends(get_db),
):

    # Validate employee
    get_employee_or_404(payload.employee_id, db)

    # Validate leave type
    get_leave_type_or_404(payload.leave_type_id, db)

    # Validate dates
    if payload.end_date < payload.start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date.",
        )

    # Check overlapping leave
    check_overlapping_leave(
        employee_id=payload.employee_id,
        start_date=payload.start_date,
        end_date=payload.end_date,
        db=db,
    )

    leave = LeaveRequest(
        employee_id=payload.employee_id,
        leave_type_id=payload.leave_type_id,
        start_date=payload.start_date,
        end_date=payload.end_date,
        reason=payload.reason.strip() if payload.reason else None,
        status="Pending",
    )

    try:
        db.add(leave)
        db.commit()
        db.refresh(leave)

        return {
            "message": "Leave request submitted successfully.",
            "id": leave.id,
            "status": leave.status,
        }

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to submit duplicate leave request.",
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save leave request.",
        )


# ==========================================
# 5. GET LEAVE REQUEST BY ID
# ==========================================

@router.get(
    "/{leave_id}",
    response_model=LeaveRequestRead,
)
def get_leave(
    leave_id: int,
    db: Session = Depends(get_db),
):

    leave = db.query(LeaveRequest).filter(
        LeaveRequest.id == leave_id
    ).first()

    if leave is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found.",
        )

    return leave


# ==========================================
# 6. UPDATE PENDING LEAVE REQUEST
# ==========================================

@router.put(
    "/{leave_id}",
    response_model=LeaveRequestRead,
)
def update_leave(
    leave_id: int,
    payload: LeaveRequestUpdate,
    db: Session = Depends(get_db),
):

    leave = db.query(LeaveRequest).filter(
        LeaveRequest.id == leave_id
    ).first()

    if leave is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found.",
        )

    if leave.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only pending leave requests can be updated.",
        )

    update_data = payload.model_dump(
        exclude_unset=True
    )

    new_start = update_data.get(
        "start_date",
        leave.start_date,
    )

    new_end = update_data.get(
        "end_date",
        leave.end_date,
    )

    if new_end < new_start:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date.",
        )

    if "leave_type_id" in update_data:
        get_leave_type_or_404(
            update_data["leave_type_id"],
            db,
        )

    if "start_date" in update_data or "end_date" in update_data:
        check_overlapping_leave(
            employee_id=leave.employee_id,
            start_date=new_start,
            end_date=new_end,
            db=db,
            exclude_leave_id=leave_id,
        )

    for field, value in update_data.items():
        setattr(leave, field, value)

    try:
        db.commit()
        db.refresh(leave)

        return leave

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update leave request.",
        )


# ==========================================
# 7. APPROVE OR REJECT LEAVE REQUEST
# ==========================================

@router.put(
    "/{leave_id}/status",
)
def update_leave_status(
    leave_id: int,
    payload: LeaveStatusUpdate,
    db: Session = Depends(get_db),
):

    leave = db.query(LeaveRequest).filter(
        LeaveRequest.id == leave_id
    ).first()

    if leave is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found.",
        )

    if leave.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="This leave request has already been processed.",
        )

    try:
        leave.status = payload.status

        db.commit()
        db.refresh(leave)

        return {
            "message": "Leave status updated successfully.",
            "id": leave.id,
            "status": leave.status,
        }

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update leave status.",
        )


# ==========================================
# 8. CANCEL PENDING LEAVE REQUEST
# ==========================================

@router.delete(
    "/{leave_id}",
)
def cancel_leave(
    leave_id: int,
    db: Session = Depends(get_db),
):

    leave = db.query(LeaveRequest).filter(
        LeaveRequest.id == leave_id
    ).first()

    if leave is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found.",
        )

    if leave.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only pending leave requests can be cancelled.",
        )

    try:
        db.delete(leave)
        db.commit()

        return {
            "message": "Leave request cancelled successfully.",
            "id": leave_id,
        }

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to cancel leave request.",
        )
