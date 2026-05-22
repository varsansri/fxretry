const BASE = '/api'

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

export const api = {
  pairs:          ()             => req('GET',    '/pairs'),
  candles:        (pair, from, to) => req('GET', `/candles/${pair}?from_date=${from}&to_date=${to}`),
  createSession:  (data)         => req('POST',   '/sessions', data),
  listSessions:   ()             => req('GET',    '/sessions'),
  getSession:     (id)           => req('GET',    `/sessions/${id}`),
  openTrade:      (data)         => req('POST',   '/trades', data),
  closeTrade:     (id, data)     => req('PUT',    `/trades/${id}/close`, data),
  deleteTrade:    (id)           => req('DELETE', `/trades/${id}`),
  listTrades:     (sid)          => req('GET',    `/trades?session_id=${sid}`),
  addJournal:     (data)         => req('POST',   '/journal', data),
  listJournal:    (sid)          => req('GET',    `/journal?session_id=${sid}`),
  deleteJournal:  (id)           => req('DELETE', `/journal/${id}`),
  stats:          (sid)          => req('GET',    `/stats?session_id=${sid}`),
}
