// End-to-end flow against a real PostgreSQL database (seeded with `npm run db:setup`).
// Skipped when DATABASE_URL is not configured.
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from 'node:process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

try { loadEnvFile(new URL('../.env', import.meta.url)); } catch (error) { if (error.code !== 'ENOENT') throw error; }

const CUSTOMER = 'demo_user_ananya';
const PLUMBER = 'demo_provider_a'; // Plumbing, Cleaning, Domestic Help
const HELPER = 'demo_provider_b'; // Domestic Help, Cooking

test('service request flow: raise -> notify -> accept -> price -> complete', { skip: !process.env.DATABASE_URL && 'DATABASE_URL not set' }, async () => {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const port = 19388;
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [fileURLToPath(new URL('../server.js', import.meta.url))], {
    env: { ...process.env, PORT: String(port) },
    stdio: 'inherit',
  });
  const createdIds = [];

  const call = async (path, body, expectStatus = 200) => {
    const res = await fetch(base + path, body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    assert.equal(res.status, expectStatus, `${path}: ${JSON.stringify(data)}`);
    return data;
  };
  const overview = (actorId) => call(`/api/service-requests/overview?actorId=${actorId}`);

  try {
    let health;
    for (let i = 0; i < 50; i++) {
      try { health = await (await fetch(base + '/api/health')).json(); break; } catch { await delay(100); }
    }
    assert.equal(health?.database, 'connected', 'database reachable');

    // Reference data comes from the DB.
    const meta = await call('/api/service-requests/meta');
    const plumbing = meta.categories.find((c) => c.slug === 'plumbing');
    const domestic = meta.categories.find((c) => c.slug === 'domestic-help');
    const basin = plumbing.issueTypes.find((i) => i.slug === 'wash-basin-leak');
    assert.ok(plumbing && domestic && basin && meta.slots.length);

    const base_ = { address: 'B-304, Green Park CHS', locality: 'Naigaon East', preferredDate: meta.today, preferredSlot: meta.slots[0].value };

    // Validation.
    await call('/api/service-requests', { actorId: CUSTOMER, categoryId: plumbing.id, description: 'short', ...base_ }, 400);
    await call('/api/service-requests', { actorId: PLUMBER, categoryId: plumbing.id, description: 'Providers cannot raise requests', ...base_ }, 403);

    // 1. Customer raises a wash basin leak -> plumber is notified.
    const leak = await call('/api/service-requests', {
      actorId: CUSTOMER, categoryId: plumbing.id, issueTypeId: basin.id, urgency: 'URGENT',
      description: 'Water is leaking from under the wash basin since morning.', ...base_,
    }, 201);
    createdIds.push(leak.id);
    assert.equal(leak.status, 'PENDING');
    assert.ok(leak.notifiedCount >= 1);

    const plumberView = await overview(PLUMBER);
    const incoming = plumberView.incoming.find((r) => r.id === leak.id);
    assert.ok(incoming, 'plumber sees the new request');
    assert.equal(incoming.address, null, 'address hidden before accepting');
    assert.ok(!(await overview(HELPER)).incoming.some((r) => r.id === leak.id), 'non-plumber does not see it');

    const plumberBoot = await call(`/api/demo/bootstrap?actorId=${PLUMBER}`);
    assert.ok(plumberBoot.notifications.some((n) => n.relatedRequestId === leak.id && n.type === 'service_request'));

    // 2. A provider outside the category cannot accept; the plumber can.
    await call(`/api/service-requests/${leak.id}/accept`, { actorId: HELPER }, 403);
    const accepted = await call(`/api/service-requests/${leak.id}/accept`, { actorId: PLUMBER });
    assert.equal(accepted.status, 'ACCEPTED');
    assert.ok(accepted.address, 'assigned provider now sees the address');

    // 3. Customer gets the confirmation with the provider's name and contact.
    const mine = (await overview(CUSTOMER)).requests.find((r) => r.id === leak.id);
    assert.equal(mine.provider.id, PLUMBER);
    assert.ok(mine.provider.phone);
    assert.equal(mine.quote.status, 'NONE');
    const boot = await call(`/api/demo/bootstrap?actorId=${CUSTOMER}`);
    const note = boot.notifications.find((n) => n.relatedRequestId === leak.id);
    assert.match(note.title, /Ramesh Patil.*handling your request/);
    await call(`/api/demo/notifications/${note.id}/read`, { actorId: CUSTOMER });

    // 4. Price coordination, then the job lifecycle.
    await call(`/api/service-requests/${leak.id}/start`, { actorId: PLUMBER }, 400);
    await call(`/api/service-requests/${leak.id}/quote`, { actorId: PLUMBER, amount: 450, note: 'Includes new washer' });
    await call(`/api/service-requests/${leak.id}/quote/respond`, { actorId: CUSTOMER, approve: true });
    await call(`/api/service-requests/${leak.id}/start`, { actorId: PLUMBER });
    const done = await call(`/api/service-requests/${leak.id}/complete`, { actorId: PLUMBER });
    assert.equal(done.status, 'COMPLETED');
    assert.equal(done.quote.amount, 450);
    assert.deepEqual(done.timeline.map((e) => e.type), ['created', 'dispatched', 'accepted', 'quote_proposed', 'quote_approved', 'started', 'completed']);

    // 5. Two providers accept the same job at the same moment: exactly one wins.
    const help = await call('/api/service-requests', {
      actorId: CUSTOMER, categoryId: domestic.id, description: 'Need two hours of kitchen help this evening.', ...base_,
    }, 201);
    createdIds.push(help.id);
    assert.equal(help.notifiedCount, 2);
    const results = await Promise.all([PLUMBER, HELPER].map((actorId) =>
      fetch(`${base}/api/service-requests/${help.id}/accept`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actorId }),
      }).then((r) => r.status)));
    assert.deepEqual(results.sort(), [200, 409]);

    // 6. Customer cancels; the assigned provider can no longer act on it.
    await call(`/api/service-requests/${help.id}/cancel`, { actorId: CUSTOMER, reason: 'Sorted it out myself' });
    const winner = (await overview(CUSTOMER)).requests.find((r) => r.id === help.id).provider.id;
    await call(`/api/service-requests/${help.id}/quote`, { actorId: winner, amount: 300 }, 409);
  } finally {
    child.kill();
    if (createdIds.length) await prisma.serviceRequest.deleteMany({ where: { id: { in: createdIds } } });
    await prisma.$disconnect();
  }
});
