# PayFlow – HR & Payroll Management System

A starter full-stack web application scaffold:
- Frontend: React + Vite + JavaScript
- Backend: FastAPI + SQLAlchemy + Pydantic
- Database: PostgreSQL
- No login, authentication, or user roles

## Project structure

- `frontend/` – React application
- `backend/` – FastAPI application

## 1. Backend setup (PowerShell)

```powershell
cd backend
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Open Swagger at `http://127.0.0.1:8000/docs`.

Set `DATABASE_URL` in `backend/.env` to your PostgreSQL connection string.

## 2. Frontend setup (new terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## 3. Important notes

- The frontend API base URL is configured in `frontend/.env`.
- The backend creates its starter tables on startup. For a production project, use Alembic migrations.
- Payroll and statutory deduction rules are placeholders. Confirm applicable rules and company policies before using real payroll data.
- This is an application scaffold, not a production-ready payroll system.
