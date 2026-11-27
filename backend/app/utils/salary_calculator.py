from decimal import Decimal

def calculate_salary(basic, hra=0, allowances=0, bonus=0, deductions=0):
    gross = sum(Decimal(str(v)) for v in (basic, hra, allowances, bonus))
    total_deductions = Decimal(str(deductions))
    net = gross - total_deductions
    return {
        "gross_salary": gross,
        "total_deductions": total_deductions,
        "net_salary": net,
    }
