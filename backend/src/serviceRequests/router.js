import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { publish, subscribe } from './events.js';

// ---------------------------------------------------------------------------
// Reference data served to the frontend (it never hard-codes these).
// ---------------------------------------------------------------------------
export const TIME_SLOTS = [
  { value: '08:00-10:00', label: '8 – 10 AM', labelHi: 'सुबह 8 – 10' },
  { value: '10:00-12:00', label: '10 AM – 12 PM', labelHi: 'सुबह 10 – दोपहर 12' },
  { value: '12:00-14:00', label: '12 – 2 PM', labelHi: 'दोपहर 12 – 2' },
  { value: '14:00-16:00', label: '2 – 4 PM', labelHi: 'दोपहर 2 – 4' },
  { value: '16:00-18:00', label: '4 – 6 PM', labelHi: 'शाम 4 – 6' },
  { value: '18:00-20:00', label: '6 – 8 PM', labelHi: 'शाम 6 – 8' },
];

const URGENCIES = [
  { value: 'NORMAL', label: 'Normal', labelHi: 'सामान्य' },
  { value: 'URGENT', label: 'Urgent', labelHi: 'तत्काल' },
];

const MAX_DAYS_AHEAD = 30;
const MAX_QUOTE_INR = 500_000;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const route = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

const str = (v) => (typeof v === 'string' ? v.trim() : '');

function todayIST() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function addDays(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const formatDay = (date) =>
  new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(date);

const slotLabel = (value, hi = false) => {
  const slot = TIME_SLOTS.find((s) => s.value === value);
  return slot ? (hi ? slot.labelHi : slot.label) : value;
};

const code = (r) => `SR-${r.number}`;

const requestInclude = {
  category: true,
  issueType: true,
  customer: { select: { id: true, displayName: true, phone: true } },
  provider: { select: { id: true, displayName: true, phone: true, ratingAvg: true, ratingCount: true } },
  events: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: { actor: { select: { displayName: true } } },
  },
  _count: { select: { dispatches: true } },
};

const OPEN_FOR_CONTACT = ['ACCEPTED', 'IN_PROGRESS'];

