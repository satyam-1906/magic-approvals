# Magic Approvals — Local Setup Guide (No Docker)

## 1. Backend Setup
```bash
cd backend
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
```

Configure `backend/.env` (use `backend/.env.example` as reference). Set `DATABASE_URL` to your Supabase PostgreSQL connection string and `DATABASE_SSL_MODE=require`.

Apply database migrations and start the API:
```bash
alembic upgrade head
uvicorn app.main:app --reload
```
API docs: `http://localhost:8000/docs`

## 2. Running Automated Tests
```bash
cd backend
.\venv\Scripts\pytest.exe -v
```

## 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend: `http://localhost:5173` (set `VITE_API_BASE_URL=http://localhost:8000/api/v1` in `frontend/.env` if deploying to a separate host).
