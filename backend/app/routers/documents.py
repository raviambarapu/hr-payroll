
import os
import uuid
from pathlib import Path
from datetime import date

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form,
    Query,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.auth import get_current_user
from app.models.document import Document
from app.models.employee import Employee
from app.schemas.document import DocumentStatusUpdate


router = APIRouter(
    prefix="/documents",
    tags=["Documents Management"],
)


# ==========================================
# FILE STORAGE CONFIGURATION
# ==========================================

if os.getenv("VERCEL") == "1":
    # Vercel allows temporary writes inside /tmp.
    UPLOAD_DIR = Path("/tmp/payflow/uploads/documents")
else:
    # Local development storage.
    BASE_DIR = Path(__file__).resolve().parents[2]
    UPLOAD_DIR = BASE_DIR / "uploads" / "documents"

# Create the upload directory if it doesn't exist.
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# ==========================================
# FILE VALIDATION
# ==========================================

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".doc",
    ".docx",
    ".jpg",
    ".jpeg",
    ".png",
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def validate_file(file: UploadFile):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Please select a file.",
        )

    extension = Path(file.filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Allowed: PDF, DOC, DOCX, JPG, JPEG, PNG.",
        )


# ==========================================
# SAVE UPLOADED FILE
# ==========================================

async def save_uploaded_file(file: UploadFile):
    validate_file(file)

    extension = Path(file.filename).suffix.lower()

    stored_name = f"{uuid.uuid4().hex}{extension}"

    destination = UPLOAD_DIR / stored_name

    size = 0

    try:
        with destination.open("wb") as output:

            while True:
                chunk = await file.read(1024 * 1024)

                if not chunk:
                    break

                size += len(chunk)

                if size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="File size cannot exceed 10 MB.",
                    )

                output.write(chunk)

    except Exception:
        if destination.exists():
            destination.unlink()

        raise

    finally:
        await file.close()

    return {
        "file_name": Path(file.filename).name,
        "stored_file_name": stored_name,
        "file_path": str(destination),
        "content_type": file.content_type,
        "file_size": size,
    }


# ==========================================
# DELETE STORED FILE
# ==========================================

def delete_stored_file(file_path: str):

    path = Path(file_path).resolve()

    upload_directory = UPLOAD_DIR.resolve()

    # Only delete files directly inside our upload folder.
    if path.parent == upload_directory and path.is_file():
        path.unlink()


# ==========================================
# COMMON HELPERS
# ==========================================

def get_employee_or_404(
    db: Session,
    employee_id: int,
):

    employee = (
        db.query(Employee)
        .options(joinedload(Employee.department))
        .filter(Employee.id == employee_id)
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found.",
        )

    return employee


