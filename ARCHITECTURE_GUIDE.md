# UNSAID - Visual Architecture & Flow Guide

## Application Flow

```
START
  │
  ├─→ [No Token] ──→ LoginRegister
  │                     │
  │                     ├─→ Register ──→ Create Account → Get Token
  │                     │
  │                     └─→ Login ──→ Verify Credentials → Get Token
  │
  └─→ [Has Token] ──→ Dashboard (Main Hub)
                         │
                         ├─→ View "Your Sessions"
                         │    │
                         │    ├─→ Click Session ──→ SessionDetail
                         │    │                        │
                         │    │                        ├─→ View Responses Tab
                         │    │                        │
                         │    │                        ├─→ Run Synthesis ──→ Groq API
                         │    │                        │
                         │    │                        └─→ View Results Tab
                         │    │                            (7 Cards + Recommendations)
                         │    │
                         │    └─→ New Session Shows 0 Responses
                         │
                         ├─→ "Create a Session" Form
                         │    ├─→ Topic
                         │    └─→ Description
                         │         │
                         │         └─→ Generate unique 6-char code
                         │
                         └─→ "Join Session" Form
                              ├─→ Enter Session Code
                              └─→ ParticipantJoin
                                   └─→ Submit Response (No Auth Needed!)
                                        │
                                        ├─→ Honest Take (textarea)
                                        ├─→ Confidence (1-10 slider)
                                        ├─→ Unresolved Feeling (text)
                                        │
                                        └─→ Save to DB → Response Count +1
```

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    UNSAID Architecture                      │
└─────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│                       CLIENT (React)                             │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  App.jsx (Main Router)                                  │   │
│  │  - Auth state (token, user, loading)                    │   │
│  │  - Manages 4 views                                      │   │
│  │  - localStorage persistence                            │   │
│  └─────────────────────────────────────────────────────────┘   │
│           │              │               │              │       │
│           ▼              ▼               ▼              ▼       │
│      LoginReg        Dashboard     SessionDetail   ParticipantJoin│
│      (Auth)          (Hub)         (Synthesis)     (Response)    │
│       Form           Grid            Results         Form        │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
         │ HTTP                                    │ HTTP
         ▼                                         ▼
┌──────────────────────────────────────────────────────────────────┐
│                   SERVER (FastAPI @ :8000)                       │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  API Endpoints (14 total)                                │  │
│  │                                                          │  │
│  │  Auth:                                                   │  │
│  │  POST   /api/auth/register  ─→ Create User             │  │
│  │  POST   /api/auth/login     ─→ Get Token               │  │
│  │  GET    /api/auth/me        ─→ Current User (JWT)      │  │
│  │                                                          │  │
│  │  Session:                                               │  │
│  │  POST   /api/session        ─→ Create (JWT required)   │  │
│  │  GET    /api/sessions       ─→ List User's (JWT)       │  │
│  │  GET    /api/session/{code} ─→ Session Info            │  │
│  │  POST   /api/session/{code}/close ─→ Close (JWT)       │  │
│  │                                                          │  │
│  │  Response:                                              │  │
│  │  POST   /api/response       ─→ Submit (No Auth!)       │  │
│  │                                                          │  │
│  │  Synthesis:                                             │  │
│  │  POST   /api/synthesize     ─→ Run Groq (JWT)          │  │
│  │  GET    /api/session/{code}/results ─→ Results         │  │
│  │                                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│         │                              │                       │
│         ▼                              ▼                       │
│  ┌──────────────────┐    ┌────────────────────────┐           │
│  │ SQLAlchemy ORM   │    │  Groq API Client      │           │
│  │                  │    │  (Mixtral 8x7B)       │           │
│  │ - Models:        │    │                        │           │
│  │   User           │    │ - Synthesis analysis  │           │
│  │   SessionDB      │    │ - 7 components        │           │
│  │   Response       │    │ - Future recommend.    │           │
│  │                  │    │ - Temperature: 0.5    │           │
│  │                  │    │ - Max tokens: 2000    │           │
│  └──────────────────┘    └────────────────────────┘           │
│         │                                                      │
│         ▼                                                      │
│  ┌──────────────────┐                                         │
│  │ SQLite Database  │                                         │
│  │ (unsaid.db)      │                                         │
│  │                  │                                         │
│  │ Tables:          │                                         │
│  │ - users          │                                         │
│  │ - sessions       │                                         │
│  │ - responses      │                                         │
│  └──────────────────┘                                         │
│                                                                │
└──────────────────────────────────────────────────────────────────┘
         │
         │ HTTP Response (JSON)
         ▼
    ┌──────────────────────────────────────────┐
    │ Browser displays synthesis results       │
    │ (7 analysis cards + recommendations)     │
    └──────────────────────────────────────────┘
