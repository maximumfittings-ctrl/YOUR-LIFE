import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Send,
  Star,
  Wrench,
  Zap,
} from 'lucide-react';
import type {
  Language,
  ServiceRequest,
  ServiceRequestMeta,
  ServiceRequestsOverview,
  ServiceRequestStatus,
  ServiceUrgency,
} from '../types';
import {
  acceptServiceRequestAction,
  cancelServiceRequestAction,
  completeServiceJobAction,
  createServiceRequestAction,
  declineServiceRequestAction,
  fetchServiceRequestMeta,
  fetchServiceRequestsOverview,
  proposeQuoteAction,
  respondQuoteAction,
  startServiceJobAction,
} from '../services/dataClient';
import { formatDateIST, formatDateTimeIST, formatINR } from '../utils/format';

const L = (lang: Language, en: string, hi: string) => (lang === 'hi' ? hi : en);

const STATUS_LABEL: Record<ServiceRequestStatus, [string, string]> = {
  PENDING: ['Finding a provider', 'प्रदाता खोजा जा रहा है'],
  ACCEPTED: ['Provider assigned', 'प्रदाता नियुक्त'],
  IN_PROGRESS: ['Work in progress', 'काम जारी है'],
  COMPLETED: ['Completed', 'पूर्ण'],
  CANCELLED: ['Cancelled', 'रद्द'],
};

const STATUS_STYLE: Record<ServiceRequestStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  IN_PROGRESS: 'bg-sky-50 text-sky-800 border-sky-200',
  COMPLETED: 'bg-slate-100 text-slate-700 border-slate-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
};

const EVENT_LABEL: Record<string, [string, string]> = {
  created: ['Request raised', 'अनुरोध दर्ज किया गया'],
  dispatched: ['Providers notified', 'प्रदाताओं को सूचित किया गया'],
  accepted: ['Accepted', 'स्वीकार किया गया'],
  quote_proposed: ['Price proposed', 'कीमत प्रस्तावित'],
  quote_approved: ['Price approved', 'कीमत स्वीकृत'],
  quote_rejected: ['Price rejected', 'कीमत अस्वीकृत'],
  started: ['Work started', 'काम शुरू'],
  completed: ['Completed', 'पूर्ण'],
  cancelled: ['Cancelled', 'रद्द'],
};

const card = 'bg-white border border-[#0D3B2E]/15 rounded-2xl';
const input = 'w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-sm';
const primaryBtn =
  'min-h-[40px] px-4 py-2 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold hover:bg-[#114232] disabled:opacity-50 inline-flex items-center justify-center gap-1.5';
const secondaryBtn =
  'min-h-[40px] px-4 py-2 rounded-xl border border-[#0D3B2E]/20 text-[#0D3B2E] text-xs font-semibold hover:bg-[#FAF8F4] disabled:opacity-50';
const chip = (active: boolean) =>
  `min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
    active ? 'bg-[#0D3B2E] text-white border-[#0D3B2E]' : 'bg-white text-[#0D3B2E] border-[#0D3B2E]/20 hover:border-[#0F766E]'
  }`;

