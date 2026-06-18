from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend import models, schemas, database
from backend import models, schemas, database
from backend.routers.auth import get_current_user
from datetime import datetime

router = APIRouter(
    prefix="/expenses",
    tags=["expenses"]
)

@router.post("/", response_model=schemas.Expense)
def create_expense(expense: schemas.ExpenseCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    # 1. Validate Group
    group = db.query(models.Group).filter(models.Group.id == expense.group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    if current_user not in group.members:
        raise HTTPException(status_code=403, detail="You must be a member of the group to add an expense")

    # 2. Logic for Splits
    # EQUAL: Split among provided users (subset) or all members if empty (legacy behavior, though frontend should send full list now)
    if expense.split_type == "EQUAL":
        target_users = []
        if expense.splits and len(expense.splits) > 0:
             # Validate users are in group
             group_member_ids = [m.id for m in group.members]
             for s in expense.splits:
                 if s.user_id not in group_member_ids:
                     raise HTTPException(status_code=400, detail=f"User {s.user_id} not in group")
             target_users = expense.splits
        else:
            # Fallback for minimal payload: all members
            target_users = [schemas.ExpenseSplitBase(user_id=m.id, amount_owed=0) for m in group.members]

        if not target_users:
             raise HTTPException(status_code=400, detail="No users selected for split")

        split_amount = round(expense.amount / len(target_users), 2)
        
        # Re-calculate to handle penny rounding
        # Give the remainder to the first person (arbitrary but simple)
        total_calculated = split_amount * len(target_users)
        remainder = round(expense.amount - total_calculated, 2)
        
        expense.splits = []
        for i, user_split in enumerate(target_users):
            amt = split_amount
            if i == 0:
                amt += remainder
            
            expense.splits.append(schemas.ExpenseSplitBase(
                user_id=user_split.user_id,
                amount_owed=round(amt, 2)
            ))

    # EXACT: Validate sum equals total
    elif expense.split_type == "EXACT":
        if not expense.splits:
            raise HTTPException(status_code=400, detail="Splits required for EXACT mode")
            
        total_split = sum(s.amount_owed for s in expense.splits)
        if abs(total_split - expense.amount) > 0.05: # Strict tolerance
             raise HTTPException(status_code=400, detail=f"Splits total ({total_split}) must equal expense amount ({expense.amount})")

    # PERCENTAGE: Validate sum equals 100
    elif expense.split_type == "PERCENTAGE":
        if not expense.splits:
            raise HTTPException(status_code=400, detail="Splits required for PERCENTAGE mode")
            
        total_percent = sum(s.percentage for s in expense.splits if s.percentage is not None)
        if abs(total_percent - 100.0) > 0.1:
             raise HTTPException(status_code=400, detail=f"Percentages must equal 100% (got {total_percent}%)")
             
        # Calculate amounts
        for s in expense.splits:
            s.amount_owed = round(expense.amount * (s.percentage / 100.0), 2)
            
        # Fix rounding on amounts so they verify later logic (though we rely on the calc above)
        # We might have a penny drift, but let's check exactness
        total_calc = sum(s.amount_owed for s in expense.splits)
        diff = round(expense.amount - total_calc, 2)
        if diff != 0 and expense.splits:
             expense.splits[0].amount_owed += diff

    # 3. Create Expense Record
    new_expense = models.Expense(
        description=expense.description,
        amount=expense.amount,
        currency=expense.currency,
        date=expense.date or datetime.utcnow(),
        category=expense.category,
        notes=expense.notes,
        receipt_url=expense.receipt_url,
        split_type=expense.split_type,
        group_id=expense.group_id,
        payer_id=current_user.id
    )
    db.add(new_expense)
    db.commit()
    db.refresh(new_expense) # Get ID

    # 3b. Log Activity
    log = models.ActivityLog(
        group_id=group.id,
        user_id=current_user.id,
        action="ADDED_EXPENSE",
        target_id=new_expense.id,
        target_type="EXPENSE",
        details=f"added '{expense.description}' for ${expense.amount}"
    )
    db.add(log)

    # 4. Create Splits
    for split_data in expense.splits:
        split = models.ExpenseSplit(
            expense_id=new_expense.id,
            user_id=split_data.user_id,
            amount_owed=split_data.amount_owed,
            percentage=split_data.percentage,
            shares=split_data.shares
        )
        db.add(split)
    
    db.commit()
    db.refresh(new_expense)
    return new_expense

@router.get("/group/{group_id}", response_model=List[schemas.Expense])
def read_group_expenses(group_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not group:
         raise HTTPException(status_code=404, detail="Group not found")
    
    if current_user not in group.members:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    return group.expenses

@router.delete("/{expense_id}")
def delete_expense(expense_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    if expense.payer_id != current_user.id:
         # Check if admin/group creator? For now strict ownership.
         raise HTTPException(status_code=403, detail="Only the payer can delete this expense")

    db.delete(expense)
    db.commit()
    return {"detail": "Expense deleted"}

@router.put("/{expense_id}", response_model=schemas.Expense)
def update_expense(expense_id: int, expense_data: schemas.ExpenseCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    # 1. Fetch existing expense
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    if expense.payer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the payer can edit this expense")

    # 2. Validate Group
    group = db.query(models.Group).filter(models.Group.id == expense_data.group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Target group not found")
        
    # 3. Logic for Splits (Copied from Create - effectively replacing logic)
    # Ideally refactor this into a service function, but for now inline to ensure identical behavior
    
    final_splits = []
    
    if expense_data.split_type == "EQUAL":
        target_users = []
        if expense_data.splits and len(expense_data.splits) > 0:
             # Validate users
             group_member_ids = [m.id for m in group.members]
             for s in expense_data.splits:
                 if s.user_id not in group_member_ids:
                     raise HTTPException(status_code=400, detail=f"User {s.user_id} not in group")
             target_users = expense_data.splits
        else:
            target_users = [schemas.ExpenseSplitBase(user_id=m.id, amount_owed=0) for m in group.members]

        if not target_users:
             raise HTTPException(status_code=400, detail="No users selected for split")

        split_amount = round(expense_data.amount / len(target_users), 2)
        total_calculated = split_amount * len(target_users)
        remainder = round(expense_data.amount - total_calculated, 2)
        
        for i, user_split in enumerate(target_users):
            amt = split_amount
            if i == 0:
                amt += remainder
            final_splits.append(schemas.ExpenseSplitBase(
                user_id=user_split.user_id,
                amount_owed=round(amt, 2)
            ))

    elif expense_data.split_type == "EXACT":
        if not expense_data.splits:
            raise HTTPException(status_code=400, detail="Splits required for EXACT mode") 
        total_split = sum(s.amount_owed for s in expense_data.splits)
        if abs(total_split - expense_data.amount) > 0.05:
             raise HTTPException(status_code=400, detail=f"Splits total ({total_split}) must equal expense amount ({expense_data.amount})")
        final_splits = expense_data.splits

    elif expense_data.split_type == "PERCENTAGE":
        if not expense_data.splits:
            raise HTTPException(status_code=400, detail="Splits required for PERCENTAGE mode")
        total_percent = sum(s.percentage for s in expense_data.splits if s.percentage is not None)
        if abs(total_percent - 100.0) > 0.1:
             raise HTTPException(status_code=400, detail=f"Percentages must equal 100% (got {total_percent}%)")
        
        for s in expense_data.splits:
            s.amount_owed = round(expense_data.amount * (s.percentage / 100.0), 2)
            final_splits.append(s)
            
        # Fix rounding
        total_calc = sum(s.amount_owed for s in final_splits)
        diff = round(expense_data.amount - total_calc, 2)
        if diff != 0 and final_splits:
             final_splits[0].amount_owed += diff

    # 4. Apply Updates
    expense.description = expense_data.description
    expense.amount = expense_data.amount
    expense.currency = expense_data.currency
    expense.date = expense_data.date or datetime.utcnow()
    expense.category = expense_data.category
    expense.notes = expense_data.notes
    expense.split_type = expense_data.split_type
    
    # 5. Replace Splits
    # Delete old
    db.query(models.ExpenseSplit).filter(models.ExpenseSplit.expense_id == expense.id).delete()
    
    # Add new
    for split_data in final_splits:
        split = models.ExpenseSplit(
            expense_id=expense.id,
            user_id=split_data.user_id,
            amount_owed=split_data.amount_owed,
            percentage=split_data.percentage,
            shares=split_data.shares
        )
        db.add(split)

    db.commit()
    db.refresh(expense)
    return expense
