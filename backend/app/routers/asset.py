
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc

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


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/assets",
    tags=["Assets & Inventory"],
)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def generate_id(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:10].upper()}"


def add_transaction(
    db: Session,
    action: str,
    item_name: str,
    details: str,
):
    transaction = AssetTransaction(
        id=generate_id("TXN"),
        action=action,
        item_name=item_name,
        details=details,
    )

    db.add(transaction)
    return transaction


def save_changes(db: Session):
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise


# ==========================================
# ASSET & INVENTORY DASHBOARD SUMMARY
# ==========================================

@router.get("/summary")
def get_asset_inventory_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    assets = db.query(Asset).all()
    inventory = db.query(InventoryItem).all()

    total_assets = len(assets)

    assigned_assets = sum(
        1 for asset in assets
        if asset.status.lower() == "assigned"
    )

    available_assets = sum(
        1 for asset in assets
        if asset.status.lower() == "available"
    )

    maintenance_assets = sum(
        1 for asset in assets
        if asset.status.lower() in ["maintenance", "under maintenance"]
    )

    total_inventory_items = len(inventory)

    total_inventory_quantity = sum(
        item.quantity for item in inventory
    )

    low_stock_items = sum(
        1 for item in inventory
        if item.quantity <= item.minimum
    )

    return {
        "totalAssets": total_assets,
        "assigned": assigned_assets,
        "available": available_assets,
        "maintenance": maintenance_assets,
        "totalInventoryItems": total_inventory_items,
        "inventoryItems": total_inventory_quantity,
        "lowStock": low_stock_items,
    }


# ==========================================
# GET ALL ASSETS
# ==========================================

@router.get("/", response_model=list[AssetRead])
def get_assets(
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = db.query(Asset)

    if q:
        search = f"%{q.strip()}%"

        query = query.filter(
            or_(
                Asset.id.ilike(search),
                Asset.name.ilike(search),
                Asset.category.ilike(search),
                Asset.assigned_to.ilike(search),
                Asset.department.ilike(search),
                Asset.status.ilike(search),
            )
        )

    return query.order_by(Asset.name.asc()).all()


# ==========================================
# CREATE NEW ASSET
# ==========================================

@router.post("/", response_model=AssetRead, status_code=201)
def create_asset(
    asset_data: AssetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    asset = Asset(
        id=generate_id("AST"),
        **asset_data.model_dump(),
    )

    db.add(asset)

    add_transaction(
        db=db,
        action="Asset Created",
        item_name=asset.name,
        details=f"New asset created: {asset.name}",
    )

    save_changes(db)
    db.refresh(asset)

    return asset


# ==========================================
# GET ALL INVENTORY ITEMS
# ==========================================

@router.get("/inventory", response_model=list[InventoryRead])
def get_inventory_items(
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = db.query(InventoryItem)

    if q:
        search = f"%{q.strip()}%"

        query = query.filter(
            or_(
                InventoryItem.id.ilike(search),
                InventoryItem.name.ilike(search),
                InventoryItem.category.ilike(search),
                InventoryItem.supplier.ilike(search),
            )
        )

    return query.order_by(InventoryItem.name.asc()).all()


# ==========================================
# CREATE INVENTORY ITEM
# ==========================================

@router.post(
    "/inventory",
    response_model=InventoryRead,
    status_code=201,
)
def create_inventory_item(
    item_data: InventoryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    item = InventoryItem(
        id=generate_id("INV"),
        **item_data.model_dump(),
    )

    db.add(item)

    add_transaction(
        db=db,
        action="Inventory Created",
        item_name=item.name,
        details=f"Inventory item created with quantity {item.quantity}",
    )

    save_changes(db)
    db.refresh(item)

    return item


# ==========================================
# STOCK IN
# ==========================================

@router.post(
    "/inventory/{item_id}/stock-in",
    response_model=InventoryRead,
)
def stock_in(
    item_id: str,
    stock_data: StockChange,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    item = (
        db.query(InventoryItem)
        .filter(InventoryItem.id == item_id)
        .with_for_update()
        .first()
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Inventory item not found",
        )

    item.quantity += stock_data.quantity

    add_transaction(
        db=db,
        action="Stock In",
        item_name=item.name,
        details=f"Added {stock_data.quantity} units. New stock: {item.quantity}",
    )

    save_changes(db)
    db.refresh(item)

    return item


# ==========================================
# STOCK OUT
# ==========================================

@router.post(
    "/inventory/{item_id}/stock-out",
    response_model=InventoryRead,
)
def stock_out(
    item_id: str,
    stock_data: StockChange,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    item = (
        db.query(InventoryItem)
        .filter(InventoryItem.id == item_id)
        .with_for_update()
        .first()
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Inventory item not found",
        )

    if item.quantity < stock_data.quantity:
        raise HTTPException(
            status_code=400,
            detail="Insufficient stock available",
        )

    item.quantity -= stock_data.quantity

    add_transaction(
        db=db,
        action="Stock Out",
        item_name=item.name,
        details=f"Removed {stock_data.quantity} units. Remaining stock: {item.quantity}",
    )

    save_changes(db)
    db.refresh(item)

    return item


# ==========================================
# UPDATE INVENTORY ITEM
# ==========================================

@router.put(
    "/inventory/{item_id}",
    response_model=InventoryRead,
)
def update_inventory_item(
    item_id: str,
    item_data: InventoryUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    item = (
        db.query(InventoryItem)
        .filter(InventoryItem.id == item_id)
        .first()
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Inventory item not found",
        )

    update_data = item_data.model_dump(exclude_unset=True)

    for field in ("name", "category", "quantity", "minimum"):
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null",
            )

    old_quantity = item.quantity

    for field, value in update_data.items():
        setattr(item, field, value)

    if item.quantity != old_quantity:
        difference = item.quantity - old_quantity

        add_transaction(
            db=db,
            action="Stock Adjustment",
            item_name=item.name,
            details=(
                f"Stock adjusted by {difference}. "
                f"Previous stock: {old_quantity}. "
                f"New stock: {item.quantity}"
            ),
        )
    else:
        add_transaction(
            db=db,
            action="Inventory Updated",
            item_name=item.name,
            details=f"Inventory details updated for {item.name}",
        )

    save_changes(db)
    db.refresh(item)

    return item


# ==========================================
# DELETE INVENTORY ITEM
# ==========================================

@router.delete("/inventory/{item_id}")
def delete_inventory_item(
    item_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    item = (
        db.query(InventoryItem)
        .filter(InventoryItem.id == item_id)
        .first()
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Inventory item not found",
        )

    item_name = item.name

    add_transaction(
        db=db,
        action="Inventory Deleted",
        item_name=item_name,
        details=f"Inventory item deleted: {item_name}",
    )

    db.delete(item)
    save_changes(db)

    return {
        "message": "Inventory item deleted successfully",
        "id": item_id,
    }


# ==========================================
# GET TRANSACTION HISTORY
# ==========================================

@router.get(
    "/transactions",
    response_model=list[TransactionRead],
)
def get_transactions(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return (
        db.query(AssetTransaction)
        .order_by(desc(AssetTransaction.created_at))
        .all()
    )


# ==========================================
# GET SINGLE ASSET
# ==========================================

@router.get("/{asset_id}", response_model=AssetRead)
def get_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    asset = (
        db.query(Asset)
        .filter(Asset.id == asset_id)
        .first()
    )

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found",
        )

    return asset


# ==========================================
# UPDATE ASSET
# ==========================================

@router.put("/{asset_id}", response_model=AssetRead)
def update_asset(
    asset_id: str,
    asset_data: AssetUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    asset = (
        db.query(Asset)
        .filter(Asset.id == asset_id)
        .first()
    )

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found",
        )

    update_data = asset_data.model_dump(exclude_unset=True)

    for field in ("name", "category", "condition", "status"):
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null",
            )

    for field, value in update_data.items():
        setattr(asset, field, value)

    add_transaction(
        db=db,
        action="Asset Updated",
        item_name=asset.name,
        details=f"Asset details updated: {asset.name}",
    )

    save_changes(db)
    db.refresh(asset)

    return asset


# ==========================================
# DELETE ASSET
# ==========================================

@router.delete("/{asset_id}")
def delete_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    asset = (
        db.query(Asset)
        .filter(Asset.id == asset_id)
        .first()
    )

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found",
        )

    asset_name = asset.name

    add_transaction(
        db=db,
        action="Asset Deleted",
        item_name=asset_name,
        details=f"Asset deleted: {asset_name}",
    )

    db.delete(asset)
    save_changes(db)

    return {
        "message": "Asset deleted successfully",
        "id": asset_id,
    }
