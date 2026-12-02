export type Language = 'hi' | 'en';

export type AccountType = 'user' | 'provider';
export type MarketplaceRole = 'receiver' | 'user' | 'provider' | 'owner' | 'tenant' | 'agent';
export type PresenceStatus = 'present' | 'absent';

export type MainSection =
  | 'home'
  | 'service'
  | 'security'
  | 'information'
  | 'news'
  | 'support';

export type WorkspaceSection =
  | 'diary'
  | 'marketplace'
  | 'activity'
  | 'notifications'
  | 'profile';

export type AppView = MainSection | WorkspaceSection;

export type AppMode = 'demo';

export interface ConnectedDevice {
  id: string;
  name: string;
  platform: string;
  lastActiveAt: string;
  nearbyEnabled: boolean;
}

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  accountType: AccountType;
  marketplaceRoles: MarketplaceRole[];
  locality: string;
  serviceCategories: string[];
  servicePresence: PresenceStatus;
  securityPresence: PresenceStatus;
  behaviourRatingAvg: number;
  behaviourRatingCount: number;
  likesCount: number;
  bio: string;
  nearbyOptIn: boolean;
  shareFitnessPublic: boolean;
  fitnessSummary: string;
  photoUrl?: string;
  isModerator?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone: string;
  homeAddress: string;
  cibilConsentEnabled: boolean;
  cibilIntegrationStatus: 'disabled_unconfigured';
  connectedDevices: ConnectedDevice[];
  updatedAt: string;
}

export type DiaryEntryType =
  | 'task'
  | 'appointment'
  | 'household'
  | 'booking'
  | 'followup'
  | 'property_proposal';

export type DiarySourceType = 'private' | 'my_post' | 'my_bid' | 'assigned_work';

export interface DiaryEntry {
  id: string;
  ownerId: string;
  title: string;
  entryType: DiaryEntryType;
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  time: string; // HH:mm
  description: string;
  privateNotes: string;
  reminderAt?: string;
  status: 'pending' | 'completed';
  sourceType: DiarySourceType;
  linkedListingId?: string;
  linkedBidId?: string;
  counterpartyId?: string;
  counterpartyName?: string;
  createdAt: string;
  updatedAt: string;
}

export type ListingType =
  | 'service_needed'
  | 'service_available'
  | 'property_needed'
  | 'property_available';

export type PricingBasis =
  | 'hourly'
  | 'fixed'
  | 'monthly_rent'
  | 'deposit'
  | 'total_budget';

export type ListingStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'shortlisted'
  | 'accepted';

export interface Listing {
  id: string;
  authorId: string;
  authorName: string;
  authorAccountType: AccountType;
  authorRoleLabel: 'Receiver' | 'User' | 'Provider' | 'Owner' | 'Tenant' | 'Agent';
  listingType: ListingType;
  title: string;
  category: string;
  description: string;
  locality: string;
  preferredDate: string;
  preferredTime: string;
  photoUrls: string[];
  pricingBasis: PricingBasis;
  budgetAmount: number;
  expectedDurationHours?: number;
  bhk?: string;
  monthlyRent?: number;
  depositAmount?: number;
  brokerageAmount?: number;
  brokerageDisclosed?: boolean;
  availabilityStatus?: 'available' | 'occupied' | 'soon';
  moveInDate?: string;
  // Protected address field: stripped from unauthorized callers on server/rules
  exactAddress?: string;
  revision: number;
  editsUsed: number;
  editsRemaining: number;
  previousTermsSummary?: string;
  status: ListingStatus;
  assignedBidId?: string;
  assignedBidderId?: string;
  assignedBidderName?: string;
  locked: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BidStatus =
  | 'pending'
  | 'reconfirmation_needed'
  | 'confirmed'
  | 'shortlisted'
  | 'selected'
  | 'accepted'
  | 'rejected';

export interface BidRevisionSnapshot {
  revision: number;
  priceAmount: number;
  status: BidStatus;
  updatedAt: string;
}

export interface Bid {
  id: string;
  listingId: string;
  listingAuthorId: string;
  bidderId: string;
  bidderName: string;
  bidderRoleLabel: 'Provider' | 'Owner' | 'Agent' | 'Tenant' | 'Receiver' | 'User';
  bidderRatingAvg: number;
  onBehalfOfTenantName?: string;
  brokerageDisclosed?: boolean;
  brokerageDetails?: string;
  priceAmount: number;
  priceBasis: PricingBasis;
  additionalCharges: number;
  depositAmount?: number;
  brokerageAmount?: number;
  moveInDate?: string;
  availabilityText: string;
  scopeOfWork: string;
  editsUsed: number;
  editsRemaining: number;
  listingRevisionAtSubmission: number;
  confirmedRevision: number;
  reconfirmationNeeded: boolean;
  status: BidStatus;
  revisionHistory?: BidRevisionSnapshot[];
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  listingId: string;
  bidId: string;
  authorId: string;
  authorName: string;
  counterpartyId: string;
  counterpartyName: string;
  listingType: ListingType;
  title: string;
  locality: string;
  agreedPrice: number;
  priceBasis: PricingBasis;
  preferredDate: string;
  preferredTime: string;
  status: 'assigned' | 'in_progress' | 'completed' | 'accepted';
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  bookingId: string;
  listingId: string;
  authorId: string;
  authorName: string;
  targetUserId: string;
  targetUserName: string;
  stars: number;
  behaviourComment: string;
  communicationNote: string;
  punctualityNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileLike {
  id: string;
  targetUserId: string;
  actorId: string;
  createdAt: string;
}

export interface ProfileComment {
  id: string;
  targetUserId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileShare {
  id: string;
  targetUserId: string;
  targetUserName: string;
  authorId: string;
  caption: string;
  shareUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportRecord {
  id: string;
  targetUserId: string;
  targetUserName: string;
  reporterId: string;
  reason: string;
  details: string;
  status: 'pending' | 'under_review' | 'resolved' | 'withdrawn';
  createdAt: string;
  updatedAt: string;
}

export interface BlockRecord {
  id: string;
  blockerId: string;
  blockedUserId: string;
  blockedUserName: string;
  reason: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  title: string;
  titleHi: string;
  message: string;
  messageHi: string;
  type: 'listing_updated' | 'bid_received' | 'bid_selected' | 'location_request' | 'support' | 'system';
  read: boolean;
  relatedListingId?: string;
  createdAt: string;
}

export interface LocationShare {
  id: string;
  requesterId: string;
  requesterName: string;
  targetId: string;
  targetName: string;
  status: 'requested' | 'active' | 'stopped' | 'expired' | 'declined';
  durationMinutes: number;
  expiresAt?: string;
  lat?: number;
  lng?: number;
  lastUpdatedAt?: string;
  createdAt: string;
}

export type NewsTab = 'scam_alerts' | 'missing_persons' | 'wanted_notices';

export interface NewsAlert {
  id: string;
  tab: NewsTab;
  title: string;
  titleHi: string;
  summary: string;
  summaryHi: string;
  source: string;
  date: string;
  location: string;
  currentStatus: string;
  moderationStatus: 'pending' | 'approved' | 'rejected';
  submittedBy: string;
  isDemoSample: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  category: string;
  subject: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved';
  createdAt: string;
  updatedAt: string;
}
