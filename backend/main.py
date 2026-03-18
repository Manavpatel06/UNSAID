from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import create_engine, Column, String, Integer, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session as DBSession
from pydantic import BaseModel
from groq import Groq
from datetime import datetime, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import json
import random
import string
import os
from dotenv import load_dotenv

load_dotenv()

# Database setup
DATABASE_URL = "sqlite:///./unsaid.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Security
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# FastAPI app
app = FastAPI(title="UNSAID")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Groq client
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# ===== DATABASE MODELS =====
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

class SessionDB(Base):
    __tablename__ = "sessions"
    id = Column(Integer, primary_key=True, index=True)
    session_code = Column(String, unique=True, index=True)
    facilitator_id = Column(Integer, ForeignKey("users.id"))
    topic = Column(String)
    description = Column(Text, nullable=True)
    synthesis_result = Column(JSON, nullable=True)
    status = Column(String, default="open")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Response(Base):
    __tablename__ = "responses"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"))
    honest_take = Column(Text)
    confidence_score = Column(Integer)
    unresolved_feeling = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(bind=engine)

# ===== PYDANTIC MODELS =====
class UserRegister(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class SessionCreate(BaseModel):
    topic: str
    description: str = ""

class ResponseSubmit(BaseModel):
    session_code: str
    honest_take: str
    confidence_score: int
    unresolved_feeling: str = ""

# ===== UTILITY FUNCTIONS =====
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(hours=24)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: DBSession = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise credentials_exception
    return user

def generate_session_code():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

# ===== AUTH ENDPOINTS =====
@app.post("/api/auth/register")
async def register(user: UserRegister, db: DBSession = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = hash_password(user.password)
    new_user = User(username=user.username, email=user.email, hashed_password=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/api/auth/login")
async def login(user: UserLogin, db: DBSession = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username).first()
    if not db_user or not verify_password(user.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "created_at": current_user.created_at
    }

# ===== SESSION ENDPOINTS =====
@app.post("/api/session")
async def create_session(
    request: SessionCreate,
    current_user: User = Depends(get_current_user),
    db: DBSession = Depends(get_db)
):
    session_code = generate_session_code()
    while db.query(SessionDB).filter(SessionDB.session_code == session_code).first():
        session_code = generate_session_code()
    
    new_session = SessionDB(
        session_code=session_code,
        facilitator_id=current_user.id,
        topic=request.topic,
        description=request.description
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    
    return {
        "session_code": session_code,
        "topic": request.topic,
        "description": request.description
    }

@app.get("/api/session/{session_code}")
async def get_session(session_code: str, db: DBSession = Depends(get_db)):
    session = db.query(SessionDB).filter(SessionDB.session_code == session_code).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    response_count = db.query(Response).filter(Response.session_id == session.id).count()
    
    return {
        "topic": session.topic,
        "description": session.description,
        "response_count": response_count,
        "synthesis_ready": session.synthesis_result is not None,
        "facilitator_id": session.facilitator_id,
        "session_code": session.session_code,
        "status": session.status
    }

@app.get("/api/sessions")
async def list_sessions(current_user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    sessions = db.query(SessionDB).filter(SessionDB.facilitator_id == current_user.id).all()
    result = []
    for session in sessions:
        response_count = db.query(Response).filter(Response.session_id == session.id).count()
        result.append({
            "session_code": session.session_code,
            "topic": session.topic,
            "response_count": response_count,
            "status": session.status,
            "created_at": session.created_at,
            "synthesis_ready": session.synthesis_result is not None
        })
    return result

# ===== RESPONSE ENDPOINTS =====
@app.post("/api/response")
async def submit_response(request: ResponseSubmit, db: DBSession = Depends(get_db)):
    session = db.query(SessionDB).filter(SessionDB.session_code == request.session_code).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.status == "closed":
        raise HTTPException(status_code=400, detail="Session is closed")
    
    new_response = Response(
        session_id=session.id,
        honest_take=request.honest_take,
        confidence_score=request.confidence_score,
        unresolved_feeling=request.unresolved_feeling
    )
    db.add(new_response)
    db.commit()
    
    response_count = db.query(Response).filter(Response.session_id == session.id).count()
    
    return {
        "success": True,
        "response_count": response_count
    }

# ===== SYNTHESIS ENDPOINT =====
@app.post("/api/synthesize")
async def synthesize(
    request: dict,
    current_user: User = Depends(get_current_user),
    db: DBSession = Depends(get_db)
):
    session_code = request.get("session_code")
    session = db.query(SessionDB).filter(SessionDB.session_code == session_code).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.facilitator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    responses = db.query(Response).filter(Response.session_id == session.id).all()
    
    if not responses:
        raise HTTPException(status_code=400, detail="No responses to synthesize")
    
    responses_list = [f"{i+1}. {r.honest_take}" for i, r in enumerate(responses)]
    responses_text = "\n".join(responses_list)
    
    user_message = f"""Meeting topic: {session.topic}
Number of responses: {len(responses)}
Anonymous responses:
{responses_text}"""
    
    system_prompt = """You are an expert facilitator analyzing anonymous pre-meeting responses to surface what a group actually thinks. Your analysis should be deep, nuanced, and actionable.

Produce ONLY valid JSON. No markdown. No code blocks. Just pure JSON.

Guidelines for each field:
- hidden_consensus: What the group TRULY agrees on (often unstated). Find the common ground beneath different phrasings.
- hidden_tension: The real disagreement - not surface-level but underlying values/assumptions that conflict.
- missing_agenda_item: What's implied but not explicitly on the agenda that affects this decision.
- facilitator_recommendation: Specific, actionable next steps for the facilitator to take in the meeting.
- judgment_quality: Assess logical reasoning, evidence quality, and cognitive traps.
- bias_detection: Identify specific cognitive biases with evidence from the responses.
- decision_readiness: Can the group decide now or do they need more info/alignment?
- future_recommendations: Prioritized actions with clear impact and timeline.

{
  "hidden_consensus": {
    "statement": "one clear sentence - what the group actually agrees on",
    "respondent_count": 0,
    "quotes": ["direct quote showing this", "another quote"],
    "severity": "high/medium/low - how important is this agreement",
    "why_significant": "why this matters for the decision"
  },
  "hidden_tension": {
    "statement": "the core disagreement",
    "side_a": {"label": "one perspective", "concern": "what they value/fear", "count": 0},
    "side_b": {"label": "opposing perspective", "concern": "what they value/fear", "count": 0},
    "quotes": ["quote from side A", "quote from side B"],
    "root_cause": "what underlying values/assumptions are in conflict"
  },
  "missing_agenda_item": {
    "topic": "what's not being discussed",
    "mentioned_by_count": 0,
    "why_it_matters": "how it affects the decision",
    "recommendation": "should this be explicitly discussed"
  },
  "facilitator_recommendation": "paragraph with 2-3 specific actions. Example: 'Start by stating the consensus on X. Then address the tension between Y and Z. Ask clarifying questions about...'",
  "judgment_quality": {
    "score": 1-10,
    "label": "Poor reasoning/Reasoning with gaps/Good reasoning/Excellent reasoning",
    "explanation": "why you gave this score based on the responses",
    "what_is_strong": "what reasoning is solid",
    "what_is_weak": "where logic breaks down or assumptions aren't tested"
  },
  "bias_detection": {
    "biases_found": [
      {"name": "specific bias", "evidence": "quote or pattern showing this", "impact": "how it affects judgment", "antidote": "how to counter this in discussion"}
    ],
    "dominant_bias": "which bias is most prevalent",
    "bias_summary": "overall pattern of thinking"
  },
  "decision_readiness": {
    "ready": true/false,
    "readiness_level": "Not ready/Needs clarification/Ready with caution/Ready to decide",
    "blocking_reason": "if not ready, what's blocking consensus",
    "recommended_action": "specific next step to increase readiness",
    "time_estimate": "how long to resolve this"
  },
  "future_recommendations": [
    {"priority": "high/medium/low", "action": "specific action", "expected_impact": "what will change", "timeline": "when", "owner": "who should lead this"},
    {"priority": "high", "action": "...", "expected_impact": "...", "timeline": "...", "owner": "..."}
  ]
}"""
    
    try:
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message}
            ],
            temperature=0.5,
            max_tokens=2000
        )
        
        synthesis_text = response.choices[0].message.content.strip()
        print(f"DEBUG: Raw Groq response: {synthesis_text[:200]}")
        
        # Clean any markdown
        if "```" in synthesis_text:
            synthesis_text = synthesis_text.split("```")[1]
            if synthesis_text.startswith("json"):
                synthesis_text = synthesis_text[4:]
        
        synthesis = json.loads(synthesis_text)
        
        session.synthesis_result = synthesis
        session.status = "synthesized"
        db.commit()
        
        return synthesis
    except json.JSONDecodeError as e:
        print(f"DEBUG: JSON parse error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"JSON parse error: {str(e)}")
    except Exception as e:
        print(f"DEBUG: Synthesis error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@app.get("/api/session/{session_code}/results")
async def get_results(session_code: str, db: DBSession = Depends(get_db)):
    session = db.query(SessionDB).filter(SessionDB.session_code == session_code).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if not session.synthesis_result:
        raise HTTPException(status_code=400, detail="Synthesis not available yet")
    
    return {
        "topic": session.topic,
        "synthesis": session.synthesis_result,
        "created_at": session.created_at
    }

@app.post("/api/session/{session_code}/close")
async def close_session(
    session_code: str,
    current_user: User = Depends(get_current_user),
    db: DBSession = Depends(get_db)
):
    session = db.query(SessionDB).filter(SessionDB.session_code == session_code).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.facilitator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    session.status = "closed"
    db.commit()
    
    return {"status": "closed"}
