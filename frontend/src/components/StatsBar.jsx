import React from 'react'
import './StatsBar.css'

function Stat({ label, value, color }) {
  return (
    <div className="stat-card">
      <span className="stat-val" style={color ? { color } : {}}>{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

export default function StatsBar({ stats, session }) {
  if (!stats) return <p className="stats-empty">No trades yet.</p>

  const balanceColor = stats.balance >= (session?.balance || 10000) ? 'var(--green)' : 'var(--red)'
  const pnlColor = stats.total_pnl >= 0 ? 'var(--green)' : 'var(--red)'
  const pfColor = stats.profit_factor >= 1 ? 'var(--green)' : 'var(--red)'
  const wrColor = stats.win_rate >= 50 ? 'var(--green)' : stats.win_rate >= 40 ? 'var(--yellow)' : 'var(--red)'

  return (
    <div className="stats-panel">
      <div className="stats-grid">
        <Stat label="Balance" value={`$${stats.balance?.toLocaleString()}`} color={balanceColor} />
        <Stat label="Total P&L" value={`${stats.total_pnl >= 0 ? '+' : ''}$${stats.total_pnl}`} color={pnlColor} />
        <Stat label="Win Rate" value={`${stats.win_rate}%`} color={wrColor} />
        <Stat label="Profit Factor" value={stats.profit_factor || '—'} color={pfColor} />
        <Stat label="Total Trades" value={stats.total} />
        <Stat label="Wins" value={stats.wins} color="var(--green)" />
        <Stat label="Losses" value={stats.losses} color="var(--red)" />
        <Stat label="Total Pips" value={`${stats.total_pips >= 0 ? '+' : ''}${stats.total_pips}`} color={pnlColor} />
        <Stat label="Avg Win" value={`$${stats.avg_win}`} color="var(--green)" />
        <Stat label="Avg Loss" value={`$${stats.avg_loss}`} color="var(--red)" />
      </div>

      {stats.total > 0 && (
        <div className="perf-bar-wrap">
          <div className="perf-bar-label">
            <span className="tag-win">W {stats.wins}</span>
            <span className="tag-loss">L {stats.losses}</span>
          </div>
          <div className="perf-bar">
            <div
              className="perf-bar-fill"
              style={{ width: `${stats.win_rate}%` }}
            />
          </div>
          <span className="perf-bar-pct">{stats.win_rate}% win rate</span>
        </div>
      )}

      {stats.total === 0 && (
        <div className="stats-placeholder">
          <p>Start trading to see your performance stats here.</p>
        </div>
      )}
    </div>
  )
}
