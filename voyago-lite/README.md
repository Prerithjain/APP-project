# Voyago Lite

Interactive 3D Travel Planner & Expense Dashboard.

## Quick Start

### Backend
1. Navigate to `backend/`
2. Create virtual env: `python -m venv venv`
3. Activate: `venv\Scripts\activate` (Windows)
4. Install: `pip install -r requirements.txt`
5. Initialize DB: `python ../scripts/import_dataset.py` (Run from project root or adjust paths)
6. Run: `uvicorn main:app --reload`

### Frontend
1. Navigate to `frontend/`
2. Install: `npm install`
3. Run: `npm run dev`

## 3D Models
Place your GLB files in `frontend/public/models/`:
- `teddy.glb` (Animations: idle, look_back, cover_eyes, close_eyes, shake_head)
- `globe.glb` (Animations: rotate)
- `suitcase.glb` (Animations: jiggle)
- `airplane.glb` (Animations: fly_path)

## Features
- **Smart Recommendations**: Deterministic algorithm using Pandas/NumPy.
- **Interactive 3D**: Three.js integration with React.
- **Email**: SMTP integration for itineraries.
- **Security**: Bcrypt hashing + HTTP-only cookies.
