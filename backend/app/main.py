
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings, get_cors_origins
from app.database import engine

# Import models so SQLAlchemy registers all database tables
from app import models  # noqa: F401

# Import API routers
from app.routers import (
    auth,
    dashboard,
    employees,
    departments,
    attendance,
    leaves,
    payroll,
    payslips,
    reports,
    settings as settings_api,
    search,
    assets,
    recruitment,
    timesheets,
    documents,
)


# ==========================================
# LOGGING CONFIGURATION
# ==========================================

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger(__name__)


# ==========================================
# CREATE FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title=settings.app_name,
    description=(
        "HR and Payroll Management API "
        "with employee management, attendance, "
        "leave management, payroll, payslips, "
        "asset and inventory management, "
        "recruitment, timesheets, documents management, "
        "reports and global search."
    ),
    version=settings.app_version,
    debug=settings.debug,
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# REGISTER API ROUTERS
# ==========================================

routers = [
    auth.router,
    dashboard.router,
    employees.router,
    departments.router,
    attendance.router,
    leaves.router,
    payroll.router,
    payslips.router,
    reports.router,
    settings_api.router,
    search.router,
    assets.router,
    recruitment.router,
    timesheets.router,
    documents.router,
]

for api_router in routers:
    app.include_router(
        api_router,
        prefix="/api",
    )


# ==========================================
# ROOT ENDPOINT
# ==========================================

@app.get("/", tags=["Application"])
def root():
    return {
        "message": f"{settings.app_name} is running",
        "status": "success",
        "version": settings.app_version,
    }


# ==========================================
# APPLICATION HEALTH CHECK
# ==========================================

@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "application": settings.app_name,
        "version": settings.app_version,
    }


# ==========================================
# DATABASE HEALTH CHECK
# ==========================================

@app.get("/health/database", tags=["Health"])
def database_health_check():

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected",
        }

    except SQLAlchemyError as error:

        logger.exception(
            "Database health check failed: %s",
            error
        )

        raise HTTPException(
            status_code=503,
            detail={
                "status": "unhealthy",
                "database": "disconnected",
            }
        )


# ==========================================
# APPLICATION SHUTDOWN
# ==========================================

@app.on_event("shutdown")
def shutdown_event():

    logger.info("Shutting down %s", settings.app_name)

    engine.dispose()
