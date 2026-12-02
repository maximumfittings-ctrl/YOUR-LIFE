import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  Check,
  Edit3,
  Eye,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  Star,
} from 'lucide-react';
import type {
  AppMode,
  Bid,
  Booking,
  Language,
  Listing,
  ListingType,
  PricingBasis,
  UserPublicProfile,
} from '../types';
import { t } from '../i18n';
import { formatDateIST, formatINR, GENERATED_IMAGES, getTodayIST } from '../utils/format';
import {
  assignWinnerAction,
  createListingAction,
  reconfirmBidAction,
  repostListingAction,
  reviseBidAction,
  submitBidAction,
  updateBookingStatusAction,
} from '../services/dataClient';

interface Props {
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  users: UserPublicProfile[];
  listings: Listing[];
  bids: Bid[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
  onOpenProfile: (user: UserPublicProfile) => void;
  initialFilterType?: 'all' | ListingType;
}

export const MarketplaceView: React.FC<Props> = ({
  lang,
  mode,
  currentUser,
  users,
  listings,
  bids,
  bookings,
  onRefresh,
  onOpenAuth,
  onOpenProfile,
  initialFilterType = 'all',
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | ListingType>(initialFilterType);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [localityFilter, setLocalityFilter] = useState('');
  const [maxBudgetFilter, setMaxBudgetFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'soon'>('all');
  const [dateFilter, setDateFilter] = useState('');

  // Create Listing Form
  const [showCreate, setShowCreate] = useState(false);
  const [newType, setNewType] = useState<ListingType>('service_needed');
  const [newRoleLabel, setNewRoleLabel] = useState<Listing['authorRoleLabel']>('Receiver');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Domestic Help');
  const [newDesc, setNewDesc] = useState('');
  const [newLocality, setNewLocality] = useState(currentUser?.locality || 'Naigaon East');
  const [newDate, setNewDate] = useState(getTodayIST());
  const [newTime, setNewTime] = useState('11:00');
  const [newBasis, setNewBasis] = useState<PricingBasis>('hourly');
  const [newBudget, setNewBudget] = useState('300');
  const [newHours, setNewHours] = useState('1');
  const [newBhk, setNewBhk] = useState('1BHK');
  const [newDeposit, setNewDeposit] = useState('35000');
  const [newBrokerage, setNewBrokerage] = useState('0');
  const [newMoveIn, setNewMoveIn] = useState('2026-12-01');
  const [newExactAddress, setNewExactAddress] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');

  // Edit & Repost modal/inline state
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editLocality, setEditLocality] = useState('');
  const [editBudget, setEditBudget] = useState('');
  const [editBasis, setEditBasis] = useState<PricingBasis>('hourly');
  const [editExactAddr, setEditExactAddr] = useState('');

  // Bid submission state per listing
  const [biddingListingId, setBiddingListingId] = useState<string | null>(null);
  const [bidRoleLabel, setBidRoleLabel] = useState<Bid['bidderRoleLabel']>('Provider');
  const [bidPrice, setBidPrice] = useState('');
  const [bidExtra, setBidExtra] = useState('0');
  const [bidDeposit, setBidDeposit] = useState('30000');
  const [bidBrokerage, setBidBrokerage] = useState('0');
  const [bidBrokerageDisclosed, setBidBrokerageDisclosed] = useState(false);
  const [bidOnBehalfTenant, setBidOnBehalfTenant] = useState('');
  const [bidMoveIn, setBidMoveIn] = useState('2026-12-01');
  const [bidAvail, setBidAvail] = useState('Available as requested');
  const [bidScope, setBidScope] = useState('');

  // Bid revision state
  const [revisingBidId, setRevisingBidId] = useState<string | null>(null);
  const [revisePrice, setRevisePrice] = useState('');
  const [reviseScope, setReviseScope] = useState('');
  const [reviseAvail, setReviseAvail] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const userMap = useMemo(() => {
    const m = new Map<string, UserPublicProfile>();
    users.forEach((u) => m.set(u.uid, u));
    return m;
  }, [users]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => set.add(l.category));
    return Array.from(set);
  }, [listings]);

