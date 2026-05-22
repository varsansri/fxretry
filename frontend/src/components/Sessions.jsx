import React, { useState, useEffect } from 'react'
import { api } from '../api.js'
import './Sessions.css'

export default function Sessions({ onResume }) {
  const [sessions, setSessions] = useState([])

  useEffect(() => {
    api.listSessions().then(setSessions)
  }, [])

  if (sessions.length === 0) {
    return (
      <div className="sessions-empty">
        <p>No sessions yet. Start a new one from the home page.</p>
      </div>
    )
  }

  return (
    <div className="sessions-page">
      <div className="sessions-header">
        <h2>Past Sessions</h2>
        <span className="sessions-count">{sessions.length} total</span>
      </div>
      <div className="sessions-grid">
        {sessions.map(s => (
          <div key={s.id} className="session-card">
            <div className="sc-top">
              <span className="sc-pair">{s.pair}</span>
              <span className="sc-tf">{s.timeframe}</span>
              <span className="sc-trades">{s.trade_count} trades</span>
            </div>
            <div className="sc-dates">
              {s.start_date?.slice(0, 10)} → {s.end_date?.slice(0, 10)}
            </div>
            <div className="sc-bottom">
              <span className="sc-balance">${s.balance?.toLocaleString()} start</span>
              <span className="sc-created">{s.created_at?.slice(0, 16)}</span>
            </div>
            <button
              className="btn-primary sc-resume"
              onClick={() => onResume({ ...s })}
            >
              ▶ Resume
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
