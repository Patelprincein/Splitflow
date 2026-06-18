from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class UserBase(BaseModel):
    username: str
    email: Optional[str] = None
    avatar_url: Optional[str] = None
    currency: Optional[str] = "USD"
    timezone: Optional[str] = "UTC"

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    currency: Optional[str] = None
    avatar_url: Optional[str] = None
    timezone: Optional[str] = None

class User(UserBase):
    id: int
    class Config:
        from_attributes = True

class GroupBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: Optional[str] = "Other"
    cover_photo_url: Optional[str] = None
    currency: Optional[str] = "USD"

class GroupCreate(GroupBase):
    pass

class Group(GroupBase):
    id: int
    invite_code: Optional[str] = None
    created_at: datetime
    creator_id: Optional[int] = None
    members: List[User] = []
    class Config:
        from_attributes = True

class ExpenseSplitBase(BaseModel):
    user_id: int
    amount_owed: float
    percentage: Optional[float] = None
    shares: Optional[float] = None

class ExpenseCreate(BaseModel):
    description: str
    amount: float
    currency: Optional[str] = "USD"
    date: Optional[datetime] = None
    category: Optional[str] = "General"
    notes: Optional[str] = None
    receipt_url: Optional[str] = None
    split_type: Optional[str] = "EQUAL"
    group_id: int
    splits: List[ExpenseSplitBase]

class ActivityLogBase(BaseModel):
    action: str
    target_type: str
    details: Optional[str] = None
    created_at: datetime
    user_id: int # To show who did it

class ActivityLog(ActivityLogBase):
    id: int
    class Config:
        from_attributes = True

class Expense(BaseModel):
    id: int
    description: str
    amount: float
    currency: str
    date: datetime
    category: str
    notes: Optional[str]
    receipt_url: Optional[str]
    split_type: str
    payer_id: int
    group_id: int
    splits: List[ExpenseSplitBase] = []
    class Config:
        from_attributes = True

class SettlementCreate(BaseModel):
    group_id: int
    payee_id: int
    amount: float
    currency: Optional[str] = "USD"
    date: Optional[datetime] = None

class Settlement(BaseModel):
    id: int
    group_id: int
    payer_id: int
    payee_id: int
    amount: float
    currency: str
    date: datetime
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