// Shapes a request for one viewer. The exact address and phone numbers are
// only revealed to the two parties once a provider has accepted.
function toDto(r, viewerId) {
  const isCustomer = r.customerId === viewerId;
  const isProvider = r.providerId === viewerId;
  const isParty = isCustomer || isProvider;
  const contactOpen = OPEN_FOR_CONTACT.includes(r.status);
  return {
    id: r.id,
    number: r.number,
    code: code(r),
    title: r.title,
    description: r.description,
    locality: r.locality,
    address: isParty ? r.address : null,
    preferredDate: r.preferredDate.toISOString().slice(0, 10),
    preferredSlot: r.preferredSlot,
    urgency: r.urgency,
    status: r.status,
    category: { id: r.category.id, slug: r.category.slug, name: r.category.name, nameHi: r.category.nameHi },
    issueType: r.issueType
      ? { id: r.issueType.id, slug: r.issueType.slug, name: r.issueType.name, nameHi: r.issueType.nameHi }
      : null,
    customer: {
      id: r.customer.id,
      displayName: r.customer.displayName,
      phone: isProvider && contactOpen ? r.customer.phone : null,
    },
    provider: r.provider
      ? {
          id: r.provider.id,
          displayName: r.provider.displayName,
          ratingAvg: r.provider.ratingAvg,
          ratingCount: r.provider.ratingCount,
          phone: isCustomer && contactOpen ? r.provider.phone : null,
        }
      : null,
    quote: { amount: r.quotedPrice, note: r.quoteNote, status: r.quoteStatus },
    notifiedCount: isCustomer ? r._count.dispatches : null,
    timeline: isParty
      ? r.events.map((e) => ({ type: e.type, note: e.note, actorName: e.actor?.displayName ?? null, at: e.createdAt }))
      : [],
    acceptedAt: r.acceptedAt,
    startedAt: r.startedAt,
    completedAt: r.completedAt,
    cancelledAt: r.cancelledAt,
    cancelReason: r.cancelReason,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function notification(recipientId, requestId, type, text) {
  return { recipientId, requestId, type, ...text };
}

async function loadActor(actorId) {
  if (typeof actorId !== 'string' || !actorId) throw new HttpError(401, 'Sign in to continue.');
  const user = await prisma.user.findUnique({
    where: { id: actorId },
    include: { categories: { include: { category: true } } },
  });
  if (!user) throw new HttpError(401, 'This account is not registered for service requests.');
  return user;
}

async function loadRequest(id) {
  const request = await prisma.serviceRequest.findUnique({ where: { id } });
  if (!request) throw new HttpError(404, 'Service request not found.');
  return request;
}

function requireProvider(me) {
  if (me.accountType !== 'PROVIDER') throw new HttpError(403, 'Only provider accounts can do this.');
}

function requireAssigned(me, request) {
  if (request.providerId !== me.id) throw new HttpError(403, 'This job is not assigned to you.');
}

function requireCustomer(me, request) {
  if (request.customerId !== me.id) throw new HttpError(403, 'Only the customer who raised this request can do this.');
}

// Status changes use a guarded UPDATE so two people acting at the same moment
// cannot both succeed (e.g. two providers accepting one job).
async function guardedUpdate(tx, where, data, conflictMessage) {
  const { count } = await tx.serviceRequest.updateMany({ where, data });
  if (count === 0) throw new HttpError(409, conflictMessage);
}

async function reload(tx, id) {
  return tx.serviceRequest.findUniqueOrThrow({ where: { id }, include: requestInclude });
}

async function dispatchedProviderIds(requestId) {
  const rows = await prisma.requestDispatch.findMany({ where: { requestId }, select: { providerId: true } });
  return rows.map((r) => r.providerId);
}

function incomingWhere(me, categoryIds) {
  return {
    status: 'PENDING',
    categoryId: { in: categoryIds },
    locality: { equals: me.locality, mode: 'insensitive' },
    customerId: { not: me.id },
    dispatches: { none: { providerId: me.id, status: 'DECLINED' } },
  };
}

// ---------------------------------------------------------------------------
// Routes  (mounted at /api/service-requests)
// Demo auth: the caller passes actorId, like the rest of this prototype.
// ---------------------------------------------------------------------------
export const serviceRequestsRouter = Router();

serviceRequestsRouter.get('/meta', route(async (_req, res) => {
  const categories = await prisma.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: {
      issueTypes: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, slug: true, name: true, nameHi: true },
      },
    },
  });
  res.json({
    categories: categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, nameHi: c.nameHi, issueTypes: c.issueTypes })),
    slots: TIME_SLOTS,
    urgencies: URGENCIES,
    today: todayIST(),
    maxDate: addDays(todayIST(), MAX_DAYS_AHEAD),
  });
}));

serviceRequestsRouter.get('/stream', route(async (req, res) => {
  const me = await loadActor(req.query.actorId);
  subscribe(req, res, me.id);
}));

