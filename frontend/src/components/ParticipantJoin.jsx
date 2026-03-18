import { useState, useEffect } from 'react'
import './ParticipantJoin.css'

export default function ParticipantJoin({ sessionCode, apiBase, onBack }) {
  const [sessionInfo, setSessionInfo] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [formLoading, setFormLoading] = useState(false)
  const [error, setError] = useState('')

  const [responseText, setResponseText] = useState('')
  const [confidence, setConfidence] = useState(5)
  const [unresolved, setUnresolved] = useState('')

  useEffect(() => {
    loadSession()
  }, [sessionCode, apiBase])

  const loadSession = async () => {
    try {
      const response = await fetch(
        `${apiBase}/api/session/${sessionCode}`
      )
      if (response.ok) {
        const data = await response.json()
        setSessionInfo(data)
      } else {
        setError('Session not found')
      }
    } catch (error) {
      setError('Failed to load session')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setFormLoading(true)

    if (!responseText.trim()) {
      setError('Please share your honest take')
      setFormLoading(false)
      return
    }

    try {
      const response = await fetch(`${apiBase}/api/response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_code: sessionCode,
          honest_take: responseText,
          confidence_score: confidence,
          unresolved_feeling: unresolved
        })
      })

      if (response.ok) {
        setSubmitted(true)
      } else {
        const data = await response.json()
        setError(data.detail || 'Failed to submit response')
      }
    } catch (error) {
      setError('Connection failed')
    } finally {
      setFormLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="participant-join">
        <p>Loading session...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="participant-join">
        <div className="error-container">
          <p className="error-message">{error}</p>
          <button onClick={onBack} className="btn btn-primary">
            Back
          </button>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="participant-join">
        <div className="submitted-state">
          <h2>✓ Response recorded</h2>
          <p>Your anonymous response has been submitted.</p>
          <p className="secondary">
            The facilitator will analyze all responses and share the insights with the group.
          </p>
          <button onClick={onBack} className="btn btn-primary">
            Done
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="participant-join">
      <div className="participant-container">
        <button onClick={onBack} className="btn-back">
          ← Back
        </button>

        <div className="participant-form-box">
          <div className="form-header">
            <h2>Share your honest take</h2>
            <p className="session-name">{sessionInfo?.topic}</p>
            <p className="anonymity-note">Your response is anonymous. Be completely honest.</p>
          </div>

          <form onSubmit={handleSubmit} className="participant-form">
            <div className="form-group">
              <label>What do you actually think about this?</label>
              <textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Say the thing you probably won't say out loud in the meeting..."
                className="response-input"
              />
            </div>

            <div className="form-group">
              <label>
                How confident are you in the current direction?{' '}
                <span className="confidence-value">{confidence}/10</span>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={confidence}
                onChange={(e) => setConfidence(parseInt(e.target.value))}
                className="confidence-slider"
              />
              <div className="slider-labels">
                <span>Not at all confident</span>
                <span>Very confident</span>
              </div>
            </div>

            <div className="form-group">
              <label>Is there anything that still feels unresolved?</label>
              <input
                type="text"
                value={unresolved}
                onChange={(e) => setUnresolved(e.target.value)}
                placeholder="What concerns or uncertainties remain?"
                className="unresolved-input"
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button
              type="submit"
              disabled={formLoading || !responseText.trim()}
              className="btn btn-primary btn-large"
            >
              {formLoading ? 'Submitting...' : 'Submit privately'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
