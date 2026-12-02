import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Lock, Plus, Send, Edit3, Trash2 } from 'lucide-react';
import type {
  AppMode,
  DiaryEntry,
  DiaryEntryType,
  DiarySourceType,
  Language,
  ListingType,
  PricingBasis,
  UserPublicProfile,
} from '../types';
import { t } from '../i18n';
import { formatDateIST, getTodayIST } from '../utils/format';
import {
  createDiaryEntryAction,
  createListingAction,
  deleteDiaryEntryAction,
  updateDiaryEntryAction,
} from '../services/dataClient';

interface Props {
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  diaryEntries: DiaryEntry[];
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
  onNavigateMarketplace: () => void;
}

export const DiaryView: React.FC<Props> = ({
  lang,
  mode,
  currentUser,
  diaryEntries,
  onRefresh,
  onOpenAuth,
  onNavigateMarketplace,
}) => {
  const today = getTodayIST();
  const [timeTab, setTimeTab] = useState<'today' | 'upcoming' | 'completed'>('today');
  const [sourceFilter, setSourceFilter] = useState<'all' | DiarySourceType>('all');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);
  const [title, setTitle] = useState('');
  const [entryType, setEntryType] = useState<DiaryEntryType>('task');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('10:00');
  const [description, setDescription] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');
  const [reminderAt, setReminderAt] = useState('');

  // Marketplace publish preview modal state
  const [publishPreviewOpen, setPublishPreviewOpen] = useState(false);
  const [mpListingType, setMpListingType] = useState<ListingType>('service_needed');
  const [mpCategory, setMpCategory] = useState('Domestic Help');
  const [mpLocality, setMpLocality] = useState(currentUser?.locality || 'Naigaon East');
  const [mpPricingBasis, setMpPricingBasis] = useState<PricingBasis>('hourly');
  const [mpBudget, setMpBudget] = useState('300');
  const [mpDurationHours, setMpDurationHours] = useState('1');
  const [mpBhk, setMpBhk] = useState('1BHK');
  const [mpDeposit, setMpDeposit] = useState('35000');
  const [mpExactAddress, setMpExactAddress] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredEntries = useMemo(() => {
    return diaryEntries.filter((e) => {
      if (sourceFilter !== 'all' && e.sourceType !== sourceFilter) return false;
      if (timeTab === 'completed') return e.status === 'completed';
      if (e.status === 'completed') return false;
      if (timeTab === 'today') return e.date <= today;
      return e.date > today;
    });
  }, [diaryEntries, sourceFilter, timeTab, today]);

  if (!currentUser) {
    return (
      <section className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 sm:p-8 text-center space-y-4">
        <Lock className="w-8 h-8 text-[#0F766E] mx-auto" />
        <h2 className="text-xl font-bold text-[#0D3B2E]">{t(lang, 'diaryTitle')}</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          {lang === 'hi'
            ? 'आपकी डिजिटल डे डायरी पूरी तरह खाता-निजी है। प्रविष्टियाँ देखने या जोड़ने के लिए कृपया लॉगिन करें।'
            : 'Your Digital Day Diary is strictly account-private. Please sign in to view or manage your entries.'}
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium hover:bg-[#114232]"
        >
          {t(lang, 'signIn')}
        </button>
      </section>
    );
  }

  const resetForm = () => {
    setEditingEntry(null);
    setTitle('');
    setEntryType('task');
    setDate(today);
    setTime('10:00');
    setDescription('');
    setPrivateNotes('');
    setReminderAt('');
    setPublishPreviewOpen(false);
  };

  const openForEdit = (entry: DiaryEntry) => {
    setEditingEntry(entry);
    setTitle(entry.title);
    setEntryType(entry.entryType);
    setDate(entry.date);
    setTime(entry.time);
    setDescription(entry.description);
    setPrivateNotes(entry.privateNotes);
    setReminderAt(entry.reminderAt || '');
    setShowForm(true);
    setPublishPreviewOpen(false);
  };

  const handleSavePrivate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) {
      setFeedback({ type: 'err', text: lang === 'hi' ? 'कृपया शीर्षक लिखें।' : 'Task title is required.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      if (editingEntry) {
        await updateDiaryEntryAction(mode, currentUser.uid, editingEntry.id, {
          title: title.trim(),
          entryType,
          date,
          time,
          description: description.trim(),
          privateNotes: privateNotes.trim(),
          reminderAt: reminderAt.trim(),
        });
      } else {
        await createDiaryEntryAction(mode, currentUser.uid, {
          title: title.trim(),
          entryType,
          date,
          time,
          description: description.trim(),
          privateNotes: privateNotes.trim(),
          reminderAt: reminderAt.trim(),
          sourceType: 'private',
        });
      }
      await onRefresh();
      setFeedback({
        type: 'ok',
        text: lang === 'hi' ? 'डायरी में निजी रूप से सहेजा गया।' : 'Saved privately to your Digital Day Diary.',
      });
      resetForm();
      setShowForm(false);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setBusy(false);
    }
  };

  const handlePublishToMarketplace = async () => {
    if (!title.trim() || !mpLocality.trim()) {
      setFeedback({ type: 'err', text: lang === 'hi' ? 'शीर्षक और इलाका आवश्यक हैं।' : 'Title and locality are required.' });
      return;
    }
    const numericBudget = Number(mpBudget || 0);
    if (numericBudget === 200000 && !['monthly_rent', 'deposit', 'total_budget'].includes(mpPricingBasis)) {
      setFeedback({
        type: 'err',
        text:
          lang === 'hi'
            ? '₹2,00,000 के लिए कृपया स्पष्ट चुनें: Monthly Rent, Deposit या Total Budget।'
            : 'For ₹2,00,000, please specify Monthly Rent, Deposit, or Total Budget.',
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      // Save or update private diary entry first, then create linked marketplace listing
      let diaryId = editingEntry?.id;
      if (!diaryId) {
        const created = await createDiaryEntryAction(mode, currentUser.uid, {
          title: title.trim(),
          entryType,
          date,
          time,
          description: description.trim(),
          privateNotes: privateNotes.trim(),
          reminderAt: reminderAt.trim(),
          sourceType: 'my_post',
        });
        diaryId = created?.id;
      }

      const isProperty = mpListingType.startsWith('property');
      await createListingAction(
        mode,
        currentUser,
        {
          listingType: mpListingType,
          title: title.trim(),
          category: mpCategory,
          description: description.trim() || title.trim(),
          locality: mpLocality.trim(),
          preferredDate: date,
          preferredTime: time,
          pricingBasis: mpPricingBasis,
          budgetAmount: numericBudget,
          expectedDurationHours: isProperty ? undefined : Number(mpDurationHours || 1),
          bhk: isProperty ? mpBhk : undefined,
          monthlyRent: mpPricingBasis === 'monthly_rent' ? numericBudget : undefined,
          depositAmount: isProperty ? Number(mpDeposit || 0) : undefined,
        },
        mpExactAddress.trim() || undefined,
        diaryId
      );
      await onRefresh();
      setFeedback({
        type: 'ok',
        text:
          lang === 'hi'
            ? 'डायरी में निजी नोट्स सुरक्षित रखते हुए मार्केटप्लेस पर पोस्ट हो गया!'
            : 'Posted to Marketplace while keeping your private notes strictly account-private!',
      });
      resetForm();
      setShowForm(false);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Publish failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleComplete = async (entry: DiaryEntry) => {
    setBusy(true);
    try {
      await updateDiaryEntryAction(mode, currentUser.uid, entry.id, {
        status: entry.status === 'completed' ? 'pending' : 'completed',
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (entryId: string) => {
    setBusy(true);
    try {
      await deleteDiaryEntryAction(mode, currentUser.uid, entryId);
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed' });
    } finally {
      setBusy(false);
    }
  };

  const isEligibleForMarketplace = !editingEntry || editingEntry.sourceType === 'private';

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {t(lang, 'diaryPrivateBadge')} · {currentUser.displayName}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">{t(lang, 'diaryTitle')}</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium hover:bg-[#114232] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t(lang, 'addEntry')}
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Time Tabs + Source Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#0D3B2E]/15 rounded-xl">
          {(['today', 'upcoming', 'completed'] as const).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setTimeTab(tabKey)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                timeTab === tabKey ? 'bg-[#0D3B2E] text-white' : 'text-[#2C4A3E] hover:bg-[#FAF8F4]'
              }`}
            >
              {t(lang, tabKey)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#0D3B2E]/15 rounded-xl">
          {(
            [
              ['all', 'filterAll'],
              ['private', 'filterPrivate'],
              ['my_post', 'filterMyPosts'],
              ['my_bid', 'filterMyBids'],
              ['assigned_work', 'filterAssigned'],
            ] as const
          ).map(([val, labelKey]) => (
            <button
              key={val}
              type="button"
              onClick={() => setSourceFilter(val)}
              className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                sourceFilter === val ? 'bg-[#0F766E] text-white' : 'text-[#2C4A3E] hover:bg-[#FAF8F4]'
              }`}
            >
              {t(lang, labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSavePrivate}
          className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0D3B2E]">
              {editingEntry
                ? lang === 'hi'
                  ? 'प्रविष्टि संपादित करें'
                  : 'Edit Diary Entry'
                : t(lang, 'addEntry')}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 min-h-[36px] px-2"
            >
              {t(lang, 'cancel')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                {lang === 'hi' ? 'कार्य शीर्षक *' : 'Task Title *'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === 'hi' ? 'जैसे: घर की सफ़ाई या डॉक्टर अपॉइंटमेंट' : 'e.g., 1 Hour Domestic Help or Dentist Visit'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                {lang === 'hi' ? 'प्रकार' : 'Entry Type'}
              </label>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as DiaryEntryType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              >
                <option value="task">{lang === 'hi' ? 'दैनिक कार्य (Daily Task)' : 'Daily Task'}</option>
                <option value="appointment">{lang === 'hi' ? 'अपॉइंटमेंट (Appointment)' : 'Appointment'}</option>
                <option value="household">{lang === 'hi' ? 'घरेलू काम (Household Work)' : 'Household Work'}</option>
                <option value="booking">{lang === 'hi' ? 'बुकिंग (Booking)' : 'Booking'}</option>
                <option value="followup">{lang === 'hi' ? 'फ़ॉलो-अप (Follow-up)' : 'Follow-up'}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                  {lang === 'hi' ? 'तिथि (IST)' : 'Date (IST)'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                  {lang === 'hi' ? 'समय' : 'Time'}
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                {lang === 'hi' ? 'विवरण' : 'Description'}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                {lang === 'hi' ? 'निजी नोट्स (केवल आपको दिखेंगे)' : 'Private Notes (Account-Private Only)'}
              </label>
              <textarea
                rows={2}
                value={privateNotes}
                onChange={(e) => setPrivateNotes(e.target.value)}
                placeholder={lang === 'hi' ? 'दरवाज़ा पिन, व्यक्तिगत याद...' : 'Personal notes never shared publicly...'}
                className="w-full px-3.5 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                {lang === 'hi' ? 'वैकल्पिक रिमाइंडर' : 'Optional Reminder'}
              </label>
              <input
                type="text"
                value={reminderAt}
                onChange={(e) => setReminderAt(e.target.value)}
                placeholder={lang === 'hi' ? 'जैसे: 30 मिनट पहले' : 'e.g., 30 mins before'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#0D3B2E]/10">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium hover:bg-[#114232] disabled:opacity-60"
            >
              {t(lang, 'savePrivately')}
            </button>
            {isEligibleForMarketplace && (
              <button
                type="button"
                onClick={() => setPublishPreviewOpen((v) => !v)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#0F766E] text-[#0F766E] text-sm font-medium hover:bg-[#FAF8F4]"
              >
                <Send className="w-4 h-4" />
                {t(lang, 'postToMarketplace')}
              </button>
            )}
          </div>

          {/* Public Fields Preview Before Publishing */}
          {publishPreviewOpen && (
            <div className="bg-[#FAF8F4] border border-[#0F766E]/30 rounded-2xl p-4 space-y-4">
              <div>
                <h4 className="text-sm font-bold text-[#0D3B2E]">{t(lang, 'previewBeforePublish')}</h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  {lang === 'hi'
                    ? 'अन्य सदस्यों को केवल नीचे दिए सार्वजनिक फ़ील्ड दिखेंगे। आपके निजी नोट्स और सटीक पता गोपनीय रहेंगे।'
                    : 'Other members will ONLY see the public fields below. Your private notes and exact address stay private.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Listing Type</label>
                  <select
                    value={mpListingType}
                    onChange={(e) => {
                      const val = e.target.value as ListingType;
                      setMpListingType(val);
                      if (val.startsWith('property')) setMpPricingBasis('monthly_rent');
                      else setMpPricingBasis('hourly');
                    }}
                    className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                  >
                    <option value="service_needed">Service Needed</option>
                    <option value="service_available">Service Available</option>
                    <option value="property_needed">Property Needed</option>
                    <option value="property_available">Property Available for Rent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Category</label>
                  <input
                    type="text"
                    value={mpCategory}
                    onChange={(e) => setMpCategory(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Locality</label>
                  <input
                    type="text"
                    value={mpLocality}
                    onChange={(e) => setMpLocality(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Price Basis</label>
                  <select
                    value={mpPricingBasis}
                    onChange={(e) => setMpPricingBasis(e.target.value as PricingBasis)}
                    className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                  >
                    <option value="hourly">Hourly Rate</option>
                    <option value="fixed">Fixed Total</option>
                    <option value="monthly_rent">Monthly Rent</option>
                    <option value="deposit">Deposit</option>
                    <option value="total_budget">Total Budget</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={mpBudget}
                    onChange={(e) => setMpBudget(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                  />
                </div>
                {mpListingType.startsWith('property') ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">BHK & Deposit</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={mpBhk}
                        onChange={(e) => setMpBhk(e.target.value)}
                        placeholder="1BHK"
                        className="w-20 min-h-[40px] px-2 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                      />
                      <input
                        type="number"
                        value={mpDeposit}
                        onChange={(e) => setMpDeposit(e.target.value)}
                        placeholder="Deposit"
                        className="flex-1 min-h-[40px] px-2 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Expected Hours</label>
                    <input
                      type="number"
                      min="1"
                      value={mpDurationHours}
                      onChange={(e) => setMpDurationHours(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                    />
                  </div>
                )}
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                    {lang === 'hi'
                      ? 'सटीक पता (चयन के बाद ही साझा होगा)'
                      : 'Exact Address (Protected until selected party is authorized)'}
                  </label>
                  <input
                    type="text"
                    value={mpExactAddress}
                    onChange={(e) => setMpExactAddress(e.target.value)}
                    placeholder="Flat / Street details..."
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                  />
                </div>
              </div>

              {/* Preview Box */}
              <div className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3 text-xs space-y-1">
                <p className="font-semibold text-[#0D3B2E]">
                  Public Preview: {title || '(Untitled)'}
                </p>
                <p className="text-slate-600">
                  {mpCategory} · {mpLocality} · ₹{mpBudget} ({mpPricingBasis}) · {date} {time}
                </p>
                <p className="text-slate-500">{description || '—'}</p>
                <p className="text-[#0F766E] font-medium">
                  Hidden from public: Private Notes & Exact Address
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handlePublishToMarketplace}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-medium hover:bg-[#0D655E] disabled:opacity-60"
              >
                {busy ? t(lang, 'loading') : lang === 'hi' ? 'पुष्टि करें और मार्केटप्लेस पर पोस्ट करें' : 'Confirm & Publish to Marketplace'}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-8 text-center text-sm text-slate-600">
          {t(lang, 'empty')}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => (
            <article
              key={entry.id}
              className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#0F766E] font-medium">
                  <span>{entry.sourceType.replace('_', ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.entryType.replace('_', ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-slate-600">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDateIST(entry.date)}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-slate-600">
                    <Clock className="w-3.5 h-3.5" />
                    {entry.time} IST
                  </span>
                </div>

                <h3 className={`text-base font-bold text-[#0D3B2E] ${entry.status === 'completed' ? 'line-through opacity-60' : ''}`}>
                  {entry.title}
                </h3>

                {entry.description && <p className="text-sm text-slate-700">{entry.description}</p>}

                {entry.privateNotes && (
                  <p className="text-xs text-[#0D3B2E] bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-lg px-3 py-2 mt-2">
                    <span className="font-semibold">{lang === 'hi' ? 'निजी नोट: ' : 'Private Note: '}</span>
                    {entry.privateNotes}
                  </p>
                )}

                {entry.linkedListingId && (
                  <button
                    type="button"
                    onClick={onNavigateMarketplace}
                    className="text-xs font-semibold text-[#0F766E] hover:underline pt-1"
                  >
                    {lang === 'hi' ? 'लिंक्ड मार्केटप्लेस पोस्ट देखें →' : 'View Linked Marketplace Listing →'}
                  </button>
                )}
              </div>

              <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggleComplete(entry)}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    entry.status === 'completed'
                      ? 'bg-[#0D3B2E] text-white border-[#0D3B2E]'
                      : 'border-[#0D3B2E]/20 text-[#0D3B2E] hover:bg-[#FAF8F4]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {entry.status === 'completed' ? t(lang, 'completed') : lang === 'hi' ? 'पूर्ण करें' : 'Mark Done'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openForEdit(entry)}
                    aria-label={t(lang, 'edit')}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#0D3B2E]/15 text-[#0D3B2E] hover:bg-[#FAF8F4]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    aria-label={t(lang, 'delete')}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
