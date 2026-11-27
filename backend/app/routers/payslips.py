from fastapi import APIRouter
router = APIRouter(prefix="/payslips", tags=["Payslips"])
@router.get("")
def list_payslips():
    return {"items": [], "message": "Payslip endpoints scaffolded; add PDF generation and download routes here."}
