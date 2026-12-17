import type {
  AccountType,
  AppMode,
  AppNotification,
  Bid,
  BlockRecord,
  Booking,
  DiaryEntry,
  Listing,
  LocationShare,
  NewsAlert,
  PresenceStatus,
  ProfileComment,
  ProfileLike,
  ProfileShare,
  NewServiceRequestInput,
  ReportRecord,
  Review,
  ServiceRequest,
  ServiceRequestMeta,
  ServiceRequestsOverview,
  SupportTicket,
  UserPrivateInfo,
  UserPublicProfile,
} from '../types';

export interface DemoAccountOption {
  uid: string;
  label: string;
  labelHi: string;
  accountType: AccountType;
  roleHint: string;
  locality: string;
}

export const DEMO_ACCOUNTS: DemoAccountOption[] = [
  {
    uid: 'demo_user_ananya',
    label: 'Ananya Sharma — Receiver / User',
    labelHi: 'अनन्या शर्मा — उपयोगकर्ता / प्राप्तकर्ता (User)',
    accountType: 'user',
    roleHint: 'Receiver · Naigaon East',
    locality: 'Naigaon East',
  },
  {
    uid: 'demo_provider_a',
    label: 'Ramesh Patil — Provider A',
    labelHi: 'रमेश पाटिल — प्रदाता A (Provider)',
    accountType: 'provider',
    roleHint: 'Provider · Domestic Help',
    locality: 'Naigaon East',
  },
  {
    uid: 'demo_provider_b',
    label: 'Sunita Verma — Provider B',
    labelHi: 'सुनीता वर्मा — प्रदाता B (Provider)',
    accountType: 'provider',
    roleHint: 'Provider · Service & Security',
    locality: 'Naigaon East',
  },
  {
    uid: 'demo_owner_deshmukh',
    label: 'Vikram Deshmukh — Property Owner',
    labelHi: 'विक्रम देशमुख — मकान मालिक (Owner via User Login)',
    accountType: 'user',
    roleHint: 'Owner · 1BHK Naigaon East',
    locality: 'Naigaon East',
  },
  {
    uid: 'demo_agent_mehta',
    label: 'Karan Mehta Estates — Real Estate Agent',
    labelHi: 'करण मेहता एस्टेट्स — रियल एस्टेट एजेंट (Provider Login)',
    accountType: 'provider',
    roleHint: 'Agent · Discloses Brokerage',
    locality: 'Naigaon East',
  },
  {
    uid: 'demo_tenant_rohit',
    label: 'Rohit Kulkarni — Tenant',
    labelHi: 'रोहित कुलकर्णी — किरायेदार (Tenant via User Login)',
    accountType: 'user',
    roleHint: 'Tenant · Seeking 1BHK',
    locality: 'Naigaon East',
  },
];

export interface AppDataset {
  isModerator?: boolean;
  users: UserPublicProfile[];
  privateInfo: UserPrivateInfo | null;
  diaryEntries: DiaryEntry[];
  listings: Listing[];
  bids: Bid[];
  bookings: Booking[];
  reviews: Review[];
  likes: ProfileLike[];
  comments: ProfileComment[];
  shares: ProfileShare[];
  reports: ReportRecord[];
  blocks: BlockRecord[];
  notifications: AppNotification[];
  locationShares: LocationShare[];
  newsAlerts: NewsAlert[];
  supportTickets: SupportTicket[];
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}


export async function fetchDataset(mode: AppMode, actorId: string | undefined): Promise<AppDataset> {
const qs = actorId ? `?actorId=${encodeURIComponent(actorId)}` : '';
return apiJson<AppDataset>(`/api/demo/bootstrap${qs}`);
}

export async function updatePresenceAction(
  mode: AppMode,
  actorId: string,
  payload: {
    servicePresence?: PresenceStatus;
    securityPresence?: PresenceStatus;
    nearbyOptIn?: boolean;
    shareFitnessPublic?: boolean;
    fitnessSummary?: string;
    locality?: string;
    bio?: string;
  }
) {
return apiJson(`/api/demo/users/${encodeURIComponent(actorId)}/presence`, {
      method: 'POST',
      body: JSON.stringify({ actorId, ...payload }),
    });
}

