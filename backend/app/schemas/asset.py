
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


# ==========================================
# CAMEL CASE CONVERSION
# ==========================================

def to_camel(value: str) -> str:
    first, *remaining = value.split("_")
    return first + "".join(word.capitalize() for word in remaining)


# ==========================================
# ASSET BASE SCHEMA
# ==========================================

class AssetBase(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    category: str = Field(min_length=1, max_length=60)
    assigned_to: str | None = Field(default=None, max_length=150)
    department: str | None = Field(default=None, max_length=100)
    purchase_date: date | None = None
    condition: str = Field(default="Good", max_length=40)
    status: str = Field(default="Available", max_length=30)

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


# ==========================================
# CREATE ASSET SCHEMA
# ==========================================

class AssetCreate(AssetBase):
    pass


# ==========================================
# UPDATE ASSET SCHEMA
# ==========================================

class AssetUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    category: str | None = Field(default=None, min_length=1, max_length=60)
    assigned_to: str | None = Field(default=None, max_length=150)
    department: str | None = Field(default=None, max_length=100)
    purchase_date: date | None = None
    condition: str | None = Field(default=None, max_length=40)
    status: str | None = Field(default=None, max_length=30)

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )

    @field_validator(
        "name",
        "category",
        "condition",
        "status",
    )
    @classmethod
    def validate_required_text_fields(cls, value):
        if value is None:
            raise ValueError("This field cannot be null.")
        return value


# ==========================================
# ASSET RESPONSE SCHEMA
# ==========================================

class AssetRead(AssetBase):
    id: str

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )


# ==========================================
# INVENTORY BASE SCHEMA
# ==========================================

class InventoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    category: str = Field(min_length=1, max_length=80)
    quantity: int = Field(default=0, ge=0)
    minimum: int = Field(default=0, ge=0)
    supplier: str | None = Field(default=None, max_length=150)

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


# ==========================================
# CREATE INVENTORY SCHEMA
# ==========================================

class InventoryCreate(InventoryBase):
    pass


# ==========================================
# UPDATE INVENTORY SCHEMA
# ==========================================

class InventoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    quantity: int | None = Field(default=None, ge=0)
    minimum: int | None = Field(default=None, ge=0)
    supplier: str | None = Field(default=None, max_length=150)

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )

    @field_validator("name", "category")
    @classmethod
    def validate_required_inventory_fields(cls, value):
        if value is None:
            raise ValueError("This field cannot be null.")
        return value


# ==========================================
# INVENTORY RESPONSE SCHEMA
# ==========================================

class InventoryRead(InventoryBase):
    id: str

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )


# ==========================================
# STOCK CHANGE SCHEMA
# ==========================================

class StockChange(BaseModel):
    quantity: int = Field(gt=0)


# ==========================================
# TRANSACTION RESPONSE SCHEMA
# ==========================================

class TransactionRead(BaseModel):
    id: str
    action: str
    item_name: str
    details: str
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )
