from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend import models, schemas, database
from backend.routers.auth import get_current_user
from datetime import datetime

router = APIRouter(
    prefix="/settlements",
    tags=["settlements"]
)

@router.post("/", response_model=schemas.Settlement)
def create_settlement(settlement: schemas.SettlementCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    # 1. Validate Group
    group = db.query(models.Group).filter(models.Group.id == settlement.group_id).first()
    if not group:
         raise HTTPException(status_code=404, detail="Group not found")
    
    if current_user not in group.members:
        raise HTTPException(status_code=403, detail="Not authorized")

    # 2. Create Settlement
    new_settlement = models.Settlement(
        group_id=settlement.group_id,
        payer_id=current_user.id,
        payee_id=settlement.payee_id,
        amount=settlement.amount,
        currency=settlement.currency,
        date=settlement.date or datetime.utcnow()
    )
    db.add(new_settlement)
    db.flush() 

    # 3. Log Activity
    payee = db.query(models.User).filter(models.User.id == settlement.payee_id).first()
    payee_name = payee.username if payee else "someone"
    
    log = models.ActivityLog(
        group_id=group.id,
        user_id=current_user.id,
        action="SETTLED_UP",
        target_id=new_settlement.id,
        target_type="SETTLEMENT",
        details=f"paid {payee_name} ${settlement.amount}"
    )
    db.add(log)
    
    db.commit()
    db.refresh(new_settlement)
    return new_settlement
