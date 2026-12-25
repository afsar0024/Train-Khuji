import http from 'node:http';

const PORT = 5174;

// Ephemeral in-memory session map only — nothing is stored permanently on disk.
const liveReports = {};
const sseClients = new Set();
const EPHEMERAL_TTL_MS = 30 * 60 * 1000; // 30 minutes max in memory

function pruneExpired() {
  const now = Date.now();
  for (const [id, rep] of Object.entries(liveReports)) {
    if (now - rep.updatedAt > EPHEMERAL_TTL_MS) {
      delete liveReports[id];
    }
  }
}

function broadcast(payload) {
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    res.write(data);
  }
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  pruneExpired();
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/live') {
    sendJson(res, 200, { reports: liveReports, serverTime: Date.now() });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write(`data: ${JSON.stringify({ type: 'INIT', reports: liveReports })}\n\n`);
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/report') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e5) req.destroy();
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const { trainId, lat, lng, delayMinutes, note, source } = parsed;
        if (!trainId) {
          sendJson(res, 400, { error: 'trainId is required' });
          return;
        }
        liveReports[trainId] = {
          trainId,
          lat: typeof lat === 'number' ? lat : null,
          lng: typeof lng === 'number' ? lng : null,
          delayMinutes: typeof delayMinutes === 'number' ? delayMinutes : 0,
          note: note || '',
          source: source || (typeof lat === 'number' ? 'LIVE_GPS' : 'DELAY_REPORT'),
          updatedAt: Date.now(),
        };
        broadcast({ type: 'UPDATE', reports: liveReports });
        sendJson(res, 200, { ok: true, report: liveReports[trainId] });
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON' });
      }
    });
    return;
  }

  if (req.method === 'DELETE' && url.pathname.startsWith('/api/report/')) {
    const trainId = decodeURIComponent(url.pathname.replace('/api/report/', ''));
    delete liveReports[trainId];
    broadcast({ type: 'UPDATE', reports: liveReports });
    sendJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`BD RailTrack Ephemeral Real-Time Server listening on http://127.0.0.1:${PORT}`);
});
