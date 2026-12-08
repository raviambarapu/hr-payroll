
from datetime import date, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    EmailStr,
    field_validator,
)


# ==========================================
# CAMEL CASE CONVERSION
# ==========================================

def to_camel(value: str) -> str:
    first, *remaining = value.split("_")
    return first + "".join(
        word.capitalize() for word in remaining
    )


# ==========================================
# COMMON CONFIGURATION
# ==========================================

class RecruitmentBase(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


# ==========================================
# JOB OPENING SCHEMAS
# ==========================================

class JobBase(RecruitmentBase):
    job_title: str = Field(min_length=1, max_length=150)
    department: str = Field(min_length=1, max_length=100)
    location: str = Field(min_length=1, max_length=150)

    employment_type: str = Field(
        default="Full-time",
        max_length=50,
    )

    experience: str | None = Field(
        default=None,
        max_length=100,
    )

    salary_range: str | None = Field(
        default=None,
        max_length=100,
    )

    openings: int = Field(default=1, ge=1)

    description: str | None = None
    requirements: str | None = None

    status: str = Field(
        default="Active",
        max_length=30,
    )

    posted_date: date = Field(default_factory=date.today)
    closing_date: date | None = None

    @field_validator("closing_date")
    @classmethod
    def validate_closing_date(cls, value, info):
        posted_date = info.data.get("posted_date")

        if value is not None and posted_date is not None:
            if value < posted_date:
                raise ValueError(
                    "Closing date cannot be earlier than posted date"
                )

        return value


class JobCreate(JobBase):
    pass


class JobUpdate(RecruitmentBase):
    job_title: str | None = Field(
        default=None,
        min_length=1,
        max_length=150,
    )

    department: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )

    location: str | None = Field(
        default=None,
        min_length=1,
        max_length=150,
    )

    employment_type: str | None = Field(
        default=None,
        max_length=50,
    )

    experience: str | None = Field(
        default=None,
        max_length=100,
    )

    salary_range: str | None = Field(
        default=None,
        max_length=100,
    )

    openings: int | None = Field(default=None, ge=1)
    description: str | None = None
    requirements: str | None = None
    status: str | None = Field(default=None, max_length=30)
    posted_date: date | None = None
    closing_date: date | None = None


class JobRead(JobBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )


# ==========================================
# CANDIDATE SCHEMAS
# ==========================================

class CandidateBase(RecruitmentBase):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr

    phone: str | None = Field(
        default=None,
        max_length=20,
    )

    experience: str | None = Field(
        default=None,
        max_length=100,
    )

    skills: str | None = None

    resume_url: str | None = Field(
        default=None,
        max_length=500,
    )


class CandidateCreate(CandidateBase):
    pass


class CandidateUpdate(RecruitmentBase):
    first_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )

    last_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )

    email: EmailStr | None = None

    phone: str | None = Field(
        default=None,
        max_length=20,
    )

    experience: str | None = Field(
        default=None,
        max_length=100,
    )

    skills: str | None = None

    resume_url: str | None = Field(
        default=None,
        max_length=500,
    )


class CandidateRead(CandidateBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )


# ==========================================
# JOB APPLICATION SCHEMAS
# ==========================================

class ApplicationCreate(RecruitmentBase):
    job_id: int = Field(gt=0)
    candidate_id: int = Field(gt=0)
    notes: str | None = None


class ApplicationUpdate(RecruitmentBase):
    status: str | None = Field(
        default=None,
        max_length=40,
    )

    interview_date: datetime | None = None
    notes: str | None = None


class ApplicationRead(RecruitmentBase):
    id: int
    job_id: int
    candidate_id: int
    status: str
    applied_at: datetime
    interview_date: datetime | None
    notes: str | None

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )


# ==========================================
# APPLICATION DETAILS RESPONSE
# ==========================================

class ApplicationDetailRead(ApplicationRead):
    job: JobRead
    candidate: CandidateRead
