from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
import os

from db import init_db, get_conn
from data import get_available_pairs, load_candles

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()

# ── Candle data ──────────────────────────────────────────────────────────────

@app.get("/api/pairs")
def pairs():
    return get_available_pairs()

@app.get("/api/candles/{pair}")
def candles(pair: str, from_date: str = None, to_date: str = None):
    data = load_candles(pair.upper(), from_date, to_date)
    if not data:
        raise HTTPException(404, "No candles found for this pair/range")
    return data

# ── Sessions ─────────────────────────────────────────────────────────────────

class SessionCreate(BaseModel):
    pair: str
    start_date: str
    end_date: str
    timeframe: str = "M15"
    balance: float = 10000

@app.post("/api/sessions")
def create_session(body: SessionCreate):
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO sessions (pair, start_date, end_date, timeframe, balance) VALUES (?,?,?,?,?)",
        (body.pair.upper(), body.start_date, body.end_date, body.timeframe, body.balance)
    )
    conn.commit()
    session_id = cur.lastrowid
    conn.close()
    return {"id": session_id}

@app.get("/api/sessions")
def list_sessions():
    conn = get_conn()
    rows = conn.execute(
        "SELECT s.*, COUNT(t.id) as trade_count FROM sessions s LEFT JOIN trades t ON t.session_id=s.id GROUP BY s.id ORDER BY s.created_at DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/api/sessions/{session_id}")
def get_session(session_id: int):
    conn = get_conn()
    row = conn.execute("SELECT * FROM sessions WHERE id=?", (session_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(404, "Session not found")
    return dict(row)

# ── Trades ────────────────────────────────────────────────────────────────────

class TradeOpen(BaseModel):
    session_id: int
    direction: str
    entry_price: float
    entry_time: str
    lot_size: float = 0.1
    sl: Optional[float] = None
    tp: Optional[float] = None
    notes: Optional[str] = None

class TradeClose(BaseModel):
    exit_price: float
    exit_time: str

@app.post("/api/trades")
def open_trade(body: TradeOpen):
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO trades (session_id, direction, entry_price, entry_time, lot_size, sl, tp, notes) VALUES (?,?,?,?,?,?,?,?)",
        (body.session_id, body.direction.upper(), body.entry_price, body.entry_time,
         body.lot_size, body.sl, body.tp, body.notes)
    )
    conn.commit()
    trade_id = cur.lastrowid
    conn.close()
    return {"id": trade_id}

@app.put("/api/trades/{trade_id}/close")
def close_trade(trade_id: int, body: TradeClose):
    conn = get_conn()
    trade = conn.execute("SELECT * FROM trades WHERE id=?", (trade_id,)).fetchone()
    if not trade:
        raise HTTPException(404, "Trade not found")
    if trade["status"] == "closed":
        raise HTTPException(400, "Trade already closed")

    direction = trade["direction"]
    entry = trade["entry_price"]
    exit_p = body.exit_price
    lot = trade["lot_size"]

    # pip value: for most pairs 1 pip = 0.0001, for JPY pairs 0.01
    pair_row = conn.execute("SELECT pair FROM sessions WHERE id=?", (trade["session_id"],)).fetchone()
    pair = pair_row["pair"] if pair_row else ""
    pip_size = 0.01 if "JPY" in pair else 0.0001
    pip_value = 10 * lot  # per pip for standard lot

    if direction == "BUY":
        pips = (exit_p - entry) / pip_size
    else:
        pips = (entry - exit_p) / pip_size

    pnl = round(pips * pip_value, 2)

    conn.execute(
        "UPDATE trades SET exit_price=?, exit_time=?, pnl=?, pips=?, status='closed' WHERE id=?",
        (exit_p, body.exit_time, pnl, round(pips, 1), trade_id)
    )
    conn.commit()
    conn.close()
    return {"pnl": pnl, "pips": round(pips, 1)}

@app.get("/api/trades")
def list_trades(session_id: int):
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM trades WHERE session_id=? ORDER BY created_at DESC",
        (session_id,)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.delete("/api/trades/{trade_id}")
def delete_trade(trade_id: int):
    conn = get_conn()
    conn.execute("DELETE FROM trades WHERE id=?", (trade_id,))
    conn.commit()
    conn.close()
    return {"ok": True}

# ── Journal ───────────────────────────────────────────────────────────────────

class JournalEntry(BaseModel):
    session_id: int
    note: str
    chart_time: Optional[str] = None
    mood: Optional[str] = None

@app.post("/api/journal")
def add_journal(body: JournalEntry):
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO journal (session_id, note, chart_time, mood) VALUES (?,?,?,?)",
        (body.session_id, body.note, body.chart_time, body.mood)
    )
    conn.commit()
    entry_id = cur.lastrowid
    conn.close()
    return {"id": entry_id}

@app.get("/api/journal")
def list_journal(session_id: int):
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM journal WHERE session_id=? ORDER BY created_at ASC",
        (session_id,)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.delete("/api/journal/{entry_id}")
def delete_journal(entry_id: int):
    conn = get_conn()
    conn.execute("DELETE FROM journal WHERE id=?", (entry_id,))
    conn.commit()
    conn.close()
    return {"ok": True}

# ── Stats ─────────────────────────────────────────────────────────────────────

@app.get("/api/stats")
def stats(session_id: int):
    conn = get_conn()
    session = conn.execute("SELECT * FROM sessions WHERE id=?", (session_id,)).fetchone()
    trades = conn.execute(
        "SELECT * FROM trades WHERE session_id=? AND status='closed'",
        (session_id,)
    ).fetchall()
    conn.close()

    if not trades:
        return {"total": 0, "wins": 0, "losses": 0, "win_rate": 0,
                "total_pnl": 0, "total_pips": 0, "avg_win": 0, "avg_loss": 0,
                "profit_factor": 0, "balance": session["balance"] if session else 10000}

    wins = [t for t in trades if t["pnl"] > 0]
    losses = [t for t in trades if t["pnl"] <= 0]
    total_pnl = sum(t["pnl"] for t in trades)
    total_pips = sum(t["pips"] for t in trades)
    gross_win = sum(t["pnl"] for t in wins) if wins else 0
    gross_loss = abs(sum(t["pnl"] for t in losses)) if losses else 0

    return {
        "total": len(trades),
        "wins": len(wins),
        "losses": len(losses),
        "win_rate": round(len(wins) / len(trades) * 100, 1),
        "total_pnl": round(total_pnl, 2),
        "total_pips": round(total_pips, 1),
        "avg_win": round(gross_win / len(wins), 2) if wins else 0,
        "avg_loss": round(gross_loss / len(losses), 2) if losses else 0,
        "profit_factor": round(gross_win / gross_loss, 2) if gross_loss > 0 else 0,
        "balance": round((session["balance"] if session else 10000) + total_pnl, 2),
    }

# ── Serve frontend ────────────────────────────────────────────────────────────

FRONTEND_DIST = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")

if os.path.exists(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
