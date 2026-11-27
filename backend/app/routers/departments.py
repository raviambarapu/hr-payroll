from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.department import Department

router = APIRouter(prefix="/departments", tags=["Departments"])

@router.get("")
def list_departments(db: Session = Depends(get_db)):
    return db.query(Department).order_by(Department.department_name).all()

@router.post("")
def create_department(payload: dict, db: Session = Depends(get_db)):
    department = Department(department_name=payload["department_name"], description=payload.get("description"))
    db.add(department); db.commit(); db.refresh(department)
    return department