// Everything the Service Requests screen needs for the signed-in account.
serviceRequestsRouter.get('/overview', route(async (req, res) => {
  const me = await loadActor(req.query.actorId);
  const meDto = {
    id: me.id,
    displayName: me.displayName,
    accountType: me.accountType,
    locality: me.locality,
    isAvailable: me.isAvailable,
    categories: me.categories.map(({ category: c }) => ({ id: c.id, slug: c.slug, name: c.name, nameHi: c.nameHi })),
  };

  if (me.accountType === 'USER') {
    const requests = await prisma.serviceRequest.findMany({
      where: { customerId: me.id },
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return res.json({ me: meDto, requests: requests.map((r) => toDto(r, me.id)), incoming: [], jobs: [] });
  }

  const categoryIds = me.categories.map((c) => c.categoryId);
  const [incoming, jobs] = await Promise.all([
    me.isAvailable && categoryIds.length
      ? prisma.serviceRequest.findMany({
          where: incomingWhere(me, categoryIds),
          include: requestInclude,
          orderBy: [{ urgency: 'desc' }, { createdAt: 'asc' }],
          take: 50,
        })
      : [],
    prisma.serviceRequest.findMany({
      where: { providerId: me.id },
      include: requestInclude,
      orderBy: { updatedAt: 'desc' },
      take: 50,
    }),
  ]);
  res.json({
    me: meDto,
    requests: [],
    incoming: incoming.map((r) => toDto(r, me.id)),
    jobs: jobs.map((r) => toDto(r, me.id)),
  });
}));

// 1. Customer raises an issue -> matching providers are notified.
serviceRequestsRouter.post('/', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  if (me.accountType !== 'USER') {
    throw new HttpError(403, 'Provider accounts cannot raise service requests. Switch to a user account.');
  }

  const category = await prisma.serviceCategory.findFirst({
    where: { id: str(req.body.categoryId), isActive: true },
    include: { issueTypes: { where: { isActive: true } } },
  });
  if (!category) throw new HttpError(400, 'Choose a service category.');

  let issueType = null;
  if (req.body.issueTypeId) {
    issueType = category.issueTypes.find((i) => i.id === req.body.issueTypeId);
    if (!issueType) throw new HttpError(400, 'That issue does not belong to the chosen category.');
  }

  const description = str(req.body.description).slice(0, 1500);
  if (description.length < 10) throw new HttpError(400, 'Describe the issue in at least 10 characters.');

  const address = str(req.body.address).slice(0, 300);
  if (address.length < 5) throw new HttpError(400, 'Enter the full address where the service is needed.');

  const locality = (str(req.body.locality) || me.locality).slice(0, 100);

  const preferredDate = str(req.body.preferredDate);
  const today = todayIST();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) || preferredDate < today || preferredDate > addDays(today, MAX_DAYS_AHEAD)) {
    throw new HttpError(400, `Choose a date between today and ${MAX_DAYS_AHEAD} days from now.`);
  }

  const preferredSlot = str(req.body.preferredSlot);
  if (!TIME_SLOTS.some((s) => s.value === preferredSlot)) throw new HttpError(400, 'Choose a time slot.');

  const urgency = req.body.urgency === 'URGENT' ? 'URGENT' : 'NORMAL';
  const title = (str(req.body.title) || issueType?.name || `${category.name} service`).slice(0, 120);

  // Matching: available providers who offer this category in the same locality.
  const providers = await prisma.user.findMany({
    where: {
      accountType: 'PROVIDER',
      isAvailable: true,
      id: { not: me.id },
      locality: { equals: locality, mode: 'insensitive' },
      categories: { some: { categoryId: category.id } },
    },
    select: { id: true },
  });

  const created = await prisma.$transaction(async (tx) => {
    const r = await tx.serviceRequest.create({
      data: {
        customerId: me.id,
        categoryId: category.id,
        issueTypeId: issueType?.id ?? null,
        title,
        description,
        address,
        locality,
        preferredDate: new Date(`${preferredDate}T00:00:00Z`),
        preferredSlot,
        urgency,
        dispatches: { create: providers.map((p) => ({ providerId: p.id })) },
      },
    });
    await tx.requestEvent.create({ data: { requestId: r.id, actorId: me.id, type: 'created' } });
    await tx.requestEvent.create({
      data: {
        requestId: r.id,
        type: 'dispatched',
        note: providers.length
          ? `Sent to ${providers.length} nearby provider${providers.length > 1 ? 's' : ''}`
          : 'No provider is available nearby right now',
      },
    });

    if (providers.length) {
      const urgentEn = urgency === 'URGENT' ? 'URGENT · ' : '';
      const urgentHi = urgency === 'URGENT' ? 'तत्काल · ' : '';
      const when = formatDay(r.preferredDate);
      await tx.notification.createMany({
        data: providers.map((p) =>
          notification(p.id, r.id, 'NEW_SERVICE_REQUEST', {
            title: `${urgentEn}New ${category.name} request near you`,
            titleHi: `${urgentHi}आपके पास नया ${category.nameHi} अनुरोध`,
            message: `${code(r)}: ${title} · ${locality} · ${when}, ${slotLabel(preferredSlot)}. Accept it before another provider does.`,
            messageHi: `${code(r)}: ${issueType?.nameHi ?? title} · ${locality} · ${when}, ${slotLabel(preferredSlot, true)}। दूसरे प्रदाता से पहले स्वीकार करें।`,
          })
        ),
      });
    }
    return reload(tx, r.id);
  });

  publish([me.id, ...providers.map((p) => p.id)], { type: 'created', requestId: created.id });
  res.status(201).json(toDto(created, me.id));
}));

