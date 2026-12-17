// Server-Sent Events hub: pushes "something changed" signals to connected
// browsers so providers see new requests and customers see acceptance live.
// In-process only; with several server instances use Postgres LISTEN/NOTIFY
// or Redis pub/sub instead.

const clients = new Map(); // userId -> Set<res>

export function subscribe(req, res, userId) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 5000\n\n');

  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(res);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => {
    clearInterval(heartbeat);
    const set = clients.get(userId);
    set?.delete(res);
    if (set && set.size === 0) clients.delete(userId);
  });
}

export function publish(userIds, payload) {
  const data = `event: service-request\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const id of new Set(userIds)) {
    for (const res of clients.get(id) ?? []) res.write(data);
  }
}