```

## Component Tree

```
App.jsx
├── [If loading] → Loading spinner
├── [If no token] → LoginRegister
│   ├── Toggle between Register/Login
│   ├── Form fields (username, email, password)
│   └── API: /api/auth/register or /api/auth/login
│
└── [If has token]
    ├── AppHeader
    │   ├── "UNSAID" logo
    │   ├── "What your team thinks. But won't say."
    │   ├── User info display
    │   └── Logout button
    │
    └── Main Content
        ├── Dashboard (default)
        │   ├── "Your Sessions" grid
        │   │   ├── Session card (topic, code, responses, status)
        │   │   ├── Session card
        │   │   └── Click to view details
        │   │
        │   ├── "Create a Session" form
        │   │   ├── Topic input
        │   │   ├── Description textarea
        │   │   └── Create button → API: /api/session
        │   │
        │   └── "Join Session" form
        │       ├── Session code input
        │       ├── Submit button
        │       └── Navigate to ParticipantJoin
        │
        ├── SessionDetail (when clicking session)
        │   ├── Tabs: Responses | Synthesis
        │   │
        │   ├── Responses Tab
        │   │   ├── Response count display
        │   │   ├── "Run Synthesis" button → API: /api/synthesize
        │   │   └── Loading state during synthesis
        │   │
        │   └── Synthesis Tab (after running)
        │       ├── Card 1: Hidden Consensus
        │       ├── Card 2: Hidden Tension
        │       ├── Card 3: Missing Agenda Item
        │       ├── Card 4: Facilitator Recommendation
        │       ├── Card 5: Judgment Quality
        │       ├── Card 6: Bias Detection
        │       ├── Card 7: Decision Readiness
        │       └── Future Recommendations (expandable array)
        │
        └── ParticipantJoin (when joining session)
            ├── Session info display
            ├── Response form
            │   ├── "Honest Take" textarea
            │   ├── "Confidence" slider (1-10)
            │   ├── "Unresolved Feeling" text input
            │   └── Submit button → API: /api/response
            │
            ├── Success message + response count
            └── Back to Dashboard button
```

## Database Schema Visualization

```
┌──────────────────────────────────┐
│           users                  │
├──────────────────────────────────┤
│ id (PK, auto-increment)         │
│ username (unique)               │
│ email (unique)                  │
│ hashed_password                 │
│ created_at (timestamp)          │
└───────────┬──────────────────────┘
            │
            │ (1 Facilitator)
            │
            ▼
┌─────────────────────────────────────────────────┐
│            sessions                             │
├─────────────────────────────────────────────────┤
│ id (PK, auto-increment)                        │
│ session_code (unique, 6-char like "ABC123")   │
│ facilitator_id (FK → users.id)                │
│ topic (varchar)                                │
│ description (text)                             │
│ synthesis_result (JSON or null)               │
│ status (open/synthesized/closed)              │
│ created_at (timestamp)                         │
│ updated_at (timestamp)                         │
└───────────┬────────────────────────────────────┘
            │
            │ (Many Responses)
            │
            ▼
┌─────────────────────────────────────────────────┐
│            responses                            │
├─────────────────────────────────────────────────┤
│ id (PK, auto-increment)                        │
│ session_id (FK → sessions.id)                 │
│ honest_take (text)                             │
│ confidence_score (integer 1-10)               │
│ unresolved_feeling (text)                      │
│ submitted_at (timestamp)                       │
└─────────────────────────────────────────────────┘
```

## API Call Flow (Example)

```
USER ACTION: Create Session
     │
     ▼
App.jsx receives form submission (topic, description)
     │
     ▼
POST http://localhost:8000/api/session
  Headers: {
    Authorization: "Bearer eyJhbGc...",
    Content-Type: "application/json"
  }
  Body: {
    topic: "Should we delay Q3?",
    description: "Capacity vs market"
  }
     │
     ▼
FastAPI handler: create_session()
  1. Get current_user from JWT token
  2. Generate unique session_code (ABC123)
  3. Create SessionDB record in SQLite
  4. Commit to database
     │
     ▼
Response: {
  session_code: "ABC123",
  topic: "Should we delay Q3?",
  description: "Capacity vs market"
}
     │
     ▼
React updates Dashboard
  1. Add new session to grid
  2. Display session code to copy
  3. Show 0 responses
```

## Authentication Flow

```
REGISTER
   │
   ├─→ User fills: username, email, password
   │
   ├─→ POST /api/auth/register
   │
   ├─→ Backend:
   │    1. Check username/email not exists
   │    2. Hash password with bcrypt
   │    3. Store User record in database
   │    4. Generate JWT token
   │
   ├─→ Return: { access_token, token_type: "bearer" }
   │
   └─→ Frontend:
        1. Save token to localStorage
        2. Verify with /api/auth/me
        3. Redirect to Dashboard


