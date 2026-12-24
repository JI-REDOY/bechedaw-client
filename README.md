# Bechedaw.com — Community Buy & Sell Marketplace (Client)

> **Purpose:** A full-stack, role-based community marketplace for buying and selling pre-owned goods safely across Bangladesh — replacing unverified social media buy-and-sell groups with admin-verified sellers, moderated listings, server-verified online payments, buyer reviews, real-time messaging, and an AI shopping assistant.

## Live & Repository Links
- **Live Site URL:** https://bechedaw-x.vercel.app
- **Live Server API:** https://bechedaw-server-fltz.onrender.com
- **Client Repository:** https://github.com/JI-REDOY/bechedaw-client
- **Server Repository:** https://github.com/JI-REDOY/bechedaw-server

---

## Test Credentials (All 3 Roles + Pending Seller)

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@bechedaw.com` | `Admin123` | Full platform analytics, user/seller/listing/order/category/review management |
| **Seller (Approved)** | `seller@bechedaw.com` | `Seller123` | Seller Dashboard, Create/Edit/Delete/Promote listings, My Sales & Purchases |
| **Seller (Pending)** | `pending.seller@bechedaw.com` | `Seller123` | Sees Pending Approval status gate; blocked from creating listings until approved |
| **User (Buyer)** | `buyer@bechedaw.com` | `Buyer123` | Buyer Dashboard, Orders, Wishlist Price-Drop alerts, Reviews, Become a Seller |

---

## Key Features

### Core Marketplace & RBAC
- **3-Role Architecture (`admin`, `seller`, `user`)** powered by BetterAuth + MongoDB Adapter + JWT verification.
- **Seller Verification Workflow:** Register as Seller (`pending`) or upgrade via **Become a Seller** (business profile + NID upload via Cloudinary) until approved by an Admin.
- **Moderated Listings:** All seller listings start as `pending` until reviewed and approved by an Admin.
- **Dual Protected Payment Gateways:** **Stripe** (embedded PaymentIntent) + **real SSLCommerz Sandbox** (BDT hosted checkout with `val_id` server-side verification & IPN, plus optional `SSLCZ_DEMO_MODE=true` fallback), strict DB-side pricing, duplicate-payment prevention, and transaction logging.
- **Verified Delivery & Reviews:** Buyers mark shipped orders as delivered and leave one verified review per delivered order.
- **3 Role-Specific Responsive Dashboards:** `/dashboard/user`, `/dashboard/seller`, `/dashboard/admin` with charts, confirmation dialogs, skeletons, and toast notifications.

### 4 Mandatory Challenges
1. **Bechedaw Assistant (Google Gemini AI):** Conversational shopping & navigation copilot grounded strictly in real live MongoDB listings and live stats (zero fabricated listings/prices/URLs) — answers FAQs in EN/বাংলা/Banglish, shares clickable route pills, and navigates directly to requested pages.
2. **Backend Search, Filtering, Sorting & Pagination:** MongoDB query operators across keyword search, category, min/max BDT price, condition pills, location, sort (price/newest/views), and multi-page pagination.
3. **BetterAuth JWT Verification & Express RBAC:** Bearer JWT verified via JWKS on Express middleware, blocking pending sellers and preventing cross-user resource tampering.
4. **MongoDB Aggregation Analytics:** Dashboard KPIs, monthly revenue/order/listing trends, and popular categories powered by `$match`, `$group`, `$project`, `$lookup`, and `$sort`.

### 5 Optional Distinction Features
- **Real-Time Messaging (`Socket.io`):** Live Buyer ↔ Seller chat per listing **plus** direct Admin ↔ Seller chat (`/dashboard/messages`) with automatic privacy-masked admin aliases (`Admin 1`, `Admin 2`).
- **Wishlist + Price-Drop Notifications:** Automatic buyer notifications when a seller lowers the price on a saved listing.
- **Downloadable PDF Receipts (`PDFKit`) & `48mm` Thermal POS Receipts (Paid + Refund):** Official A4 PDF invoice + crimson **Refund Memo PDF** (`REF-...`) and role-aware `48mm` thermal POS slips (`Buyer`, `Seller Dispatch`, `Admin Audit`) with barcodes and instant print.
- **Featured Listing & Paid Brand Marquee Promotion (`/promote`):** Sellers can promote listings as Featured **and** subscribe to 1-day (`৳199`), 7-day (`৳799`), or 30-day (`৳2,499`) homepage marquee brand spotlights via **Stripe** or **real SSLCommerz Sandbox** checkout (with `SSLCZ_DEMO_MODE=true` fallback), auto-expiry, live countdowns, per-promo Live/Pause toggles, and PDF + `48mm` POS receipts.
- **Email Notifications (`Nodemailer`):** Automated email alerts for seller/listing approvals, payments, shipments, refunds, support replies, and price drops.
- **Extra Platform Features:** **Make an Offer / Bargaining** (turn-based, up to 5 counter offers each per product, server-locked checkout price, plus auto **Buyer Violation Report & Warning** if an accepted offer is cancelled), **Listing Reports & Buyer Violation Queue** (`/dashboard/admin/reports` with `Dismiss / Hide / Warn / Ban` actions + user violation counters), **Follow Verified Sellers** with new-listing drop alerts, **Global Real-Time Sync (`LiveSyncBridge` + `● LIVE` Sidebar Badges)** across dashboards/bells without page refresh, **60-Second Atomic Checkout Payment Lock**, **Seller ↔ Buyer Switching (`Make Buyer` / `Reject to Buyer`)**, **Admin Permanent Delete**, **Bechedaw Concierge V2 AI** (mode switcher, welcome vouchers, `Ctrl+J`), **Claim-Ticket Listing Cards & Refurbished Homepage** (Spotlight Categories, Budget Vouchers, Grading Ledger, Local Dispatch Atlas, Protection Charter + FAQ, mobile Claim-Ticket Reviews Spotlight), **Universal Buyer/Seller NID Verification**, **Real-Time Contact Support Inbox**, **Newsletter persistence**, **Admin Category Local Cover Upload**, **Telegram Live Visitor Alerts**, **Bilingual EN/BN**, and **Light/Dark Dual Theme**.

---

## Tech Stack & npm Packages (Client)
- **Framework:** `next` (App Router), `react`, `react-dom`, `typescript`
- **Styling & UI:** `tailwindcss`, `@tailwindcss/postcss`, `lucide-react`, `class-variance-authority`, `clsx`, `tailwind-merge`
- **Motion & Charts:** `framer-motion`, `recharts`
- **Auth, Payments & Realtime:** `better-auth`, `@stripe/stripe-js`, `@stripe/react-stripe-js`, `socket.io-client`
- **Forms, Validation & Toasts:** `react-hook-form`, `@hookform/resolvers`, `zod`, `sonner`

---

## Local Setup

```bash
git clone https://github.com/JI-REDOY/bechedaw-client.git
cd bechedaw-client
npm install
```

Create `.env` in the root:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_AUTH_URL=http://localhost:5000
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
```

Run the development server:
```bash
npm run dev
```

---

## Instant Load & Cold-Start Mitigation
To avoid 10–15s skeleton waits when reopening the site after inactivity:
- **Persistent SWR Public Catalog Cache (`src/lib/api.ts`):** Safe public `GET` routes (`/categories`, `/listings`, `/listings/featured`, `/reviews/testimonials`, `/brand-promotions/active`) hydrate immediately from a bounded 24-hour `localStorage` snapshot (`bechedaw_swr_v1:`) while fresh live data silently refreshes in the background. Private/authenticated data is never cached, and any mutation clears cached snapshots immediately.
- **Early Health Warm-Up (`LiveSyncBridge.tsx`):** Fires a single lightweight `GET /api/health` ping on initial visit to wake the backend immediately (paired with the server's `.github/workflows/keep-alive.yml` cron ping every 10 minutes).
