# How to Run SplitFlow

This project consists of a Python FastAPI backend and a React frontend. You need to run two separate terminals to start the application.

## Prerequisites
-   Python 3.8+
-   Node.js & npm

## 1. Start the Backend

The backend handles the API and database.

**Option A: Using the script (Windows)**
1.  Open a terminal in the root folder (`SplitFlow`).
2.  Run the batch file:
    ```powershell
    .\run_backend.bat
    ```

**Option B: Manual Start**
1.  Open a terminal in the root folder (`SplitFlow`).
2.  Install dependencies (if you haven't yet):
    ```powershell
    pip install -r backend/requirements.txt
    ```
3.  Run the server:
    ```powershell
    uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
    ```
4.  The backend will start at `http://127.0.0.1:8000`.

## 2. Start the Frontend

The frontend is the user interface you interact with.

1.  Open a **new** terminal.
2.  Navigate to the `frontend` folder:
    ```powershell
    cd frontend
    ```
3.  Install dependencies (if you haven't yet):
    ```powershell
    npm install
    ```
4.  Start the development server:
    ```powershell
    npm run dev
    ```
5.  Open your browser and click the link shown in the terminal (usually `http://localhost:5173`).

---

## Troubleshooting
*   **Backend Import Errors**: Make sure you run the backend command from the **root** `SplitFlow` directory, not inside the `backend` folder.
*   **Port Conflicts**: Ensure ports 8000 (backend) and 5173 (frontend) are free.