export async function createDiaryEntryAction(mode: AppMode, actorId: string, entry: Partial<DiaryEntry>): Promise<DiaryEntry> {
return apiJson<DiaryEntry>('/api/demo/diary', {
      method: 'POST',
      body: JSON.stringify({ actorId, entry }),
    });
}

export async function updateDiaryEntryAction(mode: AppMode, actorId: string, id: string, updates: Partial<DiaryEntry>) {
return apiJson<DiaryEntry>(`/api/demo/diary/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ actorId, updates }),
    });
}

export async function deleteDiaryEntryAction(mode: AppMode, actorId: string, id: string) {
return apiJson(`/api/demo/diary/${encodeURIComponent(id)}?actorId=${encodeURIComponent(actorId)}`, {
      method: 'DELETE',
    });
}

export async function createListingAction(
  mode: AppMode,
  author: UserPublicProfile,
  listing: Partial<Listing>,
  exactAddress?: string,
  diaryEntryId?: string
) {
return apiJson<Listing>('/api/demo/listings', {
      method: 'POST',
      body: JSON.stringify({ actorId: author.uid, listing, exactAddress, diaryEntryId }),
    });
}

export async function repostListingAction(
  mode: AppMode,
  actorId: string,
  listingId: string,
  updates: Partial<Listing>,
  exactAddress?: string
) {
return apiJson<{ listing: Listing; editsConsumed: number }>(`/api/demo/listings/${encodeURIComponent(listingId)}/repost`, {
      method: 'POST',
      body: JSON.stringify({ actorId, updates, exactAddress }),
    });
}

export async function submitBidAction(mode: AppMode, bidder: UserPublicProfile, listing: Listing, bidInput: Partial<Bid>) {
return apiJson<Bid>(`/api/demo/listings/${encodeURIComponent(listing.id)}/bids`, {
      method: 'POST',
      body: JSON.stringify({ actorId: bidder.uid, bid: bidInput }),
    });
}

export async function reconfirmBidAction(mode: AppMode, actorId: string, listingId: string, bidId: string, latestRevision: number) {
return apiJson<Bid>(`/api/demo/listings/${encodeURIComponent(listingId)}/bids/${encodeURIComponent(bidId)}/reconfirm`, {
      method: 'POST',
      body: JSON.stringify({ actorId }),
    });
}

export async function reviseBidAction(
  mode: AppMode,
  actorId: string,
  listingId: string,
  bidId: string,
  latestRevision: number,
  updates: Partial<Bid>,
  acceptListingBudget = false
) {
return apiJson<Bid>(`/api/demo/listings/${encodeURIComponent(listingId)}/bids/${encodeURIComponent(bidId)}/revise`, {
      method: 'POST',
      body: JSON.stringify({ actorId, updates, acceptListingBudget }),
    });
}

export async function assignWinnerAction(mode: AppMode, actorId: string, listing: Listing, bid: Bid) {
return apiJson(`/api/demo/listings/${encodeURIComponent(listing.id)}/assign`, {
      method: 'POST',
      body: JSON.stringify({ actorId, bidId: bid.id }),
    });
}

export async function updateBookingStatusAction(mode: AppMode, actorId: string, bookingId: string, status: Booking['status']) {
return apiJson(`/api/demo/bookings/${encodeURIComponent(bookingId)}/status`, {
      method: 'POST',
      body: JSON.stringify({ actorId, status }),
    });
}

export async function upsertReviewAction(
  mode: AppMode,
  author: UserPublicProfile,
  booking: Booking,
  targetUserId: string,
  targetUserName: string,
  stars: number,
  behaviourComment: string,
  communicationNote: string,
  punctualityNote: string
) {
return apiJson('/api/demo/reviews', {
      method: 'POST',
      body: JSON.stringify({
        actorId: author.uid,
        bookingId: booking.id,
        targetUserId,
        stars,
        behaviourComment,
        communicationNote,
        punctualityNote,
      }),
    });
}

export async function toggleLikeAction(mode: AppMode, actorId: string, targetUserId: string) {
return apiJson(`/api/demo/profiles/${encodeURIComponent(targetUserId)}/like`, {
      method: 'POST',
      body: JSON.stringify({ actorId }),
    });
}

export async function addCommentAction(mode: AppMode, author: UserPublicProfile, targetUserId: string, text: string) {
return apiJson(`/api/demo/profiles/${encodeURIComponent(targetUserId)}/comments`, {
      method: 'POST',
      body: JSON.stringify({ actorId: author.uid, text }),
    });
}

export async function updateCommentAction(mode: AppMode, actorId: string, id: string, text: string) {
return apiJson(`/api/demo/comments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ actorId, text }),
    });
}

