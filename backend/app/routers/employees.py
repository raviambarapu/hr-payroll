
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import or_

from app.database import get_db
from app.models.employee import Employee
from app.models.department import Department

from app.schemas.employee import (
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeRead,
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/employees",
    tags=["Employees"],
)


# ==========================================
# 1. GET ALL EMPLOYEES
# SEARCH, FILTER AND PAGINATION
# ==========================================

@router.get(
    "",
    response_model=list[EmployeeRead],
)
def list_employees(
    search: str | None = None,
    department_id: int | None = None,
    employment_status: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):

    query = db.query(Employee)

    # Search employees
    if search:
        search_term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Employee.first_name.ilike(search_term),
                Employee.last_name.ilike(search_term),
                Employee.email.ilike(search_term),
                Employee.employee_code.ilike(search_term),
            )
        )

    # Filter by department
    if department_id is not None:
        query = query.filter(
            Employee.department_id == department_id
        )

    # Filter by employment status
    if employment_status:
        query = query.filter(
            Employee.employment_status.ilike(
                employment_status.strip()
            )
        )

    return (
        query
        .order_by(Employee.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


# ==========================================
# 2. CREATE EMPLOYEE
# ==========================================

@router.post(
    "",
    response_model=EmployeeRead,
    status_code=status.HTTP_201_CREATED,
)
def create_employee(
    payload: EmployeeCreate,
    db: Session = Depends(get_db),
):

    employee_data = payload.model_dump()

    # Normalize email
    employee_data["email"] = (
        employee_data["email"].strip().lower()
    )

    employee_data["employee_code"] = (
        employee_data["employee_code"].strip()
    )

    # Check duplicate employee code
    existing_code = db.query(Employee).filter(
        Employee.employee_code == employee_data["employee_code"]
    ).first()

    if existing_code:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee code already exists.",
        )

    # Check duplicate email
    existing_email = db.query(Employee).filter(
        Employee.email == employee_data["email"]
    ).first()

    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee email already exists.",
        )

    # Validate department
    if employee_data["department_id"] is not None:

        department = db.query(Department).filter(
            Department.id == employee_data["department_id"]
        ).first()

        if department is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Department not found.",
            )

    employee = Employee(
        **employee_data,
        employment_status="Active",
    )

    try:
        db.add(employee)
        db.commit()
        db.refresh(employee)

        return employee

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee code or email already exists.",
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create employee.",
        )


# ==========================================
# 3. GET EMPLOYEE BY ID
# ==========================================

@router.get(
    "/{employee_id}",
    response_model=EmployeeRead,
)
def get_employee(
    employee_id: int,
    db: Session = Depends(get_db),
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
# 4. UPDATE EMPLOYEE
# ==========================================

@router.put(
    "/{employee_id}",
    response_model=EmployeeRead,
)
def update_employee(
    employee_id: int,
    payload: EmployeeUpdate,
    db: Session = Depends(get_db),
):

    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found.",
        )

    update_data = payload.model_dump(
        exclude_unset=True
    )

    # Check employee code uniqueness
    if update_data.get("employee_code") is not None:

        existing_code = db.query(Employee).filter(
            Employee.employee_code == update_data["employee_code"],
            Employee.id != employee_id,
        ).first()

        if existing_code:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Employee code already exists.",
            )

    # Check email uniqueness
    if update_data.get("email") is not None:

        existing_email = db.query(Employee).filter(
            Employee.email == update_data["email"],
            Employee.id != employee_id,
        ).first()

        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Employee email already exists.",
            )

    # Validate department
    if (
        "department_id" in update_data
        and update_data["department_id"] is not None
    ):

        department = db.query(Department).filter(
            Department.id == update_data["department_id"]
        ).first()

        if department is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Department not found.",
            )

    # Update employee fields
    for field, value in update_data.items():
        setattr(employee, field, value)

    try:
        db.commit()
        db.refresh(employee)

        return employee

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee data conflicts with an existing record.",
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update employee.",
        )


# ==========================================
# 5. DEACTIVATE EMPLOYEE
# SOFT DELETE
# ==========================================

@router.delete(
    "/{employee_id}",
)
def deactivate_employee(
    employee_id: int,
    db: Session = Depends(get_db),
):

    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found.",
        )

    if employee.employment_status.lower() == "inactive":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee is already inactive.",
        )

    employee.employment_status = "Inactive"

    try:
        db.commit()

        return {
            "message": "Employee deactivated successfully.",
            "employee_id": employee.id,
            "employment_status": employee.employment_status,
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to deactivate employee.",
        )
