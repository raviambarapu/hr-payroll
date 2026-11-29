
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.leave import LeaveRequest, LeaveType
from app.models.employee import Employee

router = APIRouter(prefix="/leaves", tags=["Leave Management"])


# Request schema
class LeaveCreate(BaseModel):
    employee_id: int
    leave_type_id: int
    start_date: date
    end_date: date
    reason: str = Field(min_length=1, max_length=500)


class LeaveStatusUpdate(BaseModel):
    status: Literal["Approved", "Rejected"]


# GET: List all leave requests
@router.get("")
def list_leaves(db: Session = Depends(get_db)):
    try:
        records = (
            db.query(LeaveRequest, Employee, LeaveType)
            .join(Employee, LeaveRequest.employee_id == Employee.id)
            .join(LeaveType, LeaveRequest.leave_type_id == LeaveType.id)
            .order_by(LeaveRequest.id.desc())
            .all()
        )

        return {
            "items": [
                {
                    "id": leave.id,
                    "employee_id": employee.id,
                    "employee_name": (
                        f"{employee.first_name} {employee.last_name}"
                    ),
                    "employee_code": employee.employee_code,
                    "leave_type_id": leave_type.id,
                    "leave_type": leave_type.leave_name,
                    "start_date": leave.start_date.isoformat(),
                    "end_date": leave.end_date.isoformat(),
                    "reason": leave.reason,
                    "status": leave.status
                }
                for leave, employee, leave_type in records
            ]
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Unable to load leave requests."
        )


# POST: Apply for leave
@router.post("", status_code=201)
def create_leave(
    payload: LeaveCreate,
    db: Session = Depends(get_db)
):
    if payload.end_date < payload.start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date."
        )

    employee = db.query(Employee).filter(
        Employee.id == payload.employee_id
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found."
        )

    leave_type = db.query(LeaveType).filter(
        LeaveType.id == payload.leave_type_id
    ).first()

    if not leave_type:
        raise HTTPException(
            status_code=404,
            detail="Leave type not found."
        )

    try:
        leave = LeaveRequest(
            employee_id=payload.employee_id,
            leave_type_id=payload.leave_type_id,
            start_date=payload.start_date,
            end_date=payload.end_date,
            reason=payload.reason,
            status="Pending"
        )

        db.add(leave)
        db.commit()
        db.refresh(leave)

        return {
            "message": "Leave request submitted successfully.",
            "id": leave.id,
            "status": leave.status
        }

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save leave request."
        )


# PUT: Approve or reject leave
@router.put("/{leave_id}/status")
def update_leave_status(
    leave_id: int,
    payload: LeaveStatusUpdate,
    db: Session = Depends(get_db)
):
    leave = db.query(LeaveRequest).filter(
        LeaveRequest.id == leave_id
    ).first()

    if not leave:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found."
        )

    try:
        leave.status = payload.status

        db.commit()
        db.refresh(leave)

        return {
            "message": "Leave status updated successfully.",
            "id": leave.id,
            "status": leave.status
        }

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update leave status."
        )
