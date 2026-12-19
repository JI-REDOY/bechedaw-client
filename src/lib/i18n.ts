export type LangCode = 'en' | 'bn';

const EN = {
  // Navbar
  navHome: 'Home',
  navBrowse: 'Browse',
  navCategories: 'Categories',
  navAbout: 'About',
  navContact: 'Contact',
  navSearch: 'Search...',
  navLogin: 'Log in',
  navRegister: 'Register',
  navDashboard: 'Dashboard',
  navMyListings: 'My Listings',
  navMyOrders: 'My Orders',
  navMessages: 'Messages',
  navProfile: 'Profile Settings',
  navLogout: 'Logout',
  navNotifications: 'Notifications',
  navMarkRead: 'Mark all read',
  navNoNotif: 'No notifications yet.',

  // Hero
  heroEyebrow: 'Verified Local Marketplace · Bangladesh',
  heroTitleStart: 'Great things deserve a',
  heroTitleHl: 'second life.',
  heroSub:
    'Buy and sell pre-owned goods with real, verified neighbors. Admin-reviewed sellers, moderated listings, and protected Stripe & SSLCommerz checkout.',
  heroPlaceholder: 'Search iPhone, study desk, bike...',
  heroAllCities: 'All Cities',
  heroSearchBtn: 'Search',
  heroPopular: 'Popular:',
  heroStartSelling: 'Start Selling',
  heroExplore: 'Explore Listings',
  heroTrustVerified: 'Verified',
  heroTrustSellers: 'local sellers',
  heroTrustProtected: 'Protected',
  heroTrustPayments: 'online payments',
  heroBadge: 'Verified · Like New',
  heroScoreTitle: '4.9 / 5 Trust Score',
  heroScoreSub: 'Delivered order reviews only',

  // Categories
  catKicker: 'Shop by Department',
  catTitle: 'Curated pre-owned categories',
  catAll: 'All categories',
  catListingsUnit: 'listings',
  catEmpty: 'No active categories found yet.',

  // Featured Listings
  featKicker: 'Handpicked & Moderated',
  featTitle: 'Featured Listings',
  featTabFeatured: 'Featured',
  featTabDrops: 'Price Drops',
  featTabNewest: 'Newest',
  featSeeAll: 'See all',
  featEmptyTitle: 'No matching listings yet',
  featEmptySub: 'Try another tab, browse all verified listings, or become a seller.',
  featBrowseBtn: 'Browse All Listings',

  // Listing Card
  condNew: 'New',
  condLikeNew: 'Like New',
  condUsed: 'Used',
  condRefurbished: 'Refurbished',
  verified: 'Verified',
  viewDetails: 'View Details',
  askSeller: 'Message seller',

  // Architectural Showcase (Simple As That + Why Bechedaw.com)
  simpleKicker: 'Simple As That',
  simpleTitle: 'Good deals, four calm steps.',
  simpleBuyers: 'Buyers',
  simpleSellers: 'Sellers',
  buyerStep1T: 'Create your account',
  buyerStep1D: 'Sign up as a Buyer in seconds and save items to your wishlist.',
  buyerStep2T: 'List or browse',
  buyerStep2D: 'Filter moderated local listings or ask Bechedaw AI for matches.',
  buyerStep3T: 'Complete secure payment',
  buyerStep3D: 'Pay via Stripe or SSLCommerz with server-side verification.',
  buyerStep4T: 'Receive & leave a review',
  buyerStep4D: 'Confirm delivery, grab your PDF receipt, and rate the seller.',
  sellerStep1T: 'Apply as a Seller',
  sellerStep1D: 'Submit your store info & NID document for quick admin approval.',
  sellerStep2T: 'Publish moderated items',
  sellerStep2D: 'Upload photos, set fair price & condition — approved fast.',
  sellerStep3T: 'Chat & ship safely',
  sellerStep3D: 'Answer buyer questions live and track paid confirmed orders.',
  sellerStep4T: 'Build your trust score',
  sellerStep4D: 'Earn authentic ratings from delivered orders to sell faster.',
  simpleFootNote: 'Every seller reviewed before posting',
  simpleFootMeta: 'PDF receipt included',

  whyKicker: 'Why Bechedaw.com',
  whyTitle: 'Built for trust, not guesswork.',
  why1T: 'Verified Sellers',
  why1D: 'Admin NID approval required before listing.',
  why2T: 'Moderated Listings',
  why2D: 'Quality & condition checked prior to publish.',
  why3T: 'Secure Payments',
  why3D: 'Server-verified Stripe & SSLCommerz totals.',
  why4T: 'Community Reviews',
  why4D: 'One authentic review per delivered order.',
  aiDockLabel: 'AI Shopping Assistant',
  aiDockQuery: '“iPhone under ৳30k”',
  aiDockLive: 'Live match',
  aiDockBtn: 'Ask AI',

  // Testimonials & CTA
  commKicker: 'Community Love',
  commTitle: 'Trusted by real buyers & sellers',
  verifiedPurchase: 'Verified Purchase',
  ctaTitle: 'Ready to give your items a second home?',
  ctaSub: 'Join as a verified seller in under 2 minutes with protected payouts.',

  // Footer
  footerDesc:
    'Verified community buy & sell marketplace for pre-owned goods across Bangladesh — with admin-reviewed sellers and protected payments.',
  footerMarketplace: 'Marketplace',
  footerCompany: 'Company',
  footerNewsTitle: 'Weekly Deals',
  footerNewsSub: 'Fresh local pre-owned picks weekly.',
  footerNewsBtn: 'Join',
  footerBecomeSeller: 'Become a Seller',
  footerCreateAccount: 'Create Account',
  footerTerms: 'Terms & Privacy',
  footerFeatured: 'Featured Finds',
  footerRights: 'All rights reserved.',

  // AI Drawer
  aiTitle: 'Bechedaw Assistant',
  aiSubtitle: 'Gemini AI · Live Verified Inventory',
  aiWelcome:
    'Hi! I am Bechedaw Assistant. Tell me what pre-owned item, budget, or location you need — I only recommend real verified listings from our live marketplace.',
  aiPlaceholder: 'Ask for phones, bikes, prices, rules...',
  aiSearching: 'Searching verified listings...',
  aiTryAsking: 'Try asking',

  // Command Search Modal
  cmdPlaceholder: 'Search phones, furniture, bikes, cities...',
  cmdHint: 'ESC to close',
  cmdQuick: 'Quick jump',
  cmdAskAi: 'Ask Bechedaw AI instead',
  cmdNoResults: 'No approved listings matched',
  cmdViewAll: 'View all results in Browse Listings',
} as const;