type Runner = <T>(key: string, fn: () => Promise<T>, success?: string | ((result: T) => string)) => Promise<boolean>;

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------
export const ServiceRequestsView: React.FC<{
  lang: Language;
  actorId: string | null;
  refreshKey: number;
  onOpenAuth: () => void;
  onChanged: () => void;
}> = ({ lang, actorId, refreshKey, onOpenAuth, onChanged }) => {
  const [meta, setMeta] = useState<ServiceRequestMeta | null>(null);
  const [overview, setOverview] = useState<ServiceRequestsOverview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!actorId) return;
    try {
      const [m, o] = await Promise.all([fetchServiceRequestMeta(), fetchServiceRequestsOverview(actorId)]);
      setMeta(m);
      setOverview(o);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load service requests');
    }
  }, [actorId]);

  useEffect(() => {
    setOverview(null);
    setFlash(null);
  }, [actorId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const run: Runner = async (key, fn, success) => {
    setBusy(key);
    setFlash(null);
    try {
      const result = await fn();
      if (success) setFlash({ kind: 'ok', text: typeof success === 'function' ? success(result) : success });
      return true;
    } catch (err) {
      setFlash({ kind: 'error', text: err instanceof Error ? err.message : 'Action failed' });
      return false;
    } finally {
      setBusy(null);
      await load();
      onChanged();
    }
  };

  if (!actorId) {
    return (
      <section className={`${card} p-8 text-center space-y-3`}>
        <p className="text-sm text-slate-700">
          {L(lang, 'Sign in to raise a service request or receive jobs.', 'सेवा अनुरोध दर्ज करने या काम पाने के लिए लॉगिन करें।')}
        </p>
        <button type="button" onClick={onOpenAuth} className={primaryBtn}>
          {L(lang, 'Sign In', 'लॉगिन करें')}
        </button>
      </section>
    );
  }

  if (loadError && !overview) {
    return (
      <section className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex flex-wrap items-center justify-between gap-3">
        <span>{loadError}</span>
        <button type="button" onClick={() => void load()} className="min-h-[40px] px-3 rounded-lg bg-rose-700 text-white text-xs font-semibold">
          {L(lang, 'Retry', 'पुनः प्रयास करें')}
        </button>
      </section>
    );
  }

  if (!overview || !meta) {
    return (
      <section className={`${card} p-10 text-center text-sm text-slate-600`}>
        <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
        {L(lang, 'Loading service requests…', 'सेवा अनुरोध लोड हो रहे हैं…')}
      </section>
    );
  }

  const isProvider = overview.me.accountType === 'PROVIDER';
  const slotLabel = (value: string) => {
    const s = meta.slots.find((x) => x.value === value);
    return s ? L(lang, s.label, s.labelHi) : value;
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {isProvider
              ? L(lang, 'Provider workspace · Live job requests', 'प्रदाता कार्यक्षेत्र · लाइव काम अनुरोध')
              : L(lang, 'Doorstep help for home issues', 'घर की समस्याओं के लिए घर पर सहायता')}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">{L(lang, 'Service Requests', 'सेवा अनुरोध')}</h2>
        </div>
        <p className="text-xs text-slate-600">
          {overview.me.displayName} · {overview.me.locality}
        </p>
      </div>

      {flash && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-sm ${
            flash.kind === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {flash.text}
        </div>
      )}

      {isProvider ? (
        <ProviderPanel lang={lang} actorId={actorId} overview={overview} busy={busy} run={run} slotLabel={slotLabel} />
      ) : (
        <CustomerPanel lang={lang} actorId={actorId} meta={meta} overview={overview} busy={busy} run={run} slotLabel={slotLabel} />
      )}
    </section>
  );
};

// ---------------------------------------------------------------------------
// Customer: raise an issue + track requests
// ---------------------------------------------------------------------------
const CustomerPanel: React.FC<{
  lang: Language;
  actorId: string;
  meta: ServiceRequestMeta;
  overview: ServiceRequestsOverview;
  busy: string | null;
  run: Runner;
  slotLabel: (v: string) => string;
}> = ({ lang, actorId, meta, overview, busy, run, slotLabel }) => {
  const active = overview.requests.filter((r) => ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(r.status));
  const past = overview.requests.filter((r) => !['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(r.status));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5">
        <RaiseIssueForm lang={lang} actorId={actorId} meta={meta} defaultLocality={overview.me.locality} busy={busy} run={run} />
      </div>
      <div className="lg:col-span-7 space-y-4">
        <h3 className="text-sm font-bold text-[#0D3B2E]">
          {L(lang, 'Active requests', 'सक्रिय अनुरोध')} ({active.length})
        </h3>
        {active.length === 0 && (
          <p className={`${card} p-6 text-sm text-slate-600`}>
            {L(lang, 'No active requests. Raise an issue and nearby providers will be notified.', 'कोई सक्रिय अनुरोध नहीं। समस्या दर्ज करें, आसपास के प्रदाताओं को सूचना जाएगी।')}
          </p>
        )}
        {active.map((r) => (
          <CustomerRequestCard key={r.id} lang={lang} actorId={actorId} request={r} busy={busy} run={run} slotLabel={slotLabel} />
        ))}
        {past.length > 0 && (
          <>
            <h3 className="text-sm font-bold text-[#0D3B2E] pt-2">{L(lang, 'Past requests', 'पिछले अनुरोध')}</h3>
            {past.map((r) => (
              <CustomerRequestCard key={r.id} lang={lang} actorId={actorId} request={r} busy={busy} run={run} slotLabel={slotLabel} />
            ))}
          </>
        )}
      </div>
    </div>
  );
};

const RaiseIssueForm: React.FC<{
  lang: Language;
  actorId: string;
  meta: ServiceRequestMeta;
  defaultLocality: string;
  busy: string | null;
  run: Runner;
}> = ({ lang, actorId, meta, defaultLocality, busy, run }) => {
  const [categoryId, setCategoryId] = useState(meta.categories[0]?.id ?? '');
  const [issueTypeId, setIssueTypeId] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [locality, setLocality] = useState(defaultLocality);
  const [preferredDate, setPreferredDate] = useState(meta.today);
  const [preferredSlot, setPreferredSlot] = useState(meta.slots[0]?.value ?? '');
  const [urgency, setUrgency] = useState<ServiceUrgency>('NORMAL');

  const category = useMemo(() => meta.categories.find((c) => c.id === categoryId), [meta.categories, categoryId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run(
      'create',
      () =>
        createServiceRequestAction(actorId, {
          categoryId,
          issueTypeId: issueTypeId || undefined,
          description,
          address,
          locality,
          preferredDate,
          preferredSlot,
          urgency,
        }),
      (created) =>
        created.notifiedCount
          ? L(lang, `${created.code} raised and sent to ${created.notifiedCount} nearby provider(s). You'll be notified when one accepts.`, `${created.code} दर्ज हुआ और ${created.notifiedCount} आसपास के प्रदाताओं को भेजा गया। स्वीकार होते ही आपको सूचना मिलेगी।`)
          : L(lang, `${created.code} raised. No provider is available nearby right now; it stays open.`, `${created.code} दर्ज हुआ। अभी आसपास कोई प्रदाता उपलब्ध नहीं है; अनुरोध खुला रहेगा।`)
    );
    if (ok) {
      setIssueTypeId('');
      setDescription('');
    }
  };

  return (
    <form onSubmit={submit} className={`${card} p-5 space-y-4`}>
      <div>
        <h3 className="text-base font-bold text-[#0D3B2E] flex items-center gap-2">
          <Wrench className="w-4 h-4 text-[#0F766E]" />
          {L(lang, 'Raise an issue', 'समस्या दर्ज करें')}
        </h3>
        <p className="text-xs text-slate-600 mt-1">
          {L(
            lang,
            'Nearby providers for this service are notified instantly. The first to accept handles your issue, and the price is agreed with you before work starts.',
            'इस सेवा के आसपास के प्रदाताओं को तुरंत सूचना जाती है। जो पहले स्वीकार करेगा वही काम करेगा, और कीमत काम शुरू होने से पहले आपसे तय होगी।'
          )}
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'Service', 'सेवा')}</legend>
        <div className="flex flex-wrap gap-2">
          {meta.categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategoryId(c.id);
                setIssueTypeId('');
              }}
              className={chip(c.id === categoryId)}
            >
              {L(lang, c.name, c.nameHi)}
            </button>
          ))}
        </div>
      </fieldset>

      {category && category.issueTypes.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'What is the problem?', 'समस्या क्या है?')}</legend>
          <div className="flex flex-wrap gap-2">
            {category.issueTypes.map((i) => (
              <button key={i.id} type="button" onClick={() => setIssueTypeId(i.id === issueTypeId ? '' : i.id)} className={chip(i.id === issueTypeId)}>
                {L(lang, i.name, i.nameHi)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'Describe the issue', 'समस्या का विवरण')}</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          required
          minLength={10}
          maxLength={1500}
          placeholder={L(lang, 'e.g. Water has been leaking from under the wash basin since morning.', 'जैसे: सुबह से वॉश बेसिन के नीचे से पानी टपक रहा है।')}
          className={input}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'Service address', 'सेवा का पता')}</span>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
          minLength={5}
          maxLength={300}
          placeholder={L(lang, 'Flat, building, street', 'फ़्लैट, बिल्डिंग, गली')}
          className={input}
        />
        <span className="text-[11px] text-slate-500">
          {L(lang, 'Shared only with the provider who accepts.', 'केवल स्वीकार करने वाले प्रदाता को दिखेगा।')}
        </span>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'Locality', 'इलाका')}</span>
          <input value={locality} onChange={(e) => setLocality(e.target.value)} required maxLength={100} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'Date', 'तारीख')}</span>
          <input
            type="date"
            value={preferredDate}
            min={meta.today}
            max={meta.maxDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            required
            className={input}
          />
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'Time slot', 'समय')}</legend>
        <div className="grid grid-cols-3 gap-2">
          {meta.slots.map((s) => (
            <button key={s.value} type="button" onClick={() => setPreferredSlot(s.value)} className={chip(s.value === preferredSlot)}>
              {L(lang, s.label, s.labelHi)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-[#0D3B2E]">{L(lang, 'Urgency', 'तात्कालिकता')}</legend>
        <div className="flex gap-2">
          {meta.urgencies.map((u) => (
            <button key={u.value} type="button" onClick={() => setUrgency(u.value)} className={chip(u.value === urgency)}>
              {u.value === 'URGENT' && <Zap className="w-3.5 h-3.5 inline mr-1" />}
              {L(lang, u.label, u.labelHi)}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="submit" disabled={busy === 'create' || !categoryId} className={`${primaryBtn} w-full min-h-[44px] text-sm`}>
        {busy === 'create' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {L(lang, 'Request service', 'सेवा का अनुरोध करें')}
      </button>
    </form>
  );
};

const RequestHeader: React.FC<{ lang: Language; request: ServiceRequest; slotLabel: (v: string) => string }> = ({
  lang,
  request: r,
  slotLabel,
}) => (
  <div className="space-y-1.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-medium text-[#0F766E] tabular-nums">
        {r.code} · {L(lang, r.category.name, r.category.nameHi)}
      </span>
      <div className="flex items-center gap-1.5">
        {r.urgency === 'URGENT' && (
          <span className="px-2 py-0.5 rounded-full border text-[11px] font-semibold bg-orange-50 text-orange-800 border-orange-200 inline-flex items-center gap-1">
            <Zap className="w-3 h-3" />
            {L(lang, 'Urgent', 'तत्काल')}
          </span>
        )}
        <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${STATUS_STYLE[r.status]}`}>
          {L(lang, ...STATUS_LABEL[r.status])}
        </span>
      </div>
    </div>
    <h4 className="text-base font-bold text-[#0D3B2E]">
      {r.issueType ? L(lang, r.issueType.name, r.issueType.nameHi) : r.title}
    </h4>
    <p className="text-xs text-slate-700">{r.description}</p>
    <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="inline-flex items-center gap-1">
        <CalendarDays className="w-3.5 h-3.5" />
        {formatDateIST(r.preferredDate)} · {slotLabel(r.preferredSlot)}
      </span>
      <span className="inline-flex items-center gap-1">
        <MapPin className="w-3.5 h-3.5" />
        {r.address ? `${r.address}, ${r.locality}` : r.locality}
      </span>
    </p>
  </div>
);

const Timeline: React.FC<{ lang: Language; request: ServiceRequest }> = ({ lang, request }) =>
  request.timeline.length === 0 ? null : (
    <details className="text-xs">
      <summary className="cursor-pointer text-[#0F766E] font-semibold">{L(lang, 'Timeline', 'समयरेखा')}</summary>
      <ol className="mt-2 space-y-1.5 border-l border-[#0D3B2E]/15 pl-3">
        {request.timeline.map((e, i) => (
          <li key={i} className="text-slate-700">
            <strong className="text-[#0D3B2E]">{L(lang, ...(EVENT_LABEL[e.type] ?? [e.type, e.type]))}</strong>
            {e.note ? ` — ${e.note}` : ''}
            <span className="block text-[11px] text-slate-500 tabular-nums">{formatDateTimeIST(e.at)}</span>
          </li>
        ))}
      </ol>
    </details>
  );

const CustomerRequestCard: React.FC<{
  lang: Language;
  actorId: string;
  request: ServiceRequest;
  busy: string | null;
  run: Runner;
  slotLabel: (v: string) => string;
}> = ({ lang, actorId, request: r, busy, run, slotLabel }) => {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const canCancel = r.status === 'PENDING' || r.status === 'ACCEPTED';

  return (
    <article className={`${card} p-5 space-y-4`}>
      <RequestHeader lang={lang} request={r} slotLabel={slotLabel} />

      {r.status === 'PENDING' && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex gap-2">
          <Clock className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {r.notifiedCount
              ? L(
                  lang,
                  `Waiting for a provider to accept. ${r.notifiedCount} nearby provider${r.notifiedCount > 1 ? 's were' : ' was'} notified.`,
                  `प्रदाता के स्वीकार करने की प्रतीक्षा है। आसपास के ${r.notifiedCount} प्रदाताओं को सूचित किया गया।`
                )
              : L(
                  lang,
                  'No provider for this service is available nearby right now. Your request stays open, and available providers can still accept it.',
                  'अभी आसपास इस सेवा का कोई प्रदाता उपलब्ध नहीं है। आपका अनुरोध खुला रहेगा और उपलब्ध प्रदाता इसे स्वीकार कर सकते हैं।'
                )}
          </span>
        </div>
      )}

      {r.provider && r.status !== 'CANCELLED' && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-emerald-900">
                {L(lang, `${r.provider.displayName} is handling your issue`, `${r.provider.displayName} आपकी समस्या संभाल रहे हैं`)}
              </p>
              <p className="text-xs text-emerald-900/80 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {r.provider.ratingAvg.toFixed(1)} ({r.provider.ratingCount})
                </span>
                {r.provider.phone && (
                  <a href={`tel:${r.provider.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 underline">
                    <Phone className="w-3.5 h-3.5" />
                    {r.provider.phone}
                  </a>
                )}
                {r.acceptedAt && <span>{L(lang, 'Accepted', 'स्वीकृत')} {formatDateTimeIST(r.acceptedAt)}</span>}
              </p>
            </div>
          </div>

          <CustomerQuote lang={lang} actorId={actorId} request={r} busy={busy} run={run} />
        </div>
      )}

      {r.status === 'CANCELLED' && (
        <p className="text-xs text-rose-700">
          {L(lang, 'Cancelled', 'रद्द')} {r.cancelledAt ? formatDateTimeIST(r.cancelledAt) : ''}
          {r.cancelReason ? ` — ${r.cancelReason}` : ''}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#0D3B2E]/10">
        <Timeline lang={lang} request={r} />
        {canCancel && !cancelling && (
          <button type="button" onClick={() => setCancelling(true)} className="text-xs font-semibold text-rose-700 hover:underline">
            {L(lang, 'Cancel request', 'अनुरोध रद्द करें')}
          </button>
        )}
      </div>

      {cancelling && (
        <div className="flex flex-wrap gap-2">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={300}
            placeholder={L(lang, 'Reason (optional)', 'कारण (वैकल्पिक)')}
            className={`${input} flex-1 min-w-[180px]`}
          />
          <button
            type="button"
            disabled={busy === `cancel-${r.id}`}
            onClick={async () => {
              const ok = await run(`cancel-${r.id}`, () => cancelServiceRequestAction(actorId, r.id, reason), L(lang, `${r.code} cancelled.`, `${r.code} रद्द किया गया।`));
              if (ok) setCancelling(false);
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            {L(lang, 'Confirm cancel', 'रद्द करना पक्का करें')}
          </button>
          <button type="button" onClick={() => setCancelling(false)} className={secondaryBtn}>
            {L(lang, 'Keep request', 'अनुरोध रखें')}
          </button>
        </div>
      )}
    </article>
  );
};

const CustomerQuote: React.FC<{ lang: Language; actorId: string; request: ServiceRequest; busy: string | null; run: Runner }> = ({
  lang,
  actorId,
  request: r,
  busy,
  run,
}) => {
  const { quote } = r;
  if (quote.status === 'NONE') {
    return (
      <p className="text-xs text-emerald-900">
        {L(lang, 'The price will be coordinated with you before work starts.', 'काम शुरू होने से पहले कीमत आपसे तय की जाएगी।')}
      </p>
    );
  }
  if (quote.status === 'APPROVED') {
    return (
      <p className="text-sm text-emerald-900">
        {L(lang, 'Agreed price', 'तय कीमत')}: <strong className="tabular-nums">{formatINR(quote.amount)}</strong>
        {quote.note ? <span className="text-xs"> — {quote.note}</span> : null}
      </p>
    );
  }
  if (quote.status === 'REJECTED') {
    return (
      <p className="text-xs text-emerald-900">
        {L(
          lang,
          `You declined ${formatINR(quote.amount)}. Waiting for a revised price from the provider.`,
          `आपने ${formatINR(quote.amount)} अस्वीकार किया। प्रदाता की नई कीमत की प्रतीक्षा है।`
        )}
      </p>
    );
  }
  return (
    <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-2">
      <p className="text-sm text-[#0D3B2E]">
        {L(lang, 'Proposed price', 'प्रस्तावित कीमत')}: <strong className="tabular-nums">{formatINR(quote.amount)}</strong>
      </p>
      {quote.note && <p className="text-xs text-slate-700">{quote.note}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy === `quote-${r.id}`}
          onClick={() => run(`quote-${r.id}`, () => respondQuoteAction(actorId, r.id, true), L(lang, 'Price approved.', 'कीमत स्वीकृत।'))}
          className={primaryBtn}
        >
          {L(lang, 'Approve price', 'कीमत स्वीकार करें')}
        </button>
        <button
          type="button"
          disabled={busy === `quote-${r.id}`}
          onClick={() => run(`quote-${r.id}`, () => respondQuoteAction(actorId, r.id, false), L(lang, 'Price declined. The provider will be asked to revise it.', 'कीमत अस्वीकृत। प्रदाता से नई कीमत माँगी जाएगी।'))}
          className={secondaryBtn}
        >
          {L(lang, 'Decline', 'अस्वीकार करें')}
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Provider: incoming requests + my jobs
// ---------------------------------------------------------------------------
const ProviderPanel: React.FC<{
  lang: Language;
  actorId: string;
  overview: ServiceRequestsOverview;
  busy: string | null;
  run: Runner;
  slotLabel: (v: string) => string;
}> = ({ lang, actorId, overview, busy, run, slotLabel }) => {
  const { me, incoming, jobs } = overview;
  const activeJobs = jobs.filter((j) => j.status === 'ACCEPTED' || j.status === 'IN_PROGRESS');
  const pastJobs = jobs.filter((j) => j.status === 'COMPLETED' || j.status === 'CANCELLED');

  return (
    <div className="space-y-5">
      <div className={`${card} p-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs`}>
        <span className={`font-semibold ${me.isAvailable ? 'text-emerald-700' : 'text-slate-500'}`}>
          {me.isAvailable ? L(lang, '● Present — receiving requests', '● उपस्थित — अनुरोध मिल रहे हैं') : L(lang, '○ Absent — not receiving requests', '○ अनुपस्थित — अनुरोध नहीं मिल रहे')}
        </span>
        <span className="text-slate-600">
          {L(lang, 'Services', 'सेवाएँ')}: {me.categories.length ? me.categories.map((c) => L(lang, c.name, c.nameHi)).join(', ') : '—'}
        </span>
        {!me.isAvailable && (
          <span className="text-slate-600">{L(lang, 'Set SERVICE presence to Present in Profile to receive jobs.', 'काम पाने के लिए प्रोफ़ाइल में SERVICE उपस्थिति Present करें।')}</span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-[#0D3B2E]">
            {L(lang, 'New requests near you', 'आपके पास नए अनुरोध')} ({incoming.length})
          </h3>
          {incoming.length === 0 && (
            <p className={`${card} p-6 text-sm text-slate-600`}>
              {me.categories.length === 0
                ? L(lang, 'Your account has no service categories yet, so no requests are matched to you.', 'आपके खाते में अभी कोई सेवा श्रेणी नहीं है, इसलिए कोई अनुरोध मेल नहीं खाता।')
                : L(lang, 'No open requests right now. New ones appear here instantly.', 'अभी कोई खुला अनुरोध नहीं। नए अनुरोध यहाँ तुरंत दिखेंगे।')}
            </p>
          )}
          {incoming.map((r) => (
            <article key={r.id} className={`${card} p-5 space-y-3 border-l-4 ${r.urgency === 'URGENT' ? 'border-l-orange-500' : 'border-l-[#0F766E]'}`}>
              <RequestHeader lang={lang} request={r} slotLabel={slotLabel} />
              <p className="text-xs text-slate-600">
                {L(lang, 'Customer', 'ग्राहक')}: {r.customer.displayName} ·{' '}
                {L(lang, 'Exact address is shared after you accept.', 'सटीक पता स्वीकार करने के बाद दिखेगा।')}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy === `accept-${r.id}`}
                  onClick={() =>
                    run(
                      `accept-${r.id}`,
                      () => acceptServiceRequestAction(actorId, r.id),
                      L(lang, `You accepted ${r.code}. The customer has been notified.`, `आपने ${r.code} स्वीकार किया। ग्राहक को सूचित किया गया।`)
                    )
                  }
                  className={primaryBtn}
                >
                  {busy === `accept-${r.id}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {L(lang, 'Accept job', 'काम स्वीकार करें')}
                </button>
                <button
                  type="button"
                  disabled={busy === `decline-${r.id}`}
                  onClick={() => run(`decline-${r.id}`, () => declineServiceRequestAction(actorId, r.id))}
                  className={secondaryBtn}
                >
                  {L(lang, 'Decline', 'मना करें')}
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-bold text-[#0D3B2E]">
            {L(lang, 'My jobs', 'मेरे काम')} ({activeJobs.length})
          </h3>
          {activeJobs.length === 0 && (
            <p className={`${card} p-6 text-sm text-slate-600`}>{L(lang, 'Jobs you accept appear here.', 'आपके स्वीकार किए गए काम यहाँ दिखेंगे।')}</p>
          )}
          {activeJobs.map((r) => (
            <ProviderJobCard key={r.id} lang={lang} actorId={actorId} request={r} busy={busy} run={run} slotLabel={slotLabel} />
          ))}
          {pastJobs.length > 0 && (
            <>
              <h3 className="text-sm font-bold text-[#0D3B2E] pt-2">{L(lang, 'Past jobs', 'पिछले काम')}</h3>
              {pastJobs.map((r) => (
                <ProviderJobCard key={r.id} lang={lang} actorId={actorId} request={r} busy={busy} run={run} slotLabel={slotLabel} />
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const ProviderJobCard: React.FC<{
  lang: Language;
  actorId: string;
  request: ServiceRequest;
  busy: string | null;
  run: Runner;
  slotLabel: (v: string) => string;
}> = ({ lang, actorId, request: r, busy, run, slotLabel }) => {
  const [amount, setAmount] = useState(r.quote.amount ? String(r.quote.amount) : '');
  const [note, setNote] = useState(r.quote.note ?? '');
  const active = r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS';
  const canQuote = active && r.quote.status !== 'APPROVED';

  return (
    <article className={`${card} p-5 space-y-3`}>
      <RequestHeader lang={lang} request={r} slotLabel={slotLabel} />

      <p className="text-xs text-slate-700 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>
          {L(lang, 'Customer', 'ग्राहक')}: <strong>{r.customer.displayName}</strong>
        </span>
        {r.customer.phone && (
          <a href={`tel:${r.customer.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 underline text-[#0F766E]">
            <Phone className="w-3.5 h-3.5" />
            {r.customer.phone}
          </a>
        )}
      </p>

      {r.status === 'CANCELLED' && (
        <p className="text-xs text-rose-700 flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5" />
          {L(lang, 'Cancelled by customer', 'ग्राहक ने रद्द किया')}
          {r.cancelReason ? ` — ${r.cancelReason}` : ''}
        </p>
      )}

      {r.quote.status !== 'NONE' && (
        <p className="text-xs text-slate-700">
          {L(lang, 'Price', 'कीमत')}: <strong className="tabular-nums">{formatINR(r.quote.amount)}</strong> ·{' '}
          {r.quote.status === 'PROPOSED' && L(lang, 'waiting for customer approval', 'ग्राहक की स्वीकृति की प्रतीक्षा')}
          {r.quote.status === 'APPROVED' && L(lang, 'approved by customer', 'ग्राहक द्वारा स्वीकृत')}
          {r.quote.status === 'REJECTED' && L(lang, 'declined by customer — send a revised price', 'ग्राहक ने अस्वीकार किया — नई कीमत भेजें')}
        </p>
      )}

      {canQuote && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              `quote-${r.id}`,
              () => proposeQuoteAction(actorId, r.id, Number(amount), note),
              L(lang, 'Price sent to the customer.', 'कीमत ग्राहक को भेजी गई।')
            );
          }}
          className="p-3 rounded-xl bg-[#FAF8F4] border border-[#0D3B2E]/10 space-y-2"
        >
          <p className="text-xs font-semibold text-[#0D3B2E]">
            {r.quote.status === 'NONE'
              ? L(lang, 'Agree the price with the customer', 'ग्राहक के साथ कीमत तय करें')
              : L(lang, 'Update your price', 'अपनी कीमत बदलें')}
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="₹"
              className={`${input} w-28 bg-white`}
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              placeholder={L(lang, 'Note, e.g. includes washer replacement', 'नोट, जैसे वॉशर बदलना शामिल')}
              className={`${input} flex-1 min-w-[160px] bg-white`}
            />
            <button type="submit" disabled={busy === `quote-${r.id}`} className={primaryBtn}>
              {L(lang, 'Send price', 'कीमत भेजें')}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#0D3B2E]/10">
        <Timeline lang={lang} request={r} />
        <div className="flex gap-2">
          {r.status === 'ACCEPTED' && (
            <button
              type="button"
              disabled={busy === `start-${r.id}` || r.quote.status !== 'APPROVED'}
              title={r.quote.status !== 'APPROVED' ? L(lang, 'The customer must approve the price first', 'पहले ग्राहक को कीमत स्वीकार करनी होगी') : undefined}
              onClick={() => run(`start-${r.id}`, () => startServiceJobAction(actorId, r.id), L(lang, 'Job started.', 'काम शुरू हुआ।'))}
              className={primaryBtn}
            >
              {L(lang, 'Start job', 'काम शुरू करें')}
            </button>
          )}
          {r.status === 'IN_PROGRESS' && (
            <button
              type="button"
              disabled={busy === `complete-${r.id}`}
              onClick={() => run(`complete-${r.id}`, () => completeServiceJobAction(actorId, r.id), L(lang, 'Job marked complete.', 'काम पूर्ण चिह्नित।'))}
              className={primaryBtn}
            >
              {L(lang, 'Mark complete', 'पूर्ण चिह्नित करें')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