// 2. Provider accepts. First one wins; everyone else gets a 409.
serviceRequestsRouter.post('/:id/accept', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  requireProvider(me);
  if (!me.isAvailable) {
    throw new HttpError(400, 'You are marked Absent. Set your SERVICE presence to Present to accept jobs.');
  }
  const request = await loadRequest(req.params.id);
  if (!me.categories.some((c) => c.categoryId === request.categoryId)) {
    throw new HttpError(403, 'This request is outside your service categories.');
  }
  if (request.status === 'CANCELLED') throw new HttpError(409, 'The customer cancelled this request.');
  if (request.status !== 'PENDING') throw new HttpError(409, 'Another provider has already accepted this request.');
  const declined = await prisma.requestDispatch.findFirst({
    where: { requestId: request.id, providerId: me.id, status: 'DECLINED' },
  });
  if (declined) throw new HttpError(400, 'You already declined this request.');

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await guardedUpdate(
      tx,
      { id: request.id, status: 'PENDING', providerId: null },
      { status: 'ACCEPTED', providerId: me.id, acceptedAt: now },
      'Another provider has just accepted this request.'
    );
    await tx.requestDispatch.upsert({
      where: { requestId_providerId: { requestId: request.id, providerId: me.id } },
      update: { status: 'ACCEPTED', respondedAt: now },
      create: { requestId: request.id, providerId: me.id, status: 'ACCEPTED', respondedAt: now },
    });
    await tx.requestDispatch.updateMany({
      where: { requestId: request.id, providerId: { not: me.id }, status: 'NOTIFIED' },
      data: { status: 'CLOSED' },
    });
    await tx.requestEvent.create({
      data: { requestId: request.id, actorId: me.id, type: 'accepted', note: `${me.displayName} will handle this request` },
    });
    await tx.notification.create({
      data: notification(request.customerId, request.id, 'REQUEST_ACCEPTED', {
        title: `${me.displayName} is handling your request`,
        titleHi: `${me.displayName} आपका अनुरोध संभाल रहे हैं`,
        message: `${code(request)} (${request.title}) was accepted by ${me.displayName}. They will contact you, and the price will be coordinated with you before work starts.`,
        messageHi: `${code(request)} (${request.title}) को ${me.displayName} ने स्वीकार किया है। वे आपसे संपर्क करेंगे और काम शुरू होने से पहले कीमत आपसे तय की जाएगी।`,
      }),
    });
    return reload(tx, request.id);
  });

  publish([request.customerId, me.id, ...(await dispatchedProviderIds(request.id))], { type: 'accepted', requestId: request.id });
  res.json(toDto(updated, me.id));
}));

serviceRequestsRouter.post('/:id/decline', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  requireProvider(me);
  const request = await loadRequest(req.params.id);
  if (request.status !== 'PENDING') throw new HttpError(409, 'This request is no longer open.');
  await prisma.requestDispatch.upsert({
    where: { requestId_providerId: { requestId: request.id, providerId: me.id } },
    update: { status: 'DECLINED', respondedAt: new Date() },
    create: { requestId: request.id, providerId: me.id, status: 'DECLINED', respondedAt: new Date() },
  });
  publish([me.id], { type: 'declined', requestId: request.id });
  res.json({ ok: true });
}));