export type MessageKey = keyof typeof EN;

const BN: Record<MessageKey, string> = {
  // Navbar
  navHome: 'হোম',
  navBrowse: 'লিস্টিং',
  navCategories: 'ক্যাটাগরি',
  navAbout: 'আমাদের সম্পর্কে',
  navContact: 'যোগাযোগ',
  navSearch: 'খুঁজুন...',
  navLogin: 'লগইন',
  navRegister: 'রেজিস্টার',
  navDashboard: 'ড্যাশবোর্ড',
  navMyListings: 'আমার লিস্টিং',
  navMyOrders: 'আমার অর্ডার',
  navMessages: 'মেসেজ',
  navProfile: 'প্রোফাইল সেটিংস',
  navLogout: 'লগআউট',
  navNotifications: 'নোটিফিকেশন',
  navMarkRead: 'সব পড়া হয়েছে',
  navNoNotif: 'এখনো কোনো নোটিফিকেশন নেই।',

  // Hero
  heroEyebrow: 'ভেরিফায়েড লোকাল মার্কেটপ্লেস · বাংলাদেশ',
  heroTitleStart: 'ভালো জিনিসেরও প্রাপ্য',
  heroTitleHl: 'নতুন ঠিকানা।',
  heroSub:
    'বিশ্বস্ত ও ভেরিফায়েড প্রতিবেশীদের সাথে পুরোনো পণ্য কেনাবেচা করুন। অ্যাডমিন-অনুমোদিত সেলার, মডারেটেড লিস্টিং ও নিরাপদ Stripe এবং SSLCommerz পেমেন্ট।',
  heroPlaceholder: 'আইফোন, পড়ার টেবিল, বাইসাইকেল খুঁজুন...',
  heroAllCities: 'সব শহর',
  heroSearchBtn: 'খুঁজুন',
  heroPopular: 'জনপ্রিয়:',
  heroStartSelling: 'বিক্রি শুরু করুন',
  heroExplore: 'সব পণ্য দেখুন',
  heroTrustVerified: 'ভেরিফায়েড',
  heroTrustSellers: 'লোকাল সেলার',
  heroTrustProtected: 'সুরক্ষিত',
  heroTrustPayments: 'অনলাইন পেমেন্ট',
  heroBadge: 'ভেরিফায়েড · নতুনের মতো',
  heroScoreTitle: '৪.৯ / ৫ ট্রাস্ট স্কোর',
  heroScoreSub: 'শুধুমাত্র ডেলিভার্ড অর্ডার রিভিউ',

  // Categories
  catKicker: 'বিভাগ অনুযায়ী খুঁজুন',
  catTitle: 'বাছাইকৃত প্রি-ওন্ড ক্যাটাগরি',
  catAll: 'সব ক্যাটাগরি',
  catListingsUnit: 'টি লিস্টিং',
  catEmpty: 'এখনো কোনো সক্রিয় ক্যাটাগরি পাওয়া যায়নি।',

  // Featured Listings
  featKicker: 'বাছাইকৃত ও মডারেটেড',
  featTitle: 'ফিচার্ড লিস্টিং',
  featTabFeatured: 'ফিচার্ড',
  featTabDrops: 'দাম কমেছে',
  featTabNewest: 'নতুন',
  featSeeAll: 'সব দেখুন',
  featEmptyTitle: 'কোনো লিস্টিং পাওয়া যায়নি',
  featEmptySub: 'অন্য ট্যাব দেখুন, সব লিস্টিং ব্রাউজ করুন অথবা সেলার হিসেবে যুক্ত হোন।',
  featBrowseBtn: 'সব লিস্টিং দেখুন',

  // Listing Card
  condNew: 'নতুন',
  condLikeNew: 'নতুনের মতো',
  condUsed: 'ব্যবহৃত',
  condRefurbished: 'রিফার্বিশড',
  verified: 'ভেরিফায়েড',
  viewDetails: 'বিস্তারিত',
  askSeller: 'সেলারকে মেসেজ দিন',

  // Architectural Showcase
  simpleKicker: 'একদম সহজ',
  simpleTitle: 'চারটি সহজ ধাপে কেনাবেচা।',
  simpleBuyers: 'ক্রেতা',
  simpleSellers: 'বিক্রেতা',
  buyerStep1T: 'অ্যাকাউন্ট খুলুন',
  buyerStep1D: 'ক্রেতা হিসেবে দ্রুত যুক্ত হোন এবং পছন্দের পণ্য উইশলিস্টে রাখুন।',
  buyerStep2T: 'লিস্ট করুন বা খুঁজুন',
  buyerStep2D: 'মডারেটেড লোকাল লিস্টিং ফিল্টার করুন বা Bechedaw AI-কে বলুন।',
  buyerStep3T: 'নিরাপদে পেমেন্ট করুন',
  buyerStep3D: 'Stripe বা SSLCommerz-এ সার্ভার-যাচাইকৃত নিরাপদ চেকআউট।',
  buyerStep4T: 'পণ্য বুঝে রিভিউ দিন',
  buyerStep4D: 'ডেলিভারি কনফার্ম করে PDF রসিদ নিন এবং সেলারকে রেট করুন।',
  sellerStep1T: 'সেলার হিসেবে আবেদন করুন',
  sellerStep1D: 'স্টোর তথ্য ও এনআইডি আপলোড করে দ্রুত অ্যাডমিন অনুমোদন পান।',
  sellerStep2T: 'মডারেটেড পণ্য পোস্ট করুন',
  sellerStep2D: 'ছবি, ন্যায্য দাম ও কন্ডিশন দিয়ে লিস্ট করুন — দ্রুত লাইভ হয়।',
  sellerStep3T: 'চ্যাট ও নিরাপদ ডেলিভারি',
  sellerStep3D: 'লাইভ চ্যাটে উত্তর দিন এবং পেইড অর্ডার সহজেই শিপ করুন।',
  sellerStep4T: 'ট্রাস্ট স্কোর বাড়ান',
  sellerStep4D: 'ডেলিভার্ড অর্ডার থেকে আসল রিভিউ পেয়ে দ্রুত বিক্রি করুন।',
  simpleFootNote: 'পোস্ট করার আগেই প্রতিটি সেলার যাচাইকৃত',
  simpleFootMeta: 'PDF রসিদসহ',

  whyKicker: 'কেন Bechedaw.com',
  whyTitle: 'অনুমান নয়, আস্থার ওপর তৈরি।',
  why1T: 'ভেরিফায়েড সেলার',
  why1D: 'লিস্টিংয়ের আগে অ্যাডমিন এনআইডি যাচাই।',
  why2T: 'মডারেটেড লিস্টিং',
  why2D: 'পাবলিশের আগে পণ্যের মান ও অবস্থা পরীক্ষা।',
  why3T: 'নিরাপদ পেমেন্ট',
  why3D: 'সার্ভার-যাচাইকৃত Stripe ও SSLCommerz লেনদেন।',
  why4T: 'কমিউনিটি রিভিউ',
  why4D: 'প্রতিটি ডেলিভার্ড অর্ডারে ১টি আসল রিভিউ।',
  aiDockLabel: 'এআই শপিং অ্যাসিস্ট্যান্ট',
  aiDockQuery: '“৩০ হাজারের নিচে আইফোন”',
  aiDockLive: 'লাইভ ম্যাচ',
  aiDockBtn: 'এআই-কে বলুন',

  // Testimonials & CTA
  commKicker: 'কমিউনিটির আস্থা',
  commTitle: 'আসল ক্রেতা ও বিক্রেতাদের অভিজ্ঞতা',
  verifiedPurchase: 'ভেরিফায়েড ক্রয়',
  ctaTitle: 'পুরোনো জিনিসকে দিন নতুন ঠিকানা?',
  ctaSub: '২ মিনিটের মধ্যে ভেরিফায়েড সেলার হিসেবে যুক্ত হয়ে নিরাপদে বিক্রি শুরু করুন।',

  // Footer
  footerDesc:
    'বাংলাদেশের বিশ্বস্ত কমিউনিটি প্রি-ওন্ড কেনাবেচার মার্কেটপ্লেস — অ্যাডমিন-যাচাইকৃত সেলার ও নিরাপদ পেমেন্টসহ।',
  footerMarketplace: 'মার্কেটপ্লেস',
  footerCompany: 'কোম্পানি',
  footerNewsTitle: 'সাপ্তাহিক ডিল',
  footerNewsSub: 'প্রতি সপ্তাহে সেরা লোকাল ডিল পান।',
  footerNewsBtn: 'যুক্ত হোন',
  footerBecomeSeller: 'সেলার হোন',
  footerCreateAccount: 'অ্যাকাউন্ট খুলুন',
  footerTerms: 'শর্তাবলী ও প্রাইভেসি',
  footerFeatured: 'ফিচার্ড পণ্য',
  footerRights: 'সর্বস্বত্ব সংরক্ষিত।',

  // AI Drawer
  aiTitle: 'Bechedaw অ্যাসিস্ট্যান্ট',
  aiSubtitle: 'Gemini AI · লাইভ ভেরিফায়েড ইনভেন্টরি',
  aiWelcome:
    'স্বাগতম! আমি Bechedaw অ্যাসিস্ট্যান্ট। কী পণ্য, বাজেট বা এলাকা খুঁজছেন লিখুন — আমি শুধু আমাদের লাইভ ভেরিফায়েড লিস্টিং থেকেই সাজেশন দিই।',
  aiPlaceholder: 'ফোন, বাইক, দাম বা নিয়ম সম্পর্কে জিজ্ঞাসা করুন...',
  aiSearching: 'ভেরিফায়েড লিস্টিং খোঁজা হচ্ছে...',
  aiTryAsking: 'এভাবে জিজ্ঞাসা করুন',

  // Command Search Modal
  cmdPlaceholder: 'ফোন, ফার্নিচার, বাইক বা শহর খুঁজুন...',
  cmdHint: 'বন্ধ করতে ESC',
  cmdQuick: 'দ্রুত যান',
  cmdAskAi: 'এর বদলে Bechedaw AI-কে বলুন',
  cmdNoResults: 'কোনো অনুমোদিত লিস্টিং পাওয়া যায়নি',
  cmdViewAll: 'সব ফলাফল ব্রাউজ পেজে দেখুন',
};

