from fastapi import APIRouter

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("")
def get_settings():
    return {
        "company_name": "PayFlow Company",
        "currency": "INR",
        "currency_symbol": "₹",
        "country": "India"
    }