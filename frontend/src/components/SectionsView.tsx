import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  HelpCircle,
  Languages,
  Lock,
  MapPin,
  Mic,
  Newspaper,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Smartphone,
  Star,
  Volume2,
  Wrench,
} from 'lucide-react';
import type {
  AppMode,
  AppView,
  Language,
  Listing,
  ListingType,
  LocationShare,
  NewsAlert,
  NewsTab,
  ReportRecord,
  SupportTicket,
  UserPrivateInfo,
  UserPublicProfile,
} from '../types';
import { t } from '../i18n';
import { formatDateIST, formatDateTimeIST, formatINR, GENERATED_IMAGES } from '../utils/format';
import {
  moderateNewsAlertAction,
  moderateReportAction,
  moderateSupportTicketAction,
  requestLocationShareAction,
  respondLocationShareAction,
  submitNewsAlertAction,
  submitSupportTicketAction,
  toggleDeviceNearbyAction,
  updatePresenceAction,
} from '../services/dataClient';

// ---------------------------------------------------------------------------
// 1. Home View (Editorial Proposition -> Safeguards -> Bento Showcase -> Snapshot)
// ---------------------------------------------------------------------------
export const HomeView: React.FC<{
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  users: UserPublicProfile[];
  listings: Listing[];
  newsAlerts: NewsAlert[];
  onNavigate: (view: AppView) => void;
  onOpenMarketplaceFiltered: (type?: ListingType) => void;
  onOpenAuth: () => void;
}> = ({
  lang,
  mode,
  currentUser,
  users,
  listings,
  newsAlerts,
  onNavigate,
  onOpenMarketplaceFiltered,
  onOpenAuth,
}) => {
  const openListings = useMemo(() => listings.filter((l) => l.status === 'open'), [listings]);
  const presentServiceCount = useMemo(
    () => users.filter((u) => u.accountType === 'provider' && u.servicePresence === 'present').length,
    [users]
  );
  const presentSecurityCount = useMemo(
    () => users.filter((u) => u.accountType === 'provider' && u.securityPresence === 'present').length,
    [users]
  );
  const approvedNewsCount = useMemo(
    () => newsAlerts.filter((n) => n.moderationStatus === 'approved').length,
    [newsAlerts]
  );
  const featuredListings = useMemo(() => openListings.slice(0, 3), [openListings]);

  return (
    <div className="space-y-8">
      {/* 1. Editorial Hero Split */}
      <section className="bg-white border border-[#0D3B2E]/15 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-wide text-[#0F766E]">
              LIFE — YOUR LIFE · {mode === 'demo' ? 'Demo Mode (Naigaon East Sample)' : 'Production Mode'}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#0D3B2E] leading-[1.12] tracking-tight">
              {lang === 'hi'
                ? 'आपकी दैनिक डायरी, दो-तरफ़ा सेवा बाज़ार और सुरक्षित पड़ोस — एक विश्वसनीय मंच पर।'
                : 'Your Digital Day Diary, Two-Way Marketplace, and Community Safety in One Place.'}
            </h1>
            <p className="text-sm sm:text-base text-[#2C4A3E] max-w-xl leading-relaxed">
              {lang === 'hi'
                ? 'निजी कार्य लिखें, ज़रूरत पड़ने पर मार्केटप्लेस में पोस्ट करें, पारदर्शी बोलियों की तुलना करें, और SERVICE व SECURITY की लाइव उपस्थिति देखें।'
                : 'Plan privately in your diary, publish needs or property offers on demand, compare transparent bids with the 3-edit safeguard, and verify SERVICE & SECURITY presence.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(currentUser ? 'marketplace' : 'diary')}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#0D3B2E] text-white text-sm font-semibold hover:bg-[#114232] transition-colors duration-150"
              >
                <span>
                  {currentUser
                    ? lang === 'hi'
                      ? 'मार्केटप्लेस खोलें'
                      : 'Open Two-Way Marketplace'
                    : lang === 'hi'
                    ? 'User या Provider लॉगिन करें'
                    : 'Sign In (User / Provider)'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => (currentUser ? onNavigate('diary') : onOpenAuth())}
                className="min-h-[48px] px-5 py-3 rounded-xl border border-[#0D3B2E]/25 bg-[#FAF8F4] text-[#0D3B2E] text-sm font-semibold hover:bg-white transition-colors duration-150"
              >
                {currentUser ? t(lang, 'wsDiary') : t(lang, 'signIn')}
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {lang === 'hi'
                ? 'केवल दो खाता प्रकार: User Login · Provider Login (Owner, Tenant व Agent भूमिकाएँ पोस्ट के अनुसार)'
                : 'Two account logins only: User Login · Provider Login (Owner, Tenant & Agent roles per listing)'}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-[#0D3B2E]">
          <img
            src={GENERATED_IMAGES.hero}
            alt="LIFE — YOUR LIFE neighborhood community morning"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D3B2E]/90 via-[#0D3B2E]/45 to-transparent p-5 sm:p-6 text-white">
            <p className="text-xs font-medium text-emerald-100">
              {lang === 'hi' ? 'नायगांव ईस्ट · स्थानीय समुदाय मानक' : 'Neighborhood Standard · Asia/Kolkata (IST)'}
            </p>
            <p className="text-sm font-semibold mt-0.5 tabular-nums">
              {lang === 'hi'
                ? `${openListings.length} सक्रिय पोस्ट · ${presentServiceCount} सेवा प्रदाता उपस्थित`
                : `${openListings.length} Open Listings · ${presentServiceCount} SERVICE Present`}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Full-Width 4-Column Operational Safeguards Strip */}
      <section aria-label={lang === 'hi' ? 'प्लेटफ़ॉर्म सुरक्षा मानक' : 'Platform Safeguards'}>
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#0D3B2E]/10">
          {[
            { num: '3×', label: t(lang, 'safeguardEditsLabel') },
            { num: '₹', label: t(lang, 'safeguardAddressLabel') },
            { num: '2 · 5', label: t(lang, 'safeguardAccountsLabel') },
            { num: 'IST', label: t(lang, 'safeguardTimezoneLabel') },
          ].map((item) => (
            <div key={item.num} className="p-4 sm:p-5 space-y-1">
              <div className="text-xl sm:text-2xl font-bold text-[#0D3B2E] font-mono tabular-nums">
                {item.num}
              </div>
              <p className="text-xs text-slate-600 leading-snug">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Asymmetric Capabilities Bento Showcase */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">{t(lang, 'homeCapabilitiesTitle')}</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">{t(lang, 'homeCapabilitiesSubtitle')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 01. SERVICE */}
          <button
            type="button"
            onClick={() => onNavigate('service')}
            className="lg:col-span-7 text-left bg-white border border-[#0D3B2E]/15 rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 hover:border-[#0F766E] transition-colors duration-150"
          >
            <div className="sm:col-span-5 min-h-[160px] bg-[#FAF8F4]">
              <img
                src={GENERATED_IMAGES.service}
                alt="SERVICE local professionals"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F766E] tabular-nums">
                  <span>01 · SERVICE</span>
                  <span>
                    {presentServiceCount} {t(lang, 'present')}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0D3B2E]">
                  {lang === 'hi' ? 'सत्यापित घरेलू एवं तकनीकी सेवा प्रदाता' : 'Verified Local Helpers & Technicians'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {lang === 'hi'
                    ? 'इलाके के अनुसार सेवा प्रदाता, स्वतंत्र Present/Absent स्थिति और व्यवहार रेटिंग देखकर सीधे बुक करें।'
                    : 'Filter providers by locality and category, check live Present/Absent duty status, and inspect behaviour reviews.'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D3B2E]">
                {lang === 'hi' ? 'सेवा सूची देखें' : 'Explore SERVICE'} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* 02. Two-Way Marketplace & Rentals (Dark Green Surface) */}
          <button
            type="button"
            onClick={() => onOpenMarketplaceFiltered()}
            className="lg:col-span-5 text-left bg-[#0D3B2E] text-white border border-[#0D3B2E] rounded-2xl overflow-hidden flex flex-col justify-between hover:bg-[#114232] transition-colors duration-150"
          >
            <div className="h-36 bg-[#092920] relative overflow-hidden">
              <img
                src={GENERATED_IMAGES.property}
                alt="Two-Way Services and Rental Marketplace"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D3B2E] to-transparent h-12" />
            </div>
            <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200 tabular-nums">
                  <span>02 · MARKETPLACE</span>
                  <span>
                    {openListings.length} {lang === 'hi' ? 'खुली पोस्ट' : 'Open'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  {lang === 'hi' ? 'सेवा और किराया बाज़ार (4 श्रेणियाँ)' : 'Services & Rentals (4 Listing Types)'}
                </h3>
                <p className="text-xs text-emerald-100 leading-relaxed">
                  {lang === 'hi'
                    ? 'Service Needed/Available तथा Property Needed/Available — 3-संपादन सीमा और विजेता चयन के बाद लॉक।'
                    : 'Bid on needs or submit rental offers with disclosed brokerage, 3-edit cap, and bidder reconfirmation.'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                {t(lang, 'homeViewAllMarketplace')} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* 03. SECURITY */}
          <button
            type="button"
            onClick={() => onNavigate('security')}
            className="lg:col-span-5 text-left bg-[#F2EFE9] border border-[#0D3B2E]/15 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#0F766E] transition-colors duration-150"
          >
            <div className="h-36 bg-[#0D3B2E]/10">
              <img
                src={GENERATED_IMAGES.security}
                alt="SECURITY community patrol"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F766E] tabular-nums">
                  <span>03 · SECURITY</span>
                  <span>
                    {presentSecurityCount} {t(lang, 'present')}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0D3B2E]">
                  {lang === 'hi' ? 'आवासीय सुरक्षा और रात्रि गश्त' : 'Society Guards & Night Patrol'}
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {lang === 'hi'
                    ? 'सोसाइटी गेट सुरक्षा व गश्त प्रदाताओं की स्वतंत्र SECURITY उपस्थिति और समीक्षाएँ।'
                    : 'Independent SECURITY Present/Absent availability separate from domestic SERVICE work.'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D3B2E]">
                {lang === 'hi' ? 'सुरक्षा निर्देशिका' : 'Explore SECURITY'} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* 04. Digital Day Diary */}
          <button
            type="button"
            onClick={() => onNavigate('diary')}
            className="lg:col-span-7 text-left bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 flex flex-col justify-between gap-4 hover:border-[#0F766E] transition-colors duration-150"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F766E]">
                <span>04 · DIGITAL DAY DIARY</span>
                <BookOpen className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-bold text-[#0D3B2E]">
                {lang === 'hi' ? 'निजी दैनिक योजना और स्वचालित कार्य सिंक' : 'Private Daily Planning & Two-Party Work Sync'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {lang === 'hi'
                  ? 'आज, आगामी और पूर्ण कार्य लिखें। निजी प्रविष्टियाँ और व्यक्तिगत नोट्स केवल आपके खाते में रहते हैं। चयन होने पर काम दोनों पक्षों की डायरी में जुड़ जाता है।'
                  : 'Organize Today, Upcoming, and Completed tasks. Choose “Save Privately” or preview public fields before clicking “Post to Marketplace”. Accepted work syncs automatically to both parties.'}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#0D3B2E]/10 text-xs text-[#2C4A3E] font-medium">
              <span>{t(lang, 'filterPrivate')}</span>
              <span>{t(lang, 'filterMyPosts')}</span>
              <span>{t(lang, 'filterMyBids')}</span>
              <span>{t(lang, 'filterAssigned')}</span>
            </div>
          </button>

          {/* 05. INFORMATION */}
          <button
            type="button"
            onClick={() => onNavigate('information')}
            className="lg:col-span-6 text-left bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-[#0F766E] transition-colors duration-150"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F766E]">
                <span>05 · INFORMATION</span>
                <Compass className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-[#0D3B2E]">
                {lang === 'hi'
                  ? 'Nearby Discovery, सहमति लोकेशन, AI इमेज सर्च व अनुवाद'
                  : 'Nearby Discovery, Live Location, AI Image Search & Translate'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'hi'
                  ? 'कनेक्टेड डिवाइस नियंत्रण, समयबद्ध पारिवारिक लोकेशन शेयरिंग (Stop/Expire सहित) और त्वरित हिंदी/अंग्रेजी अनुवाद।'
                  : 'Opt-in Nearby Discovery, duration-bounded family location sharing, camera OCR lookup, and bilingual voice translate.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D3B2E]">
              {lang === 'hi' ? 'INFORMATION खोलें' : 'Open INFORMATION'} <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* 06. Daily News & HELP & SUPPORT */}
          <div className="lg:col-span-6 bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F766E] tabular-nums">
                <span>06 · NEWS & SUPPORT</span>
                <span>
                  {approvedNewsCount} {lang === 'hi' ? 'सत्यापित अलर्ट' : 'Verified Alerts'}
                </span>
              </div>
              <h3 className="text-base font-bold text-[#0D3B2E]">
                {lang === 'hi' ? 'दैनिक समाचार अलर्ट और HELP & SUPPORT' : 'Moderated Safety Bulletins & HELP & SUPPORT'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'hi'
                  ? 'धोखाधड़ी चेतावनी, गुमशुदा सूचना, सहायता टिकट, सहमति-आधारित संपर्क स्कोर और अक्षम CIBIL गोपनीयता स्थिति।'
                  : 'Scam alerts, missing person bulletins, support tickets, consented Know Contacts Status, and strict CIBIL privacy.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('news')}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF8F4] border border-[#0D3B2E]/15 text-xs font-semibold text-[#0D3B2E] hover:border-[#0F766E] transition-colors"
              >
                {t(lang, 'navNews')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF8F4] border border-[#0D3B2E]/15 text-xs font-semibold text-[#0D3B2E] hover:border-[#0F766E] transition-colors"
              >
                HELP & SUPPORT
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Dual-Account Clarity + Live Community Snapshot */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#0D3B2E]">{t(lang, 'homeDualAccountsTitle')}</h2>
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#0D3B2E]/10 space-y-1">
                <strong className="text-sm text-[#0D3B2E] block">{t(lang, 'userLoginTitle')}</strong>
                <p className="text-slate-600 leading-relaxed">{t(lang, 'userLoginDesc')}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#0D3B2E]/10 space-y-1">
                <strong className="text-sm text-[#0D3B2E] block">{t(lang, 'providerLoginTitle')}</strong>
                <p className="text-slate-600 leading-relaxed">{t(lang, 'providerLoginDesc')}</p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#0D3B2E]/25 text-xs font-semibold text-[#0D3B2E] hover:bg-[#FAF8F4] transition-colors text-center"
          >
            {currentUser ? t(lang, 'switchAccount') : t(lang, 'signIn')}
          </button>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#0D3B2E]">{t(lang, 'homeLiveSnapshotTitle')}</h2>
              <p className="text-xs text-slate-600">
                {mode === 'demo'
                  ? lang === 'hi'
                    ? 'डेमो मोड सैंपल डेटा'
                    : 'Demo Mode dataset'
                  : lang === 'hi'
                  ? 'लाइव Firestore समुदाय डेटा'
                  : 'Live Firestore community records'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenMarketplaceFiltered()}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0D9488] transition-colors"
            >
              {t(lang, 'homeViewAllMarketplace')}
            </button>
          </div>

          {featuredListings.length === 0 ? (
            <p className="text-xs text-slate-600 py-4">{t(lang, 'empty')}</p>
          ) : (
            <div className="divide-y divide-[#0D3B2E]/10">
              {featuredListings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenMarketplaceFiltered(item.listingType)}
                  className="w-full text-left py-3 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FAF8F4] px-2 -mx-2 rounded-xl transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-medium text-[#0F766E]">
                      {item.authorRoleLabel} · {item.locality} · {item.category}
                    </div>
                    <div className="text-sm font-bold text-[#0D3B2E]">{item.title}</div>
                    <div className="text-xs text-slate-600">
                      {formatDateIST(item.preferredDate)} · {item.preferredTime || 'Flexible'}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-[#0D3B2E]">{formatINR(item.budgetAmount)}</div>
                    <div className="text-[11px] text-slate-500">{item.pricingBasis.replace('_', ' ')}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. @SERVICE & @SECURITY Catalogue View
// ---------------------------------------------------------------------------
export const ServiceSecurityView: React.FC<{
  kind: 'service' | 'security';
  lang: Language;
  users: UserPublicProfile[];
  onOpenProfile: (u: UserPublicProfile) => void;
  onPostNeed: () => void;
  onBookOrEnquire: (provider: UserPublicProfile) => void;
  onRaiseIssue?: () => void;
}> = ({ kind, lang, users, onOpenProfile, onPostNeed, onBookOrEnquire, onRaiseIssue }) => {
  const [localityQuery, setLocalityQuery] = useState('');
  const [categoryQuery, setCategoryQuery] = useState('');

  const providers = useMemo(() => {
    return users.filter((u) => {
      if (u.accountType !== 'provider') return false;
      if (localityQuery.trim() && !u.locality.toLowerCase().includes(localityQuery.trim().toLowerCase())) {
        return false;
      }
      if (categoryQuery.trim()) {
        const joined = u.serviceCategories.join(' ').toLowerCase();
        if (!joined.includes(categoryQuery.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [users, localityQuery, categoryQuery]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {kind === 'service'
              ? lang === 'hi'
                ? 'स्थानीय सेवा प्रदाता निर्देशिका'
                : 'Verified Local Service Catalogue'
              : lang === 'hi'
              ? 'सामुदायिक एवं आवासीय सुरक्षा निर्देशिका'
              : 'Community & Residential Security Directory'}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">
            {kind === 'service' ? 'SERVICE' : 'SECURITY'}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {kind === 'service' && onRaiseIssue && (
            <button
              type="button"
              onClick={onRaiseIssue}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F766E] text-white text-sm font-medium hover:bg-[#0D9488]"
            >
              {lang === 'hi' ? 'समस्या दर्ज करें (Raise an Issue)' : 'Raise an Issue'}
            </button>
          )}
          <button
            type="button"
            onClick={onPostNeed}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium hover:bg-[#114232]"
          >
            {lang === 'hi' ? 'आवश्यकता पोस्ट करें (Post a Need)' : 'Post a Need'}
          </button>
        </div>
      </div>

      {/* Search Filters */}
      <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={categoryQuery}
            onChange={(e) => setCategoryQuery(e.target.value)}
            placeholder={lang === 'hi' ? 'श्रेणी खोजें (जैसे Domestic Help, Security)' : 'Search category (e.g. Domestic Help, Security)'}
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
          />
        </div>
        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={localityQuery}
            onChange={(e) => setLocalityQuery(e.target.value)}
            placeholder={lang === 'hi' ? 'इलाका खोजें (जैसे Naigaon East)' : 'Search locality (e.g. Naigaon East)'}
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
          />
        </div>
      </div>

      {providers.length === 0 ? (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-8 text-center text-sm text-slate-600">
          {t(lang, 'empty')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p) => {
            const presence = kind === 'service' ? p.servicePresence : p.securityPresence;
            return (
              <article key={p.uid} className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#0F766E]">
                      {kind === 'service' ? 'SERVICE' : 'SECURITY'} ·{' '}
                      <strong className={presence === 'present' ? 'text-emerald-700' : 'text-slate-500'}>
                        {presence === 'present' ? t(lang, 'present') : t(lang, 'absent')}
                      </strong>
                    </div>
                    <h3 className="text-base font-bold text-[#0D3B2E] mt-0.5">{p.displayName}</h3>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {p.behaviourRatingAvg.toFixed(1)} ({p.behaviourRatingCount})
                  </div>
                </div>

                <p className="text-xs text-slate-600">
                  {p.locality} · {p.serviceCategories.join(', ') || 'General'}
                </p>
                <p className="text-xs text-slate-700">{p.bio}</p>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#0D3B2E]/10">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(p)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#0D3B2E]/20 text-xs font-semibold text-[#0D3B2E]"
                  >
                    {lang === 'hi' ? 'प्रोफ़ाइल देखें' : 'View Profile'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onBookOrEnquire(p)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold"
                  >
                    {lang === 'hi' ? 'बुक / पूछताछ करें (डायरी में जोड़ें)' : 'Book / Enquire (Sync to Diary)'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

// ---------------------------------------------------------------------------
// 3. @INFORMATION, Nearby, Location Sharing, AI Image Search & Translate
// ---------------------------------------------------------------------------
export const InformationView: React.FC<{
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  privateInfo: UserPrivateInfo | null;
  users: UserPublicProfile[];
  locationShares: LocationShare[];
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
  onOpenProfile: (u: UserPublicProfile) => void;
}> = ({ lang, mode, currentUser, privateInfo, users, locationShares, onRefresh, onOpenAuth, onOpenProfile }) => {
  const [infoTab, setInfoTab] = useState<'devices' | 'nearby' | 'location' | 'image_search' | 'translate'>('nearby');

  // Location share state
  const [locTargetId, setLocTargetId] = useState(users.find((u) => u.uid !== currentUser?.uid)?.uid || '');
  const [locDuration, setLocDuration] = useState(30);
  const [locMsg, setLocMsg] = useState<string | null>(null);

  // AI Image Search state
  const [imgPreview, setImgPreview] = useState<string>('');
  const [imgMime, setImgMime] = useState<string>('image/jpeg');
  const [imgQuestion, setImgQuestion] = useState('');
  const [imgResult, setImgResult] = useState('');
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);

  // Translate state
  const [srcLang, setSrcLang] = useState('English');
  const [dstLang, setDstLang] = useState('Hindi');
  const [srcText, setSrcText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [trLoading, setTrLoading] = useState(false);
  const [trError, setTrError] = useState<string | null>(null);

  const nearbyUsers = users.filter((u) => u.nearbyOptIn);

  const publicPlaces = [
    { name: 'Naigaon East Railway Station', type: 'Transit Hub', distance: '0.7 km', info: 'Western Railway Suburban Line' },
    { name: 'Palghar District Primary Health Centre', type: 'Medical & Emergency', distance: '1.2 km', info: '24x7 OPD & Ambulance Desk' },
    { name: 'Naigaon Police Chowki', type: 'Community Safety', distance: '0.9 km', info: 'Dial 112 · Women & Senior Citizen Desk' },
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      setImgPreview(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleRunImageSearch = async () => {
    if (!imgPreview) {
      setImgError(lang === 'hi' ? 'कृपया पहले एक छवि अपलोड करें।' : 'Please upload an image first.');
      return;
    }
    setImgLoading(true);
    setImgError(null);
    setImgResult('');
    try {
      const res = await fetch('/api/ai/image-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imgPreview,
          mimeType: imgMime,
          question: imgQuestion,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image search failed');
      setImgResult(data.result);
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Image search failed');
    } finally {
      setImgLoading(false);
    }
  };

  const handleRunTranslate = async () => {
    if (!srcText.trim()) return;
    setTrLoading(true);
    setTrError(null);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: srcText, sourceLang: srcLang, targetLang: dstLang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed');
      setTranslatedText(data.translatedText);
    } catch (err) {
      setTrError(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setTrLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void };
      webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setTrError(lang === 'hi' ? 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है।' : 'Voice recognition is not supported in this browser.');
      return;
    }
    const recognition = new Rec();
    recognition.lang = srcLang === 'Hindi' ? 'hi-IN' : 'en-IN';
    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript || '';
      setSrcText((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    recognition.start();
  };

  const handleListenOutput = () => {
    if (!translatedText || !('speechSynthesis' in window)) return;
    const utter = new SpeechSynthesisUtterance(translatedText);
    utter.lang = dstLang === 'Hindi' ? 'hi-IN' : dstLang === 'Marathi' ? 'mr-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  return (
    <section className="space-y-5">
      <div>
        <p className="text-xs font-medium text-[#0F766E]">
          {lang === 'hi' ? 'कनेक्टेड डिवाइस · नज़दीकी खोज · लोकेशन · AI सर्च · अनुवाद' : 'Devices · Nearby · Consented Location · AI Image Search · Translate'}
        </p>
        <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">INFORMATION</h2>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#0D3B2E]/15 rounded-xl">
        {(
          [
            ['nearby', lang === 'hi' ? 'Nearby Discovery' : 'Nearby Discovery'],
            ['devices', lang === 'hi' ? 'कनेक्टेड डिवाइस' : 'Connected Devices'],
            ['location', lang === 'hi' ? 'परिवार लोकेशन शेयर' : 'Family & Friends Location'],
            ['image_search', lang === 'hi' ? 'AI इमेज सर्च' : 'AI Image Search'],
            ['translate', lang === 'hi' ? 'अनुवाद (Translate)' : 'Translate'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setInfoTab(k)}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              infoTab === k ? 'bg-[#0D3B2E] text-white' : 'text-[#2C4A3E] hover:bg-[#FAF8F4]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Connected Devices */}
      {infoTab === 'devices' && (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
          {!currentUser || !privateInfo ? (
            <div className="text-sm text-slate-600 space-y-3">
              <p>{lang === 'hi' ? 'अपने खाते से जुड़े डिवाइस देखने के लिए लॉगिन करें।' : 'Sign in to inspect devices linked to your account.'}</p>
              <button type="button" onClick={onOpenAuth} className="min-h-[40px] px-4 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold">
                {t(lang, 'signIn')}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#0D3B2E] flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-[#0F766E]" />
                  {lang === 'hi' ? 'आपके खाते से जुड़े डिवाइस' : 'Connected Devices'}
                </h3>
                <button
                  type="button"
                  onClick={async () => {
                    await updatePresenceAction(mode, currentUser.uid, { nearbyOptIn: !currentUser.nearbyOptIn });
                    await onRefresh();
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
                    currentUser.nearbyOptIn ? 'bg-[#0F766E] text-white border-[#0F766E]' : 'bg-[#FAF8F4] text-[#0D3B2E] border-[#0D3B2E]/20'
                  }`}
                >
                  Nearby: {currentUser.nearbyOptIn ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="space-y-2.5">
                {privateInfo.connectedDevices.map((dev) => (
                  <div key={dev.id} className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <strong className="text-sm text-[#0D3B2E]">{dev.name}</strong>
                      <div className="text-slate-600">
                        {dev.platform} · Last active {formatDateTimeIST(dev.lastActiveAt)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleDeviceNearbyAction(mode, currentUser.uid, dev.id, !dev.nearbyEnabled);
                        await onRefresh();
                      }}
                      className={`min-h-[36px] px-3 rounded-lg font-semibold ${
                        dev.nearbyEnabled ? 'bg-[#0D3B2E] text-white' : 'bg-white border border-[#0D3B2E]/20 text-slate-600'
                      }`}
                    >
                      Nearby {dev.nearbyEnabled ? 'On' : 'Off'}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Nearby Discovery + Voluntary QR Connect */}
      {infoTab === 'nearby' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0D3B2E]">
              {lang === 'hi' ? 'आसपास के सार्वजनिक स्थान व ऑप्ट-इन सदस्य' : 'Nearby Public Places & Opt-In Members'}
            </h3>
            <div className="space-y-2">
              {publicPlaces.map((pl) => (
                <div key={pl.name} className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3 text-xs flex justify-between gap-2">
                  <div>
                    <strong className="text-sm text-[#0D3B2E]">{pl.name}</strong>
                    <p className="text-slate-600">
                      {pl.type} · {pl.info}
                    </p>
                  </div>
                  <span className="font-semibold text-[#0F766E] tabular-nums shrink-0">{pl.distance}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#0D3B2E]/10 space-y-2">
              <h4 className="text-xs font-bold text-[#2C4A3E]">
                {lang === 'hi' ? 'सहमति से दिखने वाले नज़दीकी सदस्य (Opted-in)' : 'Nearby Opted-In Members'}
              </h4>
              {nearbyUsers.map((u) => (
                <div key={u.uid} className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3 flex items-center justify-between text-xs">
                  <div>
                    <strong className="text-sm text-[#0D3B2E]">{u.displayName}</strong>
                    <div className="text-slate-600">
                      {u.locality} · {u.behaviourRatingAvg.toFixed(1)}★
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenProfile(u)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#0D3B2E] text-white font-semibold"
                  >
                    {lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-[#0D3B2E]">
              {lang === 'hi' ? 'नए परिचितों से स्वैच्छिक QR / लिंक कनेक्ट' : 'Voluntary QR / Link Connect'}
            </h3>
            <p className="text-xs text-slate-600">
              {lang === 'hi'
                ? 'यदि आप किसी से अभी मिले हैं, तो बिना नंबर साझा किए अपना स्वैच्छिक प्रोफ़ाइल QR या लिंक साझा करें।'
                : 'When you have just met someone, connect safely by sharing your voluntary profile QR or link.'}
            </p>
            {currentUser ? (
              <div className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-2xl p-4 flex flex-col items-center gap-3 text-center">
                <QRCodeSVG
                  value={`${window.location.origin}/?profile=${currentUser.uid}`}
                  size={136}
                  fgColor="#0D3B2E"
                  bgColor="#FAF8F4"
                />
                <p className="text-xs text-[#0D3B2E] font-medium break-all">
                  {`${window.location.origin}/?profile=${currentUser.uid}`}
                </p>
              </div>
            ) : (
              <button type="button" onClick={onOpenAuth} className="min-h-[42px] px-4 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold">
                {t(lang, 'signIn')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Family & Friends Consented Location Sharing */}
      {infoTab === 'location' && (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
          {!currentUser ? (
            <button type="button" onClick={onOpenAuth} className="min-h-[42px] px-4 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold">
              {t(lang, 'signIn')}
            </button>
          ) : (
            <>
              <div>
                <h3 className="text-base font-bold text-[#0D3B2E]">
                  {lang === 'hi' ? 'परिवार और मित्र लोकेशन शेयरिंग (सहमति-आधारित)' : 'Family & Friends Location Sharing (Consent & Time-Limited)'}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {lang === 'hi'
                    ? 'केवल अनुमोदित संपर्क के स्वीकार करने और डिवाइस लोकेशन अनुमति देने पर ही सीमित समय के लिए लोकेशन दिखती है।'
                    : 'Only visible after the contact explicitly accepts, grants browser geolocation permission, and chooses a duration.'}
                </p>
              </div>

              {locMsg && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{locMsg}</div>}

              <div className="flex flex-wrap items-end gap-2 bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3.5">
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Approved Contact</label>
                  <select
                    value={locTargetId}
                    onChange={(e) => setLocTargetId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                  >
                    {users
                      .filter((u) => u.uid !== currentUser.uid)
                      .map((u) => (
                        <option key={u.uid} value={u.uid}>
                          {u.displayName}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Duration</label>
                  <select
                    value={locDuration}
                    onChange={(e) => setLocDuration(Number(e.target.value))}
                    className="min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                  >
                    <option value={15}>15 mins</option>
                    <option value={30}>30 mins</option>
                    <option value={60}>60 mins</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const target = users.find((u) => u.uid === locTargetId);
                    if (!target) return;
                    await requestLocationShareAction(mode, currentUser, target, locDuration);
                    await onRefresh();
                    setLocMsg(lang === 'hi' ? 'लोकेशन अनुरोध भेजा गया।' : 'Location request sent.');
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
                >
                  {lang === 'hi' ? 'लोकेशन अनुरोध भेजें' : 'Request Location'}
                </button>
              </div>

              <div className="space-y-2.5">
                {locationShares.map((ls) => {
                  const isTarget = ls.targetId === currentUser.uid;
                  return (
                    <div key={ls.id} className="bg-[#FAF8F4] border border-[#0D3B2E]/15 rounded-xl p-3.5 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <strong className="text-sm text-[#0D3B2E]">
                            {ls.requesterName} → {ls.targetName}
                          </strong>
                          <div className="text-slate-600">
                            Status: <strong>{ls.status}</strong> · Duration: {ls.durationMinutes} min
                            {ls.lastUpdatedAt ? ` · Last updated: ${formatDateTimeIST(ls.lastUpdatedAt)}` : ''}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {isTarget && ls.status === 'requested' && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!navigator.geolocation) {
                                  setLocMsg('Geolocation unavailable in this browser.');
                                  return;
                                }
                                navigator.geolocation.getCurrentPosition(
                                  async (pos) => {
                                    await respondLocationShareAction(mode, currentUser.uid, ls.id, 'accept', locDuration, {
                                      lat: Number(pos.coords.latitude.toFixed(5)),
                                      lng: Number(pos.coords.longitude.toFixed(5)),
                                    });
                                    await onRefresh();
                                  },
                                  async () => {
                                    setLocMsg(
                                      lang === 'hi'
                                        ? 'डिवाइस लोकेशन अनुमति अस्वीकार की गई — लोकेशन साझा नहीं की गई।'
                                        : 'Device geolocation permission was denied; coordinates not shared.'
                                    );
                                  }
                                );
                              }}
                              className="min-h-[38px] px-3 rounded-lg bg-[#0F766E] text-white font-semibold"
                            >
                              {lang === 'hi' ? 'अनुमति दें व शेयर करें' : 'Accept & Share Device Location'}
                            </button>
                          )}

                          {isTarget && ls.status === 'active' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await respondLocationShareAction(mode, currentUser.uid, ls.id, 'stop');
                                await onRefresh();
                              }}
                              className="min-h-[38px] px-3 rounded-lg bg-rose-700 text-white font-semibold"
                            >
                              {lang === 'hi' ? 'Stop Sharing (रोकें)' : 'Stop Sharing'}
                            </button>
                          )}
                        </div>
                      </div>

                      {ls.status === 'active' && ls.lat !== undefined && ls.lng !== undefined && (
                        <div className="bg-white border border-[#0D3B2E]/10 rounded-lg px-3 py-2 text-xs tabular-nums text-[#0D3B2E]">
                          Live Coordinates: <strong>{ls.lat}, {ls.lng}</strong> · Expires: {formatDateTimeIST(ls.expiresAt)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* AI Image Search */}
      {infoTab === 'image_search' && (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#0F766E]" />
            <h3 className="text-base font-bold text-[#0D3B2E]">
              {lang === 'hi' ? 'AI इमेज सर्च (वस्तु, साइनबोर्ड और टेक्स्ट पहचान)' : 'AI Image Search (Objects, Signs & Visible Text)'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#0D3B2E] file:text-white"
              />
              <input
                type="text"
                value={imgQuestion}
                onChange={(e) => setImgQuestion(e.target.value)}
                placeholder={lang === 'hi' ? 'वैकल्पिक प्रश्न (जैसे: इस बोर्ड पर क्या लिखा है?)' : 'Optional question (e.g., Read this sign & explain)'}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
              />
              <button
                type="button"
                disabled={imgLoading}
                onClick={handleRunImageSearch}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-semibold"
              >
                {imgLoading ? t(lang, 'loading') : lang === 'hi' ? 'इमेज का विश्लेषण करें' : 'Analyze Image'}
              </button>
              {imgError && <p className="text-xs text-rose-700">{imgError}</p>}
            </div>
            <div className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3 min-h-[160px] flex items-center justify-center">
              {imgPreview ? (
                <img src={imgPreview} alt="Uploaded preview" className="max-h-[200px] rounded-lg object-contain" />
              ) : (
                <p className="text-xs text-slate-500">{lang === 'hi' ? 'यहाँ छवि पूर्वावलोकन दिखेगा।' : 'Image preview appears here.'}</p>
              )}
            </div>
          </div>
          {imgResult && (
            <div className="bg-[#FAF8F4] border border-[#0D3B2E]/15 rounded-xl p-4 text-xs text-[#0D3B2E] whitespace-pre-wrap leading-relaxed">
              {imgResult}
            </div>
          )}
        </div>
      )}

      {/* Translate (Voice, Text, Listen & Share) */}
      {infoTab === 'translate' && (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Languages className="w-5 h-5 text-[#0F766E]" />
            <h3 className="text-base font-bold text-[#0D3B2E]">
              {lang === 'hi' ? 'आवाज़, टेक्स्ट, सुनें और शेयर अनुवादक' : 'Translate — Voice, Text, Listen & Share'}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Source Language</label>
              <select
                value={srcLang}
                onChange={(e) => setSrcLang(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिंदी)</option>
                <option value="Marathi">Marathi (मराठी)</option>
                <option value="Gujarati">Gujarati (ગુજરાતી)</option>
                <option value="Tamil">Tamil (தமிழ்)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Destination Language</label>
              <select
                value={dstLang}
                onChange={(e) => setDstLang(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
              >
                <option value="Hindi">Hindi (हिंदी)</option>
                <option value="English">English</option>
                <option value="Marathi">Marathi (मराठी)</option>
                <option value="Gujarati">Gujarati (ગુજરાતી)</option>
                <option value="Tamil">Tamil (தமிழ்)</option>
              </select>
            </div>
          </div>

          <textarea
            rows={3}
            value={srcText}
            onChange={(e) => setSrcText(e.target.value)}
            placeholder={lang === 'hi' ? 'बोलें या लिखें...' : 'Speak or type text to translate...'}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleVoiceInput}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[#0D3B2E]/20 text-xs font-semibold text-[#0D3B2E]"
            >
              <Mic className="w-4 h-4 text-[#0F766E]" />
              {lang === 'hi' ? 'वॉइस इनपुट' : 'Voice'}
            </button>
            <button
              type="button"
              disabled={trLoading}
              onClick={handleRunTranslate}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
            >
              {trLoading ? t(lang, 'loading') : lang === 'hi' ? 'अनुवाद करें' : 'Translate Text'}
            </button>
          </div>

          {trError && <p className="text-xs text-rose-700">{trError}</p>}

          <div className="bg-[#FAF8F4] border border-[#0D3B2E]/15 rounded-xl p-4 space-y-3">
            <p className="text-xs font-semibold text-[#2C4A3E]">
              {lang === 'hi' ? 'अनुवाद आउटपुट' : 'Translated Output'}
            </p>
            <p className="text-sm text-[#0D3B2E] min-h-[40px] whitespace-pre-wrap">
              {translatedText || (lang === 'hi' ? 'परिणाम यहाँ दिखेगा।' : 'Translation output appears here.')}
            </p>
            {translatedText && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleListenOutput}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold"
                >
                  <Volume2 className="w-4 h-4" />
                  {lang === 'hi' ? 'सुनें (Listen)' : 'Listen'}
                </button>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(translatedText)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs font-semibold text-[#0D3B2E]"
                >
                  <Share2 className="w-4 h-4" />
                  {lang === 'hi' ? 'कॉपी / शेयर' : 'Copy / Share'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

// ---------------------------------------------------------------------------
// 4. Daily News & Observation View
// ---------------------------------------------------------------------------
export const DailyNewsView: React.FC<{
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  isModerator?: boolean;
  newsAlerts: NewsAlert[];
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
}> = ({ lang, mode, currentUser, isModerator, newsAlerts, onRefresh, onOpenAuth }) => {
  const [tab, setTab] = useState<NewsTab>('scam_alerts');
  const [searchQ, setSearchQ] = useState('');
  const [locFilter, setLocFilter] = useState('');
  const [showSubmit, setShowSubmit] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [source, setSource] = useState('');
  const [location, setLocation] = useState('Naigaon East');
  const [modBusyId, setModBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const pendingAlerts = useMemo(
    () => newsAlerts.filter((n) => n.moderationStatus === 'pending'),
    [newsAlerts]
  );

  const visible = newsAlerts.filter((n) => {
    if (n.tab !== tab) return false;
    if (searchQ.trim() && !`${n.title} ${n.titleHi} ${n.summary}`.toLowerCase().includes(searchQ.trim().toLowerCase())) {
      return false;
    }
    if (locFilter.trim() && !n.location.toLowerCase().includes(locFilter.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onOpenAuth();
    await submitNewsAlertAction(mode, currentUser.uid, { tab, title, summary, source, location });
    await onRefresh();
    setShowSubmit(false);
    setTitle('');
    setSummary('');
    setSource('');
    setMsg(
      lang === 'hi'
        ? 'आपकी सूचना मॉडरेशन समीक्षा (Pending Moderation) के लिए भेज दी गई है।'
        : 'Submission queued for moderation review before public publication.'
    );
  };

  const handleModerateAlert = async (alertId: string, decision: 'approved' | 'rejected') => {
    if (!currentUser || !isModerator) return;
    setModBusyId(alertId);
    try {
      await moderateNewsAlertAction(mode, currentUser.uid, alertId, decision);
      await onRefresh();
      setMsg(
        decision === 'approved'
          ? lang === 'hi'
            ? 'सूचना स्वीकृत कर सार्वजनिक कर दी गई।'
            : 'Alert approved and published.'
          : lang === 'hi'
          ? 'सूचना अस्वीकृत की गई।'
          : 'Alert rejected.'
      );
    } finally {
      setModBusyId(null);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {lang === 'hi' ? 'मॉडरेशन-सत्यापित सामुदायिक अलर्ट' : 'Moderated Community Safety Alerts'}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">
            {lang === 'hi' ? 'दैनिक समाचार और अवलोकन' : 'Daily News & Observation'}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => (currentUser ? setShowSubmit((v) => !v) : onOpenAuth())}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
        >
          {lang === 'hi' ? 'सूचना भेजें (मॉडरेशन हेतु)' : 'Submit Alert for Moderation'}
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</div>}

      {/* Restricted Moderator Review Queue (only rendered for authorized moderators) */}
      {isModerator && currentUser && (
        <div className="bg-[#F2EFE9] border border-[#0D3B2E]/20 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0D3B2E]">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              <span>{t(lang, 'modQueueTitle')}</span>
            </div>
            <span className="text-xs font-medium text-[#2C4A3E] tabular-nums">
              {pendingAlerts.length} {lang === 'hi' ? 'लंबित' : 'pending'}
            </span>
          </div>

          {pendingAlerts.length === 0 ? (
            <p className="text-xs text-slate-600">
              {lang === 'hi' ? 'मॉडरेशन कतार में कोई लंबित सूचना नहीं है।' : 'No pending submissions awaiting review.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingAlerts.map((n) => (
                <div key={n.id} className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <div className="text-[#0F766E] font-medium">
                      {n.tab.replace('_', ' ')} · {n.location} · {n.source}
                    </div>
                    <div className="text-sm font-bold text-[#0D3B2E]">{lang === 'hi' ? n.titleHi || n.title : n.title}</div>
                    <p className="text-slate-600">{lang === 'hi' ? n.summaryHi || n.summary : n.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={modBusyId === n.id}
                      onClick={() => handleModerateAlert(n.id, 'approved')}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold hover:bg-[#114232] transition-colors"
                    >
                      {t(lang, 'modApprove')}
                    </button>
                    <button
                      type="button"
                      disabled={modBusyId === n.id}
                      onClick={() => handleModerateAlert(n.id, 'rejected')}
                      className="min-h-[40px] px-3.5 rounded-xl border border-rose-300 text-rose-700 bg-white text-xs font-semibold hover:bg-rose-50 transition-colors"
                    >
                      {t(lang, 'modReject')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#0D3B2E]/15 rounded-xl">
        {(
          [
            ['scam_alerts', lang === 'hi' ? 'Scam Alerts (धोखाधड़ी)' : 'Scam Alerts'],
            ['missing_persons', lang === 'hi' ? 'Missing Persons (गुमशुदा)' : 'Missing Persons'],
            ['wanted_notices', lang === 'hi' ? 'Official Wanted Notices' : 'Official Wanted Notices'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
              tab === k ? 'bg-[#0D3B2E] text-white' : 'text-[#2C4A3E] hover:bg-[#FAF8F4]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          placeholder={lang === 'hi' ? 'अलर्ट खोजें...' : 'Search alerts...'}
          className="min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
        />
        <input
          type="text"
          value={locFilter}
          onChange={(e) => setLocFilter(e.target.value)}
          placeholder={lang === 'hi' ? 'स्थान फ़िल्टर करें...' : 'Filter by location...'}
          className="min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
        />
      </div>

      {showSubmit && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 space-y-3">
          <p className="text-xs text-amber-800 font-medium">
            {lang === 'hi'
              ? 'सभी सदस्य सबमिशन सार्वजनिक प्रकाशन से पहले मॉडरेशन से गुजरते हैं।'
              : 'All member submissions require moderation approval before public publication.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Alert Title"
              className="min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
            />
            <input
              type="text"
              required
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Source / Authority"
              className="min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
            />
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs sm:col-span-2"
            />
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Details..."
              className="px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs sm:col-span-2"
            />
          </div>
          <button type="submit" className="min-h-[40px] px-4 rounded-xl bg-[#0F766E] text-white text-xs font-semibold">
            {t(lang, 'submit')}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 text-sm text-slate-600">{t(lang, 'empty')}</div>
        ) : (
          visible.map((n) => (
            <article key={n.id} className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 sm:p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#0F766E] font-medium">
                <span>
                  {n.source} · {n.date} · {n.location}
                </span>
                <span>
                  {n.currentStatus} · Moderation: <strong>{n.moderationStatus}</strong>
                  {n.isDemoSample ? ' · Fictional Demo Sample' : ''}
                </span>
              </div>
              <h3 className="text-base font-bold text-[#0D3B2E]">{lang === 'hi' ? n.titleHi || n.title : n.title}</h3>
              <p className="text-xs text-slate-700 leading-relaxed">{lang === 'hi' ? n.summaryHi || n.summary : n.summary}</p>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(`${n.title} — ${n.location} (${n.source})`)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline pt-1"
              >
                <Share2 className="w-3.5 h-3.5" />
                {t(lang, 'share')}
              </button>
            </article>
          ))
        )}
      </div>
    </section>
  );
};

// ---------------------------------------------------------------------------
// 5. @HELP & SUPPORT and Know Contacts Status View
// ---------------------------------------------------------------------------
export const HelpSupportView: React.FC<{
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  isModerator?: boolean;
  users: UserPublicProfile[];
  supportTickets: SupportTicket[];
  reports?: ReportRecord[];
  reportsCount: number;
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
  onOpenActivity: () => void;
  onOpenProfile: (u: UserPublicProfile) => void;
}> = ({
  lang,
  mode,
  currentUser,
  isModerator,
  users,
  supportTickets,
  reports = [],
  reportsCount,
  onRefresh,
  onOpenAuth,
  onOpenActivity,
  onOpenProfile,
}) => {
  const [category, setCategory] = useState('Account & Marketplace');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [modBusyId, setModBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const handleModerateSupport = async (ticketId: string, status: 'in_review' | 'resolved') => {
    if (!currentUser || !isModerator) return;
    setModBusyId(ticketId);
    try {
      await moderateSupportTicketAction(mode, currentUser.uid, ticketId, status);
      await onRefresh();
      setMsg(lang === 'hi' ? `टिकट स्थिति अपडेट: ${status}` : `Ticket status updated to ${status}.`);
    } finally {
      setModBusyId(null);
    }
  };

  const handleModerateReport = async (reportId: string, status: 'under_review' | 'resolved') => {
    if (!currentUser || !isModerator) return;
    setModBusyId(reportId);
    try {
      await moderateReportAction(mode, currentUser.uid, reportId, status);
      await onRefresh();
      setMsg(lang === 'hi' ? `रिपोर्ट स्थिति अपडेट: ${status}` : `Report status updated to ${status}.`);
    } finally {
      setModBusyId(null);
    }
  };

  const consentedContacts = users.filter((u) => {
    if (contactSearch.trim()) {
      return u.displayName.toLowerCase().includes(contactSearch.trim().toLowerCase());
    }
    return true;
  });

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onOpenAuth();
    setBusy(true);
    try {
      await submitSupportTicketAction(mode, currentUser, { category, subject, description });
      await onRefresh();
      setSubject('');
      setDescription('');
      setMsg(lang === 'hi' ? 'सहायता अनुरोध दर्ज हो गया।' : 'Support request submitted.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#0F766E]">
          {lang === 'hi' ? 'सहायता टिकट · Know Contacts Status · CIBIL गोपनीयता' : 'Support Requests · Know Contacts Status · Credit Privacy'}
        </p>
        <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">HELP & SUPPORT</h2>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Raise Support Ticket */}
        <div className="lg:col-span-6 bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-[#0D3B2E]">
            {lang === 'hi' ? 'नया सहायता अनुरोध भेजें' : 'Raise a Support Request'}
          </h3>
          {!currentUser ? (
            <button type="button" onClick={onOpenAuth} className="min-h-[42px] px-4 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold">
              {t(lang, 'signIn')}
            </button>
          ) : (
            <form onSubmit={handleSubmitTicket} className="space-y-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
              >
                <option value="Account & Marketplace">Account & Marketplace</option>
                <option value="Safety & Reports">Safety & Reports</option>
                <option value="Diary & Bookings">Diary & Bookings</option>
                <option value="Technical Support">Technical Support</option>
              </select>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={lang === 'hi' ? 'विषय...' : 'Subject...'}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
              />
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={lang === 'hi' ? 'समस्या का विवरण लिखें...' : 'Describe your issue...'}
                className="w-full px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-5 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
              >
                {t(lang, 'submit')}
              </button>
            </form>
          )}

          {supportTickets.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#0D3B2E]/10">
              <h4 className="text-xs font-bold text-[#2C4A3E]">
                {lang === 'hi' ? 'आपके सहायता अनुरोध' : 'Your Support Tickets'}
              </h4>
              {supportTickets.map((tk) => (
                <div key={tk.id} className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3 text-xs">
                  <div className="flex justify-between font-semibold text-[#0D3B2E]">
                    <span>{tk.subject}</span>
                    <span className="text-[#0F766E]">{tk.status}</span>
                  </div>
                  <p className="text-slate-600 mt-1">{tk.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Know Contacts Status + Account-Private Disabled CIBIL + Reports Shortcut */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-[#0D3B2E]">
              {lang === 'hi' ? 'Know Contacts Status (सहमति-आधारित)' : 'Know Contacts Status (Consented Details)'}
            </h3>
            <input
              type="text"
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              placeholder={lang === 'hi' ? 'संपर्क खोजें...' : 'Search members...'}
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#0D3B2E]/15 bg-[#FAF8F4] text-xs"
            />
            <div className="space-y-2 max-h-[260px] overflow-y-auto">
              {consentedContacts.map((u) => (
                <div key={u.uid} className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3 text-xs flex items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm text-[#0D3B2E]">{u.displayName}</strong>
                    <div className="text-slate-600">
                      {u.locality} · Score: <strong>{u.behaviourRatingAvg.toFixed(1)}★</strong>
                      {u.shareFitnessPublic && u.fitnessSummary ? ` · Fitness: ${u.fitnessSummary}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenProfile(u)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#0D3B2E]/20 bg-white font-semibold text-[#0D3B2E]"
                  >
                    {lang === 'hi' ? 'देखें' : 'View'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Account-Private CIBIL / Credit Score Disabled State */}
          <div className="bg-white border border-[#0D3B2E]/20 rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0D3B2E] flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500" />
                {t(lang, 'cibilDisabledTitle')}
              </h3>
              <span className="text-xs font-semibold text-slate-600">Disabled</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{t(lang, 'cibilDisabledDesc')}</p>
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="min-h-[40px] px-4 rounded-xl bg-slate-200 text-slate-500 text-xs font-semibold cursor-not-allowed"
            >
              {lang === 'hi' ? 'अधिकृत CIBIL एकीकरण उपलब्ध नहीं (Disabled)' : 'Authorized Bureau Credentials Not Configured'}
            </button>
          </div>

          {/* Pending Reports & Activity Shortcut */}
          <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-sm text-[#0D3B2E]">
                {lang === 'hi' ? 'मेरी लंबित रिपोर्ट और गतिविधि' : 'Pending Reports & Account Activity'}
              </strong>
              <p className="text-slate-600">
                {lang === 'hi' ? `${reportsCount} दर्ज रिपोर्ट` : `${reportsCount} submitted reports in My Activity`}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenActivity}
              className="min-h-[40px] px-4 rounded-xl bg-[#0F766E] text-white text-xs font-semibold"
            >
              {t(lang, 'wsActivity')}
            </button>
          </div>
        </div>
      </div>

      {/* Restricted Moderator Triage Queue for Support Tickets & Private Reports */}
      {isModerator && currentUser && (
        <div className="bg-[#F2EFE9] border border-[#0D3B2E]/20 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0D3B2E]">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              <span>{t(lang, 'modQueueTitle')}</span>
            </div>
            <span className="text-xs text-[#2C4A3E] tabular-nums">
              {supportTickets.length} {lang === 'hi' ? 'टिकट' : 'tickets'} · {reports.length} {lang === 'hi' ? 'रिपोर्ट' : 'reports'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-[#0D3B2E]">
                {lang === 'hi' ? 'सहायता टिकट कतार' : 'Support Ticket Triage'}
              </h4>
              {supportTickets.length === 0 ? (
                <p className="text-xs text-slate-600">{t(lang, 'empty')}</p>
              ) : (
                supportTickets.map((tk) => (
                  <div key={tk.id} className="bg-white border border-[#0D3B2E]/10 rounded-xl p-3 text-xs space-y-2">
                    <div className="flex justify-between gap-2 font-semibold text-[#0D3B2E]">
                      <span>{tk.subject}</span>
                      <span className="text-[#0F766E]">{tk.status}</span>
                    </div>
                    <p className="text-slate-600">
                      {tk.userName} · {tk.description}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {tk.status !== 'in_review' && (
                        <button
                          type="button"
                          disabled={modBusyId === tk.id}
                          onClick={() => handleModerateSupport(tk.id, 'in_review')}
                          className="min-h-[36px] px-3 rounded-lg border border-[#0D3B2E]/20 bg-[#FAF8F4] font-semibold text-[#0D3B2E]"
                        >
                          {t(lang, 'modInReview')}
                        </button>
                      )}
                      {tk.status !== 'resolved' && (
                        <button
                          type="button"
                          disabled={modBusyId === tk.id}
                          onClick={() => handleModerateSupport(tk.id, 'resolved')}
                          className="min-h-[36px] px-3 rounded-lg bg-[#0D3B2E] text-white font-semibold"
                        >
                          {t(lang, 'modResolve')}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-[#0D3B2E]">
                {lang === 'hi' ? 'सदस्य रिपोर्ट समीक्षा' : 'Safety Report Triage'}
              </h4>
              {reports.length === 0 ? (
                <p className="text-xs text-slate-600">{t(lang, 'empty')}</p>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="bg-white border border-[#0D3B2E]/10 rounded-xl p-3 text-xs space-y-2">
                    <div className="flex justify-between gap-2 font-semibold text-[#0D3B2E]">
                      <span>{rep.targetUserName} — {rep.reason}</span>
                      <span className="text-[#0F766E]">{rep.status}</span>
                    </div>
                    <p className="text-slate-600">{rep.details}</p>
                    <div className="flex flex-wrap gap-2">
                      {rep.status === 'pending' && (
                        <button
                          type="button"
                          disabled={modBusyId === rep.id}
                          onClick={() => handleModerateReport(rep.id, 'under_review')}
                          className="min-h-[36px] px-3 rounded-lg border border-[#0D3B2E]/20 bg-[#FAF8F4] font-semibold text-[#0D3B2E]"
                        >
                          {t(lang, 'modInReview')}
                        </button>
                      )}
                      {rep.status !== 'resolved' && rep.status !== 'withdrawn' && (
                        <button
                          type="button"
                          disabled={modBusyId === rep.id}
                          onClick={() => handleModerateReport(rep.id, 'resolved')}
                          className="min-h-[36px] px-3 rounded-lg bg-[#0D3B2E] text-white font-semibold"
                        >
                          {t(lang, 'modResolve')}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hindi Setup & External Integrations Transparency Panel */}
      <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-2 text-xs text-slate-700">
        <div className="flex items-center gap-2 text-[#0D3B2E] font-bold text-sm">
          <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
          {lang === 'hi'
            ? 'बाहरी एकीकरण और हिंदी सेटअप सारांश (README.md)'
            : 'External Integrations Requiring Credentials or Permissions'}
        </div>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Node.js API</strong>: Local fictional data; PostgreSQL integration is a future step.
          </li>
          <li><strong>AI tools</strong>: Demo responses only; no external AI service is connected.</li>
          <li>
            <strong>Browser Geolocation & Microphone</strong>: Prompted only on user action for Location Sharing and Voice Translate.
          </li>
          <li>
            <strong>CIBIL / Credit Bureau API</strong>: Intentionally disabled until authorized partner credentials and explicit user consent are configured.
          </li>
        </ul>
      </div>
    </section>
  );
};