export async function deleteCommentAction(mode: AppMode, actorId: string, id: string) {
return apiJson(`/api/demo/comments/${encodeURIComponent(id)}?actorId=${encodeURIComponent(actorId)}`, {
      method: 'DELETE',
    });
}

export async function createShareAction(mode: AppMode, actorId: string, targetUser: UserPublicProfile, caption: string) {
return apiJson(`/api/demo/profiles/${encodeURIComponent(targetUser.uid)}/shares`, {
      method: 'POST',
      body: JSON.stringify({ actorId, caption }),
    });
}

export async function updateShareAction(mode: AppMode, actorId: string, id: string, caption: string) {
return apiJson(`/api/demo/shares/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ actorId, caption }),
    });
}

export async function deleteShareAction(mode: AppMode, actorId: string, id: string) {
return apiJson(`/api/demo/shares/${encodeURIComponent(id)}?actorId=${encodeURIComponent(actorId)}`, {
      method: 'DELETE',
    });
}

export async function submitReportAction(
  mode: AppMode,
  actorId: string,
  targetUser: UserPublicProfile,
  reason: string,
  details: string
) {
return apiJson('/api/demo/reports', {
      method: 'POST',
      body: JSON.stringify({ actorId, targetUserId: targetUser.uid, reason, details }),
    });
}

export async function updateReportAction(
  mode: AppMode,
  actorId: string,
  id: string,
  payload: { reason?: string; details?: string; status?: 'pending' | 'withdrawn' }
) {
return apiJson(`/api/demo/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ actorId, ...payload }),
    });
}

export async function blockUserAction(mode: AppMode, actorId: string, targetUser: UserPublicProfile, reason: string) {
return apiJson('/api/demo/blocks', {
      method: 'POST',
      body: JSON.stringify({ actorId, blockedUserId: targetUser.uid, reason }),
    });
}

export async function unblockUserAction(mode: AppMode, actorId: string, blockId: string) {
return apiJson(`/api/demo/blocks/${encodeURIComponent(blockId)}?actorId=${encodeURIComponent(actorId)}`, {
      method: 'DELETE',
    });
}

