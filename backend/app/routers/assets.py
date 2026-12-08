
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.auth import get_current_user

from app.models.asset import (
    Asset,
    InventoryItem,
    AssetTransaction,
)

from app.schemas.asset import (
    AssetCreate,
    AssetUpdate,
    AssetRead,
    InventoryCreate,
    InventoryUpdate,
    InventoryRead,
    StockChange,
    TransactionRead,
)


router = APIRouter(
    prefix="/assets",
    tags=["Asset & Inventory Management"]
)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def generate_id(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:10].upper()}"


def add_transaction(db, action, item_name, details):
    transaction = AssetTransaction(
        id=generate_id("TR"),
        action=action,
        item_name=item_name,
        details=details,
    )
    db.add(transaction)


def commit_changes(db):
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise


# ==========================================
# ASSET AND INVENTORY SUMMARY
# ==========================================

@router.get("/summary")
def get_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    total_assets = db.query(Asset).count()

    assigned = db.query(Asset).filter(
        Asset.status == "Assigned"
    ).count()

    available = db.query(Asset).filter(
        Asset.status == "Available"
    ).count()

    maintenance = db.query(Asset).filter(
        Asset.status == "Maintenance"
    ).count()

    inventory_count = db.query(InventoryItem).count()

    total_quantity = sum(
        row[0] for row in db.query(
            InventoryItem.quantity
        ).all()
    )

    low_stock = db.query(InventoryItem).filter(
        InventoryItem.quantity <= InventoryItem.minimum
    ).count()

    return {
        "totalAssets": total_assets,
        "assigned": assigned,
        "available": available,
        "maintenance": maintenance,
        "totalInventoryItems": inventory_count,
        "inventoryItems": total_quantity,
        "lowStock": low_stock,
    }


# ==========================================
# GET ALL ASSETS
# ==========================================

@router.get("", response_model=list[AssetRead])
def get_assets(
    q: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Asset)

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Asset.id.ilike(pattern),
                Asset.name.ilike(pattern),
                Asset.category.ilike(pattern),
                Asset.assigned_to.ilike(pattern),
                Asset.department.ilike(pattern),
                Asset.condition.ilike(pattern),
                Asset.status.ilike(pattern),
            )
        )

    return query.order_by(Asset.name.asc()).all()


# ==========================================
# CREATE ASSET
# ==========================================

@router.post(
    "",
    response_model=AssetRead,
    status_code=status.HTTP_201_CREATED
)
def create_asset(
    payload: AssetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    asset = Asset(
        id=generate_id("AST"),
        **payload.model_dump()
    )

    db.add(asset)

    add_transaction(
        db,
        "Added",
        asset.name,
        "New asset registered."
    )

    commit_changes(db)
    db.refresh(asset)

    return asset


# ==========================================
# GET ALL INVENTORY
# ==========================================

@router.get("/inventory", response_model=list[InventoryRead])
def get_inventory(
    q: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(InventoryItem)

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                InventoryItem.id.ilike(pattern),
                InventoryItem.name.ilike(pattern),
                InventoryItem.category.ilike(pattern),
                InventoryItem.supplier.ilike(pattern),
            )
        )

    return query.order_by(InventoryItem.name.asc()).all()


# ==========================================
# CREATE INVENTORY
# ==========================================