def get_document_or_404(
    db: Session,
    document_id: int,
):

    document = (
        db.query(Document)
        .options(
            joinedload(Document.employee).joinedload(
                Employee.department
            )
        )
        .filter(Document.id == document_id)
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    return document


# ==========================================
# SERIALIZE DOCUMENT
# ==========================================

def serialize_document(document: Document):

    employee = document.employee

    employee_name = (
        f"{employee.first_name} {employee.last_name}"
    ).strip()

    department_name = None

    if employee.department:
        department_name = employee.department.department_name

    return {
        "id": document.id,
        "employeeId": employee.employee_code,
        "employeeDbId": document.employee_id,
        "employeeName": employee_name,
        "department": department_name,
        "name": document.document_name,
        "type": document.document_type,
        "uploadDate": document.upload_date.isoformat(),
        "expiryDate": (
            document.expiry_date.isoformat()
            if document.expiry_date
            else None
        ),
        "status": document.status,
        "fileName": document.file_name,
        "contentType": document.content_type,
        "fileSize": document.file_size,
        "notes": document.notes,
    }


# ==========================================
# CALCULATE DOCUMENT STATUS
# ==========================================

def get_effective_status(document: Document):

    if document.status == "Pending":
        return "Pending"

    if document.expiry_date:

        today = date.today()

        days_remaining = (
            document.expiry_date - today
        ).days

        if days_remaining < 0:
            return "Expired"

        if days_remaining <= 30:
            return "Expiring Soon"

    return document.status


# ==========================================
# DOCUMENT SUMMARY
# ==========================================

@router.get("/summary")
def get_document_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    documents = db.query(Document).all()

    total_documents = len(documents)

    employees_with_documents = len({
        document.employee_id
        for document in documents
    })

    pending_review = sum(
        1
        for document in documents
        if get_effective_status(document) == "Pending"
    )

    verified_documents = sum(
        1
        for document in documents
        if get_effective_status(document) == "Verified"
    )

    return {
        "totalDocuments": total_documents,
        "employeesWithDocuments": employees_with_documents,
        "pendingReview": pending_review,
        "verifiedDocuments": verified_documents,
    }


# ==========================================
# GET ALL DOCUMENTS WITH FILTERS
# ==========================================

@router.get("/")
def get_documents(
    employee_id: int | None = Query(default=None),
    department_id: int | None = Query(default=None),
    document_type: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    query = (
        db.query(Document)
        .join(Document.employee)
        .options(
            joinedload(Document.employee).joinedload(
                Employee.department
            )
        )
    )

    if employee_id is not None:
        query = query.filter(
            Document.employee_id == employee_id
        )

    if department_id is not None:
        query = query.filter(
            Employee.department_id == department_id
        )

    if document_type:
        query = query.filter(
            Document.document_type == document_type
        )

    if search:

        search_value = f"%{search.strip()}%"

        query = query.filter(
            (Document.document_name.ilike(search_value))
            | (Document.document_type.ilike(search_value))
            | (Document.file_name.ilike(search_value))
            | (Employee.first_name.ilike(search_value))
            | (Employee.last_name.ilike(search_value))
            | (Employee.employee_code.ilike(search_value))
        )

    documents = (
        query
        .order_by(Document.id.desc())
        .all()
    )

    if status:
        documents = [
            document
            for document in documents
            if get_effective_status(document) == status
        ]

    return [
        serialize_document(document)
        for document in documents
    ]


# ==========================================
# UPLOAD DOCUMENT
# ==========================================

@router.post("/")
async def upload_document(
    employee_id: int = Form(...),
    document_name: str = Form(...),
    document_type: str = Form(...),
    expiry_date: date | None = Form(default=None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    if not document_name.strip():
        raise HTTPException(
            status_code=400,
            detail="Document name is required.",
        )

    if not document_type.strip():
        raise HTTPException(
            status_code=400,
            detail="Document type is required.",
        )

    if expiry_date and expiry_date < date.today():
        raise HTTPException(
            status_code=400,
            detail="Expiry date cannot be in the past.",
        )

    get_employee_or_404(db, employee_id)

    file_info = await save_uploaded_file(file)

    document = Document(
        employee_id=employee_id,
        document_name=document_name.strip(),
        document_type=document_type.strip(),
        upload_date=date.today(),
        expiry_date=expiry_date,
        status="Pending",
        **file_info,
    )

    try:
        db.add(document)
        db.commit()
        db.refresh(document)

    except Exception:
        db.rollback()

        delete_stored_file(
            file_info["file_path"]
        )

        raise

    return serialize_document(
        get_document_or_404(db, document.id)
    )


# ==========================================
# GET SINGLE DOCUMENT
# ==========================================

@router.get("/{document_id}")
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    document = get_document_or_404(
        db,
        document_id,
    )

    return serialize_document(document)


# ==========================================
# DOWNLOAD DOCUMENT
# ==========================================

@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    document = get_document_or_404(
        db,
        document_id,
    )

    file_path = Path(
        document.file_path
    ).resolve()

    upload_directory = UPLOAD_DIR.resolve()

    if (
        file_path.parent != upload_directory
        or not file_path.is_file()
    ):
        raise HTTPException(
            status_code=404,
            detail="Stored document file not found.",
        )

    return FileResponse(
        path=str(file_path),
        filename=document.file_name,
        media_type=(
            document.content_type
            or "application/octet-stream"
        ),
    )


# ==========================================
# UPDATE DOCUMENT DETAILS
# ==========================================

@router.put("/{document_id}")
def update_document(
    document_id: int,
    document_name: str | None = Form(default=None),
    document_type: str | None = Form(default=None),
    expiry_date: date | None = Form(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    document = get_document_or_404(
        db,
        document_id,
    )

    if document_name is not None:

        if not document_name.strip():
            raise HTTPException(
                status_code=400,
                detail="Document name cannot be empty.",
            )

        document.document_name = document_name.strip()

    if document_type is not None:

        if not document_type.strip():
            raise HTTPException(
                status_code=400,
                detail="Document type cannot be empty.",
            )

        document.document_type = document_type.strip()

    if expiry_date is not None:

        if expiry_date < date.today():
            raise HTTPException(
                status_code=400,
                detail="Expiry date cannot be in the past.",
            )

        document.expiry_date = expiry_date

    try:
        db.commit()
        db.refresh(document)

    except Exception:
        db.rollback()
        raise

    return serialize_document(
        get_document_or_404(db, document_id)
    )


# ==========================================
# UPDATE DOCUMENT STATUS
# ==========================================

@router.patch("/{document_id}/status")
def update_document_status(
    document_id: int,
    payload: DocumentStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    document = get_document_or_404(
        db,
        document_id,
    )

    document.status = payload.status

    try:
        db.commit()
        db.refresh(document)

    except Exception:
        db.rollback()
        raise

    return serialize_document(
        get_document_or_404(db, document_id)
    )


# ==========================================
# DELETE DOCUMENT
# ==========================================

@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    document = get_document_or_404(
        db,
        document_id,
    )

    file_path = document.file_path

    try:
        db.delete(document)
        db.commit()

    except Exception:
        db.rollback()
        raise

    delete_stored_file(file_path)

    return {
        "message": "Document deleted successfully.",
        "id": document_id,
    }
