export type UserRole = 'admin' | 'user' | 'seller';
export type SellerStatus = 'pending' | 'approved' | 'rejected' | null;
export type ListingCondition = 'new' | 'like-new' | 'used' | 'refurbished';
export type ListingStatus = 'pending' | 'approved' | 'rejected' | 'sold' | 'active';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded' | 'pending';

export interface User {
  _id: string;
  name: string;
  email: string;
  profileImage?: string;
  phone?: string;
  address?: string;
  role: UserRole;
  sellerStatus: SellerStatus;
  businessName?: string;
  businessDescription?: string;
  isIdentityVerified?: boolean;
  verificationStatus?: 'unverified' | 'pending' | 'verified' | 'rejected';
  verificationRejectionReason?: string;
  identityVerifiedAt?: string | null;
  nidNumber?: string;
  nidDocumentUrl?: string;
  isBanned: boolean;
  violationCount?: number;
  lastViolationAt?: string | null;
  wishlist: string[];
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  listingCount?: number;
}

export interface Listing {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  previousPrice?: number;
  categoryId: Category | string;
  condition: ListingCondition;
  location: string;
  sellerId: Partial<User> & { _id: string };
  sellerRating?: number | null;
  sellerReviewCount?: number;
  status: ListingStatus;
  rejectionReason?: string;
  isFeatured: boolean;
  featureRequested?: boolean;
  views: number;
  paymentReserved?: boolean;
  reservedByMe?: boolean;
  reservedSecondsLeft?: number;
  createdAt: string;
}

export interface Order {
  _id: string;
  buyerId: (Partial<User> & { _id: string }) | string;
  sellerId: (Partial<User> & { _id: string }) | string;
  listingId: Partial<Listing> | string;
  listingSnapshot: {
    title: string;
    image: string;
    price: number;
    condition: string;
  };
  amount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingAddress: {
    fullName: string;
    phone: string;
    street: string;
    area?: string;
    city: string;
    notes?: string;
  };
  timeline: { status: string; note: string; at: string }[];
  refundRequested?: boolean;
  refundReason?: string;
  returnStage?: 'none' | 'requested' | 'return_shipped' | 'return_received' | 'completed';
  returnTrackingNote?: string;
  returnShippedAt?: string | null;
  returnReceivedAt?: string | null;
  sellerApprovedRefundAt?: string | null;
  refundedAt?: string | null;
  refundTransactionId?: string;
  hasReviewed?: boolean;
  createdAt: string;
}

export interface Payment {
  _id: string;
  orderId: Order | string;
  transactionId: string;
  amount: number;
  method: 'stripe' | 'sslcommerz';
  status: PaymentStatus;
  createdAt: string;
}

export interface Review {
  _id: string;
  orderId: Order | string;
  reviewerId: Partial<User> & { _id: string };
  sellerId: Partial<User> & { _id: string };
  listingId: Partial<Listing> & { _id: string };
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SellerApplication {
  _id: string;
  userId: Partial<User> & { _id: string };
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ContactMessage {
  _id: string;
  shortId?: string;
  userId?: string | null;
  name: string;
  email: string;
  topic: 'order' | 'seller' | 'refund' | 'general';
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  adminReply?: string;
  replies?: {
    sender: 'admin' | 'user';
    senderName: string;
    text: string;
    at: string;
  }[];
  repliedBy?: { _id: string; name: string; email?: string } | null;
  repliedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterSubscriber {
  _id: string;
  email: string;
  createdAt: string;
}

export type OfferStatus =
  | 'pending'
  | 'countered'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'used';

export interface Offer {
  _id: string;
  listingId: Partial<Listing> & { _id: string };
  buyerId: Partial<User> & { _id: string };
  sellerId: Partial<User> & { _id: string };
  listingPriceSnapshot: number;
  offeredPrice: number;
  counterPrice: number | null;
  agreedPrice: number | null;
  buyerNote?: string;
  sellerNote?: string;
  buyerCounterCount?: number;
  sellerCounterCount?: number;
  lastOfferedBy?: 'buyer' | 'seller';
  history?: { by: 'buyer' | 'seller'; price: number; note?: string; at: string }[];
  status: OfferStatus;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ReportReason =
  | 'fake'
  | 'scam'
  | 'wrong_condition'
  | 'overpriced'
  | 'prohibited'
  | 'accepted_offer_cancelled'
  | 'other';

export interface ListingReport {
  _id: string;
  reportType?: 'listing' | 'buyer_violation';
  listingId: Partial<Listing> & { _id: string };
  reporterId: Partial<User> & { _id: string };
  sellerId: Partial<User> & { _id: string };
  reportedUserId?: (Partial<User> & { _id: string }) | null;
  offerId?: string | null;
  reason: ReportReason;
  details?: string;
  status: 'open' | 'dismissed' | 'action_taken';
  resolutionNote?: string;
  reviewedBy?: { _id: string; name: string } | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
