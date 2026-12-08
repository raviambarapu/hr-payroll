
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.auth import get_current_user

from app.models.recruitment import (
    Job,
    Candidate,
    JobApplication,
)

from app.schemas.recruitment import (
    JobCreate,
    JobUpdate,
    JobRead,
    CandidateCreate,
    CandidateUpdate,
    CandidateRead,
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationRead,
    ApplicationDetailRead,
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/recruitment",
    tags=["Recruitment"],
)


# ==========================================
# CONSTANTS
# ==========================================

JOB_STATUSES = {"Active", "Closed", "On Hold"}

APPLICATION_STATUSES = {
    "Applied",
    "Screening",
    "Interview",
    "Selected",
    "Rejected",
    "Withdrawn",
}


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def commit_changes(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A record with the supplied information already exists.",
        )
    except Exception:
        db.rollback()
        raise


def validate_job_status(value: str | None):
    if value is not None and value not in JOB_STATUSES:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid job status. Allowed values: {sorted(JOB_STATUSES)}",
        )


def validate_application_status(value: str | None):
    if value is not None and value not in APPLICATION_STATUSES:
        raise HTTPException(
            status_code=422,
            detail=(
                "Invalid application status. "
                f"Allowed values: {sorted(APPLICATION_STATUSES)}"
            ),
        )


# ==========================================
# RECRUITMENT DASHBOARD SUMMARY
# ==========================================

@router.get("/summary")
def get_recruitment_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    total_jobs = db.query(func.count(Job.id)).scalar() or 0

    active_jobs = (
        db.query(func.count(Job.id))
        .filter(func.lower(Job.status) == "active")
        .scalar()
        or 0
    )

    total_candidates = (
        db.query(func.count(Candidate.id)).scalar() or 0
    )

    selected_candidates = (
        db.query(func.count(JobApplication.id))
        .filter(func.lower(JobApplication.status) == "selected")
        .scalar()
        or 0
    )

    return {
        "totalJobs": total_jobs,
        "activeJobs": active_jobs,
        "totalCandidates": total_candidates,
        "selectedCandidates": selected_candidates,
    }


# ==========================================
# JOB OPENINGS - GET ALL
# ==========================================

@router.get("/jobs", response_model=list[JobRead])
def get_jobs(
    q: str | None = Query(default=None, max_length=150),
    job_status: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = db.query(Job)

    if q:
        search = f"%{q.strip()}%"

        query = query.filter(
            or_(
                Job.job_title.ilike(search),
                Job.department.ilike(search),
                Job.location.ilike(search),
                Job.employment_type.ilike(search),
            )
        )

    if job_status:
        query = query.filter(
            func.lower(Job.status) == job_status.lower()
        )

    return query.order_by(Job.created_at.desc()).all()


# ==========================================
# JOB OPENINGS - CREATE
# ==========================================

@router.post(
    "/jobs",
    response_model=JobRead,
    status_code=status.HTTP_201_CREATED,
)
def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    validate_job_status(job_data.status)

    job = Job(**job_data.model_dump())

    db.add(job)
    commit_changes(db)
    db.refresh(job)

    return job


# ==========================================
# JOB OPENINGS - GET SINGLE
# ==========================================

@router.get("/jobs/{job_id}", response_model=JobRead)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job opening not found.",
        )

    return job


# ==========================================
# JOB OPENINGS - UPDATE
# ==========================================

@router.put("/jobs/{job_id}", response_model=JobRead)
def update_job(
    job_id: int,
    job_data: JobUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job opening not found.",
        )

    update_data = job_data.model_dump(exclude_unset=True)

    required_fields = {
        "job_title",
        "department",
        "location",
        "employment_type",
        "openings",
        "status",
        "posted_date",
    }

    for field in required_fields:
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )

    if "status" in update_data:
        validate_job_status(update_data["status"])

    new_posted_date = update_data.get("posted_date", job.posted_date)
    new_closing_date = update_data.get("closing_date", job.closing_date)

    if (
        new_closing_date is not None
        and new_posted_date is not None
        and new_closing_date < new_posted_date
    ):
        raise HTTPException(
            status_code=422,
            detail="Closing date cannot be earlier than posted date.",
        )

    for field, value in update_data.items():
        setattr(job, field, value)

    commit_changes(db)
    db.refresh(job)

    return job


# ==========================================
# JOB OPENINGS - DELETE
# ==========================================

@router.delete("/jobs/{job_id}")
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job opening not found.",
        )

    db.delete(job)
    commit_changes(db)

    return {
        "message": "Job opening deleted successfully.",
        "id": job_id,
    }


# ==========================================
# CANDIDATES - GET ALL
# ==========================================

