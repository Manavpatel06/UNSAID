# UNSAID - Quick Command Reference

Copy and paste commands directly into your terminal!

## Installation Commands

### Option 1: Using Conda (Recommended for Python 3.13)

```bash
# Create conda environment
conda create -n unsaid python=3.13 -y

# Activate environment
conda activate unsaid

# Install Python backend dependencies
conda install -c conda-forge fastapi uvicorn pydantic python-dotenv -y
conda install -c conda-forge groq sqlalchemy python-jose passlib bcrypt -y

# Or install all at once with pip (after conda install above)
pip install -r backend/requirements.txt

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Option 2: Using venv (Standard Python)

```bash
# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (macOS/Linux)
source venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Install frontend
cd frontend
npm install
cd ..
```

## Running the Application

### Terminal 1: Start Backend

```bash
# Navigate to backend
cd backend

# Activate environment (if needed)
conda activate unsaid
# or: source venv/bin/activate (on Linux/Mac)

# Start FastAPI server
uvicorn main:app --reload --port 8000
```

**Expected output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

### Terminal 2: Start Frontend

```bash
# In NEW terminal window, navigate to frontend
cd frontend

# Start Vite dev server
npm run dev
```

**Expected output:**
```
VITE v5.0.0 ready in 123ms
➜  Local:   http://localhost:3000/
```

### Open in Browser

```
http://localhost:3000
```

## Testing Commands

### Test Backend is Running

```bash
# Check if backend is responding
curl http://localhost:8000/docs

# Should return: FastAPI Swagger UI HTML
```

### Test Frontend is Running

```bash
# In browser, just go to:
http://localhost:3000
```

### Test Authentication

```bash
# Register a new user
curl -X POST "http://localhost:8000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@test.com","password":"pass123"}'

# Login
curl -X POST "http://localhost:8000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"pass123"}'

# Get current user (replace TOKEN with actual token from login)
curl "http://localhost:8000/api/auth/me" \
  -H "Authorization: Bearer TOKEN"
```

## Database Commands

### Check if Database Exists

```bash
# Windows PowerShell
Test-Path backend/unsaid.db

# Linux/Mac
ls -la backend/unsaid.db
```

### View Database Size

```bash
# Windows PowerShell
(Get-Item backend/unsaid.db).Length

# Linux/Mac
du -h backend/unsaid.db
```

### Reset Database (Delete and Recreate)

```bash
# Windows PowerShell
Remove-Item backend/unsaid.db -Force
# Then restart the backend service

# Linux/Mac
rm backend/unsaid.db
# Then restart the backend service
```

### Query Database Directly (Python)

```bash
# Open Python interpreter
python

# Then run:
from sqlalchemy import create_engine, inspect

engine = create_engine("sqlite:///backend/unsaid.db")
inspector = inspect(engine)

# List all tables
print(inspector.get_table_names())

# List columns in 'users' table
print(inspector.get_columns('users'))

# Or using raw SQL:
from sqlite3 import connect
conn = connect('backend/unsaid.db')
cursor = conn.cursor()
cursor.execute("SELECT COUNT(*) FROM sessions")
print(f"Total sessions: {cursor.fetchone()[0]}")
```

## Cleanup Commands

### Stop Services

```bash
# Terminal 1: Stop backend (Ctrl+C)
# Terminal 2: Stop frontend (Ctrl+C)
```

### Remove Node Modules (Free up space)

```bash
cd frontend
rm -r node_modules  # Warning: Will need npm install to restore
cd ..
```

### Remove Python Cache

```bash
# Windows PowerShell
Remove-Item backend/__pycache__ -Recurse -Force

# Linux/Mac
rm -rf backend/__pycache__
```

### Clear Node Package Cache

```bash
npm cache clean --force
```

## Environment Setup

### Check Python Version

```bash
python --version
# Should be 3.10+, ideally 3.13

# Check pip
pip --version

# Check npm
npm --version
# Should be 8+
```

### Check Dependencies

```bash
# Python packages
pip list | grep -E "fastapi|groq|sqlalchemy"

# npm packages
npm list react react-dom
```

### Verify Environment Variables

```bash
# Check GROQ_API_KEY
# Windows PowerShell
$env:GROQ_API_KEY

