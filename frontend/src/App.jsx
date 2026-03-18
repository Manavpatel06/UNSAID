import { useState, useEffect } from 'react'
import './App.css'
import LoginRegister from './components/LoginRegister'
import Dashboard from './components/Dashboard'
import SessionDetail from './components/SessionDetail'
import ParticipantJoin from './components/ParticipantJoin'

const API_BASE = `http://${window.location.hostname}:8000`

export default function App() {
  const [authState, setAuthState] = useState({
    token: localStorage.getItem('token'),
    user: null,
    loading: true
  })
  
  const [currentView, setCurrentView] = useState('dashboard')
  const [selectedSessionCode, setSelectedSessionCode] = useState(null)
  const [participantSessionCode, setParticipantSessionCode] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      verifyToken(token)
    } else {
      setAuthState(prev => ({ ...prev, loading: false }))
    }
  }, [])

  const verifyToken = async (token) => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const user = await response.json()
        setAuthState({ token, user, loading: false })
      } else {
        localStorage.removeItem('token')
        setAuthState({ token: null, user: null, loading: false })
      }
    } catch (error) {
      localStorage.removeItem('token')
      setAuthState({ token: null, user: null, loading: false })
    }
  }

  const handleLogin = (token) => {
    localStorage.setItem('token', token)
    verifyToken(token)
    setCurrentView('dashboard')
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setAuthState({ token: null, user: null, loading: false })
    setCurrentView('dashboard')
  }

  const handleViewSession = (sessionCode) => {
    setSelectedSessionCode(sessionCode)
    setCurrentView('session-detail')
  }

  const handleParticipantJoin = (sessionCode) => {
    setParticipantSessionCode(sessionCode)
    setCurrentView('participant-join')
  }

  if (authState.loading) {
    return (
      <div className="app">
        <div className="loading-screen">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  if (!authState.token) {
    return (
      <div className="app">
        <LoginRegister apiBase={API_BASE} onLogin={handleLogin} />
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1 className="logo">UNSAID</h1>
          <p className="tagline">What your team thinks. But won't say.</p>
        </div>
        <div className="header-right">
          <span className="user-info">{authState.user?.username}</span>
          <button onClick={handleLogout} className="btn btn-logout">
            Log out
          </button>
        </div>
      </header>

      <main className="app-main">
        {currentView === 'dashboard' && (
          <Dashboard
            token={authState.token}
            apiBase={API_BASE}
            onSelectSession={handleViewSession}
            onParticipantJoin={handleParticipantJoin}
          />
        )}
        {currentView === 'session-detail' && (
          <SessionDetail
            sessionCode={selectedSessionCode}
            token={authState.token}
            apiBase={API_BASE}
            onBack={() => setCurrentView('dashboard')}
          />
        )}
        {currentView === 'participant-join' && (
          <ParticipantJoin
            sessionCode={participantSessionCode}
            apiBase={API_BASE}
            onBack={() => setCurrentView('dashboard')}
          />
        )}
      </main>
    </div>
  )
}
