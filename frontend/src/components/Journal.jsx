import React, { useState, useEffect } from 'react'
import { api } from '../api.js'
import './Journal.css'

const MOODS = ['😊 Confident', '😐 Neutral', '😰 Anxious', '😤 FOMO', '😴 Tired']

export default function Journal({ session, currentCandle, onSaved }) {
  const [note, setNote] = useState('')
  const [mood, setMood] = useState('')
  const [entries, setEntries] = useState([])
  const [saving, setSaving] = useState(false)

  async function loadEntries() {
    const data = await api.listJournal(session.id)
    setEntries(data)
  }

  useEffect(() => { loadEntries() }, [session.id])

  async function save() {
    if (!note.trim()) return
    setSaving(true)
    try {
      await api.addJournal({
        session_id: session.id,
        note: note.trim(),
        chart_time: currentCandle?.dt || null,
        mood: mood || null,
      })
      setNote('')
      setMood('')
      await loadEntries()
      onSaved?.()
    } finally {
      setSaving(false)
    }
  }

  async function remove(id) {
    await api.deleteJournal(id)
    loadEntries()
  }

  return (
    <div className="journal">
      <div className="journal-input">
        {currentCandle && (
          <div className="jnl-time">📍 {currentCandle.dt}</div>
        )}
        <textarea
          className="jnl-textarea"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="What do you see? What's your thesis? How are you feeling?"
          rows={4}
          onKeyDown={e => {
            if (e.key === 'Enter' && e.ctrlKey) save()
          }}
        />
        <div className="mood-row">
          {MOODS.map(m => (
            <button
              key={m}
              className={`mood-btn ${mood === m ? 'mood-active' : ''}`}
              onClick={() => setMood(m === mood ? '' : m)}
            >{m}</button>
          ))}
        </div>
        <button
          className="btn-primary save-note-btn"
          onClick={save}
          disabled={saving || !note.trim()}
        >
          {saving ? 'Saving…' : '+ Add Note  (Ctrl+Enter)'}
        </button>
      </div>

      <div className="jnl-entries">
        <div className="jnl-entries-header">
          Notes <span className="entry-count">{entries.length}</span>
        </div>
        {entries.length === 0 && (
          <p className="empty-msg">No notes yet. Start writing as you replay.</p>
        )}
        {[...entries].reverse().map(e => (
          <div key={e.id} className="jnl-entry">
            <div className="entry-meta">
              {e.chart_time && <span className="entry-time">📍 {e.chart_time}</span>}
              {e.mood && <span className="entry-mood">{e.mood}</span>}
              <button className="del-btn" onClick={() => remove(e.id)}>×</button>
            </div>
            <p className="entry-text">{e.note}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
