import React, { useState } from 'react'
import { api } from '../api.js'
import './TradePanel.css'

export default function TradePanel({ session, currentCandle, openTrade, trades, onAction }) {
  const [lot, setLot] = useState('0.10')
  const [sl, setSl] = useState('')
  const [tp, setTp] = useState('')
  const [notes, setNotes] = useState('')
  const [closing, setClosing] = useState(false)

  const price = currentCandle?.close ?? 0

  async function enterTrade(direction) {
    if (!currentCandle) return
    await api.openTrade({
      session_id: session.id,
      direction,
      entry_price: price,
      entry_time: currentCandle.dt,
      lot_size: parseFloat(lot) || 0.1,
      sl: sl ? parseFloat(sl) : null,
      tp: tp ? parseFloat(tp) : null,
      notes: notes || null,
    })
    setNotes('')
    onAction()
  }

  async function closeCurrentTrade() {
    if (!openTrade || !currentCandle) return
    setClosing(true)
    try {
      await api.closeTrade(openTrade.id, {
        exit_price: price,
        exit_time: currentCandle.dt,
      })
      onAction()
    } finally {
      setClosing(false)
    }
  }

  async function deleteTrade(id) {
    await api.deleteTrade(id)
    onAction()
  }

  const closedTrades = trades.filter(t => t.status === 'closed')
  const totalPnl = closedTrades.reduce((s, t) => s + (t.pnl || 0), 0)

  return (
    <div className="trade-panel">
      {/* Current price */}
      <div className="price-display">
        <span className="price-label">Current Price</span>
        <span className="price-val">{price.toFixed(5)}</span>
      </div>

      {/* Open trade banner */}
      {openTrade ? (
        <div className={`open-trade-banner ${openTrade.direction === 'BUY' ? 'buy-banner' : 'sell-banner'}`}>
          <div className="ot-header">
            <span className="ot-dir">{openTrade.direction}</span>
            <span className="ot-lot">{openTrade.lot_size} lot</span>
            <span className="ot-entry">@ {openTrade.entry_price}</span>
          </div>
          {currentCandle && (
            <div className="ot-live-pnl">
              {(() => {
                const pair = session.pair || ''
                const pipSize = pair.includes('JPY') ? 0.01 : 0.0001
                const pips = openTrade.direction === 'BUY'
                  ? (price - openTrade.entry_price) / pipSize
                  : (openTrade.entry_price - price) / pipSize
                const pnl = pips * 10 * openTrade.lot_size
                const color = pnl >= 0 ? 'var(--green)' : 'var(--red)'
                return (
                  <span style={{ color }}>
                    {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)} USD &nbsp;
                    ({pips >= 0 ? '+' : ''}{pips.toFixed(1)} pips)
                  </span>
                )
              })()}
            </div>
          )}
          <button
            className="btn-danger close-btn"
            onClick={closeCurrentTrade}
            disabled={closing}
          >
            {closing ? 'Closing…' : '✕ Close Trade'}
          </button>
        </div>
      ) : (
        /* Entry form */
        <div className="entry-form">
          <div className="entry-row">
            <div className="entry-field">
              <label>Lot Size</label>
              <input value={lot} onChange={e => setLot(e.target.value)} placeholder="0.10" />
            </div>
          </div>
          <div className="entry-row">
            <div className="entry-field">
              <label>Stop Loss</label>
              <input value={sl} onChange={e => setSl(e.target.value)} placeholder="optional" />
            </div>
            <div className="entry-field">
              <label>Take Profit</label>
              <input value={tp} onChange={e => setTp(e.target.value)} placeholder="optional" />
            </div>
          </div>
          <div className="entry-field">
            <label>Trade Note</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Setup reason…"
              rows={2}
            />
          </div>
          <div className="direction-btns">
            <button className="btn-buy dir-btn" onClick={() => enterTrade('BUY')}>
              ▲ BUY
            </button>
            <button className="btn-sell dir-btn" onClick={() => enterTrade('SELL')}>
              ▼ SELL
            </button>
          </div>
        </div>
      )}

      {/* Trade history */}
      <div className="trade-history">
        <div className="th-header">
          <span>Trade History</span>
          <span className={totalPnl >= 0 ? 'tag-win' : 'tag-loss'}>
            {totalPnl >= 0 ? '+' : ''}{totalPnl.toFixed(2)} USD
          </span>
        </div>
        {closedTrades.length === 0 && (
          <p className="empty-msg">No closed trades yet</p>
        )}
        {closedTrades.map(t => (
          <div key={t.id} className="trade-row">
            <div className="tr-top">
              <span className={t.direction === 'BUY' ? 'tag-win' : 'tag-loss'}>{t.direction}</span>
              <span className="tr-lot">{t.lot_size}L</span>
              <span className={t.pnl >= 0 ? 'tag-win tr-pnl' : 'tag-loss tr-pnl'}>
                {t.pnl >= 0 ? '+' : ''}{t.pnl?.toFixed(2)}
              </span>
              <button className="del-btn" onClick={() => deleteTrade(t.id)}>×</button>
            </div>
            <div className="tr-detail">
              <span>{t.entry_price} → {t.exit_price}</span>
              <span className="tr-pips">{t.pips >= 0 ? '+' : ''}{t.pips}p</span>
            </div>
            {t.notes && <div className="tr-note">{t.notes}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