@router.post(
    "/inventory",
    response_model=InventoryRead,
    status_code=status.HTTP_201_CREATED
)
def create_inventory(
    payload: InventoryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    item = InventoryItem(
        id=generate_id("INV"),
        **payload.model_dump()
    )

    db.add(item)

    add_transaction(
        db,
        "Added",
        item.name,
        f"Initial stock: {item.quantity}"
    )

    commit_changes(db)
    db.refresh(item)

    return item


# ==========================================
# STOCK IN
# ==========================================

@router.post("/inventory/{item_id}/stock-in")
def stock_in(
    item_id: str,
    payload: StockChange,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    item = (
        db.query(InventoryItem)
        .filter(InventoryItem.id == item_id)
        .with_for_update()
        .first()
    )

    if not item:
        raise HTTPException(404, "Inventory item not found.")

    item.quantity += payload.quantity

    add_transaction(
        db,
        "Stock In",
        item.name,
        f"Added {payload.quantity} units. New quantity: {item.quantity}"
    )

    commit_changes(db)
    db.refresh(item)

    return {
        "success": True,
        "message": "Stock added successfully.",
        "item": InventoryRead.model_validate(item).model_dump(by_alias=True)
    }


# ==========================================
# STOCK OUT
# ==========================================

@router.post("/inventory/{item_id}/stock-out")
def stock_out(
    item_id: str,
    payload: StockChange,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    item = (
        db.query(InventoryItem)
        .filter(InventoryItem.id == item_id)
        .with_for_update()
        .first()
    )

    if not item:
        raise HTTPException(404, "Inventory item not found.")

    if item.quantity < payload.quantity:
        raise HTTPException(400, "Insufficient stock available.")

    item.quantity -= payload.quantity

    add_transaction(
        db,
        "Stock Out",
        item.name,
        f"Removed {payload.quantity} units. Remaining: {item.quantity}"
    )

    commit_changes(db)
    db.refresh(item)

    return {
        "success": True,
        "message": "Stock removed successfully.",
        "item": InventoryRead.model_validate(item).model_dump(by_alias=True)
    }


# ==========================================
# UPDATE INVENTORY
# ==========================================

@router.put(
    "/inventory/{item_id}",
    response_model=InventoryRead
)
def update_inventory(
    item_id: str,
    payload: InventoryUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    item = db.query(InventoryItem).filter(
        InventoryItem.id == item_id
    ).first()

    if not item:
        raise HTTPException(404, "Inventory item not found.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, value)

    add_transaction(
        db,
        "Updated",
        item.name,
        "Inventory details updated."
    )

    commit_changes(db)
    db.refresh(item)

    return item


# ==========================================
# DELETE INVENTORY
# ==========================================

@router.delete("/inventory/{item_id}")
def delete_inventory(
    item_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    item = db.query(InventoryItem).filter(
        InventoryItem.id == item_id
    ).first()

    if not item:
        raise HTTPException(404, "Inventory item not found.")

    add_transaction(
        db,
        "Deleted",
        item.name,
        "Inventory item deleted."
    )

    db.delete(item)
    commit_changes(db)

    return {
        "success": True,
        "message": "Inventory item deleted successfully."
    }


# ==========================================
# TRANSACTION HISTORY
# ==========================================

@router.get(
    "/transactions",
    response_model=list[TransactionRead]
)
def get_transactions(
    q: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(AssetTransaction)

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                AssetTransaction.id.ilike(pattern),
                AssetTransaction.action.ilike(pattern),
                AssetTransaction.item_name.ilike(pattern),
                AssetTransaction.details.ilike(pattern),
            )
        )

    return (
        query
        .order_by(AssetTransaction.created_at.desc())
        .limit(200)
        .all()
    )


# ==========================================
# GET ASSET BY ID
# ==========================================

@router.get("/{asset_id}", response_model=AssetRead)
def get_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    asset = db.query(Asset).filter(
        Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(404, "Asset not found.")

    return asset


# ==========================================
# UPDATE ASSET
# ==========================================

@router.put("/{asset_id}", response_model=AssetRead)
def update_asset(
    asset_id: str,
    payload: AssetUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    asset = db.query(Asset).filter(
        Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(404, "Asset not found.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(asset, field, value)

    add_transaction(
        db,
        "Updated",
        asset.name,
        "Asset details updated."
    )

    commit_changes(db)
    db.refresh(asset)

    return asset


# ==========================================
# DELETE ASSET
# ==========================================

@router.delete("/{asset_id}")
def delete_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    asset = db.query(Asset).filter(
        Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(404, "Asset not found.")

    add_transaction(
        db,
        "Deleted",
        asset.name,
        "Asset removed from register."
    )

    db.delete(asset)
    commit_changes(db)

    return {
        "success": True,
        "message": "Asset deleted successfully."
    }
