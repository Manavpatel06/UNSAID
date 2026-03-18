# UNSAID Setup & Testing Guide

## Project Overview

UNSAID is a group decision-making tool that collects anonymous pre-meeting responses and synthesizes them using AI to surface hidden consensus, tensions, and insights the group actually thinks but won't say.

**Tech Stack:**
- Backend: FastAPI + SQLite
- Frontend: React 18 + Vite
- AI: Groq Mixtral 8x7B
- Auth: JWT tokens
- Database: SQLAlchemy ORM

## Prerequisites

- Python 3.10+ (3.13 recommended)
- Node.js 16+
- pip or conda (conda recommended for Python 3.13)

## Installation

### Backend Setup

```bash
cd backend

# If using conda (recommended for Python 3.13):
conda create -n unsaid python=3.13
conda activate unsaid
conda install -c conda-forge fastapi uvicorn pydantic python-dotenv
pip install groq sqlalchemy python-jose passlib bcrypt python-multipart

# Or if using pip (may have compatibility issues on Python 3.13):
pip install -r requirements.txt
```

### Frontend Setup

```bash
cd frontend
npm install
```

## Running the Application

### Terminal 1: Start Backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

Expected output:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

This creates `unsaid.db` SQLite database automatically on first run.

### Terminal 2: Start Frontend

```bash
cd frontend
npm run dev
```

Expected output:
```
VITE v5.0.0 ready in 123 ms
➜  Local:   http://localhost:3000/
```

## Testing Workflow

### Phase 1: Registration & Login (5 minutes)

1. Open http://localhost:3000
2. Click "Sign up" (or toggle to register mode)
3. Enter:
   - Username: `facilitator1`
   - Email: `test@example.com`
   - Password: `password123`
4. Click "Sign up"
5. You should be logged in and redirected to Dashboard

**✓ Expected:** LoginRegister component loads → Can register new account → Redirected to Dashboard

### Phase 2: Create a Session (5 minutes)

1. In Dashboard, scroll to "Create a Session"
2. Fill in:
   - Topic: "Should we delay the Q3 product launch?"
   - Description: "Engineering team is at 110% capacity. Should we push launch?"
3. Click "Create Session"
4. Scroll to "Your Sessions" - you should see your new session
5. **Copy the Session Code** (6-digit alphanumeric like "ABC123")

**✓ Expected:** Session appears in grid with topic, code, 0 responses

### Phase 3: Collect Participant Responses (10 minutes)

In the **same browser** (or different browser/incognito), simulate participant joining:

1. Click "Join Session" in Dashboard
2. Enter the copied Session Code
3. Click "Submit"
4. Click "Join as Participant"

You should now see the ParticipantJoin form:

**First Response:**
- Honest Take: "Engineering team is genuinely exhausted. Last quarter was brutal with three unplanned outages."
- Confidence: 8 (slider)
- Unresolved Feeling: "Worried about burnout if we push harder"
- Click "Submit"

**Repeat 2-3 more times with different responses:**
- Response 2: Honest Take: "From product side, we have customers waiting. Market window is closing." | Confidence: 7 | Feeling: "Pressure from leadership to deliver"
- Response 3: Honest Take: "We can do it if we cut scope - MVP instead of full feature set" | Confidence: 6 | Feeling: "Not sure if cut scope will satisfy customers"

**✓ Expected:** After each submission, see success message → Response count increases in Dashboard

### Phase 4: Run Synthesis (5-10 minutes)

1. Return to Dashboard (click back)
2. Click on your session in "Your Sessions"
3. You should see "Responses" tab showing response count
4. Click "Run Synthesis"
5. Wait for Groq API to process (15-30 seconds)
6. Results should populate with:
   - Hidden Consensus card
   - Hidden Tension card
   - Missing Agenda Item card
   - Judgment Quality card (with 1-10 score)
   - Bias Detection card
   - Decision Readiness card
   - Future Recommendations array

**✓ Expected:** All 7 synthesis cards populate with AI-generated analysis

### Phase 5: Verify Synthesis Results (5 minutes)

Check that synthesis output includes:
- **Hidden Consensus**: What the group agrees on (e.g., "Team is exhausted")
- **Hidden Tension**: Two-sided disagreement (e.g., Engineering fatigue vs Product urgency)
- **Missing Agenda Item**: Something not mentioned but relevant (e.g., "Technical debt paydown")
- **Judgment Quality**: Score 1-10 with reasoning
- **Bias Detection**: List of biases found (confirmation bias, availability bias, etc.)
- **Decision Readiness**: Boolean "ready" + readiness_level + blocking_reason
- **Future Recommendations**: Array of objects with:
  - priority (high/medium/low)
  - action (what to do)
  - expected_impact (what changes)
  - timeline (when)

