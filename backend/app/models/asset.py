
from datetime import date, datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    Date,
    DateTime,
    CheckConstraint,
    Index,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


# ==========================================
# ASSET MODEL
# ==========================================

class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[str] = mapped_column(
        String(30),
        primary_key=True,
        index=True,
    )

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(60),
        nullable=False,
    )

    assigned_to: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    department: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    purchase_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    condition: Mapped[str] = mapped_column(
        String(40),
        default="Good",
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="Available",
        nullable=False,
    )


# ==========================================
# INVENTORY ITEM MODEL
# ==========================================

class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id: Mapped[str] = mapped_column(
        String(30),
        primary_key=True,
        index=True,
    )

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(80),
        nullable=False,
    )

    quantity: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    minimum: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    supplier: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    __table_args__ = (
        CheckConstraint(
            "quantity >= 0",
            name="ck_inventory_quantity_nonnegative",
        ),
        CheckConstraint(
            "minimum >= 0",
            name="ck_inventory_minimum_nonnegative",
        ),
    )


# ==========================================
# ASSET TRANSACTION MODEL
# ==========================================

class AssetTransaction(Base):
    __tablename__ = "asset_transactions"

    id: Mapped[str] = mapped_column(
        String(40),
        primary_key=True,
        index=True,
    )

    action: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
    )

    item_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    details: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (
        Index(
            "ix_asset_transactions_created_at",
            "created_at",
        ),
    )