# Linux/Mac
echo $GROQ_API_KEY
```

## Troubleshooting Commands

### Check Backend Logs

```bash
# See full error messages from uvicorn
# Run backend and look for error messages in terminal
# Frontend makes API calls that appear in backend output
```

### Check Browser Console

```
Press F12 in browser
Click "Console" tab
Look for red error messages
Click to expand stack traces
```

### Test Groq API Key

```bash
python -c "import os; print(f'API Key set: {bool(os.getenv(\"GROQ_API_KEY\"))}')"
```

### Reset Frontend State

```bash
# Clear localStorage
# Press F12
# Application > Storage > Local Storage > Delete all
# Or manually:
```

```javascript
// In browser console (F12):
localStorage.clear()
// Refresh page
```

### Kill Port Processes

```bash
# Windows PowerShell - Kill process on port 8000
Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process

# Windows PowerShell - Kill process on port 3000
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process

# Linux/Mac - Kill process on port 8000
lsof -ti:8000 | xargs kill

# Linux/Mac - Kill process on port 3000
lsof -ti:3000 | xargs kill
```

## Build Commands

### Build Frontend for Production

```bash
cd frontend
npm run build

# Output goes to: frontend/dist/
```

### Preview Production Build

```bash
cd frontend
npm run preview

# Local: http://localhost:4173/
```

## Documentation Commands

### Generate API Docs

```bash
# Auto-generated by FastAPI at:
http://localhost:8000/docs

# Alternative (ReDoc):
http://localhost:8000/redoc
```

## Git Commands (If Using Version Control)

```bash
# Initialize git (one time, if not already done)
cd d:\Projects\UNSAID
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial UNSAID project setup"

# Check status
git status
```

## Quick Testing Session

```bash
# All commands to test a complete flow:

# 1. Register
curl -X POST "http://localhost:8000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","email":"alice@example.com","password":"pass123"}'

# 2. Login and save token (view response, copy access_token)
curl -X POST "http://localhost:8000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"pass123"}'

# 3. Create session (replace TOKEN)
curl -X POST "http://localhost:8000/api/session" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"topic":"Should we launch early?","description":"Market opportunity"}'

# 4. Get session info (replace CODE from response above)
curl "http://localhost:8000/api/session/CODE"

# 5. Submit response (no auth needed!)
curl -X POST "http://localhost:8000/api/response" \
  -H "Content-Type: application/json" \
  -d '{"session_code":"CODE","honest_take":"Team is tired","confidence_score":8,"unresolved_feeling":"Worried about quality"}'

# 6. Run synthesis (replace TOKEN and CODE)
curl -X POST "http://localhost:8000/api/synthesize" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"session_code":"CODE"}'

# 7. Get results
curl "http://localhost:8000/api/session/CODE/results"
```

## Environment Files

### backend/.env

```
GROQ_API_KEY=gsk_YOUR_KEY_HERE
SECRET_KEY=your-secret-key-change-in-production
```

### Check .env Format

```bash
# View .env file
cat backend/.env

# Or on Windows:
Get-Content backend/.env
```

## Performance Testing

### Check Backend Response Time

```bash
# Linux/Mac - Measure response time
time curl http://localhost:8000/docs

# Windows PowerShell - Measure response time
Measure-Command { curl http://localhost:8000/docs }
```

### Monitor Frontend Build Time

```bash
npm run dev
# Look for "VITE v5.0.0 ready in XXXms"
```

## File Management

### Check Project Size

```bash
# Windows PowerShell
(Get-ChildItem -Recurse backend | Measure-Object -Property Length -Sum).Sum / 1MB

# Total project size
(Get-ChildItem -Recurse . -Exclude node_modules,.venv | Measure-Object -Property Length -Sum).Sum / 1MB
```

### List Frontend Files

```bash
cd frontend/src
tree  # Or on Windows: dir /s

cd ../..
```

### List Backend Files

```bash
cd backend
dir *.py
dir *.txt
cd ..
```

## Pro Tips

### Use Environment Variables

```bash
# Set frontend dev port
VITE_PORT=3001 npm run dev

# Set backend host
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### Save API Tokens

```bash
# Save token to environment variable for easier testing
TOKEN='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'

# Use in curl:
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/auth/me
```

### Monitor Log Output

```bash
# Redirect backend logs to file
uvicorn main:app --reload --port 8000 > backend.log 2>&1

# Watch log in real-time (Linux/Mac)
tail -f backend.log

# View full log (Windows)
Get-Content backend.log -Wait
```

---

**Bookmark this file for quick reference!**

Need more help? Check [SETUP_GUIDE.md](SETUP_GUIDE.md) or [TESTING_CHECKLIST.md](TESTING_CHECKLIST.md)
