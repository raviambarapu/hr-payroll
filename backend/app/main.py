
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings as app_settings
from app.routers import auth

# Import all models so SQLAlchemy registers their tables
from app import models  # noqa: F401

# Import API routers
from app.routers import (
    dashboard,
    employees,
    departments,
    attendance,
    leaves,
    payroll,
    payslips,
    reports,
    settings as settings_api,
)

# Create FastAPI application
app = FastAPI(
    title="PayFlow HR & Payroll API",
    description="HR and payroll management API with public registration and login.",
    version="1.0.0",
)

# Configure CORS
cors_origins = [
    origin.strip()
    for origin in app_settings.cors_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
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
]

for router in routers:
    app.include_router(router, prefix="/api")


# Root endpoint
@app.get("/")
def root():
    return {
        "message": "PayFlow HR & Payroll API is running",
        "status": "success",
    }


# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "PayFlow HR & Payroll API",
    }