**✓ Expected:** All fields populated, future_recommendations is an array with 3-5 items

## Troubleshooting

### Backend Won't Start

**Error: `ModuleNotFoundError: No module named 'fastapi'`**
```bash
# Make sure you activated the conda env or venv
conda activate unsaid
# or
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
# Then run uvicorn again
uvicorn main:app --reload --port 8000
```

**Error: `GROQ_API_KEY not found`**
- Check `backend/.env` exists and has valid key
- Verify key starts with `gsk_`
- Test manually: `echo $GROQ_API_KEY` (Windows: `$env:GROQ_API_KEY`)

**Error: `unsaid.db` Permission Denied**
- Database file may be locked by another process
- Kill other Python/uvicorn processes
- Delete `backend/unsaid.db` and restart (will recreate)

### Frontend Won't Start

**Error: `npm not found`**
- Install Node.js from nodejs.org
- Restart terminal
- Run `npm install` again

**Error: React component not rendering**
- Check browser console for errors (F12)
- Look for 404 errors on API calls
- Ensure backend is running on port 8000

### Synthesis Returns No JSON

**Issue: Grok response is text but not valid JSON**

Check backend logs for the Groq response:
```python
# In main.py synthesize() function, add debugging:
print("RAW GROQ RESPONSE:", synthesis_text)
```

This was fixed by adding explicit "ONLY valid JSON" instruction to system prompt. If still failing, the Groq API may be rate-limited or the key expired.

### Session Code Not Found

**Issue: "Session not found" when joining**

1. Verify the session code is exactly copied (case-sensitive)
2. Verify backend database has the session:
   ```bash
   # Delete db and restart to ensure clean state
   rm backend/unsaid.db
   uvicorn main:app --reload --port 8000
   ```

## Database

### Location
`backend/unsaid.db` (SQLite file, auto-created)

### Tables
- **users**: facilitator accounts (username, email, hashed_password)
- **sessions**: group sessions (session_code, topic, facilitator_id, synthesis_result)
- **responses**: anonymous participant responses (session_id, honest_take, confidence_score)

### Resetting Database
```bash
cd backend
rm unsaid.db
# Restart uvicorn to recreate
uvicorn main:app --reload --port 8000
```

## API Endpoints Reference

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login and get token
- `GET /api/auth/me` - Get current user (requires token)

### Sessions
- `POST /api/session` - Create new session (requires token)
- `GET /api/session/{code}` - Get session info (topic, response_count)
- `GET /api/sessions` - List all sessions for current user (requires token)
- `POST /api/session/{code}/close` - Close session (requires token, must be facilitator)

### Responses
- `POST /api/response` - Submit anonymous response (no auth needed, requires session_code)

### Synthesis
- `POST /api/synthesize` - Run AI synthesis on session responses (requires token, must be facilitator)
- `GET /api/session/{code}/results` - Get synthesis results

## Architecture

### Authentication Flow
1. User registers/logs in → Gets JWT token
2. Token stored in localStorage
3. All facilitator requests include `Authorization: Bearer {token}`
4. Participants don't need auth (join with session code)

### Session Lifecycle
1. **Create**: Facilitator creates with topic → system generates 6-char code → Database stores
2. **Open**: Participants join with code → submit anonymous responses
3. **Synthesize**: Facilitator clicks "Run Synthesis" → Groq analyzes all responses → Returns JSON
4. **Closed**: Facilitator can close session → no more responses accepted

### Data Flow
```
Facilitator (Browser) → [JWT Token] → Backend (FastAPI)
                                         ↓
                                     SQLite DB
                                         ↓
                      ← Session/Results JSON ←

Participant (Browser) → [Session Code] → Backend
                                         ↓
                    Submit Response → SQLite DB
                                       (No auth needed)
```

## Features Summary

✅ **Working:**
- User registration with email validation
- Secure JWT authentication
- Session management with unique codes
- Anonymous participant response collection
- SQLite persistence
- Groq AI synthesis with structured JSON output
- Future recommendations from AI
- Clear UI with three flows (Login → Dashboard → Create/Join/View)
- Hidden consensus, tension, and bias detection
- Decision readiness assessment

## Next Steps

### Short Term
1. Test full end-to-end flow (complete all 5 phases above)
2. Add more test sessions to verify multiple sessions work
3. Test with real meeting topics

### Medium Term
- Add export synthesis results to PDF/CSV
- Add participant response editing/deletion
- Add session history and archive
- Add facilitator notes on synthesis
- Add follow-up actions tracking

### Long Term
- Deployment (Railway, Render, Heroku)
- Add real-time collaboration (WebSockets)
- Add session templates
- Mobile app
- Analytics dashboard

## Contact & Support

For issues or questions, check:
1. Terminal logs (backend and frontend)
2. Browser developer console (F12)
3. This troubleshooting guide
