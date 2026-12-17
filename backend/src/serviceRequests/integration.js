// Bridges between the Postgres service-request module and the existing
// in-memory demo store in server.js.
import { prisma, isDbConfigured } from '../db.js';

let warned = false;
function warnOnce(err) {
  if (warned) return;
  warned = true;
  console.warn('[service-requests] Database unavailable, continuing without it:', err.message);
}

// Same shape as the app's existing notifications, so the Notifications
// screen and unread badge show both kinds together.
function toAppNotification(n) {
  return {
    id: n.id,
    recipientId: n.recipientId,
    title: n.title,
    titleHi: n.titleHi,
    message: n.message,
    messageHi: n.messageHi,
    type: 'service_request',
    read: Boolean(n.readAt),
    relatedRequestId: n.requestId ?? undefined,
    createdAt: n.createdAt.toISOString(),
  };
}

export async function listServiceNotifications(actorId) {
  if (!actorId || !isDbConfigured()) return [];
  try {
    const rows = await prisma.notification.findMany({
      where: { recipientId: actorId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map(toAppNotification);
  } catch (err) {
    warnOnce(err);
    return [];
  }
}

// Returns the updated notification, or null if it is not a DB notification.
export async function markServiceNotificationRead(actorId, id) {
  if (!isDbConfigured()) return null;
  const n = await prisma.notification.findUnique({ where: { id } });
  if (!n) return null;
  if (n.recipientId !== actorId) return { forbidden: true };
  const updated = n.readAt ? n : await prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
  return toAppNotification(updated);
}

// Keep a provider's availability and locality in step with their profile.
export async function syncServiceProfile(uid, { servicePresence, locality }) {
  if (!isDbConfigured()) return;
  const data = {};
  if (servicePresence === 'present' || servicePresence === 'absent') data.isAvailable = servicePresence === 'present';
  if (typeof locality === 'string' && locality.trim()) data.locality = locality.trim().slice(0, 100);
  if (!Object.keys(data).length) return;
  try {
    await prisma.user.updateMany({ where: { id: uid }, data });
  } catch (err) {
    warnOnce(err);
  }
}
