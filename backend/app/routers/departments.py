
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Query,
)
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.department import Department
from app.models.employee import Employee

from app.schemas.department import (
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentRead,
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/departments",
    tags=["Departments"],
)


# ==========================================
# 1. GET ALL DEPARTMENTS
# ==========================================

@router.get(
    "",
    response_model=list[DepartmentRead],
)
def list_departments(
    search: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
):

    query = db.query(Department)

    # Search departments
    if search:
        query = query.filter(
            Department.department_name.ilike(
                f"%{search.strip()}%"
            )
        )

    departments = (
        query
        .order_by(Department.department_name.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return departments


# ==========================================
# 2. CREATE DEPARTMENT
# ==========================================

@router.post(
    "",
    response_model=DepartmentRead,
    status_code=status.HTTP_201_CREATED,
)
def create_department(
    payload: DepartmentCreate,
    db: Session = Depends(get_db),
):

    department_name = payload.department_name.strip()

    # Check duplicate department name
    existing_department = db.query(Department).filter(
        Department.department_name.ilike(department_name)
    ).first()

    if existing_department:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department already exists.",
        )

    department = Department(
        department_name=department_name,
        description=payload.description,
    )

    try:
        db.add(department)
        db.commit()
        db.refresh(department)

        return department

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department already exists.",
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create department.",
        )


# ==========================================
# 3. GET DEPARTMENT BY ID
# ==========================================

@router.get(
    "/{department_id}",
    response_model=DepartmentRead,
)
def get_department(
    department_id: int,
    db: Session = Depends(get_db),
):

    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    return department


# ==========================================
# 4. UPDATE DEPARTMENT
# ==========================================

@router.put(
    "/{department_id}",
    response_model=DepartmentRead,
)
def update_department(
    department_id: int,
    payload: DepartmentUpdate,
    db: Session = Depends(get_db),
):

    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    update_data = payload.model_dump(
        exclude_unset=True
    )

    # Check duplicate department name
    if update_data.get("department_name") is not None:

        new_name = update_data["department_name"].strip()

        existing_department = db.query(Department).filter(
            Department.department_name.ilike(new_name),
            Department.id != department_id,
        ).first()

        if existing_department:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Another department already uses this name.",
            )

        update_data["department_name"] = new_name

    # Update fields
    for field, value in update_data.items():
        setattr(department, field, value)

    try:
        db.commit()
        db.refresh(department)

        return department

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department name already exists.",
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update department.",
        )


# ==========================================
# 5. DELETE DEPARTMENT
# ==========================================

@router.delete(
    "/{department_id}",
)
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
):

    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    # Prevent deletion if employees are assigned
    employee_count = db.query(Employee).filter(
        Employee.department_id == department_id
    ).count()

    if employee_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Cannot delete this department because "
                f"{employee_count} employee(s) are assigned to it."
            ),
        )

    try:
        db.delete(department)
        db.commit()

        return {
            "message": "Department deleted successfully.",
            "department_id": department_id,
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete department.",
        )


# ==========================================
# 6. GET EMPLOYEES IN A DEPARTMENT
# ==========================================

@router.get(
    "/{department_id}/employees",
    response_model=list,
)
def get_department_employees(
    department_id: int,
    db: Session = Depends(get_db),
):

    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    return db.query(Employee).filter(
        Employee.department_id == department_id
    ).order_by(Employee.id.desc()).all()
