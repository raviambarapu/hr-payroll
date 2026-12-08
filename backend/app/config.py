
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


# ==========================================
# BACKEND DIRECTORY
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent


# ==========================================
# APPLICATION SETTINGS
# ==========================================

class Settings(BaseSettings):

    # --------------------------------------
    # DATABASE CONFIGURATION
    # --------------------------------------

    database_url: str

    # --------------------------------------
    # JWT AUTHENTICATION CONFIGURATION
    # --------------------------------------

    jwt_secret_key: str

    jwt_algorithm: str = "HS256"

    access_token_expire_minutes: int = 30

    # --------------------------------------
    # CORS CONFIGURATION
    # --------------------------------------

    cors_origins: str = "http://localhost:5173"

    # --------------------------------------
    # APPLICATION INFORMATION
    # --------------------------------------

    app_name: str = "PayFlow HR & Payroll API"

    app_version: str = "1.0.0"

    debug: bool = False

    # --------------------------------------
    # PYDANTIC SETTINGS CONFIGURATION
    # --------------------------------------

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )


# ==========================================
# SETTINGS INSTANCE
# ==========================================

settings = Settings()


# ==========================================
# CORS ORIGINS HELPER
# ==========================================

def get_cors_origins() -> list[str]:

    origins = settings.cors_origins

    return [
        origin.strip()
        for origin in origins.split(",")
        if origin.strip()
    ]
