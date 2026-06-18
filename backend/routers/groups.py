from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid
from backend import models, schemas, database
from backend.routers.auth import get_current_user

router = APIRouter(
    prefix="/groups",
    tags=["groups"]
)

def generate_invite_code():
    return str(uuid.uuid4())[:8]

@router.post("/", response_model=schemas.Group)
def create_group(group: schemas.GroupCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    new_group = models.Group(
        name=group.name,
        description=group.description,
        category=group.category,
        cover_photo_url=group.cover_photo_url,
        invite_code=generate_invite_code(),
        creator_id=current_user.id
    )
    new_group.members.append(current_user)
    db.add(new_group)
    db.commit()
    db.refresh(new_group)
    return new_group

@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_group(group_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    # Permission Check: Only creator can delete
    if group.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the group creator can delete this group")

    # Delete associated data (if no cascade in DB, we do it manually or rely on ORM cascade if configured)
    # For now, simplest is to let DB constraints handle it, or manual delete. 
    # Since we didn't add ON DELETE CASCADE in `models.py` explicitly for all rels, we might hit constraint errors.
    # Safe approach: Delete ActivityLogs, Settlements, Expenses first.
    
    db.query(models.ActivityLog).filter(models.ActivityLog.group_id == group_id).delete()
    db.query(models.Settlement).filter(models.Settlement.group_id == group_id).delete()
    
    # Expenses have ForeignKeys to Group. And ExpenseSplits to Expenses.
    expenses = db.query(models.Expense).filter(models.Expense.group_id == group_id).all()
    for exp in expenses:
        db.delete(exp) # This should trigger cascade delete for Splits if configured in ORM
        
    # Remove members association (Many-to-Many)
    group.members = []
    
    db.delete(group)
    db.commit()
    return None

@router.get("/", response_model=List[schemas.Group])
def read_users_groups(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    return current_user.groups

@router.post("/join", response_model=schemas.Group)
def join_group_via_code(invite_code: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    group = db.query(models.Group).filter(models.Group.invite_code == invite_code).first()
    if not group:
        raise HTTPException(status_code=404, detail="Invalid invite code")
    
    if current_user in group.members:
        return group # idempotent
        
    group.members.append(current_user)
    db.commit()
    db.refresh(group)
    return group

# Add member by username (legacy/direct method)
@router.get("/{group_id}/activity", response_model=List[schemas.ActivityLog])
def read_group_activity(group_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not group:
         raise HTTPException(status_code=404, detail="Group not found")
    
    if current_user not in group.members:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    return group.activity_logs
@router.post("/{group_id}/add_member", response_model=schemas.Group)
def add_member(group_id: int, username: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not group:
         raise HTTPException(status_code=404, detail="Group not found")
    
    if current_user not in group.members:
         raise HTTPException(status_code=403, detail="Not authorized")

    user_to_add = db.query(models.User).filter(models.User.username == username).first()
    if not user_to_add:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user_to_add not in group.members:
        group.members.append(user_to_add)
        db.commit()
        
    db.refresh(group)
    return group

def calculate_group_debts(group):
    # 1. Calculate Net Balances
    balances = {member.id: 0.0 for member in group.members}

    # Process Expenses
    for expense in group.expenses:
        payer_id = expense.payer_id
        for split in expense.splits:
            if split.user_id != payer_id:
                balances[payer_id] += split.amount_owed
                balances[split.user_id] -= split.amount_owed

    # Process Settlements
    for settlement in group.settlements:
        balances[settlement.payer_id] += settlement.amount
        balances[settlement.payee_id] -= settlement.amount

    # 2. Simplify Debts (Greedy Algorithm)
    debtors = []
    creditors = []
    
    for uid, amount in balances.items():
        amount = round(amount, 2)
        if amount < -0.01:
            debtors.append({'id': uid, 'amount': amount})
        elif amount > 0.01:
            creditors.append({'id': uid, 'amount': amount})
            
    debtors.sort(key=lambda x: x['amount'])
    creditors.sort(key=lambda x: x['amount'], reverse=True)
    
    debts = []
    i = 0 
    j = 0 
    
    while i < len(debtors) and j < len(creditors):
        debtor = debtors[i]
        creditor = creditors[j]
        
        amount = min(abs(debtor['amount']), creditor['amount'])
        
        if amount > 0.01:
            debts.append({
                "from_id": debtor['id'],
                "to_id": creditor['id'],
                "amount": round(amount, 2),
                "currency": group.currency or "USD"
            })
        
        debtor['amount'] += amount
        creditor['amount'] -= amount
        
        if abs(debtor['amount']) < 0.01:
            i += 1
        if creditor['amount'] < 0.01:
            j += 1
            
    # Enrich
    enriched_debts = []
    for debt in debts:
        from_user = next((m for m in group.members if m.id == debt['from_id']), None)
        to_user = next((m for m in group.members if m.id == debt['to_id']), None)
        
        if from_user and to_user:
            enriched_debts.append({
                "from_id": debt['from_id'],
                "from_username": from_user.username,
                "to_id": debt['to_id'],
                "to_username": to_user.username,
                "amount": debt['amount'],
                "currency": debt['currency'],
                "group_id": group.id,
                "group_name": group.name
            })
            
    return enriched_debts

@router.get("/{group_id}/debts")
def get_group_debts(group_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not group:
         raise HTTPException(status_code=404, detail="Group not found")
    
    if current_user not in group.members:
        raise HTTPException(status_code=403, detail="Not authorized")

    return calculate_group_debts(group)

@router.get("/all/my_debts")
def get_my_debts(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    # Aggregates debts across ALL groups for the current user
    all_debts = []
    for group in current_user.groups:
        group_debts = calculate_group_debts(group)
        for debt in group_debts:
            if debt['from_id'] == current_user.id or debt['to_id'] == current_user.id:
                all_debts.append(debt)
    return all_debts
