import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { createChart, CrosshairMode } from 'lightweight-charts'
import { api } from '../api.js'
import TradePanel from './TradePanel.jsx'
import Journal from './Journal.jsx'
import StatsBar from './StatsBar.jsx'
import './Backtest.css'

const SPEEDS = [1, 2, 5, 10, 30]

export default function Backtest({ session }) {
  const chartRef       = useRef(null)
  const chartInstance  = useRef(null)
  const seriesRef      = useRef(null)
  const allCandles     = useRef([])
  const rafId          = useRef(null)
  const lastFrameTime  = useRef(0)
  const playingRef     = useRef(false)
  const speedRef       = useRef(1)
  const cursorRef      = useRef(0)

  const [cursor, setCursorState] = useState(0)
  const [total,  setTotal]       = useState(0)
  const [playing, setPlaying]    = useState(false)
  const [speed,   setSpeed]      = useState(1)
  const [currentCandle, setCurrentCandle] = useState(null)
  const [loading, setLoading]    = useState(true)
  const [activeTab, setActiveTab] = useState('trade')
  const [trades,  setTrades]     = useState([])
  const [stats,   setStats]      = useState(null)
  const [openTrade, setOpenTrade] = useState(null)

  // Keep refs in sync so rAF loop doesn't need closures
  function setCursor(val) {
    const v = typeof val === 'function' ? val(cursorRef.current) : val
    cursorRef.current = v
    setCursorState(v)
  }

  // Load candles once
  useEffect(() => {
    setLoading(true)
    api.candles(session.pair, session.start_date, session.end_date).then(data => {
      allCandles.current = data
      setTotal(data.length)
      const start = Math.min(50, data.length - 1)
      setCursor(start)
      setLoading(false)
    })
  }, [session])

  // Refresh trades + stats
  const refreshTrades = useCallback(async () => {
    const [t, s] = await Promise.all([
      api.listTrades(session.id),
      api.stats(session.id),
    ])
    setTrades(t)
    setStats(s)
    setOpenTrade(t.find(tr => tr.status === 'open') || null)
  }, [session.id])

  useEffect(() => { refreshTrades() }, [refreshTrades])

  // Init chart once (no dependency on cursor)
  useEffect(() => {
    if (loading || !chartRef.current || chartInstance.current) return

    const chart = createChart(chartRef.current, {
      layout: {
        background: { color: '#001920' },
        textColor: '#5e8c99',
        fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#002530' },
        horzLines: { color: '#002530' },
      },
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: {
        borderColor: '#30363d',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 8,
        barSpacing: 10,
        minBarSpacing: 4,
      },
      rightPriceScale: { borderColor: '#30363d' },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true },
      width: chartRef.current.clientWidth,
      height: chartRef.current.clientHeight,
    })

    const series = chart.addCandlestickSeries({
      upColor:         '#9EE858',  /* Lime Green — bullish */
      downColor:       '#ED254E',  /* Crayola Red — bearish */
      borderUpColor:   '#9EE858',
      borderDownColor: '#ED254E',
      wickUpColor:     '#7cc440',
      wickDownColor:   '#c01a3a',
    })

    chartInstance.current = chart
    seriesRef.current = series

    // Responsive resize
    const ro = new ResizeObserver(entries => {
      for (const e of entries) {
        chart.resize(e.contentRect.width, e.contentRect.height)
      }
    })
    ro.observe(chartRef.current)

    return () => {
      ro.disconnect()
      chart.remove()
      chartInstance.current = null
      seriesRef.current = null
    }
  }, [loading])

  // Push ONE new candle to chart (fast path — no full setData)
  function pushCandle(idx) {
    if (!seriesRef.current) return
    const c = allCandles.current[idx]
    if (!c) return
    seriesRef.current.update({
      time:  Math.floor(new Date(c.dt).getTime() / 1000),
      open:  c.open, high: c.high, low: c.low, close: c.close,
    })
    setCurrentCandle(c)
  }

  // Initial data load onto chart when cursor/loading changes
  useEffect(() => {
    if (loading || !seriesRef.current) return
    const visible = allCandles.current.slice(0, cursor + 1).map(c => ({
      time:  Math.floor(new Date(c.dt).getTime() / 1000),
      open:  c.open, high: c.high, low: c.low, close: c.close,
    }))
    seriesRef.current.setData(visible)
    chartInstance.current?.timeScale().scrollToRealTime()
    const last = allCandles.current[cursor]
    if (last) setCurrentCandle(last)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])  // Only on first load; stepping uses pushCandle

  // rAF-based play loop — smooth, no setInterval jitter
  useEffect(() => {
    playingRef.current = playing
    speedRef.current   = speed

    if (!playing) {
      if (rafId.current) cancelAnimationFrame(rafId.current)
      return
    }

    // ms per candle: speed 1 = 500ms, speed 30 = ~17ms (60fps)
    const msPerCandle = Math.max(16, 500 / speed)

    function tick(now) {
      if (!playingRef.current) return
      if (now - lastFrameTime.current >= msPerCandle) {
        lastFrameTime.current = now
        const next = cursorRef.current + 1
        if (next >= allCandles.current.length) {
          setPlaying(false)
          return
        }
        cursorRef.current = next
        setCursorState(next)
        pushCandle(next)
      }
      rafId.current = requestAnimationFrame(tick)
    }

    lastFrameTime.current = performance.now()
    rafId.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId.current)
  }, [playing, speed])

  function stepForward(n = 1) {
    setPlaying(false)
    const next = Math.min(cursorRef.current + n, allCandles.current.length - 1)
    // Rebuild chart slice to handle jumps
    if (seriesRef.current) {
      const visible = allCandles.current.slice(0, next + 1).map(c => ({
        time: Math.floor(new Date(c.dt).getTime() / 1000),
        open: c.open, high: c.high, low: c.low, close: c.close,
      }))
      seriesRef.current.setData(visible)
      chartInstance.current?.timeScale().scrollToRealTime()
      setCurrentCandle(allCandles.current[next])
    }
    setCursor(next)
  }

  function stepBack(n = 1) {
    setPlaying(false)
    const prev = Math.max(cursorRef.current - n, 0)
    if (seriesRef.current) {
      const visible = allCandles.current.slice(0, prev + 1).map(c => ({
        time: Math.floor(new Date(c.dt).getTime() / 1000),
        open: c.open, high: c.high, low: c.low, close: c.close,
      }))
      seriesRef.current.setData(visible)
      chartInstance.current?.timeScale().scrollToRealTime()
      setCurrentCandle(allCandles.current[prev])
    }
    setCursor(prev)
  }

  function onScrub(e) {
    setPlaying(false)
    stepForward(+e.target.value - cursorRef.current)
  }

  const progress = total > 0 ? ((cursor + 1) / total * 100).toFixed(1) : 0

  if (loading) {
    return (
      <div className="bt-loading">
        <div className="spinner" />
        <p>Loading {session.pair} candles…</p>
      </div>
    )
  }

  return (
    <div className="bt-layout">
      {/* Chart area */}
      <div className="bt-chart-area">
        <div className="bt-info-bar">
          <span className="pair-label">{session.pair}</span>
          {currentCandle && (
            <>
              <span className="candle-time">{currentCandle.dt}</span>
              <CandleOHLC c={currentCandle} />
            </>
          )}
          <span className="progress-info">{cursor + 1} / {total} ({progress}%)</span>
        </div>

        <div className="chart-wrap" ref={chartRef} />

        <div className="bt-controls">
          <div className="ctrl-left">
            <button className="btn-ghost ctrl-btn" onClick={() => stepBack(10)}  title="Back 10">«</button>
            <button className="btn-ghost ctrl-btn" onClick={() => stepBack(1)}   title="Back 1">‹</button>
            <button
              className={`ctrl-btn play-btn ${playing ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => setPlaying(p => !p)}
            >
              {playing ? '⏸ Pause' : '▶ Play'}
            </button>
            <button className="btn-ghost ctrl-btn" onClick={() => stepForward(1)}  title="Step 1">›</button>
            <button className="btn-ghost ctrl-btn" onClick={() => stepForward(10)} title="Step 10">»</button>
          </div>

          <div className="ctrl-right">
            <span className="ctrl-label">Speed</span>
            {SPEEDS.map(s => (
              <button
                key={s}
                className={`speed-btn ${speed === s ? 'speed-active' : ''}`}
                onClick={() => { setSpeed(s); speedRef.current = s }}
              >{s}x</button>
            ))}
          </div>

          <div className="progress-bar-wrap">
            <input
              type="range"
              min={0}
              max={total - 1}
              value={cursor}
              onChange={onScrub}
              className="progress-bar"
            />
          </div>
        </div>
      </div>

      {/* Side panel */}
      <div className="bt-side">
        <div className="side-tabs">
          {[
            { id: 'trade',   label: '⚡ Trade'   },
            { id: 'journal', label: '📓 Journal' },
            { id: 'stats',   label: '📊 Stats'   },
          ].map(tab => (
            <button
              key={tab.id}
              className={`side-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >{tab.label}</button>
          ))}
        </div>

        <div className="side-content">
          {activeTab === 'trade' && (
            <TradePanel
              session={session}
              currentCandle={currentCandle}
              openTrade={openTrade}
              trades={trades}
              onAction={refreshTrades}
            />
          )}
          {activeTab === 'journal' && (
            <Journal
              session={session}
              currentCandle={currentCandle}
              onSaved={refreshTrades}
            />
          )}
          {activeTab === 'stats' && (
            <StatsBar stats={stats} session={session} />
          )}
        </div>
      </div>
    </div>
  )
}

// Memoized OHLC display — avoids re-render on unrelated state changes
const CandleOHLC = React.memo(function CandleOHLC({ c }) {
  const color = c.close >= c.open ? 'var(--green)' : 'var(--red)'
  return (
    <span className="ohlc">
      O <b>{c.open}</b> H <b>{c.high}</b> L <b>{c.low}</b>{' '}
      C <b style={{ color }}>{c.close}</b>
    </span>
  )
})