// 3. Price coordination: provider proposes, customer approves or rejects.
serviceRequestsRouter.post('/:id/quote', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  const request = await loadRequest(req.params.id);
  requireAssigned(me, request);
  const amount = Number(req.body.amount);
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_QUOTE_INR) {
    throw new HttpError(400, `Enter a price in whole rupees between ₹1 and ${formatINR(MAX_QUOTE_INR)}.`);
  }
  const note = str(req.body.note).slice(0, 300) || null;

  const updated = await prisma.$transaction(async (tx) => {
    await guardedUpdate(
      tx,
      { id: request.id, providerId: me.id, status: { in: ['ACCEPTED', 'IN_PROGRESS'] }, quoteStatus: { not: 'APPROVED' } },
      { quotedPrice: amount, quoteNote: note, quoteStatus: 'PROPOSED' },
      'A price can only be proposed on an active job that does not have an approved price yet.'
    );
    await tx.requestEvent.create({
      data: { requestId: request.id, actorId: me.id, type: 'quote_proposed', note: `${formatINR(amount)}${note ? ` — ${note}` : ''}` },
    });
    await tx.notification.create({
      data: notification(request.customerId, request.id, 'QUOTE_PROPOSED', {
        title: `Price proposed: ${formatINR(amount)}`,
        titleHi: `प्रस्तावित कीमत: ${formatINR(amount)}`,
        message: `${me.displayName} proposed ${formatINR(amount)} for ${code(request)}. Approve or reject it in Service Requests.`,
        messageHi: `${me.displayName} ने ${code(request)} के लिए ${formatINR(amount)} प्रस्तावित किया है। सेवा अनुरोध में स्वीकार या अस्वीकार करें।`,
      }),
    });
    return reload(tx, request.id);
  });

  publish([request.customerId, me.id], { type: 'quote_proposed', requestId: request.id });
  res.json(toDto(updated, me.id));
}));

serviceRequestsRouter.post('/:id/quote/respond', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  const request = await loadRequest(req.params.id);
  requireCustomer(me, request);
  const approve = req.body.approve === true;
  const quoteStatus = approve ? 'APPROVED' : 'REJECTED';

  const updated = await prisma.$transaction(async (tx) => {
    await guardedUpdate(
      tx,
      { id: request.id, customerId: me.id, quoteStatus: 'PROPOSED', status: { in: ['ACCEPTED', 'IN_PROGRESS'] } },
      { quoteStatus },
      'There is no price waiting for your answer.'
    );
    await tx.requestEvent.create({
      data: { requestId: request.id, actorId: me.id, type: approve ? 'quote_approved' : 'quote_rejected', note: formatINR(request.quotedPrice) },
    });
    await tx.notification.create({
      data: notification(request.providerId, request.id, approve ? 'QUOTE_APPROVED' : 'QUOTE_REJECTED', approve
        ? {
            title: `Price approved for ${code(request)}`,
            titleHi: `${code(request)} की कीमत स्वीकृत`,
            message: `${me.displayName} approved ${formatINR(request.quotedPrice)}. You can start the job at the scheduled time.`,
            messageHi: `${me.displayName} ने ${formatINR(request.quotedPrice)} स्वीकार किया। तय समय पर काम शुरू करें।`,
          }
        : {
            title: `Price not accepted for ${code(request)}`,
            titleHi: `${code(request)} की कीमत अस्वीकृत`,
            message: `${me.displayName} did not accept ${formatINR(request.quotedPrice)}. Talk to them and propose a revised price.`,
            messageHi: `${me.displayName} ने ${formatINR(request.quotedPrice)} स्वीकार नहीं किया। बात करके नई कीमत प्रस्तावित करें।`,
          }),
    });
    return reload(tx, request.id);
  });

  publish([me.id, request.providerId], { type: 'quote_answered', requestId: request.id });
  res.json(toDto(updated, me.id));
}));

