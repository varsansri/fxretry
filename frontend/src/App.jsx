import React, { useState } from 'react'
import Home from './components/Home.jsx'
import Backtest from './components/Backtest.jsx'
import Sessions from './components/Sessions.jsx'
import './App.css'

export default function App() {
  const [view, setView] = useState('home')
  const [activeSession, setActiveSession] = useState(null)

  function startSession(session) {
    setActiveSession(session)
    setView('backtest')
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-brand" onClick={() => setView('home')}>
          <img src="/logo.png" alt="FxRetry" className="brand-logo-img" />
          <span className="brand-name">Fx<span>Retry</span></span>
        </div>

        <nav className="topbar-nav">
          <button
            className={`nav-btn ${view === 'home' ? 'active' : ''}`}
            onClick={() => setView('home')}
          >New Session</button>

          <button
            className={`nav-btn ${view === 'sessions' ? 'active' : ''}`}
            onClick={() => setView('sessions')}
          >History</button>

          {activeSession && (
            <button
              className={`nav-btn ${view === 'backtest' ? 'active' : ''}`}
              onClick={() => setView('backtest')}
            >
              <span className="nav-live-dot" />
              {activeSession.pair}
            </button>
          )}
        </nav>
      </header>

      <main className="main-content">
        {view === 'home'     && <Home     onStart={startSession} />}
        {view === 'sessions' && <Sessions onResume={s => { setActiveSession(s); setView('backtest') }} />}
        {view === 'backtest' && activeSession && <Backtest session={activeSession} />}
      </main>
    </div>
  )
}