export const MESSAGES: Record<LangCode, Record<MessageKey, string>> = {
  en: EN,
  bn: BN,
};

export function toBanglaDigits(input: string | number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => digits[Number(d)]);
}

export function formatNumberLocale(value: number, lang: LangCode): string {
  const formatted = new Intl.NumberFormat('en-IN').format(Math.round(value));
  return lang === 'bn' ? toBanglaDigits(formatted) : formatted;
}

export function formatBDTLocale(amount: number, lang: LangCode): string {
  return `৳${formatNumberLocale(amount, lang)}`;
}

const CATEGORY_BN: Record<string, string> = {
  electronics: 'ইলেকট্রনিক্স',
  furniture: 'ফার্নিচার',
  vehicles: 'যানবাহন',
  books: 'বই',
  fashion: 'ফ্যাশন',
  'home appliances': 'হোম অ্যাপ্লায়েন্স',
  sports: 'খেলাধুলা',
  'sports & fitness': 'খেলাধুলা ও ফিটনেস',
  'gaming & consoles': 'গেমিং ও কনসোল',
  'baby & kids': 'শিশু ও খেলনা',
  'musical instruments': 'বাদ্যযন্ত্র',
  marketplace: 'মার্কেটপ্লেস',
};

export function translateCategory(name: string, lang: LangCode): string {
  if (lang !== 'bn' || !name) return name;
  return CATEGORY_BN[name.trim().toLowerCase()] || name;
}

