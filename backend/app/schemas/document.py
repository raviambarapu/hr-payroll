
from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class DocumentBase(BaseModel):
    employee_id: int = Field(..., gt=0)
    document_name: str = Field(..., min_length=1, max_length=200)
    document_type: str = Field(..., min_length=1, max_length=100)
    expiry_date: date | None = None
    notes: str | None = None

    @field_validator("document_name", "document_type")
    @classmethod
    def validate_required_text(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty")
        return value

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value):
        return value.strip() if value else value


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    employee_id: int | None = Field(default=None, gt=0)
    document_name: str | None = Field(default=None, min_length=1, max_length=200)
    document_type: str | None = Field(default=None, min_length=1, max_length=100)
    expiry_date: date | None = None
    status: str | None = None
    notes: str | None = None

    @field_validator("document_name", "document_type")
    @classmethod
    def validate_text(cls, value):
        if value is not None:
            value = value.strip()
            if not value:
                raise ValueError("This field cannot be empty")
        return value


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: int
    employee_name: str
    employee_code: str
    department: str | None = None
    document_name: str
    document_type: str
    upload_date: date
    expiry_date: date | None = None
    status: str
    file_name: str
    content_type: str | None = None
    file_size: int
    notes: str | None = None
    created_at: datetime
    updated_at: datetime


class DocumentSummary(BaseModel):
    total_documents: int
    employees_with_documents: int
    pending_review: int
    verified_documents: int


class DocumentStatusUpdate(BaseModel):
    status: str = Field(..., min_length=1, max_length=30)

    @field_validator("status")
    @classmethod
    def validate_status(cls, value):
        allowed = {"Pending", "Verified"}
        if value not in allowed:
            raise ValueError("Status must be Pending or Verified")
        return value
