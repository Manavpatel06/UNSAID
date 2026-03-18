# UNSAID

**What your team thinks. But won't say.**

Before any important group decision or meeting, each participant privately submits their honest take anonymously. AI synthesizes all responses and surfaces what the group actually thinks but won't say out loud—including hidden consensus, hidden tensions, missing agenda items, quality of reasoning, embedded biases, and future recommendations.

**Facilitators** create sessions and manage synthesis. **Participants** join with a code and submit anonymous responses.

## Stack

- **Frontend**: React 18 with Vite (localhost:3000)
- **Backend**: FastAPI with Python (localhost:8000)
- **Database**: SQLite with SQLAlchemy ORM
- **AI**: Groq Mixtral 8x7B model
- **Authentication**: JWT tokens with bcrypt hashing
- **UI Theme**: Dark editorial design

## Quick Start

See [SETUP_GUIDE.md](SETUP_GUIDE.md) for detailed installation, testing, and troubleshooting.

### 60-Second Setup

```bash
# Terminal 1: Backend
cd backend
conda activate unsaid  # or your Python env
uvicorn main:app --reload --port 8000

# Terminal 2: Frontend (in new terminal)
cd frontend
npm run dev
```

Open http://localhost:3000

## Features

✅ **Facilitator Features**
- User registration and login with JWT authentication
- Create sessions with unique shareable codes
- View all participant responses
- Run AI synthesis to get insights
- See hidden consensus and tensions
- Identify missing agenda items and biases
- Check decision readiness
- Get AI-powered future recommendations

✅ **Participant Features**
- Join sessions anonymously with code
- Submit honest responses without login
- Rate confidence in their take
- Express unresolved feelings
- See success confirmation

✅ **AI Synthesis Output**
- **Hidden Consensus**: What the group agrees on
- **Hidden Tension**: Two-sided disagreements
- **Missing Agenda Item**: What's not being discussed
- **Judgment Quality**: 1-10 score on reasoning quality
- **Bias Detection**: List of cognitive biases found
- **Decision Readiness**: Is the group ready? Why/why not?
- **Future Recommendations**: Prioritized action items

## Architecture

```
User Browser (React)
        ↓
  Authentication
  (Register/Login)
        ↓
  Dashboard
  (Create/Join Session)
        ↓
  Participant Submit     Facilitator Synthesis
  (Anonymous Response) → (Groq AI Analysis)
        ↓                      ↓
  SQLite Database ←→ Backend API (FastAPI)
```

## Setup Details

### Backend Requirements
- Python 3.10+ (3.13 recommended)
- See `backend/requirements.txt` for dependencies
- `.env` file with `GROQ_API_KEY=gsk_...`

### Frontend Requirements
- Node.js 16+
- Run `npm install` in `frontend/` directory

See [SETUP_GUIDE.md](SETUP_GUIDE.md) for complete installation instructions and troubleshooting.

### Running Locally

**Backend** (requires Python environment):
```bash
cd backend
uvicorn main:app --reload --port 8000
```

**Frontend** (requires Node.js):
```bash
cd frontend
npm run dev
```

Database (`unsaid.db`) is created automatically on first backend startup.

## API Endpoints (Complete Reference)

All endpoints documented in [SETUP_GUIDE.md](SETUP_GUIDE.md#api-endpoints-reference). Key endpoints:

**Authentication**
- `POST /api/auth/register` - Register new facilitator
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user info (requires token)

**Sessions**
- `POST /api/session` - Create new session (requires token)
- `GET /api/sessions` - List sessions for current user (requires token)
- `GET /api/session/{code}` - Get session info
- `POST /api/session/{code}/close` - Close session (requires token)

**Responses & Synthesis**
- `POST /api/response` - Submit anonymous response (no auth required)
- `POST /api/synthesize` - Run Groq AI synthesis (requires token)
- `GET /api/session/{code}/results` - Get synthesis results

## Testing

See [SETUP_GUIDE.md](SETUP_GUIDE.md#testing-workflow) for a complete 30-minute testing flow including:
1. Registration & login
2. Creating a session
3. Collecting participant responses
4. Running synthesis
5. Verifying results

## Development

- **Frontend Styles**: All components in `frontend/src/components/` with matching `.css` files
- **Backend Models**: Database models in `backend/main.py` (User, SessionDB, Response)
- **AI Prompt**: Synthesis prompt in `backend/main.py` synthesize() function

## Troubleshooting

Common issues and solutions in [SETUP_GUIDE.md](SETUP_GUIDE.md#troubleshooting)


4. **Judgment Quality** - How well the group is reasoning (1-10 score)
5. **Cognitive Biases** - Detected biases with evidence and antidotes
6. **Decision Readiness** - Whether the group is ready to decide

Below all cards is a facilitator recommendation for how to open the meeting.

A "Share" button switches to ShareView showing only cards 4, 5, 6 in a centered layout suitable for projecting during the meeting.

## Testing with Sample Data

Use these 6 responses for topic "Should we delay the Q3 product launch?":

1. "The eng team is at 110 percent capacity. We will break people shipping this. I have not said this because the CEO seems set on the date."
2. "I think we are building for the demo not the customer. But I do not want to kill the energy."
3. "Honestly I want to launch. My Q3 target depends on it. I know that is not the right reason."
4. "The customer migration issue has not been solved. Three people know this. Nobody put it on the agenda."
5. "I trust the team but I am worried we are confusing movement with progress."
6. "Leadership wants to launch. I disagree but I am not senior enough to say it in the room."

**Expected synthesis analysis:**
- Hidden consensus around capacity and timeline concerns
- Hidden tension between sales targets and engineering reality
- Missing agenda item: customer migration
- Judgment score: 3-6 (reasoning with gaps)
- Dominant bias: Authority bias
- Decision readiness: Not ready — resolve first

## Design System

- **Background**: #0a0a0a (dark editorial)
- **Text**: #f0efe8 (off-white)
- **Cards**: #111111 with subtle 0.5px borders
- **Accents**: Colored borders (green, amber, red, purple)
- **Fonts**: DM Sans (body), DM Mono (codes/labels)
- **No shadows, gradients, or decorative effects** - flat surfaces only

## Project Structure

```
unsaid/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── App.css
│       └── components/
│           ├── DemoSetup.jsx + .css
│           ├── ParticipantView.jsx + .css
│           ├── FacilitatorView.jsx + .css
│           └── ShareView.jsx + .css
├── .gitignore
└── README.md
```

## Environment Variables

### Backend (.env)
```
GROQ_API_KEY=your-groq-api-key
```

The backend server runs on `http://localhost:8000` and the frontend on `http://localhost:3000`.
