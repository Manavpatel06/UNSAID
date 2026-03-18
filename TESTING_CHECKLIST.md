# UNSAID Testing Checklist

Quick reference for testing all features. Expected time: **40 minutes**.

## Pre-Flight Checks (5 min)

- [ ] Backend started: `cd backend && uvicorn main:app --reload --port 8000`
- [ ] Frontend started: `cd frontend && npm run dev`
- [ ] Browser open to http://localhost:3000
- [ ] No console errors in terminal or browser (F12)
- [ ] `backend/unsaid.db` file was created

## Phase 1: Authentication (5 min)

**Register**
- [ ] Click "Sign up" on login page
- [ ] Fill: username=`test1`, email=`test@example.com`, password=`pass123`
- [ ] Click "Sign up"
- [ ] Redirected to Dashboard
- [ ] Header shows username "test1"

**Login (test persistence)**
- [ ] Logout (click "Log out" button)
- [ ] Verify redirected to login page
- [ ] Login with same credentials
- [ ] Redirected back to Dashboard
- [ ] Token persisted in browser localStorage

**Badge: ✓ Authentication**

## Phase 2: Session Creation (5 min)

- [ ] Click "Create a Session"
- [ ] Fill: Topic=`"Should we hire contractors for Q3?"`, Description=`"Current team is stretched thin"`
- [ ] Click "Create Session"
- [ ] New session appears in "Your Sessions" grid
- [ ] Session shows: topic, session code (6 chars), 0 responses, "open" status
- [ ] **Copy the session code to clipboard**

**Badge: ✓ Session Management**

## Phase 3: Participant Submissions (15 min)

**Participant #1 - Same Browser**
- [ ] Click "Join Session" form
- [ ] Paste session code
- [ ] Click "Submit" (or nav change)
- [ ] ParticipantJoin form loads
- [ ] Fill form:
  - Honest Take: `"We should hire 2 contractors. Our team is burned out."`
  - Confidence: Set to **8**
  - Unresolved Feeling: `"Worried about onboarding time"`
- [ ] Click "Submit"
- [ ] See success message
- [ ] Back to Dashboard
- [ ] Session shows **1 response** ✓

**Participant #2 - Incognito/Different Browser**
- [ ] Open new incognito window
- [ ] Go to http://localhost:3000 (no login needed!)
- [ ] Join with same session code
- [ ] Fill form:
  - Honest Take: `"Contractors are expensive. Our budget is already maxed."`
  - Confidence: **6**
  - Unresolved Feeling: `"Cost concerns outweigh the staffing relief"`
- [ ] Submit
- [ ] See success message
- [ ] Session now shows **2 responses** ✓

**Participant #3 - Using Same Browser as P1**
- [ ] Back in original browser, Dashboard
- [ ] Join Session again with same code
- [ ] Fill form:
  - Honest Take: `"We should try 1 contractor for 3 months first to test fit."`
  - Confidence: **7**
  - Unresolved Feeling: `"Unsure if we can find good contractors quickly"`
- [ ] Submit
- [ ] Session shows **3 responses** ✓

**Badge: ✓ Participant Responses**

## Phase 4: Synthesis (10 min)

- [ ] Go back to Dashboard (logged-in browser)
- [ ] Click on your session in "Your Sessions"
- [ ] SessionDetail component loads
- [ ] See "Responses" tab showing 3 responses
- [ ] See "Run Synthesis" button
- [ ] Click "Run Synthesis"
- [ ] Wait 15-30 seconds for Groq API
- [ ] Results populate showing **7 result sections**:

### Verify Synthesis Cards

1. **Hidden Consensus** ✓
   - Has statement, respondent_count, quotes, severity
   - Example: might say "Team capacity is a real issue"

2. **Hidden Tension** ✓
   - Has two opposing sides with labels and concerns
   - Example: "Hiring contractors" vs "Budget constraints"

3. **Missing Agenda Item** ✓
   - Has topic, mentioned_by_count, why_it_matters
   - Example: "Contractor onboarding time/process"

4. **Facilitator Recommendation** ✓
   - Shows paragraph of advice for facilitator

