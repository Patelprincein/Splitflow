from sqlalchemy import Column, Integer, String, ForeignKey, Float, Table, DateTime, Boolean, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from .database import Base

# Association table for Group Members
group_members = Table(
    'group_members',
    Base.metadata,
    Column('user_id', Integer, ForeignKey('users.id')),
    Column('group_id', Integer, ForeignKey('groups.id'))
)

class SplitType(str, enum.Enum):
    EQUAL = "EQUAL"
    EXACT = "EXACT"
    PERCENTAGE = "PERCENTAGE"
    SHARES = "SHARES"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    
    # Profile Extensions
    avatar_url = Column(String, nullable=True) # URL to S3 or similar
    currency = Column(String, default="USD") # Default currency
    timezone = Column(String, default="UTC")

    groups = relationship("Group", secondary=group_members, back_populates="members")
    expenses_paid = relationship("Expense", back_populates="payer")
    settlements_paid = relationship("Settlement", foreign_keys="Settlement.payer_id", back_populates="payer")
    settlements_received = relationship("Settlement", foreign_keys="Settlement.payee_id", back_populates="payee")

class Group(Base):
    __tablename__ = "groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    category = Column(String, default="Other") # Trip, Home, Couple, etc.
    cover_photo_url = Column(String, nullable=True)
    invite_code = Column(String, unique=True, index=True) # Short code for joining
    created_at = Column(DateTime, default=datetime.utcnow)
    currency = Column(String, default="USD")
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Creator of the group

    creator = relationship("User", foreign_keys=[creator_id])
    members = relationship("User", secondary=group_members, back_populates="groups")
    expenses = relationship("Expense", back_populates="group")
    settlements = relationship("Settlement", back_populates="group")
    activity_logs = relationship("ActivityLog", back_populates="group", order_by="desc(ActivityLog.created_at)")

class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    description = Column(String)
    amount = Column(Float)
    currency = Column(String, default="USD") # Expense currency
    date = Column(DateTime, default=datetime.utcnow)
    category = Column(String, default="General")
    notes = Column(String, nullable=True)
    receipt_url = Column(String, nullable=True)
    
    split_type = Column(String, default=SplitType.EQUAL) # Stored as string

    group_id = Column(Integer, ForeignKey("groups.id"))
    payer_id = Column(Integer, ForeignKey("users.id"))

    group = relationship("Group", back_populates="expenses")
    payer = relationship("User", back_populates="expenses_paid")
    splits = relationship("ExpenseSplit", back_populates="expense", cascade="all, delete-orphan")

class ExpenseSplit(Base):
    __tablename__ = "expense_splits"

    id = Column(Integer, primary_key=True, index=True)
    expense_id = Column(Integer, ForeignKey("expenses.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    
    amount_owed = Column(Float) # Calculated final amount
    percentage = Column(Float, nullable=True) # Used if split_type is PERCENTAGE
    shares = Column(Float, nullable=True) # Used if split_type is SHARES

    expense = relationship("Expense", back_populates="splits")
    user = relationship("User")

class Settlement(Base):
    """Represents a payment from one user to another to settle debt."""
    __tablename__ = "settlements"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("groups.id"))
    payer_id = Column(Integer, ForeignKey("users.id")) # Who paid
    payee_id = Column(Integer, ForeignKey("users.id")) # Who received
    amount = Column(Float)
    currency = Column(String, default="USD")
    date = Column(DateTime, default=datetime.utcnow)
    
    group = relationship("Group", back_populates="settlements")
    payer = relationship("User", foreign_keys=[payer_id], back_populates="settlements_paid")
    payee = relationship("User", foreign_keys=[payee_id], back_populates="settlements_received")

class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("groups.id"))
    user_id = Column(Integer, ForeignKey("users.id")) # Who performed the action
    action = Column(String) # "ADDED_EXPENSE", "SETTLED_UP", "JOINED_GROUP"
    target_id = Column(Integer, nullable=True) # ID of expense or settlement
    target_type = Column(String, nullable=True) # "EXPENSE", "SETTLEMENT"
    details = Column(String, nullable=True) # "Dinner at places..."
    created_at = Column(DateTime, default=datetime.utcnow)

    group = relationship("Group", back_populates="activity_logs")
    user = relationship("User")
