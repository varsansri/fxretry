# FxRetry — Manual Forex Backtester + Journal

> Replay 5 years of real candles bar by bar. Trade, journal, and build your edge before risking a cent.

## Stack
- **Backend**: FastAPI + SQLite (Python)
- **Frontend**: React + Vite + TradingView Lightweight Charts
- **Animations**: react-spring physics
- **Data**: M15 candles — 10 forex pairs, 2021–2025

## Features
- Bar-by-bar chart replay (1x–30x speed, 60fps rAF loop)
- Manual Buy/Sell with lot size, SL, TP
- Live P&L tracking while trade is open
- Trading journal with mood tags + chart-time stamps
- Stats: win rate, profit factor, avg RR, total pips
- Session history and resuming
- Glassmorphism UI — Gunmetal `#002A32` + Red `#ED254E` + Lime `#9EE858`

## Setup

### 1. Add your candle data
Put your JSON files in `/sdcard/trading/` (or update `DATA_DIR` in `backend/data.py`):
```
EURUSD_2021-01.json
EURUSD_2021-02.json
...
```
Each file: `[{"dt": "2021-01-03 17:00:00", "open": 1.22, "high": 1.23, "low": 1.21, "close": 1.225}, ...]`

### 2. Run (production)
```bash
bash start.sh
# Open http://localhost:8000
```

### 3. Dev mode (hot reload)
```bash
# Terminal 1
bash dev.sh backend

# Terminal 2
bash dev.sh frontend
# Open http://localhost:5173
```

## Supported Pairs
AUDCAD · AUDUSD · EURGBP · EURJPY · EURUSD · GBPJPY · GBPUSD · USDCAD · USDJPY · XAUUSD
