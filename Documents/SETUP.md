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

Configure `backend/.env` (use `backend/.env.example` as reference):
- **Database**: Set `DATABASE_URL` to your Supabase PostgreSQL connection string and `DATABASE_SSL_MODE=require`. Missing tables/columns are also verified at startup by `app/core/db_init.py`.
- **Gemini VLM Extraction**: Set `GEMINI_API_KEY` (and optionally `GEMINI_VLM_MODELS`, defaulting to `gemini-3.8-flash-lite,gemini-3.5-flash-lite,gemini-3.1-flash-lite`).
- **Web Google OAuth**: Set `OAUTH_WEB_CLIENT_ID`, `OAUTH_WEB_CLIENT_SECRET`, and `OAUTH_WEB_REDIRECT_URI` (plus `FRONTEND_URL` for callback redirect).
- **Storage, Cache & Email**: Configure `AWS_*`, `CLOUDINARY_*`, `REDIS_URL`, `RESEND_API_KEY`, and `RSA_KEY_ENCRYPTION_SECRET` as needed.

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

## 4. Mobile Setup
See [MOBILE_SETUP.md](./MOBILE_SETUP.md) for Expo SDK 52, `google-services.json` (Android FCM push notifications), and EAS build configuration.
