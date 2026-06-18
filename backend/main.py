import sys
import os

# Ensure the root directory is in the path so absolute imports work
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import engine, Base
from backend.routers import auth, groups, expenses, users, settlements

# Create Database Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SplitFlow API",
    description="Backend for SplitFlow - The Premium Expense Sharing App",
    version="1.0.0"
)

# Cors
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(groups.router)
app.include_router(expenses.router)
app.include_router(settlements.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to SplitFlow API", "status": "running"}
