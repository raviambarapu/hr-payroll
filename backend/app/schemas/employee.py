from datetime import date
from pydantic import BaseModel, ConfigDict, EmailStr

class EmployeeCreate(BaseModel):
    employee_code: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: str | None = None
    joining_date: date | None = None
    department_id: int | None = None
    designation: str | None = None

class EmployeeRead(EmployeeCreate):
    id: int
    employment_status: str
    model_config = ConfigDict(from_attributes=True)
