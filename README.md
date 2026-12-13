# LabelLie: AI Food-Label Lie Detector

Full-stack multimodal AI web application that audits packaged food labels by cross-checking front-of-pack marketing claims against back-of-pack nutrition facts and ingredients.

## Architecture

- **Frontend (`frontend/`)**: React (Vite), Tailwind CSS, Lucide Icons
- **Backend (`backend/`)**: Python FastAPI, `google-genai` SDK (Gemini Vision), Pydantic v2
- **Database (`backend/labellie.db`)**: SQLite (`scans` and `sample_snacks` tables)

## Quick Start

### 1. Configure Environment (Optional for Demo Mode)
Copy `.env.example` to `.env` and add your free Google AI Studio key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```
> If `GEMINI_API_KEY` is omitted or rate-limited, LabelLie automatically falls back to its local SQLite Demo Cache so the app never crashes.

### 2. Start the Backend (Port 8000)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

### 3. Start the Frontend (Port 5173)
```powershell
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