const CONDITION_BN: Record<string, string> = {
  new: 'নতুন',
  'like-new': 'নতুনের মতো',
  used: 'ব্যবহৃত',
  refurbished: 'রিফার্বিশড',
};

export function translateCondition(cond: string, lang: LangCode): string {
  const key = (cond || '').trim().toLowerCase();
  if (lang === 'bn') return CONDITION_BN[key] || cond;
  if (key === 'like-new') return 'Like New';
  return key.charAt(0).toUpperCase() + key.slice(1);
}

const STATUS_BN: Record<string, string> = {
  approved: 'অনুমোদিত',
  active: 'সক্রিয়',
  paid: 'পরিশোধিত',
  unpaid: 'অপরিশোধিত',
  delivered: 'ডেলিভার্ড',
  confirmed: 'নিশ্চিত',
  pending: 'অপেক্ষমাণ',
  shipped: 'পাঠানো হয়েছে',
  rejected: 'বাতিলকৃত',
  cancelled: 'বাতিল',
  failed: 'ব্যর্থ',
  refunded: 'রিফান্ডকৃত',
  sold: 'বিক্রিত',
  inactive: 'নিষ্ক্রিয়',
  banned: 'নিষিদ্ধ',
  suspended: 'স্থগিত',
  'good standing': 'ভালো অবস্থায়',
};