export async function markNotificationReadAction(mode: AppMode, actorId: string, id: string) {
return apiJson(`/api/demo/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
      body: JSON.stringify({ actorId }),
    });
}

export async function toggleDeviceNearbyAction(mode: AppMode, actorId: string, deviceId: string, nearbyEnabled: boolean) {
return apiJson(`/api/demo/users/${encodeURIComponent(actorId)}/devices/${encodeURIComponent(deviceId)}`, {
      method: 'POST',
      body: JSON.stringify({ actorId, nearbyEnabled }),
    });
}

export async function requestLocationShareAction(
  mode: AppMode,
  requester: UserPublicProfile,
  target: UserPublicProfile,
  durationMinutes: number
) {
return apiJson('/api/demo/location-shares', {
      method: 'POST',
      body: JSON.stringify({ actorId: requester.uid, targetId: target.uid, durationMinutes }),
    });
}

export async function respondLocationShareAction(
  mode: AppMode,
  actorId: string,
  shareId: string,
  action: 'accept' | 'stop' | 'decline' | 'ping',
  durationMinutes?: number,
  coords?: { lat: number; lng: number }
) {
return apiJson(`/api/demo/location-shares/${encodeURIComponent(shareId)}/respond`, {
      method: 'POST',
      body: JSON.stringify({ actorId, action, durationMinutes, ...coords }),
    });
}

export async function submitNewsAlertAction(
  mode: AppMode,
  actorId: string,
  payload: { tab: NewsAlert['tab']; title: string; summary: string; source: string; location: string }
) {
return apiJson('/api/demo/news', {
      method: 'POST',
      body: JSON.stringify({ actorId, ...payload }),
    });
}

export async function submitSupportTicketAction(
  mode: AppMode,
  user: UserPublicProfile,
  payload: { category: string; subject: string; description: string }
) {
return apiJson('/api/demo/support', {
      method: 'POST',
      body: JSON.stringify({ actorId: user.uid, ...payload }),
    });
}

export async function moderateNewsAlertAction(
  mode: AppMode,
  actorId: string,
  alertId: string,
  moderationStatus: 'approved' | 'rejected',
  currentStatus?: string
) {
return apiJson<NewsAlert>(`/api/demo/moderation/news/${encodeURIComponent(alertId)}`, {
      method: 'POST',
      body: JSON.stringify({ actorId, moderationStatus, currentStatus }),
    });
}

export async function moderateSupportTicketAction(
  mode: AppMode,
  actorId: string,
  ticketId: string,
  status: 'in_review' | 'resolved'
) {
return apiJson<SupportTicket>(`/api/demo/moderation/support/${encodeURIComponent(ticketId)}`, {
      method: 'POST',
      body: JSON.stringify({ actorId, status }),
    });
}

export async function moderateReportAction(
  mode: AppMode,
  actorId: string,
  reportId: string,
  status: 'under_review' | 'resolved'
) {
return apiJson<ReportRecord>(`/api/demo/moderation/reports/${encodeURIComponent(reportId)}`, {
      method: 'POST',
      body: JSON.stringify({ actorId, status }),
    });
}

// ---------------------------------------------------------------------------
// Service Requests (PostgreSQL via Prisma)
// ---------------------------------------------------------------------------
const SR = '/api/service-requests';

export function fetchServiceRequestMeta() {
  return apiJson<ServiceRequestMeta>(`${SR}/meta`);
}

export function fetchServiceRequestsOverview(actorId: string) {
  return apiJson<ServiceRequestsOverview>(`${SR}/overview?actorId=${encodeURIComponent(actorId)}`);
}

/** Live "something changed" signals for this account (Server-Sent Events). */
export function subscribeServiceRequestEvents(actorId: string, onChange: () => void): () => void {
  const source = new EventSource(`${SR}/stream?actorId=${encodeURIComponent(actorId)}`);
  source.addEventListener('service-request', onChange);
  return () => source.close();
}

export function createServiceRequestAction(actorId: string, input: NewServiceRequestInput) {
  return apiJson<ServiceRequest>(SR, { method: 'POST', body: JSON.stringify({ actorId, ...input }) });
}

function requestAction(actorId: string, id: string, action: string, body: Record<string, unknown> = {}) {
  return apiJson<ServiceRequest>(`${SR}/${encodeURIComponent(id)}/${action}`, {
    method: 'POST',
    body: JSON.stringify({ actorId, ...body }),
  });
}

export const acceptServiceRequestAction = (actorId: string, id: string) => requestAction(actorId, id, 'accept');
export const declineServiceRequestAction = (actorId: string, id: string) => requestAction(actorId, id, 'decline');
export const proposeQuoteAction = (actorId: string, id: string, amount: number, note: string) =>
  requestAction(actorId, id, 'quote', { amount, note });
export const respondQuoteAction = (actorId: string, id: string, approve: boolean) =>
  requestAction(actorId, id, 'quote/respond', { approve });
export const startServiceJobAction = (actorId: string, id: string) => requestAction(actorId, id, 'start');
export const completeServiceJobAction = (actorId: string, id: string) => requestAction(actorId, id, 'complete');
export const cancelServiceRequestAction = (actorId: string, id: string, reason: string) =>
  requestAction(actorId, id, 'cancel', { reason });
