import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Briefcase,
  Home,
  Menu,
  User as UserIcon,
  X,
} from 'lucide-react';
import { t } from './i18n';
import type {
  AppMode,
  AppView,
  Language,
  ListingType,
  UserPublicProfile,
} from './types';
import {
  createDiaryEntryAction,
  fetchDataset,
  subscribeServiceRequestEvents,
  type AppDataset,
} from './services/dataClient';
import { ServiceRequestsView } from './components/ServiceRequestsView';
import { AuthGateModal } from './components/AuthGateModal';
import { DiaryView } from './components/DiaryView';
import { MarketplaceView } from './components/MarketplaceView';
import { ProfileModal } from './components/ProfileModal';
import { ActivityView, MyProfileView, NotificationsView } from './components/ActivityNotificationsView';
import {
  DailyNewsView,
  HelpSupportView,
  HomeView,
  InformationView,
  ServiceSecurityView,
} from './components/SectionsView';

const EMPTY_DATASET: AppDataset = {
  isModerator: false,
  users: [],
  privateInfo: null,
  diaryEntries: [],
  listings: [],
  bids: [],
  bookings: [],
  reviews: [],
  likes: [],
  comments: [],
  shares: [],
  reports: [],
  blocks: [],
  notifications: [],
  locationShares: [],
  newsAlerts: [],
  supportTickets: [],
};

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const mode: AppMode = 'demo';
  const [demoActorId, setDemoActorId] = useState('demo_user_ananya');
  const [view, setView] = useState<AppView>('home');
  const [mpFilterOverride, setMpFilterOverride] = useState<'all' | ListingType>('all');
  const [dataset, setDataset] = useState<AppDataset>(EMPTY_DATASET);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [inspectedProfile, setInspectedProfile] = useState<UserPublicProfile | null>(null);
  const [serviceRequestsVersion, setServiceRequestsVersion] = useState(0);

  const activeActorId = demoActorId;

  const refreshData = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await fetchDataset(mode, activeActorId);
      setDataset(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [mode, activeActorId]);

  useEffect(() => { setLoading(true); void refreshData(); }, [refreshData]);

  // Live service-request updates (new job for a provider, "accepted" for a customer).
  useEffect(() => {
    if (!activeActorId) return;
    return subscribeServiceRequestEvents(activeActorId, () => {
      setServiceRequestsVersion((v) => v + 1);
      void refreshData();
    });
  }, [activeActorId, refreshData]);

  // Support voluntary profile link (?profile=uid)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pId = params.get('profile');
    if (pId && dataset.users.length > 0) {
      const found = dataset.users.find((u) => u.uid === pId);
      if (found) setInspectedProfile(found);
    }
  }, [dataset.users]);

  const currentUser = useMemo(() => {
    if (!activeActorId) return null;
    return dataset.users.find((u) => u.uid === activeActorId) ?? null;
  }, [dataset.users, activeActorId]);

  const unreadCount = useMemo(
    () => dataset.notifications.filter((n) => !n.read).length,
    [dataset.notifications]
  );

  const handleSelectDemoAccount = (uid: string) => {
    setDemoActorId(uid);
    setMobileMenuOpen(false);
  };

  const handleResetDemo = async () => {
    await fetch('/api/demo/reset', { method: 'POST' });
    setDemoActorId('demo_user_ananya');
    await refreshData();
  };

  const handleBookFromCatalogue = async (provider: UserPublicProfile) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    await createDiaryEntryAction(mode, currentUser.uid, {
      title: `Enquiry / Booking: ${provider.displayName}`,
      entryType: 'booking',
      date: today,
      time: '11:00',
      description: `Scheduled service enquiry in ${provider.locality} (${provider.serviceCategories.join(', ') || 'Service'}).`,
      privateNotes: 'Linked from SERVICE / SECURITY directory.',
      sourceType: 'private',
    });
    await refreshData();
    setView('diary');
  };

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#0D241C] flex flex-col pb-20 md:pb-8">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#0D3B2E] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 text-left"
          >
            LIFE — YOUR LIFE
          </button>

          {/* Zone 2: 5 concise single-line text nav links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-emerald-100" aria-label="Primary">
            {(
              [
                ['home', t(lang, 'navHome')],
                ['service', 'SERVICE'],
                ['security', 'SECURITY'],
                ['information', 'INFORMATION'],
                ['news', lang === 'hi' ? 'समाचार व अलर्ट' : 'Daily News'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => navigateTo(k)}
                className={`whitespace-nowrap shrink-0 hover:text-white transition-colors py-1 ${
                  view === k ? 'text-white underline underline-offset-4' : ''
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action + compact mobile menu trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0D9488] transition-colors whitespace-nowrap shrink-0"
            >
              {currentUser ? t(lang, 'switchAccount') : t(lang, 'signIn')}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-white/20 text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace & Mode Sub-bar (Not inside Top Bar Contract) */}
      <div className="bg-white border-b border-[#0D3B2E]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#0D3B2E]">
            <span className="font-semibold">
              {t(lang, 'demoModeBanner')}
            </span>
            {currentUser && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {currentUser.displayName} ({currentUser.accountType === 'provider' ? 'Provider' : 'User'})
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Desktop Signed-in Workspace & Support Quick Links */}
            <div className="hidden md:flex items-center gap-1 p-0.5 bg-[#FAF8F4] border border-[#0D3B2E]/15 rounded-lg">
              {(
                [
                  ['requests', t(lang, 'wsRequests')],
                  ['diary', t(lang, 'wsDiary')],
                  ['marketplace', t(lang, 'wsMarketplace')],
                  ['activity', t(lang, 'wsActivity')],
                  ['notifications', `${t(lang, 'wsNotifications')}${unreadCount ? ` (${unreadCount})` : ''}`],
                  ['profile', t(lang, 'wsProfile')],
                  ['support', 'HELP & SUPPORT'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => navigateTo(k)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    view === k ? 'bg-[#0D3B2E] text-white' : 'text-[#2C4A3E] hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Bilingual Language Switcher */}
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#FAF8F4] border border-[#0D3B2E]/15 rounded-lg">
              {(['hi', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    lang === l ? 'bg-[#0F766E] text-white' : 'text-[#0D3B2E]'
                  }`}
                >
                  {l === 'hi' ? 'हिंदी' : 'English'}
                </button>
              ))}
            </div>

          </div>
        </div>
      </div>

      {/* Mobile Full Section Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-[#0D3B2E]/15 px-4 py-4 space-y-2">
          <p className="text-xs font-bold text-[#0F766E]">
            {lang === 'hi' ? 'सभी मुख्य अनुभाग' : 'All Website Sections'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['home', t(lang, 'navHome')],
                ['service', 'SERVICE'],
                ['security', 'SECURITY'],
                ['information', 'INFORMATION'],
                ['news', t(lang, 'navNews')],
                ['support', 'HELP & SUPPORT'],
                ['requests', t(lang, 'wsRequests')],
                ['diary', t(lang, 'wsDiary')],
                ['marketplace', t(lang, 'wsMarketplace')],
                ['activity', t(lang, 'wsActivity')],
                ['notifications', `${t(lang, 'wsNotifications')} (${unreadCount})`],
                ['profile', t(lang, 'wsProfile')],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => navigateTo(k)}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold border ${
                  view === k ? 'bg-[#0D3B2E] text-white border-[#0D3B2E]' : 'bg-[#FAF8F4] border-[#0D3B2E]/15 text-[#0D3B2E]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {loadError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center justify-between gap-3">
            <span>
              {t(lang, 'errorPrefix')}
              {loadError}
            </span>
            <button
              type="button"
              onClick={refreshData}
              className="min-h-[40px] px-3 rounded-lg bg-rose-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {lang === 'hi' ? 'पुनः प्रयास करें' : 'Retry'}
            </button>
          </div>
        )}

        {loading && dataset.users.length === 0 ? (
          <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-10 text-center text-sm text-slate-600">
            {t(lang, 'loading')}
          </div>
        ) : (
          <>
            {view === 'home' && (
              <HomeView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                users={dataset.users}
                listings={dataset.listings}
                newsAlerts={dataset.newsAlerts}
                onNavigate={navigateTo}
                onOpenMarketplaceFiltered={(type) => {
                  setMpFilterOverride(type || 'all');
                  navigateTo('marketplace');
                }}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {view === 'requests' && (
              <ServiceRequestsView
                lang={lang}
                actorId={currentUser?.uid ?? null}
                refreshKey={serviceRequestsVersion}
                onOpenAuth={() => setAuthModalOpen(true)}
                onChanged={refreshData}
              />
            )}

            {view === 'diary' && (
              <DiaryView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                diaryEntries={dataset.diaryEntries}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
                onNavigateMarketplace={() => navigateTo('marketplace')}
              />
            )}

            {view === 'marketplace' && (
              <MarketplaceView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                users={dataset.users}
                listings={dataset.listings}
                bids={dataset.bids}
                bookings={dataset.bookings}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenProfile={(u) => setInspectedProfile(u)}
                initialFilterType={mpFilterOverride}
              />
            )}

            {(view === 'service' || view === 'security') && (
              <ServiceSecurityView
                kind={view}
                lang={lang}
                users={dataset.users}
                onOpenProfile={(u) => setInspectedProfile(u)}
                onPostNeed={() => {
                  setMpFilterOverride('service_needed');
                  navigateTo('marketplace');
                }}
                onBookOrEnquire={handleBookFromCatalogue}
                onRaiseIssue={() => navigateTo('requests')}
              />
            )}

            {view === 'information' && (
              <InformationView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                privateInfo={dataset.privateInfo}
                users={dataset.users}
                locationShares={dataset.locationShares}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenProfile={(u) => setInspectedProfile(u)}
              />
            )}

            {view === 'news' && (
              <DailyNewsView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                isModerator={Boolean(dataset.isModerator)}
                newsAlerts={dataset.newsAlerts}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {view === 'support' && (
              <HelpSupportView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                isModerator={Boolean(dataset.isModerator)}
                users={dataset.users}
                supportTickets={dataset.supportTickets}
                reports={dataset.reports}
                reportsCount={dataset.reports.length}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenActivity={() => navigateTo('activity')}
                onOpenProfile={(u) => setInspectedProfile(u)}
              />
            )}

            {view === 'activity' && (
              <ActivityView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                users={dataset.users}
                bookings={dataset.bookings}
                reviews={dataset.reviews}
                likes={dataset.likes}
                comments={dataset.comments}
                shares={dataset.shares}
                reports={dataset.reports}
                blocks={dataset.blocks}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenProfile={(u) => setInspectedProfile(u)}
              />
            )}

            {view === 'notifications' && (
              <NotificationsView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                notifications={dataset.notifications}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {view === 'profile' && (
              <MyProfileView
                lang={lang}
                mode={mode}
                currentUser={currentUser}
                onRefresh={refreshData}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Structured Editorial Footer */}
      <footer className="border-t border-[#0D3B2E]/15 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 text-xs text-slate-600">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-base font-bold text-[#0D3B2E] tracking-tight">LIFE — YOUR LIFE</div>
            <p className="leading-relaxed max-w-sm text-slate-600">{t(lang, 'footerTagline')}</p>
            <p className="text-[11px] font-medium text-[#0F766E]">
              {t(lang, 'demoModeBanner')}
            </p>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <div className="font-bold text-[#0D3B2E]">{t(lang, 'footerMainSections')}</div>
            <ul className="space-y-1.5">
              {(
                [
                  ['home', t(lang, 'navHome')],
                  ['service', 'SERVICE'],
                  ['security', 'SECURITY'],
                  ['information', 'INFORMATION'],
                  ['news', t(lang, 'navNews')],
                  ['support', 'HELP & SUPPORT'],
                ] as const
              ).map(([k, label]) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => navigateTo(k)}
                    className="hover:text-[#0D3B2E] hover:underline text-left py-0.5"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <div className="font-bold text-[#0D3B2E]">{t(lang, 'footerWorkspace')}</div>
            <ul className="space-y-1.5">
              {(
                [
                  ['requests', t(lang, 'wsRequests')],
                  ['diary', t(lang, 'wsDiary')],
                  ['marketplace', t(lang, 'wsMarketplace')],
                  ['activity', t(lang, 'wsActivity')],
                  ['notifications', t(lang, 'wsNotifications')],
                  ['profile', t(lang, 'wsProfile')],
                ] as const
              ).map(([k, label]) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => navigateTo(k)}
                    className="hover:text-[#0D3B2E] hover:underline text-left py-0.5"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-2">
            <div className="font-bold text-[#0D3B2E]">{t(lang, 'footerStandards')}</div>
            <p>Asia/Kolkata (IST) · ₹ INR (en-IN)</p>
            <p>
              {lang === 'hi'
                ? 'डायरी निजी नोट्स व सटीक पता चयन तक गोपनीय रहते हैं।'
                : 'Private diary notes and exact addresses stay hidden until authorized.'}
            </p>
            <p>
              {lang === 'hi'
                ? 'CIBIL एकीकरण वर्तमान में अक्षम है।'
                : 'CIBIL integration remains disabled until authorized.'}
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar: Home, Diary, Marketplace, Activity, Profile */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#0D3B2E]/15 grid grid-cols-5 items-center h-16"
      >
        {(
          [
            ['home', t(lang, 'navHome'), Home],
            ['diary', t(lang, 'wsDiary'), BookOpen],
            ['marketplace', t(lang, 'wsMarketplace'), Briefcase],
            ['activity', t(lang, 'wsActivity'), Activity],
            ['profile', t(lang, 'wsProfile'), UserIcon],
          ] as const
        ).map(([k, label, Icon]) => {
          const active = view === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => navigateTo(k)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                active ? 'text-[#0D3B2E]' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-[#0F766E]' : ''}`} />
              <span className="truncate max-w-[64px]">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <AuthGateModal
        lang={lang}
        mode={mode}
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSelectDemoAccount={handleSelectDemoAccount}
        onResetDemoData={handleResetDemo}
      />

      <ProfileModal
        lang={lang}
        mode={mode}
        currentUser={currentUser}
        targetUser={inspectedProfile}
        likes={dataset.likes}
        comments={dataset.comments}
        reviews={dataset.reviews}
        blocks={dataset.blocks}
        onClose={() => setInspectedProfile(null)}
        onRefresh={refreshData}
        onOpenAuth={() => setAuthModalOpen(true)}
      />
    </div>
  );
}
