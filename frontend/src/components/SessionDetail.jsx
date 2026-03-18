import { useState, useEffect } from 'react'
import './SessionDetail.css'

export default function SessionDetail({ sessionCode, token, apiBase, onBack }) {
  const [session, setSession] = useState(null)
  const [responses, setResponses] = useState([])
  const [synthesis, setSynthesis] = useState(null)
  const [loading, setLoading] = useState(true)
  const [synthesizing, setSynthesizing] = useState(false)
  const [activeTab, setActiveTab] = useState('responses') // responses, synthesis
  const [expandedBias, setExpandedBias] = useState(null)

  useEffect(() => {
    loadSession()
  }, [sessionCode, token, apiBase])

  const loadSession = async () => {
    try {
      const response = await fetch(`${apiBase}/api/session/${sessionCode}`);
      if (response.ok) {
        const data = await response.json()
        setSession(data)

        if (data.synthesis_ready) {
          const resultsResponse = await fetch(
            `${apiBase}/api/session/${sessionCode}/results`
          )
          if (resultsResponse.ok) {
            const resultsData = await resultsResponse.json()
            setSynthesis(resultsData.synthesis)
            setActiveTab('synthesis')
          }
        }
      }
    } catch (error) {
      console.error('Failed to load session:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSynthesizeClick = async () => {
    setSynthesizing(true)
    try {
      const response = await fetch(`${apiBase}/api/synthesize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ session_code: sessionCode })
      })

      if (response.ok) {
        const data = await response.json()
        setSynthesis(data)
        setActiveTab('synthesis')
        loadSession()
      }
    } catch (error) {
      console.error('Failed to synthesize:', error)
    } finally {
      setSynthesizing(false)
    }
  }

  const getReadinessColor = (readinessLevel) => {
    if (readinessLevel === 'Ready to decide') return 'success'
    if (readinessLevel === 'Decide with caution') return 'warning'
    return 'danger'
  }

  const getQualityColor = (label) => {
    if (label === 'Reasoning well') return 'success'
    if (label === 'Reasoning with gaps') return 'warning'
    return 'danger'
  }

  if (loading) return <div className="loading">Loading session...</div>

  return (
    <div className="session-detail">
      <div className="detail-header">
        <button onClick={onBack} className="btn btn-back">
          ← Back to sessions
        </button>
        <div className="header-info">
          <h1>{session?.topic}</h1>
          <p className="session-code-display">{sessionCode}</p>
        </div>
      </div>

      <div className="detail-tabs">
        <button
          className={`tab ${activeTab === 'responses' ? 'active' : ''}`}
          onClick={() => setActiveTab('responses')}
        >
          Responses ({session?.response_count || 0})
        </button>
        <button
          className={`tab ${activeTab === 'synthesis' ? 'active' : ''}`}
          onClick={() => setActiveTab('synthesis')}
          disabled={!synthesis}
        >
          Synthesis Results
        </button>
      </div>

      {activeTab === 'responses' && (
        <div className="responses-tab">
          <div className="responses-info">
            <p>
              {session?.response_count || 0} {(session?.response_count || 0) === 1 ? 'response' : 'responses'} collected
            </p>
            <p className="session-status">
              Status: <span className={`status-badge status-${session?.status}`}>
                {session?.status === 'open' ? 'Open - accepting responses' : 'Closed'}
              </span>
            </p>
          </div>

          {(session?.response_count || 0) > 0 && (
            <button
              onClick={handleSynthesizeClick}
              disabled={synthesizing}
              className="btn btn-primary btn-synthesize"
            >
              {synthesizing ? 'Analyzing...' : 'Run synthesis'}
            </button>
          )}
        </div>
      )}

      {activeTab === 'synthesis' && synthesis && (
        <div className="synthesis-tab">
          {/* Hidden Consensus */}
          {synthesis.hidden_consensus && (
            <div className="result-card border-left-success">
              <h3 className="card-title">Hidden consensus</h3>
              <p className="statement">{synthesis.hidden_consensus.statement}</p>
              {synthesis.hidden_consensus.quotes && synthesis.hidden_consensus.quotes.length > 0 && (
                <div className="quotes">
                  {synthesis.hidden_consensus.quotes.map((quote, idx) => (
                    <div key={idx} className="quote">"{quote}"</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Hidden Tension */}
          {synthesis.hidden_tension && (
            <div className="result-card border-left-warning">
              <h3 className="card-title">Hidden tension</h3>
              <p className="statement">{synthesis.hidden_tension.statement}</p>
              <div className="tension-sides">
                <div className="side">
                  <h4>{synthesis.hidden_tension.side_a?.label}</h4>
                  <p>{synthesis.hidden_tension.side_a?.concern}</p>
                </div>
                <div className="side">
                  <h4>{synthesis.hidden_tension.side_b?.label}</h4>
                  <p>{synthesis.hidden_tension.side_b?.concern}</p>
                </div>
              </div>
            </div>
          )}

          {/* Missing Agenda Item */}
          {synthesis.missing_agenda_item && (
            <div className="result-card border-left-accent">
              <h3 className="card-title">Missing agenda item</h3>
              <h4 className="missing-topic">{synthesis.missing_agenda_item.topic}</h4>
              <p>Mentioned by {synthesis.missing_agenda_item.mentioned_by_count} people</p>
              <p className="why-it-matters">{synthesis.missing_agenda_item.why_it_matters}</p>
            </div>
          )}

          {/* Judgment Quality */}
          {synthesis.judgment_quality && (
            <div className="result-card">
              <h3 className="card-title">Judgment quality</h3>
              <div className="quality-score">{synthesis.judgment_quality.score}/10</div>
              <p className={`quality-label quality-${getQualityColor(synthesis.judgment_quality.label)}`}>
                {synthesis.judgment_quality.label}
              </p>
              <p className="explanation">{synthesis.judgment_quality.explanation}</p>
              <div className="quality-details">
                <div><strong>Strong:</strong> <span className="text-success">{synthesis.judgment_quality.what_is_strong}</span></div>
                <div><strong>Weak:</strong> <span className="text-danger">{synthesis.judgment_quality.what_is_weak}</span></div>
              </div>
            </div>
          )}

          {/* Bias Detection */}
          {synthesis.bias_detection && (
            <div className="result-card">
              <h3 className="card-title">Cognitive biases detected</h3>
              <p>{synthesis.bias_detection.bias_summary}</p>
              <p><strong>Dominant bias:</strong> {synthesis.bias_detection.dominant_bias}</p>
              <div className="biases-list">
                {synthesis.bias_detection.biases_found?.map((bias, idx) => (
                  <div key={idx} className="bias-item">
                    <button
                      className="bias-header"
                      onClick={() => setExpandedBias(expandedBias === idx ? null : idx)}
                    >
                      <span>{bias.name}</span>
                      <span className="toggle">{expandedBias === idx ? '−' : '+'}</span>
                    </button>
                    {expandedBias === idx && (
                      <div className="bias-details">
                        <div><strong>Evidence:</strong> {bias.evidence}</div>
                        <div><strong>Impact:</strong> {bias.impact}</div>
                        <div className="antidote"><strong>Antidote:</strong> {bias.antidote}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Decision Readiness */}
          {synthesis.decision_readiness && (
            <div className="result-card">
              <h3 className="card-title">Decision readiness</h3>
              <p className={`readiness-level readiness-${getReadinessColor(synthesis.decision_readiness.readiness_level)}`}>
                {synthesis.decision_readiness.readiness_level}
              </p>
              {synthesis.decision_readiness.blocking_reason && (
                <div className="blocking-box">
                  <strong>Blocking issue:</strong>
                  <p>{synthesis.decision_readiness.blocking_reason}</p>
                </div>
              )}
              <div className="recommended-action">
                <strong>Recommended action:</strong>
                <p>{synthesis.decision_readiness.recommended_action}</p>
              </div>
              <p className="time-estimate">Est. time: {synthesis.decision_readiness.time_estimate}</p>
            </div>
          )}

          {/* Facilitator Recommendation */}
          {synthesis.facilitator_recommendation && (
            <div className="result-card recommendation-card">
              <h3 className="card-title">How to open this meeting</h3>
              <p>{synthesis.facilitator_recommendation}</p>
            </div>
          )}

          {/* Future Recommendations */}
          {synthesis.future_recommendations && synthesis.future_recommendations.length > 0 && (
            <div className="result-card">
              <h3 className="card-title">Future recommendations</h3>
              <div className="recommendations-list">
                {synthesis.future_recommendations.map((rec, idx) => (
                  <div key={idx} className={`recommendation priority-${rec.priority}`}>
                    <div className="rec-priority">{rec.priority}</div>
                    <div className="rec-content">
                      <strong>{rec.action}</strong>
                      <p>{rec.expected_impact}</p>
                      <p className="timeline">Timeline: {rec.timeline}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
