import { useState, useEffect } from 'react'
import './Dashboard.css'

export default function Dashboard({ token, apiBase, onSelectSession, onParticipantJoin }) {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [topic, setTopic] = useState('')
  const [description, setDescription] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [showJoinForm, setShowJoinForm] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadSessions()
  }, [token, apiBase])

  const loadSessions = async () => {
    try {
      const response = await fetch(`${apiBase}/api/sessions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setSessions(data)
      }
    } catch (error) {
      console.error('Failed to load sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSession = async (e) => {
    e.preventDefault()
    setError('')

    if (!topic.trim()) {
      setError('Topic is required')
      return
    }

    try {
      const response = await fetch(`${apiBase}/api/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ topic, description })
      })

      if (response.ok) {
        const data = await response.json()
        setSessions([data, ...sessions])
        setTopic('')
        setDescription('')
        setShowCreateForm(false)
        onSelectSession(data.session_code)
      }
    } catch (error) {
      setError('Failed to create session')
    }
  }

  const handleJoinSession = (e) => {
    e.preventDefault()
    if (joinCode.trim()) {
      onParticipantJoin(joinCode)
      setJoinCode('')
      setShowJoinForm(false)
    }
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Your sessions</h2>
        <div className="dashboard-actions">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="btn btn-primary"
          >
            + Create session
          </button>
          <button
            onClick={() => setShowJoinForm(!showJoinForm)}
            className="btn btn-secondary"
          >
            Join with code
          </button>
        </div>
      </div>

      {showCreateForm && (
        <div className="create-form-box">
          <form onSubmit={handleCreateSession}>
            <div className="form-group">
              <label>Meeting topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Should we delay the Q3 launch?"
              />
            </div>

            <div className="form-group">
              <label>Description (optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add context about the meeting..."
                rows="3"
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {showJoinForm && (
        <div className="join-form-box">
          <form onSubmit={handleJoinSession}>
            <div className="form-group">
              <label>Session code</label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g., ABC123"
                maxLength="6"
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Join
              </button>
              <button
                type="button"
                onClick={() => setShowJoinForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="loading">Loading sessions...</div>
      ) : sessions.length === 0 ? (
        <div className="empty-state">
          <p>No sessions yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="sessions-grid">
          {sessions.map((session) => (
            <div
              key={session.session_code}
              className={`session-card ${session.status}`}
              onClick={() => onSelectSession(session.session_code)}
            >
              <div className="session-code">
                <span className="label">Session code</span>
                <p className="code">{session.session_code}</p>
              </div>

              <h3>{session.topic}</h3>

              <div className="session-stats">
                <div className="stat">
                  <span className="label">Responses</span>
                  <span className="value">{session.response_count}</span>
                </div>
                <div className="stat">
                  <span className="label">Status</span>
                  <span className={`status-badge status-${session.status}`}>
                    {session.synthesis_ready ? 'Synthesized' : session.status === 'closed' ? 'Closed' : 'Open'}
                  </span>
                </div>
              </div>

              <div className="session-date">
                {new Date(session.created_at).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