export function translateStatus(status: string, lang: LangCode): string {
  const s = (status || '').trim().toLowerCase();
  if (lang === 'bn') return STATUS_BN[s] || status.toUpperCase();
  return s.toUpperCase();
}

const CITY_REPLACEMENTS: [RegExp, string][] = [
  [/\bDhaka\b/gi, 'ঢাকা'],
  [/\bChattogram\b|\bChittagong\b/gi, 'চট্টগ্রাম'],
  [/\bSylhet\b/gi, 'সিলেট'],
  [/\bRajshahi\b/gi, 'রাজশাহী'],
  [/\bKhulna\b/gi, 'খুলনা'],
  [/\bBarishal\b|\bBarisal\b/gi, 'বরিশাল'],
  [/\bRangpur\b/gi, 'রংপুর'],
  [/\bMymensingh\b/gi, 'ময়মনসিংহ'],
  [/\bDhanmondi\b/gi, 'ধানমন্ডি'],
  [/\bGulshan\b/gi, 'গুলশান'],
  [/\bBanani\b/gi, 'বনানী'],
  [/\bUttara\b/gi, 'উত্তরা'],
  [/\bMirpur\b/gi, 'মিরপুর'],
  [/\bMohammadpur\b/gi, 'মোহাম্মদপুর'],
  [/\bAgrabad\b/gi, 'আগ্রাবাদ'],
  [/\bSector\b/gi, 'সেক্টর'],
];

export function translateLocation(loc: string, lang: LangCode): string {
  if (lang !== 'bn' || !loc) return loc;
  let out = loc;
  for (const [rx, bn] of CITY_REPLACEMENTS) {
    out = out.replace(rx, bn);
  }
  return toBanglaDigits(out);
}

export function formatDateLocale(value: string | Date, lang: LangCode): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const str = d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US');
  return lang === 'bn' ? toBanglaDigits(str) : str;
}