  const filteredListings = useMemo(() => {
    return listings.filter((l) => {
      if (typeFilter !== 'all' && l.listingType !== typeFilter) return false;
      if (categoryFilter !== 'all' && l.category !== categoryFilter) return false;
      if (localityFilter.trim() && !l.locality.toLowerCase().includes(localityFilter.trim().toLowerCase())) return false;
      if (maxBudgetFilter.trim() && l.budgetAmount > Number(maxBudgetFilter)) return false;
      if (availabilityFilter !== 'all' && l.availabilityStatus !== availabilityFilter) return false;
      if (dateFilter && l.preferredDate !== dateFilter) return false;
      return true;
    });
  }, [listings, typeFilter, categoryFilter, localityFilter, maxBudgetFilter, availabilityFilter, dateFilter]);

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onOpenAuth();
    const budgetNum = Number(newBudget || 0);
    // Explicit ₹2,00,000 disambiguation requirement
    if (budgetNum >= 100000 && !['monthly_rent', 'deposit', 'total_budget'].includes(newBasis)) {
      setFeedback({
        type: 'err',
        text:
          lang === 'hi'
            ? '₹2,00,000 जैसी राशि के लिए कृपया Monthly Rent, Deposit या Total Budget में से एक चुनें।'
            : 'For large amounts like ₹2,00,000, please select Monthly Rent, Deposit, or Total Budget.',
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const isProp = newType.startsWith('property');
      await createListingAction(
        mode,
        currentUser,
        {
          listingType: newType,
          authorRoleLabel: newRoleLabel,
          title: newTitle.trim(),
          category: newCategory.trim(),
          description: newDesc.trim(),
          locality: newLocality.trim(),
          preferredDate: newDate,
          preferredTime: newTime,
          photoUrls: newPhotoUrl.trim() ? [newPhotoUrl.trim()] : [],
          pricingBasis: newBasis,
          budgetAmount: budgetNum,
          expectedDurationHours: isProp ? undefined : Number(newHours || 1),
          bhk: isProp ? newBhk : undefined,
          monthlyRent: newBasis === 'monthly_rent' ? budgetNum : undefined,
          depositAmount: isProp ? Number(newDeposit || 0) : undefined,
          brokerageAmount: isProp ? Number(newBrokerage || 0) : undefined,
          brokerageDisclosed: isProp,
          availabilityStatus: 'available',
          moveInDate: isProp ? newMoveIn : undefined,
        },
        newExactAddress.trim() || undefined
      );
      await onRefresh();
      setShowCreate(false);
      setNewTitle('');
      setNewDesc('');
      setNewExactAddress('');
      setFeedback({
        type: 'ok',
        text: lang === 'hi' ? 'नई पोस्ट सफलतापूर्वक प्रकाशित हुई (3 संपादन शेष)।' : 'Listing published (3 edits remaining).',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to create listing' });
    } finally {
      setBusy(false);
    }
  };

  const openRepostEditor = (l: Listing) => {
    setEditingListing(l);
    setEditTitle(l.title);
    setEditDesc(l.description);
    setEditLocality(l.locality);
    setEditBudget(String(l.budgetAmount));
    setEditBasis(l.pricingBasis);
    setEditExactAddr(l.exactAddress || '');
  };

  const handleRepost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editingListing) return;
    setBusy(true);
    setFeedback(null);
    try {
      await repostListingAction(
        mode,
        currentUser.uid,
        editingListing.id,
        {
          title: editTitle.trim(),
          description: editDesc.trim(),
          locality: editLocality.trim(),
          budgetAmount: Number(editBudget),
          pricingBasis: editBasis,
        },
        editExactAddr.trim() || undefined
      );
      await onRefresh();
      setEditingListing(null);
      setFeedback({
        type: 'ok',
        text:
          lang === 'hi'
            ? 'लिस्टिंग अपडेट व पुनः पोस्ट हो गई। पिछली बोलियों को पुनः पुष्टि के लिए चिह्नित किया गया है।'
            : 'Listing updated & reposted. Previous bids marked as reconfirmation needed.',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitBid = async (e: React.FormEvent, listing: Listing) => {
    e.preventDefault();
    if (!currentUser) return onOpenAuth();
    setBusy(true);
    setFeedback(null);
    try {
      await submitBidAction(mode, currentUser, listing, {
        bidderRoleLabel: bidRoleLabel,
        priceAmount: Number(bidPrice),
        priceBasis: listing.pricingBasis,
        additionalCharges: Number(bidExtra || 0),
        depositAmount: listing.listingType.startsWith('property') ? Number(bidDeposit || 0) : undefined,
        brokerageAmount: listing.listingType.startsWith('property') ? Number(bidBrokerage || 0) : undefined,
        brokerageDisclosed: bidBrokerageDisclosed,
        brokerageDetails: bidBrokerageDisclosed
          ? `${bidRoleLabel} disclosed brokerage: ${formatINR(Number(bidBrokerage || 0))}`
          : undefined,
        onBehalfOfTenantName: bidOnBehalfTenant.trim() || undefined,
        moveInDate: listing.listingType.startsWith('property') ? bidMoveIn : undefined,
        availabilityText: bidAvail.trim(),
        scopeOfWork: bidScope.trim() || 'Standard scope as requested.',
      });
      await onRefresh();
      setBiddingListingId(null);
      setBidScope('');
      setFeedback({
        type: 'ok',
        text: lang === 'hi' ? 'आपकी बोली सफलतापूर्वक भेजी गई!' : 'Offer submitted successfully!',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Bid failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleReconfirmUnchanged = async (listing: Listing, bid: Bid) => {
    if (!currentUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      await reconfirmBidAction(mode, currentUser.uid, listing.id, bid.id, listing.revision);
      await onRefresh();
      setFeedback({
        type: 'ok',
        text:
          lang === 'hi'
            ? 'बिना किसी बदलाव के पुनः पुष्टि पूर्ण (0 बोली एडिट उपयोग)।'
            : 'Bid reconfirmed with unchanged terms (0 bid edits consumed).',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Reconfirm failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptListingBudget = async (listing: Listing, bid: Bid) => {
    if (!currentUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      await reviseBidAction(
        mode,
        currentUser.uid,
        listing.id,
        bid.id,
        listing.revision,
        { priceAmount: listing.budgetAmount },
        true
      );
      await onRefresh();
      setFeedback({
        type: 'ok',
        text:
          lang === 'hi'
            ? `नया बजट ${formatINR(listing.budgetAmount)} स्वीकार कर लिया गया।`
            : `Accepted updated budget ${formatINR(listing.budgetAmount)} and confirmed against latest revision.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to accept budget' });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBidRevision = async (e: React.FormEvent, listing: Listing, bid: Bid) => {
    e.preventDefault();
    if (!currentUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      await reviseBidAction(mode, currentUser.uid, listing.id, bid.id, listing.revision, {
        priceAmount: Number(revisePrice),
        scopeOfWork: reviseScope.trim(),
        availabilityText: reviseAvail.trim(),
      });
      await onRefresh();
      setRevisingBidId(null);
      setFeedback({
        type: 'ok',
        text: lang === 'hi' ? 'बोली संशोधित और पुनः पुष्ट हुई।' : 'Offer revised and confirmed against latest revision.',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Bid revision rejected' });
    } finally {
      setBusy(false);
    }
  };

  const handleAssignWinner = async (listing: Listing, bid: Bid) => {
    if (!currentUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      await assignWinnerAction(mode, currentUser.uid, listing, bid);
      await onRefresh();
      setFeedback({
        type: 'ok',
        text:
          lang === 'hi'
            ? `${bid.bidderName} को चुना गया! पोस्ट लॉक हो गई और दोनों की डायरी में जुड़ गई।`
            : `Selected ${bid.bidderName}! Listing locked and added to both Digital Day Diaries.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Selection failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleProgressBooking = async (booking: Booking, nextStatus: Booking['status']) => {
    if (!currentUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      await updateBookingStatusAction(mode, currentUser.uid, booking.id, nextStatus);
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Status update failed' });
    } finally {
      setBusy(false);
    }
  };

  const listingTypeLabels: Record<ListingType, string> = {
    service_needed: lang === 'hi' ? 'सेवा चाहिए (Service Needed)' : 'Service Needed',
    service_available: lang === 'hi' ? 'सेवा उपलब्ध (Service Available)' : 'Service Available',
    property_needed: lang === 'hi' ? 'प्रॉपर्टी चाहिए (Property Needed)' : 'Property Needed',
    property_available: lang === 'hi' ? 'किराए पर उपलब्ध (Property Available)' : 'Property Available for Rent',
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {lang === 'hi' ? 'सेवाएँ एवं प्रॉपर्टी किराया · 3-संपादन नियम' : 'Services & Rental Property · Three-Edit Rule'}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">{t(lang, 'marketplaceTitle')}</h2>
        </div>
        <button
          type="button"
          onClick={() => (currentUser ? setShowCreate((v) => !v) : onOpenAuth())}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium hover:bg-[#114232] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t(lang, 'createListing')}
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

      {/* Segmented Type Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#0D3B2E]/15 rounded-xl">
        {(
          [
            ['all', lang === 'hi' ? 'सभी पोस्ट' : 'All Listings'],
            ['service_needed', 'Service Needed'],
            ['service_available', 'Service Available'],
            ['property_needed', 'Property Needed'],
            ['property_available', 'Property Available'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setTypeFilter(val)}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === val ? 'bg-[#0D3B2E] text-white' : 'text-[#2C4A3E] hover:bg-[#FAF8F4]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters Row */}
      <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-3.5 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
        >
          <option value="all">{lang === 'hi' ? 'सभी श्रेणियाँ' : 'All Categories'}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={localityFilter}
          onChange={(e) => setLocalityFilter(e.target.value)}
          placeholder={lang === 'hi' ? 'इलाका (जैसे Naigaon)' : 'Locality (e.g. Naigaon)'}
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
        />
        <input
          type="number"
          value={maxBudgetFilter}
          onChange={(e) => setMaxBudgetFilter(e.target.value)}
          placeholder={lang === 'hi' ? 'अधिकतम बजट ₹' : 'Max Budget ₹'}
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs tabular-nums"
        />
        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'available' | 'soon')}
          aria-label="Filter by availability"
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
        >
          <option value="all">{lang === 'hi' ? 'सभी उपलब्धता' : 'Any Availability'}</option>
          <option value="available">Available Now</option>
          <option value="soon">Moving Soon</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by preferred date"
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs tabular-nums col-span-2 sm:col-span-1"
        />
      </div>

      {/* Create Listing Form */}
      {showCreate && currentUser && (
        <form
          onSubmit={handleCreateListing}
          className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0D3B2E]">{t(lang, 'createListing')}</h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-xs font-medium text-slate-600 min-h-[36px] px-2"
            >
              {t(lang, 'cancel')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Listing Type</label>
              <select
                value={newType}
                onChange={(e) => {
                  const val = e.target.value as ListingType;
                  setNewType(val);
                  if (val.startsWith('property')) {
                    setNewCategory('Rental Property');
                    setNewBasis('monthly_rent');
                    setNewRoleLabel(val === 'property_available' ? 'Owner' : 'Tenant');
                  } else {
                    setNewCategory('Domestic Help');
                    setNewBasis('hourly');
                    setNewRoleLabel(val === 'service_available' ? 'Provider' : 'Receiver');
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              >
                <option value="service_needed">1. Service Needed</option>
                <option value="service_available">2. Service Available</option>
                <option value="property_needed">3. Property Needed</option>
                <option value="property_available">4. Property Available for Rent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Your Marketplace Role</label>
              <select
                value={newRoleLabel}
                onChange={(e) => setNewRoleLabel(e.target.value as Listing['authorRoleLabel'])}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              >
                <option value="Receiver">Receiver</option>
                <option value="User">User</option>
                <option value="Provider">Provider</option>
                <option value="Owner">Property Owner</option>
                <option value="Tenant">Tenant</option>
                <option value="Agent">Real Estate Agent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Category</label>
              <input
                type="text"
                required
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Title *</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={lang === 'hi' ? 'जैसे: 1BHK चाहिए या 1 घंटे घरेलू सहायता' : 'e.g., 1BHK चाहिए or 1 Hour Domestic Help'}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Locality *</label>
              <input
                type="text"
                required
                value={newLocality}
                onChange={(e) => setNewLocality(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Price / Budget Basis *</label>
              <select
                value={newBasis}
                onChange={(e) => setNewBasis(e.target.value as PricingBasis)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              >
                <option value="hourly">Hourly Rate</option>
                <option value="fixed">Fixed Total</option>
                <option value="monthly_rent">Monthly Rent</option>
                <option value="deposit">Deposit</option>
                <option value="total_budget">Total Budget</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                min="0"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
              />
            </div>

            {newType.startsWith('property') ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">BHK</label>
                  <select
                    value={newBhk}
                    onChange={(e) => setNewBhk(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
                  >
                    <option value="1RK">1RK</option>
                    <option value="1BHK">1BHK</option>
                    <option value="2BHK">2BHK</option>
                    <option value="3BHK">3BHK</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Deposit (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={newDeposit}
                    onChange={(e) => setNewDeposit(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Brokerage (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={newBrokerage}
                    onChange={(e) => setNewBrokerage(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Move-in Date</label>
                  <input
                    type="date"
                    value={newMoveIn}
                    onChange={(e) => setNewMoveIn(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Expected Duration (hrs)</label>
                <input
                  type="number"
                  min="1"
                  value={newHours}
                  onChange={(e) => setNewHours(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Preferred Date</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Preferred Time</label>
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                Exact Address (Hidden from public until winner is selected)
              </label>
              <input
                type="text"
                value={newExactAddress}
                onChange={(e) => setNewExactAddress(e.target.value)}
                placeholder="Flat No, Wing, Building, Landmark..."
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Description *</label>
              <textarea
                rows={2}
                required
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Optional Photo URL</label>
              <input
                type="url"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="/src/assets/images/..."
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium hover:bg-[#114232]"
          >
            {busy ? t(lang, 'loading') : t(lang, 'submit')}
          </button>
        </form>
      )}

      {/* Update & Repost Modal */}
      {editingListing && (
        <form
          onSubmit={handleRepost}
          className="bg-white border-2 border-[#0F766E] rounded-2xl p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0D3B2E]">
                {t(lang, 'updateAndRepost')} — Rev {editingListing.revision} → {editingListing.revision + 1}
              </h3>
              <p className="text-xs text-[#0F766E] font-medium">
                {editingListing.editsRemaining} {t(lang, 'editsLeft')} ·{' '}
                {lang === 'hi'
                  ? 'बदलाव के बिना सहेजने पर 0 संपादन खर्च होंगे।'
                  : 'Saving identical values consumes 0 edits.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingListing(null)}
              className="text-xs font-medium text-slate-600 min-h-[36px] px-2"
            >
              {t(lang, 'cancel')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Title</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Locality</label>
              <input
                type="text"
                required
                value={editLocality}
                onChange={(e) => setEditLocality(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Price Basis</label>
              <select
                value={editBasis}
                onChange={(e) => setEditBasis(e.target.value as PricingBasis)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              >
                <option value="hourly">Hourly Rate</option>
                <option value="fixed">Fixed Total</option>
                <option value="monthly_rent">Monthly Rent</option>
                <option value="deposit">Deposit</option>
                <option value="total_budget">Total Budget</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Budget / Asking Price (₹)</label>
              <input
                type="number"
                required
                min="0"
                value={editBudget}
                onChange={(e) => setEditBudget(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm tabular-nums"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Description</label>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Exact Address (Author/Winner Only)</label>
              <input
                type="text"
                value={editExactAddr}
                onChange={(e) => setEditExactAddr(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-medium hover:bg-[#0D655E]"
          >
            {busy ? t(lang, 'loading') : t(lang, 'updateAndRepost')}
          </button>
        </form>
      )}

      {/* Listings Feed */}
      {filteredListings.length === 0 ? (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-8 text-center text-sm text-slate-600">
          {t(lang, 'empty')}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredListings.map((listing) => {
            const listingBids = bids.filter((b) => b.listingId === listing.id);
            // Comparable confirmed offers on same price basis for Lowest Bid detection
            const comparableConfirmed = listingBids
              .filter(
                (b) =>
                  !b.reconfirmationNeeded &&
                  b.confirmedRevision === listing.revision &&
                  b.priceBasis === listing.pricingBasis &&
                  b.status !== 'rejected'
              )
              .sort((a, b) => a.priceAmount - b.priceAmount);
            const lowestBidId =
              listing.listingType === 'service_needed' || listing.listingType === 'property_needed'
                ? comparableConfirmed[0]?.id
                : undefined;

            const sortedBids = [...listingBids].sort((a, b) => {
              if (a.id === lowestBidId) return -1;
              if (b.id === lowestBidId) return 1;
              return a.priceAmount - b.priceAmount;
            });

            const authorUser = userMap.get(listing.authorId);
            const isAuthor = currentUser?.uid === listing.authorId;
            const myBid = currentUser ? listingBids.find((b) => b.bidderId === currentUser.uid) : undefined;
            const linkedBooking = bookings.find((bk) => bk.listingId === listing.id);
            const imgSrc =
              listing.photoUrls?.[0] ||
              (listing.listingType.startsWith('property')
                ? GENERATED_IMAGES.property
                : listing.category.toLowerCase().includes('security')
                ? GENERATED_IMAGES.security
                : GENERATED_IMAGES.service);

            return (
              <article
                key={listing.id}
                className="bg-white border border-[#0D3B2E]/15 rounded-2xl overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Listing Image */}
                  <div className="lg:col-span-4 bg-[#0D3B2E]/5 relative min-h-[190px]">
                    <img
                      src={imgSrc}
                      alt={listing.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover max-h-[260px] lg:max-h-none"
                    />
                  </div>

                  {/* Listing Details */}
                  <div className="lg:col-span-8 p-4 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#0F766E] font-medium">
                          <span>{listingTypeLabels[listing.listingType]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{listing.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>Rev {listing.revision}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {listing.editsRemaining} {t(lang, 'editsLeft')}
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-[#0D3B2E]">{listing.title}</h3>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xl font-bold text-[#0D3B2E] tabular-nums">
                          {formatINR(listing.budgetAmount)}
                        </div>
                        <div className="text-xs text-slate-600">
                          {listing.pricingBasis.replace('_', ' ')}
                          {listing.expectedDurationHours ? ` · ${listing.expectedDurationHours} hr` : ''}
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700">{listing.description}</p>

                    {/* Clean unboxed metadata row */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                        {listing.locality}
                      </span>
                      <span className="tabular-nums">
                        {formatDateIST(listing.preferredDate)} · {listing.preferredTime} IST
                      </span>
                      <span>
                        Status: <strong className="text-[#0D3B2E]">{listing.status.replace('_', ' ')}</strong>
                      </span>
                      {listing.bhk && (
                        <span>
                          {listing.bhk} · Deposit: {formatINR(listing.depositAmount || 0)} · Brokerage:{' '}
                          {formatINR(listing.brokerageAmount || 0)} · Move-in: {formatDateIST(listing.moveInDate)}
                        </span>
                      )}
                    </div>

                    {/* Exact Address Protection Notice */}
                    <div className="text-xs bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-[#0D3B2E]">
                      <Lock className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                      {listing.exactAddress ? (
                        <span>
                          <strong>{lang === 'hi' ? 'अधिकृत सटीक पता: ' : 'Authorized Exact Address: '}</strong>
                          {listing.exactAddress}
                        </span>
                      ) : (
                        <span>{t(lang, 'exactAddressHidden')}</span>
                      )}
                    </div>

                    {/* Previous terms banner if revised */}
                    {listing.previousTermsSummary && (
                      <div className="text-xs bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2 text-amber-900">
                        <strong>{lang === 'hi' ? 'पिछली शर्तें: ' : 'Previous Terms: '}</strong>
                        {listing.previousTermsSummary}
                        <span className="mx-2" aria-hidden="true">|</span>
                        <strong>{lang === 'hi' ? 'वर्तमान शर्तें: ' : 'Current Terms: '}</strong>
                        {formatINR(listing.budgetAmount)} ({listing.pricingBasis})
                      </div>
                    )}

                    {/* Author & Actions Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#0D3B2E]/10">
                      <div className="flex items-center gap-2 text-xs text-slate-700">
                        <span>
                          {listing.authorRoleLabel}: <strong>{listing.authorName}</strong>
                        </span>
                        {authorUser && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile(authorUser)}
                            className="inline-flex items-center gap-1 text-[#0F766E] font-semibold hover:underline min-h-[36px] px-1.5"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isAuthor && !listing.locked && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => openRepostEditor(listing)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#0D3B2E] text-[#0D3B2E] text-xs font-semibold hover:bg-[#FAF8F4]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            {t(lang, 'updateAndRepost')} ({listing.editsRemaining} {t(lang, 'editsLeft')})
                          </button>
                        )}

                        {!isAuthor && !listing.locked && !myBid && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentUser) return onOpenAuth();
                              setBiddingListingId(biddingListingId === listing.id ? null : listing.id);
                              setBidPrice(String(listing.budgetAmount));
                              if (listing.listingType.startsWith('property')) {
                                setBidRoleLabel(
                                  currentUser.marketplaceRoles.includes('agent')
                                    ? 'Agent'
                                    : listing.listingType === 'property_needed'
                                    ? 'Owner'
                                    : 'Tenant'
                                );
                              } else {
                                setBidRoleLabel(currentUser.accountType === 'provider' ? 'Provider' : 'Receiver');
                              }
                            }}
                            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0D655E]"
                          >
                            {listing.listingType.startsWith('property')
                              ? lang === 'hi'
                                ? 'प्रॉपर्टी प्रस्ताव भेजें'
                                : 'Send Property Offer / Proposal'
                              : lang === 'hi'
                              ? 'बोली / प्रस्ताव भेजें'
                              : 'Submit Bid / Proposal'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Lifecycle Progression for Assigned Winner & Author */}
                    {linkedBooking && (
                      <div className="bg-[#FAF8F4] border border-[#0D3B2E]/15 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-[#0D3B2E]">
                          <strong>{lang === 'hi' ? 'चयनित प्रस्ताव: ' : 'Assigned: '}</strong>
                          {linkedBooking.counterpartyName} · {formatINR(linkedBooking.agreedPrice)} ·{' '}
                          <span className="font-semibold">{linkedBooking.status.replace('_', ' ')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {linkedBooking.status === 'assigned' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleProgressBooking(linkedBooking, 'in_progress')}
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0F766E] text-white text-xs font-medium"
                            >
                              {lang === 'hi' ? 'कार्य शुरू करें (In Progress)' : 'Start Work (In Progress)'}
                            </button>
                          )}
                          {(linkedBooking.status === 'assigned' || linkedBooking.status === 'in_progress' || linkedBooking.status === 'accepted') && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleProgressBooking(linkedBooking, 'completed')}
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0D3B2E] text-white text-xs font-medium"
                            >
                              {lang === 'hi' ? 'पूर्ण चिह्नित करें (Completed)' : 'Mark Completed'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* New Bid Submission Form */}
                    {biddingListingId === listing.id && currentUser && (
                      <form
                        onSubmit={(e) => handleSubmitBid(e, listing)}
                        className="bg-[#FAF8F4] border border-[#0F766E]/30 rounded-2xl p-4 space-y-3"
                      >
                        <h4 className="text-sm font-bold text-[#0D3B2E]">
                          {lang === 'hi' ? 'नया प्रस्ताव जमा करें' : 'Submit Your Offer'}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Offer Role Label</label>
                            <select
                              value={bidRoleLabel}
                              onChange={(e) => setBidRoleLabel(e.target.value as Bid['bidderRoleLabel'])}
                              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                            >
                              <option value="Provider">Provider</option>
                              <option value="Owner">Property Owner</option>
                              <option value="Agent">Real Estate Agent</option>
                              <option value="Tenant">Tenant</option>
                              <option value="Receiver">Receiver</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                              Offer Price ₹ ({listing.pricingBasis})
                            </label>
                            <input
                              type="number"
                              required
                              min="0"
                              value={bidPrice}
                              onChange={(e) => setBidPrice(e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Additional Charges ₹</label>
                            <input
                              type="number"
                              min="0"
                              value={bidExtra}
                              onChange={(e) => setBidExtra(e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                            />
                          </div>

                          {listing.listingType.startsWith('property') && (
                            <>
                              <div>
                                <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Deposit ₹</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={bidDeposit}
                                  onChange={(e) => setBidDeposit(e.target.value)}
                                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Brokerage ₹</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={bidBrokerage}
                                  onChange={(e) => setBidBrokerage(e.target.value)}
                                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Move-in Date</label>
                                <input
                                  type="date"
                                  value={bidMoveIn}
                                  onChange={(e) => setBidMoveIn(e.target.value)}
                                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs tabular-nums"
                                />
                              </div>
                              {bidRoleLabel === 'Agent' && (
                                <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
                                  <input
                                    type="text"
                                    value={bidOnBehalfTenant}
                                    onChange={(e) => setBidOnBehalfTenant(e.target.value)}
                                    placeholder="On behalf of tenant (if representing tenant)..."
                                    className="flex-1 min-w-[200px] min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                                  />
                                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0D3B2E]">
                                    <input
                                      type="checkbox"
                                      checked={bidBrokerageDisclosed}
                                      onChange={(e) => setBidBrokerageDisclosed(e.target.checked)}
                                    />
                                    Disclose Agent role & brokerage upfront
                                  </label>
                                </div>
                              )}
                            </>
                          )}

                          <div className="sm:col-span-3">
                            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Availability</label>
                            <input
                              type="text"
                              required
                              value={bidAvail}
                              onChange={(e) => setBidAvail(e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Scope / Property Notes</label>
                            <textarea
                              rows={2}
                              required
                              value={bidScope}
                              onChange={(e) => setBidScope(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={busy}
                            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
                          >
                            {t(lang, 'submit')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setBiddingListingId(null)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 text-xs"
                          >
                            {t(lang, 'cancel')}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Offers / Bids List */}
                    <div className="space-y-2.5 pt-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#2C4A3E]">
                        {lang === 'hi' ? `प्राप्त प्रस्ताव (${sortedBids.length})` : `Offers & Proposals (${sortedBids.length})`}
                      </h4>

                      {sortedBids.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          {lang === 'hi' ? 'अभी कोई प्रस्ताव नहीं।' : 'No offers submitted yet.'}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {sortedBids.map((bid) => {
                            const bidderProfile = userMap.get(bid.bidderId);
                            const isLowest = bid.id === lowestBidId;
                            const isMyBid = currentUser?.uid === bid.bidderId;
                            const needsReconfirm = bid.reconfirmationNeeded || bid.confirmedRevision < listing.revision;

                            return (
                              <div
                                key={bid.id}
                                className={`rounded-xl border p-3.5 space-y-2 ${
                                  bid.status === 'selected' || bid.status === 'accepted'
                                    ? 'bg-emerald-50/70 border-[#0D3B2E]'
                                    : needsReconfirm
                                    ? 'bg-amber-50/70 border-amber-300'
                                    : 'bg-[#FAF8F4] border-[#0D3B2E]/15'
                                }`}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                      <strong className="text-sm text-[#0D3B2E]">{bid.bidderName}</strong>
                                      <span className="text-[#0F766E] font-medium">{bid.bidderRoleLabel}</span>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-0.5 tabular-nums text-amber-700 font-medium">
                                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                        {bid.bidderRatingAvg.toFixed(1)}
                                      </span>
                                      {bidderProfile && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenProfile(bidderProfile)}
                                          className="text-[#0F766E] font-semibold hover:underline"
                                        >
                                          {lang === 'hi' ? 'प्रोफ़ाइल देखें' : 'View Profile'}
                                        </button>
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                      {isLowest && (
                                        <span className="inline-flex items-center gap-1 font-bold text-[#0D3B2E]">
                                          <Award className="w-3.5 h-3.5 text-[#0F766E]" />
                                          {t(lang, 'lowestBid')}
                                        </span>
                                      )}
                                      {needsReconfirm && (
                                        <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                                          <AlertTriangle className="w-3.5 h-3.5" />
                                          {t(lang, 'reconfirmNeeded')} (Bid Rev {bid.confirmedRevision} vs Listing Rev {listing.revision})
                                        </span>
                                      )}
                                      <span>
                                        Status: <strong>{bid.status.replace('_', ' ')}</strong> ·{' '}
                                        <span className="tabular-nums">{bid.editsRemaining}</span> bid {t(lang, 'editsLeft')}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="text-right tabular-nums">
                                    <div className="text-base font-bold text-[#0D3B2E]">{formatINR(bid.priceAmount)}</div>
                                    <div className="text-[11px] text-slate-600">
                                      {bid.priceBasis.replace('_', ' ')}
                                      {bid.additionalCharges > 0 ? ` + ${formatINR(bid.additionalCharges)} extra` : ''}
                                    </div>
                                  </div>
                                </div>

                                <p className="text-xs text-slate-700">
                                  {bid.scopeOfWork} · <span className="text-slate-500">{bid.availabilityText}</span>
                                </p>

                                {/* Rental / Agent Disclosures */}
                                {(bid.brokerageDetails || bid.onBehalfOfTenantName || bid.depositAmount !== undefined) && (
                                  <div className="text-xs text-[#0D3B2E] flex flex-wrap items-center gap-3">
                                    <Building2 className="w-3.5 h-3.5 text-[#0F766E]" />
                                    {bid.depositAmount !== undefined && (
                                      <span>Deposit: {formatINR(bid.depositAmount)}</span>
                                    )}
                                    {bid.brokerageAmount !== undefined && (
                                      <span>Brokerage: {formatINR(bid.brokerageAmount)}</span>
                                    )}
                                    {bid.moveInDate && <span>Move-in: {formatDateIST(bid.moveInDate)}</span>}
                                    {bid.onBehalfOfTenantName && (
                                      <span>On behalf of: {bid.onBehalfOfTenantName}</span>
                                    )}
                                    {bid.brokerageDetails && <span>{bid.brokerageDetails}</span>}
                                  </div>
                                )}

                                {/* Revision history visible to author / bidder */}
                                {bid.revisionHistory && bid.revisionHistory.length > 1 && (
                                  <div className="text-[11px] text-slate-500">
                                    Offer history:{' '}
                                    {bid.revisionHistory
                                      .map((h) => `Rev ${h.revision}: ${formatINR(h.priceAmount)} (${h.status})`)
                                      .join(' → ')}
                                  </div>
                                )}

                                {/* Bidder Controls: Reconfirm unchanged / Revise / Accept Updated Budget */}
                                {isMyBid && !listing.locked && (
                                  <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {needsReconfirm && (
                                      <>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => handleReconfirmUnchanged(listing, bid)}
                                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0D3B2E] text-white text-xs font-medium"
                                        >
                                          {t(lang, 'reconfirmUnchanged')}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => handleAcceptListingBudget(listing, bid)}
                                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-medium"
                                        >
                                          {t(lang, 'acceptBudget')} ({formatINR(listing.budgetAmount)})
                                        </button>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => {
                                        setRevisingBidId(revisingBidId === bid.id ? null : bid.id);
                                        setRevisePrice(String(bid.priceAmount));
                                        setReviseScope(bid.scopeOfWork);
                                        setReviseAvail(bid.availabilityText);
                                      }}
                                      className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#0D3B2E]/25 text-[#0D3B2E] text-xs font-medium bg-white"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      {t(lang, 'reviseOffer')} ({bid.editsRemaining} left)
                                    </button>
                                  </div>
                                )}

                                {revisingBidId === bid.id && (
                                  <form
                                    onSubmit={(e) => handleSaveBidRevision(e, listing, bid)}
                                    className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3 space-y-2.5 mt-2"
                                  >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      <div>
                                        <label className="block text-[11px] font-semibold text-[#0D3B2E] mb-1">
                                          New Price ₹
                                        </label>
                                        <input
                                          type="number"
                                          required
                                          value={revisePrice}
                                          onChange={(e) => setRevisePrice(e.target.value)}
                                          className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#0D3B2E]/20 text-xs tabular-nums"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[11px] font-semibold text-[#0D3B2E] mb-1">
                                          Availability
                                        </label>
                                        <input
                                          type="text"
                                          required
                                          value={reviseAvail}
                                          onChange={(e) => setReviseAvail(e.target.value)}
                                          className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#0D3B2E]/20 text-xs"
                                        />
                                      </div>
                                      <div className="sm:col-span-2">
                                        <label className="block text-[11px] font-semibold text-[#0D3B2E] mb-1">
                                          Scope
                                        </label>
                                        <input
                                          type="text"
                                          required
                                          value={reviseScope}
                                          onChange={(e) => setReviseScope(e.target.value)}
                                          className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#0D3B2E]/20 text-xs"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      <button
                                        type="submit"
                                        disabled={busy}
                                        className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0D3B2E] text-white text-xs font-medium"
                                      >
                                        {t(lang, 'save')}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setRevisingBidId(null)}
                                        className="min-h-[36px] px-3 py-1 rounded-lg border border-[#0D3B2E]/20 text-xs"
                                      >
                                        {t(lang, 'cancel')}
                                      </button>
                                    </div>
                                  </form>
                                )}

                                {/* Author Selection Button (Requires latest revision confirmation) */}
                                {isAuthor && !listing.locked && bid.status !== 'rejected' && (
                                  <div className="pt-1 flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={busy || needsReconfirm}
                                      onClick={() => handleAssignWinner(listing, bid)}
                                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0D3B2E] text-white text-xs font-semibold disabled:opacity-45"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      {t(lang, 'selectWinner')}
                                    </button>
                                    {needsReconfirm && (
                                      <span className="text-[11px] text-amber-800">
                                        {lang === 'hi'
                                          ? 'चयन से पहले प्रदाता द्वारा नवीनतम संशोधन की पुष्टि आवश्यक है।'
                                          : 'Awaiting bidder confirmation on latest revision.'}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
