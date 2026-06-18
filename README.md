# SplitFlow 💸

**A Full-Stack Expense Sharing Application**

SplitFlow simplifies household finances by tracking shared expenses and calculating the simplest set of debts to settle up. Built with modern, type-safe engineering standards.

## 🛠️ Stack
*   **Backend**: Python (FastAPI) + SQLAlchemy + Pydantic
*   **Frontend**: React + TypeScript + Tailwind CSS
*   **Database**: SQL (SQLite Dev / Postgres Prod)

## ⚡ Quick Start

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn backend.main:app --reload
# Docs: http://localhost:8000/docs
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# App: http://localhost:5173
```

## ✨ Key Features
*   **Smart Splitting**: Intelligent debt simplification algorithms.
*   **Audit Logs**: Full history of every financial action.
*   **Type Safety**: End-to-end typing with Pydantic and TypeScript interfaces.
*   **Secure**: JWT Authentication and Bcrypt password hashing.

---
*See `MASTER_DOCUMENTATION.md` for the comprehensive engineering guide.*