LOGIN
   │
   ├─→ User fills: username, password
   │
   ├─→ POST /api/auth/login
   │
   ├─→ Backend:
   │    1. Find user by username
   │    2. Verify password with bcrypt
   │    3. Generate JWT token
   │
   ├─→ Return: { access_token, token_type: "bearer" }
   │
   └─→ Frontend:
        1. Save token to localStorage
        2. Verify with /api/auth/me
        3. Redirect to Dashboard


PROTECTED REQUESTS
   │
   ├─→ For any facilitator action, include token:
   │    Authorization: Bearer {token}
   │
   ├─→ Backend validates:
   │    1. Token exists in header
   │    2. Decode and verify JWT signature
   │    3. Check token not expired
   │    4. Get user from token
   │    5. Execute action
   │
   └─→ If invalid/expired: return 401 Unauthorized
```

## Synthesis Pipeline

```
PARTICIPANT SUBMITS RESPONSE
   │
   ├─→ 3 Participants submit their takes
   │    - P1: "Team exhausted"           (confidence: 8)
   │    - P2: "Market waiting"           (confidence: 7)
   │    - P3: "Cut scope, launch MVP"    (confidence: 6)
   │
   └─→ All saved to responses table


FACILITATOR CLICKS "RUN SYNTHESIS"
   │
   ├─→ Frontend: POST /api/synthesize
   │
   ├─→ Backend:
   │    1. Query all responses for session
   │    2. Format into human-readable list
   │    3. Create system prompt with JSON template
   │    4. Create user message with responses
   │
   ├─→ Call Groq API:
   │    groq_client.chat.completions.create(
   │      model="mixtral-8x7b-32768",
   │      messages=[
   │        {role: "system", content: [JSON template]},
   │        {role: "user", content: [responses]}
   │      ],
   │      temperature=0.5,
   │      max_tokens=2000
   │    )
   │
   ├─→ Groq Returns:
   │    ```json
   │    {
   │      "hidden_consensus": {...},
   │      "hidden_tension": {...},
   │      "missing_agenda_item": {...},
   │      "facilitator_recommendation": "...",
   │      "judgment_quality": {...},
   │      "bias_detection": {...},
   │      "decision_readiness": {...},
   │      "future_recommendations": [...]
   │    }
   │    ```
   │
   ├─→ Backend:
   │    1. Parse JSON
   │    2. Store in sessions.synthesis_result
   │    3. Update status to "synthesized"
   │
   └─→ Frontend displays all 7 cards + recommendations


USER SEES RESULTS
   │
   ├─→ 7 Analysis Cards:
   │    ├─ Hidden Consensus (what agrees)
   │    ├─ Hidden Tension (what disagrees)
   │    ├─ Missing Item (what's not discussed)
   │    ├─ Recommendation (what to do)
   │    ├─ Judgment Quality (1-10 score)
   │    ├─ Bias Detection (list of biases)
   │    └─ Decision Readiness (ready? why/why not?)
   │
   └─→ Future Recommendations:
        [
          {
            priority: "high",
            action: "Assess capacity realistically",
            expected_impact: "Accurate planning",
            timeline: "This week"
          },
          {...},
          {...}
        ]
```

## URL Routes (Frontend React)

```
localhost:3000/
  │
  ├─→ [No auth] → Shows LoginRegister
  │
  └─→ [Has auth]
       │
       ├─→ /dashboard (default view)
       │    └─ Session grid, create form, join form
       │
       ├─→ /session/{code}
       │    └─ SessionDetail (responses + synthesis)
       │
       └─→ /participant/{code}
            └─ ParticipantJoin (response form)
            
Note: Using React state (setCurrentView) not react-router-dom
```

## Environment Setup Checklist

```
backend/.env
├─ GROQ_API_KEY=gsk_DWxuu... ✅

backend/requirements.txt
├─ fastapi==0.104.0 ✅
├─ uvicorn==0.24.0 ✅
├─ groq==0.5.0 ✅
├─ sqlalchemy==2.0.23 ✅
├─ python-jose==3.3.0 ✅
├─ passlib==1.7.4 ✅
├─ bcrypt==4.1.1 ✅
└─ ... (11 total) ✅

frontend/package.json
├─ react==18.2.0 ✅
├─ react-dom==18.2.0 ✅
├─ @vitejs/plugin-react==4.2.0 ✅
└─ vite==5.0.0 ✅
```

---

**Print this guide for reference!**
