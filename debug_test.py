import sys
import os

sys.path.append(os.getcwd())

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.database import Base, get_db
from backend.main import app

# Setup Test DB
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_debug.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

# Create Tables
print("Creating tables...")
Base.metadata.create_all(bind=engine)
print("Tables created.")

client = TestClient(app)

print("Running test_read_main...")
response = client.get("/")
print(f"Status: {response.status_code}")
print(f"Response: {response.json()}")
assert response.status_code == 200
print("Success!")