5. **Judgment Quality** ✓
   - Shows score (1-10), label, explanation, strengths, weaknesses

6. **Bias Detection** ✓
   - Shows list of biases (at least 1-3)
   - Each has name, evidence, impact, antidote

7. **Decision Readiness** ✓
   - Shows boolean "ready", readiness_level, blocking_reason
   - Shows recommended_action and time_estimate

**Badge: ✓ AI Synthesis**

## Phase 5: Future Recommendations (5 min)

Still in synthesis results:

- [ ] Scroll to "Future Recommendations"
- [ ] See array of recommendations (3-5 items expected)
- [ ] Each item has:
  - [ ] **priority** (high/medium/low)
  - [ ] **action** (description of what to do)
  - [ ] **expected_impact** (what will change)
  - [ ] **timeline** (when to implement)
- [ ] Example priority sequence: usually high, medium, low

**Badge: ✓ Future Recommendations**

## Phase 6: Multiple Sessions (5 min)

- [ ] Logout and login again (refresh session token)
- [ ] Go to Dashboard
- [ ] Create second session:
  - Topic: `"New office location: downtown or suburban?"`
  - Description: `"Commute vs cost tradeoff"`
- [ ] New session appears in grid
- [ ] You now have **2 sessions** in list
- [ ] Click between them to verify isolation
- [ ] First session still shows 3 responses, synthesis results

**Badge: ✓ Multiple Sessions**

## Phase 7: Database Verification (3 min)

- [ ] Stop backend (Ctrl+C)
- [ ] Verify `backend/unsaid.db` exists (file size > 0 KB)
- [ ] Restart backend: `uvicorn main:app --reload --port 8000`
- [ ] Frontend still works
- [ ] Can see all sessions and responses (data persisted!)

**Badge: ✓ Database Persistence**

## Final Verification Checklist

**UI/UX:**
- [ ] Dark editorial theme consistently applied
- [ ] All text readable on dark background
- [ ] Forms respond to user input
- [ ] Buttons have hover states
- [ ] Mobile-friendly (test resize)

**API:**
- [ ] No 500 errors in backend terminal
- [ ] No CORS errors in browser console
- [ ] Groq API calls complete without timeout
- [ ] JSON parsing works correctly

**Data Integrity:**
- [ ] Participant responses properly linked to sessions
- [ ] Synthesis results only visible to session facilitator
- [ ] Multiple facilitators can't access each other's sessions
- [ ] Session codes are unique

**Performance:**
- [ ] Page loads < 2 seconds
- [ ] Synthesis results < 30 seconds
- [ ] No freezing or lag during interactions

## Known Limitations (Not Bugs)

- [ ] Participants can submit multiple responses per session (no deduplication)
- [ ] No response editing/deletion
- [ ] No audit log of who-said-what (by design - anonymous)
- [ ] Synthesis runs every time (no caching)
- [ ] No export to PDF/CSV (future feature)

## Debug Commands

If something fails, try these:

**Reset database:**
```bash
cd backend
rm unsaid.db
# Restart uvicorn
```

**Check database contents:**
```python
# In Python terminal:
from sqlalchemy import create_engine, inspect
engine = create_engine("sqlite:///backend/unsaid.db")
inspector = inspect(engine)
print(inspector.get_table_names())  # Should show: users, sessions, responses
```

**Test Groq API directly:**
```bash
curl -X POST "http://localhost:8000/api/synthesize" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"session_code":"ABC123"}'
```

**View backend logs:**
- Check uvicorn terminal output for errors
- Look for "RAW GROQ RESPONSE" if debugging synthesis

## Success Criteria

✅ **All tests pass when:**
- Can register and login
- Can create sessions with unique codes
- Can join as participant and submit responses
- Can run synthesis and see all 7 result cards
- Future recommendations array is populated
- Data persists across backend restarts
- Database file (unsaid.db) exists

🚀 **Ready for production when:**
- All success criteria met
- No console errors
- Performance acceptable (< 2s page load, < 30s synthesis)
- Tested with 5+ responses per session
- Tested with 2+ parallel sessions

---

Need help? Check [SETUP_GUIDE.md](SETUP_GUIDE.md#troubleshooting) for common issues.
