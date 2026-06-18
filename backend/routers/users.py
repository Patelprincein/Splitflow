from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend import models, schemas, database
from backend.routers.auth import get_current_user

router = APIRouter(
    prefix="/users",
    tags=["users"]
)

@router.get("/me", response_model=schemas.User)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@router.get("/search", response_model=List[schemas.User])
def search_users(q: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    """Search users by username to add to groups"""
    if len(q) < 3:
        return []
    users = db.query(models.User).filter(models.User.username.contains(q)).limit(10).all()
    return users

@router.put("/me", response_model=schemas.User)
def update_user_profile(user_update: schemas.UserUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    current_user.currency = user_update.currency or current_user.currency
    current_user.avatar_url = user_update.avatar_url or current_user.avatar_url
    current_user.timezone = user_update.timezone or current_user.timezone
    
    db.commit()
    db.refresh(current_user)
    return current_user

@router.get("/me/stats")
def get_user_stats(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    # Calculate spending by category
    spending_by_category = {}
    total_spent = 0.0
    
    # Analyze expenses paid by user or splits where user owes
    # This is complex. Easiest is to sum up ExpenseSplits where user_id == current_user.id
    splits = db.query(models.ExpenseSplit).filter(models.ExpenseSplit.user_id == current_user.id).all()
    
    for split in splits:
        amount = split.amount_owed
        total_spent += amount
        
        # Get category from expense
        category = split.expense.category or "General"
        if category in spending_by_category:
            spending_by_category[category] += amount
        else:
            spending_by_category[category] = amount
            
    # Format for chart
    chart_data = [{"name": cat, "value": round(amt, 2)} for cat, amt in spending_by_category.items()]
    
    return {
        "total_spent": round(total_spent, 2),
        "category_breakdown": chart_data
    }