@router.get("/candidates", response_model=list[CandidateRead])
def get_candidates(
    q: str | None = Query(default=None, max_length=150),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = db.query(Candidate)

    if q:
        search = f"%{q.strip()}%"

        query = query.filter(
            or_(
                Candidate.first_name.ilike(search),
                Candidate.last_name.ilike(search),
                Candidate.email.ilike(search),
                Candidate.phone.ilike(search),
                Candidate.skills.ilike(search),
            )
        )

    return query.order_by(Candidate.created_at.desc()).all()


# ==========================================
# CANDIDATES - CREATE
# ==========================================

@router.post(
    "/candidates",
    response_model=CandidateRead,
    status_code=status.HTTP_201_CREATED,
)
def create_candidate(
    candidate_data: CandidateCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    candidate = Candidate(
        **candidate_data.model_dump()
    )

    db.add(candidate)
    commit_changes(db)
    db.refresh(candidate)

    return candidate


# ==========================================
# CANDIDATES - GET SINGLE
# ==========================================

@router.get(
    "/candidates/{candidate_id}",
    response_model=CandidateRead,
)
def get_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    candidate = (
        db.query(Candidate)
        .filter(Candidate.id == candidate_id)
        .first()
    )

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate not found.",
        )

    return candidate


# ==========================================
# CANDIDATES - UPDATE
# ==========================================

@router.put(
    "/candidates/{candidate_id}",
    response_model=CandidateRead,
)
def update_candidate(
    candidate_id: int,
    candidate_data: CandidateUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    candidate = (
        db.query(Candidate)
        .filter(Candidate.id == candidate_id)
        .first()
    )

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate not found.",
        )

    update_data = candidate_data.model_dump(exclude_unset=True)

    for field in ("first_name", "last_name", "email"):
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )

    for field, value in update_data.items():
        setattr(candidate, field, value)

    commit_changes(db)
    db.refresh(candidate)

    return candidate


# ==========================================
# CANDIDATES - DELETE
# ==========================================

@router.delete("/candidates/{candidate_id}")
def delete_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    candidate = (
        db.query(Candidate)
        .filter(Candidate.id == candidate_id)
        .first()
    )

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate not found.",
        )

    db.delete(candidate)
    commit_changes(db)

    return {
        "message": "Candidate deleted successfully.",
        "id": candidate_id,
    }


# ==========================================
# JOB APPLICATIONS - GET ALL
# ==========================================

@router.get(
    "/applications",
    response_model=list[ApplicationDetailRead],
)
def get_applications(
    application_status: str | None = Query(
        default=None,
        alias="status",
    ),
    job_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = (
        db.query(JobApplication)
        .options(
            joinedload(JobApplication.job),
            joinedload(JobApplication.candidate),
        )
    )

    if application_status:
        query = query.filter(
            func.lower(JobApplication.status)
            == application_status.lower()
        )

    if job_id is not None:
        query = query.filter(
            JobApplication.job_id == job_id
        )

    return query.order_by(
        JobApplication.applied_at.desc()
    ).all()


# ==========================================
# JOB APPLICATIONS - CREATE
# ==========================================

@router.post(
    "/applications",
    response_model=ApplicationDetailRead,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    application_data: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = (
        db.query(Job)
        .filter(Job.id == application_data.job_id)
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job opening not found.",
        )

    if job.status != "Active":
        raise HTTPException(
            status_code=400,
            detail="Applications cannot be submitted for an inactive job.",
        )

    candidate = (
        db.query(Candidate)
        .filter(Candidate.id == application_data.candidate_id)
        .first()
    )

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate not found.",
        )

    application = JobApplication(
        **application_data.model_dump(),
        status="Applied",
    )

    db.add(application)
    commit_changes(db)

    return (
        db.query(JobApplication)
        .options(
            joinedload(JobApplication.job),
            joinedload(JobApplication.candidate),
        )
        .filter(JobApplication.id == application.id)
        .first()
    )


# ==========================================
# JOB APPLICATIONS - UPDATE STATUS
# ==========================================

@router.put(
    "/applications/{application_id}",
    response_model=ApplicationRead,
)
def update_application(
    application_id: int,
    application_data: ApplicationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    application = (
        db.query(JobApplication)
        .filter(JobApplication.id == application_id)
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Job application not found.",
        )

    update_data = application_data.model_dump(exclude_unset=True)

    if "status" in update_data:
        if update_data["status"] is None:
            raise HTTPException(
                status_code=422,
                detail="Application status cannot be null.",
            )

        validate_application_status(update_data["status"])

    for field, value in update_data.items():
        setattr(application, field, value)

    commit_changes(db)
    db.refresh(application)

    return application


# ==========================================
# JOB APPLICATIONS - GET SINGLE
# ==========================================

@router.get(
    "/applications/{application_id}",
    response_model=ApplicationDetailRead,
)
def get_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    application = (
        db.query(JobApplication)
        .options(
            joinedload(JobApplication.job),
            joinedload(JobApplication.candidate),
        )
        .filter(JobApplication.id == application_id)
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Job application not found.",
        )

    return application


# ==========================================
# JOB APPLICATIONS - DELETE
# ==========================================

@router.delete("/applications/{application_id}")
def delete_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    application = (
        db.query(JobApplication)
        .filter(JobApplication.id == application_id)
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Job application not found.",
        )

    db.delete(application)
    commit_changes(db)

    return {
        "message": "Job application deleted successfully.",
        "id": application_id,
    }
