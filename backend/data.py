import os
import json
import glob
from functools import lru_cache

DATA_DIR = "/sdcard/trading"

VALID_PAIRS = {
    'AUDCAD','AUDUSD','EURGBP','EURJPY','EURUSD',
    'GBPJPY','GBPUSD','USDCAD','USDJPY','XAUUSD',
}
DATE_RE = __import__('re').compile(r'^\d{4}-\d{2}$')

def get_available_pairs():
    files = glob.glob(os.path.join(DATA_DIR, "*_*.json"))
    pairs = {}
    for f in files:
        name = os.path.basename(f).replace(".json", "")
        parts = name.rsplit("_", 1)
        if len(parts) != 2:
            continue
        pair, date = parts[0], parts[1]
        if pair not in VALID_PAIRS or not DATE_RE.match(date):
            continue
        if pair not in pairs:
            pairs[pair] = []
        pairs[pair].append(date)
    result = []
    for pair, dates in sorted(pairs.items()):
        dates.sort()
        result.append({"pair": pair, "months": dates, "from": dates[0], "to": dates[-1]})
    return result

def load_candles(pair: str, from_date: str = None, to_date: str = None):
    pattern = os.path.join(DATA_DIR, f"{pair}_*.json")
    files = sorted(glob.glob(pattern))
    candles = []
    for f in files:
        with open(f) as fp:
            candles.extend(json.load(fp))
    candles.sort(key=lambda c: c["dt"])
    if from_date:
        candles = [c for c in candles if c["dt"] >= from_date]
    if to_date:
        candles = [c for c in candles if c["dt"] <= to_date]
    return candles