// 4. Job lifecycle: start -> complete.
serviceRequestsRouter.post('/:id/start', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  const request = await loadRequest(req.params.id);
  requireAssigned(me, request);
  if (request.quoteStatus !== 'APPROVED') throw new HttpError(400, 'The customer must approve your price before you start.');

  const updated = await prisma.$transaction(async (tx) => {
    await guardedUpdate(
      tx,
      { id: request.id, providerId: me.id, status: 'ACCEPTED', quoteStatus: 'APPROVED' },
      { status: 'IN_PROGRESS', startedAt: new Date() },
      'This job cannot be started from its current state.'
    );
    await tx.requestEvent.create({ data: { requestId: request.id, actorId: me.id, type: 'started' } });
    await tx.notification.create({
      data: notification(request.customerId, request.id, 'JOB_STARTED', {
        title: `Work started on ${code(request)}`,
        titleHi: `${code(request)} पर काम शुरू`,
        message: `${me.displayName} has started working on "${request.title}".`,
        messageHi: `${me.displayName} ने "${request.title}" पर काम शुरू कर दिया है।`,
      }),
    });
    return reload(tx, request.id);
  });

  publish([request.customerId, me.id], { type: 'started', requestId: request.id });
  res.json(toDto(updated, me.id));
}));

serviceRequestsRouter.post('/:id/complete', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  const request = await loadRequest(req.params.id);
  requireAssigned(me, request);

  const updated = await prisma.$transaction(async (tx) => {
    await guardedUpdate(
      tx,
      { id: request.id, providerId: me.id, status: 'IN_PROGRESS' },
      { status: 'COMPLETED', completedAt: new Date() },
      'Only a job in progress can be marked complete.'
    );
    await tx.requestEvent.create({ data: { requestId: request.id, actorId: me.id, type: 'completed' } });
    await tx.notification.create({
      data: notification(request.customerId, request.id, 'JOB_COMPLETED', {
        title: `${code(request)} completed`,
        titleHi: `${code(request)} पूरा हुआ`,
        message: `${me.displayName} marked "${request.title}" as completed at ${formatINR(request.quotedPrice)}.`,
        messageHi: `${me.displayName} ने "${request.title}" को ${formatINR(request.quotedPrice)} पर पूरा बताया है।`,
      }),
    });
    return reload(tx, request.id);
  });

  publish([request.customerId, me.id], { type: 'completed', requestId: request.id });
  res.json(toDto(updated, me.id));
}));

serviceRequestsRouter.post('/:id/cancel', route(async (req, res) => {
  const me = await loadActor(req.body.actorId);
  const request = await loadRequest(req.params.id);
  requireCustomer(me, request);
  const reason = str(req.body.reason).slice(0, 300) || null;

  const updated = await prisma.$transaction(async (tx) => {
    await guardedUpdate(
      tx,
      { id: request.id, customerId: me.id, status: { in: ['PENDING', 'ACCEPTED'] } },
      { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: reason },
      'This request can no longer be cancelled.'
    );
    await tx.requestDispatch.updateMany({
      where: { requestId: request.id, status: 'NOTIFIED' },
      data: { status: 'CLOSED' },
    });
    await tx.requestEvent.create({ data: { requestId: request.id, actorId: me.id, type: 'cancelled', note: reason } });
    if (request.providerId) {
      await tx.notification.create({
        data: notification(request.providerId, request.id, 'REQUEST_CANCELLED', {
          title: `${code(request)} was cancelled`,
          titleHi: `${code(request)} रद्द किया गया`,
          message: `${me.displayName} cancelled "${request.title}".${reason ? ` Reason: ${reason}` : ''}`,
          messageHi: `${me.displayName} ने "${request.title}" रद्द किया।${reason ? ` कारण: ${reason}` : ''}`,
        }),
      });
    }
    return reload(tx, request.id);
  });

  publish(
    [me.id, request.providerId, ...(await dispatchedProviderIds(request.id))].filter(Boolean),
    { type: 'cancelled', requestId: request.id }
  );
  res.json(toDto(updated, me.id));
}));

// Errors -> JSON the frontend already knows how to show ({ error }).
serviceRequestsRouter.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return res.status(503).json({ error: 'Database is not reachable. Check DATABASE_URL in backend/.env and that PostgreSQL is running.' });
  }
  console.error('[service-requests]', err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});
