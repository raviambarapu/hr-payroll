from fastapi import APIRouter
router = APIRouter(prefix="/reports", tags=["Reports"])
@router.get("/payroll")
def payroll_report():
    return {"items": [], "message": "Payroll report endpoint scaffolded."}
