
from decimal import Decimal, ROUND_HALF_UP


CENT = Decimal("0.01")


def to_decimal(value):
    return Decimal(str(value or 0))


def calculate_salary(
    basic,
    hra=0,
    allowances=0,
    bonus=0,
    pf=0,
    esi=0,
    professional_tax=0,
    tds=0,
    other_deductions=0
):
    basic = to_decimal(basic)
    hra = to_decimal(hra)
    allowances = to_decimal(allowances)
    bonus = to_decimal(bonus)

    pf = to_decimal(pf)
    esi = to_decimal(esi)
    professional_tax = to_decimal(professional_tax)
    tds = to_decimal(tds)
    other_deductions = to_decimal(other_deductions)

    earnings = [basic, hra, allowances, bonus]

    deductions = [
        pf,
        esi,
        professional_tax,
        tds,
        other_deductions
    ]

    if any(value < 0 for value in earnings + deductions):
        raise ValueError(
            "Salary components cannot be negative."
        )

    gross = sum(earnings, Decimal("0.00"))

    total_deductions = sum(
        deductions,
        Decimal("0.00")
    )

    if total_deductions > gross:
        raise ValueError(
            "Total deductions cannot exceed gross salary."
        )

    net = gross - total_deductions

    def rounded(value):
        return value.quantize(
            CENT,
            rounding=ROUND_HALF_UP
        )

    return {
        "basic_salary": rounded(basic),
        "hra": rounded(hra),
        "allowances": rounded(allowances),
        "bonus": rounded(bonus),
        "gross_salary": rounded(gross),
        "pf": rounded(pf),
        "esi": rounded(esi),
        "professional_tax": rounded(professional_tax),
        "tds": rounded(tds),
        "other_deductions": rounded(other_deductions),
        "total_deductions": rounded(total_deductions),
        "net_salary": rounded(net)
    }
