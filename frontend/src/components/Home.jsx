import React, { useState, useEffect } from 'react'
import { useSpring, useTrail, animated, config } from '@react-spring/web'
import { api } from '../api.js'
import './Home.css'

export default function Home({ onStart }) {
  const [pairs,   setPairs]   = useState([])
  const [form,    setForm]    = useState({ pair: '', start_date: '', end_date: '', balance: 10000 })
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const [ready,   setReady]   = useState(false)

  useEffect(() => {
    api.pairs().then(data => {
      setPairs(data)
      if (data.length) {
        const first = data[0]
        setForm(f => ({ ...f, pair: first.pair, start_date: first.from + ' 00:00:00', end_date: first.to + ' 23:59:00' }))
      }
      // Stagger in after data arrives
      requestAnimationFrame(() => setReady(true))
    })
  }, [])

  function onPairChange(e) {
    const pair = e.target.value
    const info  = pairs.find(p => p.pair === pair)
    if (info) setForm(f => ({ ...f, pair, start_date: info.from + ' 00:00:00', end_date: info.to + ' 23:59:00' }))
  }

  async function handleStart(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const session = await api.createSession(form)
      onStart({ ...session, pair: form.pair, start_date: form.start_date, end_date: form.end_date, balance: form.balance })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const selected = pairs.find(p => p.pair === form.pair)

  // Hero: fade + slide up (Emil Kowalski — spring with natural feel)
  const heroSpring = useSpring({
    from:   { opacity: 0, transform: 'translateY(20px)' },
    to:     { opacity: ready ? 1 : 0, transform: ready ? 'translateY(0px)' : 'translateY(20px)' },
    config: { tension: 200, friction: 28 },
    delay:  60,
  })

  // Cards: staggered trail with spring bounce
  const trail = useTrail(2, {
    from:   { opacity: 0, transform: 'translateY(28px)' },
    to:     { opacity: ready ? 1 : 0, transform: ready ? 'translateY(0px)' : 'translateY(28px)' },
    config: { tension: 220, friction: 30 },
    delay:  180,
  })

  return (
    <div className="home">
      {/* Ambient orbs */}
      <div className="home-bg" aria-hidden>
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
        <div className="bg-orb bg-orb-3" />
      </div>

      {/* Hero */}
      <animated.div style={heroSpring} className="home-hero">
        <div className="hero-eyebrow">
          <span className="eyebrow-dot" />
          Manual Backtesting · Trading Journal
        </div>

        <h1 className="hero-title">
          <span className="title-white">Practice on</span>
          <span className="title-red">Real Markets.</span>
        </h1>

        <p className="hero-sub">
          Step through 5 years of live candles bar by bar. Enter trades, write notes, and measure your edge — before risking a cent.
        </p>
      </animated.div>

      {/* Cards */}
      <div className="home-cards">
        {/* Setup */}
        <animated.div style={trail[0]} className="glass-card setup-card">
          <div className="card-header">
            <span className="card-badge">Session</span>
            <h2 className="card-title">Start Backtesting</h2>
          </div>

          <form onSubmit={handleStart} className="setup-form">
            <div className="field-group">
              <label>Instrument</label>
              <select value={form.pair} onChange={onPairChange} required>
                {pairs.map(p => <option key={p.pair} value={p.pair}>{p.pair}</option>)}
              </select>
              {selected && <span className="field-hint">Data: {selected.from} → {selected.to}</span>}
            </div>

            <div className="field-row">
              <div className="field-group">
                <label>From Date</label>
                <input
                  value={form.start_date}
                  onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                  placeholder="2021-01-01 00:00:00"
                  required
                />
              </div>
              <div className="field-group">
                <label>To Date</label>
                <input
                  value={form.end_date}
                  onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                  placeholder="2022-12-31 23:59:00"
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label>Starting Balance (USD)</label>
              <input
                type="number"
                value={form.balance}
                onChange={e => setForm(f => ({ ...f, balance: +e.target.value }))}
                min={100}
                required
              />
            </div>

            {error && <div className="error-msg">{error}</div>}

            <button type="submit" className="btn-primary start-btn" disabled={loading || !form.pair}>
              {loading
                ? <><span className="btn-spinner" /> Loading candles…</>
                : <>▶ &nbsp;Start Session</>
              }
            </button>
          </form>
        </animated.div>

        {/* Info */}
        <animated.div style={trail[1]} className="glass-card info-card">
          <div className="card-header">
            <span className="card-badge">Guide</span>
            <h3 className="card-title">How It Works</h3>
          </div>

          <ul className="how-list">
            {[
              ['Choose an instrument', 'Pick from 10 forex pairs, 5 years of M15 data'],
              ['Charts are hidden', 'Only history up to the current bar is visible'],
              ['Trade the live price', 'Click Buy or Sell — set lot size, SL, and TP'],
              ['Journal as you go', 'Tag notes to the exact chart time and your mood'],
              ['Review your edge', 'Win rate, profit factor, and avg RR update live'],
            ].map(([title, desc], i) => (
              <li key={i}>
                <span className="step">{i + 1}</span>
                <div><strong>{title}</strong> — {desc}</div>
              </li>
            ))}
          </ul>

          <div className="data-chips">
            {[
              { val: 10,    label: 'Pairs' },
              { val: '5yr', label: 'History' },
              { val: 'M15', label: 'Timeframe' },
              { val: '∞',   label: 'Sessions' },
            ].map(({ val, label }) => (
              <div className="data-chip" key={label}>
                <span className="chip-val">{val}</span>
                <span className="chip-label">{label}</span>
              </div>
            ))}
          </div>
        </animated.div>
      </div>
    </div>
  )
}
