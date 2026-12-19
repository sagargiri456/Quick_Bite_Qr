# QuickBite QR — Complete Interview Preparation Guide (From-Scratch Deep Dive)

> **Purpose**: This guide covers every angle an interviewer can probe when you say: *"I built QuickBite QR end-to-end from scratch."*  
> It includes **exact codebase references**, **model answers**, **follow-up traps**, and **honest senior-level engineering critiques** (so you can discuss both what you built and how you'd harden it for production scale).

---

## Table of Contents
1. [Elevator Pitch & System Overview](#1-elevator-pitch--system-overview)
2. [Tech Stack & Why Each Tool Was Chosen](#2-tech-stack--why-each-tool-was-chosen)
3. [Product & High-Level Architecture Questions](#3-product--high-level-architecture-questions)
4. [Database Design, Multi-Tenancy & Supabase Questions](#4-database-design-multi-tenancy--supabase-questions)
5. [Next.js 15, React 19, Auth & Session Questions](#5-nextjs-15-react-19-auth--session-questions)
6. [Frontend State Management, UX & Media Pipeline Questions](#6-frontend-state-management-ux--media-pipeline-questions)
7. [Real-Time Updates, Polling & Web Push Questions](#7-real-time-updates-polling--web-push-questions)
8. [Offline-First & PWA Architecture Questions](#8-offline-first--pwa-architecture-questions)
9. [Security, Data Integrity & "Senior Code Review" Questions](#9-security-data-integrity--senior-code-review-questions)
10. [System Design, Performance & Scaling (500+ Restaurants)](#10-system-design-performance--scaling-500-restaurants)
11. [Behavioral, Debugging & Ownership Questions](#11-behavioral-debugging--ownership-questions)
12. [Rapid-Fire Cheat Sheet](#12-rapid-fire-cheat-sheet)

---

## 1. Elevator Pitch & System Overview

### 60-Second Pitch
> *"QuickBite QR is a multi-tenant B2B2C QR dine-in ordering and kitchen management SaaS built from scratch using **Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Zustand, and Supabase (Postgres, Auth, Realtime, Edge Functions)**.*  
> *Restaurant owners sign up, manage their menu with client-side image compression and **UploadThing** storage, and generate table-specific QR codes via a **Supabase Edge Function and Postgres RPC**. Diners scan a table QR to open a zero-login guest menu, add items to a **Zustand** cart, place a pay-on-table order, and track real-time order progress via a unique tracking code. On the restaurant side, staff receive live orders over **Supabase Realtime (`postgres_changes`)**, update order or individual item statuses with ETA presets, view revenue analytics, send **Web Push** updates, and queue failed offline mutations in **IndexedDB**."*

### Two-Surface Architecture
```
[Diner Mobile Browser (Unauthenticated)]
   ├── Scans QR ──► /restaurant/[restaurantSlug]/table/[tableNumber]
   │                  ├── Loads restaurant + available menu_items
   │                  ├── Manages cart in Zustand (useCartStore)
   │                  └── Submits POST /api/orders/postpaid ──► track_code
   └── Redirects ──► /restaurant/[restaurantSlug]/orders/[Code]
                      ├── SSR loads initial order, table & items
                      └── Polls GET /api/public/orders/[track_code]/status (every 6s)

[Restaurant Owner / Kitchen (Authenticated via Supabase Auth)]
   ├── /signup & /login ──► Auth trigger creates restaurants row
   ├── /dashboard/menu ──► CRUD menu_items + browser-image-compression + UploadThing
   ├── /dashboard/tables ──► Edge Function (generate-table-qr) + RPC (create_table_with_qr)
   ├── /dashboard/orders ──► Supabase Realtime (postgres_changes on orders) + item-level status
   └── /dashboard/analytics ──► Revenue, AOV, 7-day charts (Recharts)
```

---

## 2. Tech Stack & Why Each Tool Was Chosen

| Layer | Technology (from `package.json`) | Why Used |
|---|---|---|
| Framework | **Next.js 15.4.6** (App Router) + **React 19.1.0** | Unified SSR + Client UI + BFF API Route Handlers in one TypeScript codebase. |
| Styling & UI | **Tailwind CSS 3**, **Radix UI**, **Lucide**, **Framer Motion** | Accessible primitives, rapid responsive UI, smooth animations without heavy component lock-in. |
| Client State | **Zustand 5** (cart), **React Query / SWR** | Zero-boilerplate global cart state; async data caching hooks. |
| Backend / DB | **Supabase** (`@supabase/ssr`, `@supabase/supabase-js`, Postgres, Auth, Realtime, Edge Functions) | Managed Postgres with RLS, JWT cookie auth, WebSocket change feeds, and Deno edge functions. |
| Media Pipeline | **browser-image-compression** + **UploadThing** | Compresses 5–12MB phone photos in-browser before uploading to UploadThing CDN (`4MB` cap). |
| QR & Push | **qrcode / qrcode.react**, **web-push** (VAPID), **Service Worker (`public/sw.js`)** | Generates downloadable table QRs and delivers browser push alerts for order updates. |
| Offline | **IndexedDB** (`QuickBiteOfflineDB`) + custom sync queue | Caches data with TTL and queues mutations when connectivity drops. |
| Charts / Payments | **Recharts 3**, **Zod 4**, **Razorpay SDK** (dependency installed) | Analytics charts, schema validation, payment integration scaffolding. |

---

## 3. Product & High-Level Architecture Questions

### Q1. What problem does QuickBite QR solve, and why not just use a static PDF QR menu?
**Answer:**  
Static PDFs have terrible mobile UX (pinch-to-zoom), can't hide sold-out dishes in real time, don't pass table context, and still require a waiter to take the order. QuickBite QR connects a specific physical table (`/restaurant/[slug]/table/[tableNumber]`) directly to the kitchen dashboard, lets owners toggle item availability (`available: boolean`), gives diners live order status + ETAs, and captures structured order/revenue data for analytics.

### Q2. Walk me through the complete lifecycle of an order from QR scan to serving.
**Answer:**
1. Owner creates a table in `src/app/dashboard/tables/add/page.tsx`. It calls `POST /api/create-table`, which invokes the Supabase Edge Function `generate-table-qr`, then persists the table and QR URL via `supabase.rpc("create_table_with_qr", ...)`.
2. Diner scans the QR and lands on `/restaurant/[restaurantSlug]/table/[tableNumber]`. The page fetches restaurant details and `available = true` menu items (`src/lib/api/public.ts`), grouping them into `starters`, `mains`, `desserts`, `drinks`.
3. Diner adds/removes items in Zustand (`useCartStore`) and clicks **"Pay on Table"** in `Cart.tsx`.
4. `Cart.tsx` guards against double-clicks with `isProcessingRef` and sends `POST /api/orders/postpaid`.
5. The API resolves `table_id` from `(restaurant_id, table_number)`, inserts a row in `orders` (`status: "pending"`, `is_prepaid: false`, generating `track_code`), inserts rows into `order_items`, and returns `trackCode`.
6. Diner is redirected to `/restaurant/[restaurantSlug]/orders/[Code]`, where SSR loads the order and `StatusClient.tsx` polls status every 6 seconds.
7. Simultaneously, the kitchen's `LiveOrders.tsx` receives a Supabase Realtime `postgres_changes` event on `orders` filtered by `restaurant_id=eq.${rid}` and refreshes.
8. Staff advance status (`pending` → `confirmed` → `preparing` → `ready` → `served`/`complete`) at the order level (`PUT /api/orders/[orderId]/status`) or per item (`PUT /api/orders/[orderId]/items/[itemId]/status`), setting optional ETAs and logging events.

### Q3. Why did you choose Next.js App Router + Supabase instead of a separate Node/Express API + self-hosted Postgres?
**Answer:**  
As a solo developer building an MVP-to-SaaS product, colocation matters. Next.js Route Handlers act as a Backend-for-Frontend (BFF) alongside Server Components, eliminating CORS overhead and duplicate type definitions. Supabase gives Postgres, Auth, Realtime WebSockets, and Edge Functions out of the box.  
*When would I split it?* If we needed heavy background job queues, complex payment webhook workers, or custom WebSocket fan-out beyond Supabase Realtime's connection caps, I would extract a dedicated worker/service layer while keeping Next.js for the UI.

### Q4. How are public customer pages and private restaurant pages separated in the codebase?
**Answer:**  
- Customer pages live under the route group `src/app/(customer-end-pages)/restaurant/[restaurantSlug]/...`, keeping URLs clean (`/restaurant/bistro/table/4`) without exposing internal grouping.
- Owner pages live under `src/app/dashboard/...` (`orders`, `menu`, `tables`, `analytics`, `profile`).
- Public APIs sit under `/api/public/...`, `/api/orders/postpaid`, `/api/magic/[token]`, while private APIs verify `supabase.auth.getUser()` and check restaurant ownership (`restaurants.user_id === user.id`).

### Q5. Why is "Pay on Table" (postpaid) active while `razorpay`, `is_prepaid`, and magic payment links exist in the repo?
**Answer:**  
In dine-in restaurants (especially in India), guests frequently order in multiple rounds (starters, mains, drinks, desserts) and settle one final bill at the table rather than paying gateway fees on every round. So I prioritized postpaid ("Pay on Table", `is_prepaid: false`) to remove checkout friction and launch faster, while scaffolding prepaid flows (`is_prepaid`, `razorpay` dependency, and `POST /api/orders/[orderId]/magic-link` + `GET /api/magic/[token]` single-use checkout links) for future online prepayment.

---

## 4. Database Design, Multi-Tenancy & Supabase Questions

### Q6. Describe your database schema and entity relationships.
**Answer:**
- **`restaurants`**: `id`, `user_id` (FK to `auth.users`), `owner_name`, `restaurant_name`, `slug` (unique URL identifier), `email`, `phone`, `address`, `upi_id`, `logo_url`, `banner_url`, `description`.
- **`tables`**: `id`, `restaurant_id` (FK), `table_number`, `qr_code_url`, `created_at`.
- **`menu_items`**: `id`, `restaurant_id` (FK), `name`, `description`, `price`, `category` (`starters` | `mains` | `desserts` | `drinks`), `available`, `photo_url`.
- **`orders`**: `id`, `restaurant_id` (FK), `table_id` (FK), `track_code` (unique public code), `status`, `total_amount`, `is_prepaid`, `estimated_time`, `upi_link`, `created_at`, `updated_at`.
- **`order_items`**: `id`, `order_id` (FK), `menu_item` (FK to `menu_items.id`), `quantity`, `price` (snapshot), `status`, `estimated_time`, `notes`, `created_at`, `updated_at`.
- **`order_status_events` & `order_item_status_events`**: Audit logs recording `status`, `note`/`notes`, `updated_by`, and timestamps.
- **`payment_links`**: `id`, `order_id`, `token`, `expires_at`, `used`.
- **`web_push_subscriptions`**: `order_id`, `endpoint` (unique conflict target), `p256dh`, `auth`.

### Q7. How do you enforce multi-tenant data isolation?
**Answer:**  
Two layers:
1. **API / Query Layer**: Every authenticated route (`GET /api/orders`, `GET /api/orders/enhanced`, `POST /api/menu`, `PUT /api/menu/[id]`, `GET/POST /api/tables`, `PUT /api/orders/[orderId]/status`) resolves the logged-in user via `supabase.auth.getUser()`, looks up their `restaurants` row (`eq('user_id', user.id)`), and verifies `resource.restaurant_id === restaurant.id` before reading or mutating.
2. **Database Layer (RLS)**: Supabase Row Level Security ensures that even if a client queries Supabase directly (like `analytics/page.tsx` or `LiveOrders.tsx` using the browser client), Postgres enforces `auth.uid()` ownership on private tables while allowing scoped `SELECT`/`INSERT` for public menu/order flows.

### Q8. Why store `price` inside `order_items` if `menu_items` already has a `price` column?
**Answer:**  
**Historical price immutability.** If a restaurant raises the price of a burger from ₹250 to ₹300 next week, past orders, customer receipts, and historical revenue analytics must still reflect ₹250. Storing a price snapshot on `order_items` decouples historical financial records from live catalog edits.

### Q9. How did you handle deleting a menu item that was already ordered in the past?
**Answer:**  
In `DELETE /api/menu/[id]` (`src/app/api/menu/[id]/route.ts`), `order_items.menu_item` has a foreign key constraint (`order_items_menu_item_fkey`) referencing `menu_items.id`. Hard-deleting an ordered dish would break historical order details.  
So my endpoint:
1. Verifies ownership (`verifyOwnership`).
2. Checks `order_items` for references to that `menu_item`.
3. If used in past orders (or if the `delete_menu_item` RPC/delete hits an FK constraint violation), returns **`409 Conflict`** advising the owner to toggle `available = false` instead of deleting.

### Q10. Why maintain separate `order_status_events` and `order_item_status_events` tables?
**Answer:**  
Keeping `status` directly on `orders` and `order_items` gives fast `O(1)` reads for live dashboards and customer polling. Meanwhile, appending rows to `*_status_events` gives an immutable audit log of *when* each transition happened and *who* (`updated_by`) triggered it—enabling prep-time SLA metrics (e.g., average time from `confirmed` to `ready`) without bloating the main `orders` row.

### Q11. Explain `calculateOverallStatus` in item-level status updates. What edge cases exist?
**Answer:**  
In `src/app/api/orders/[orderId]/items/[itemId]/status/route.ts`, whenever one item's status changes, `updateOverallOrderStatus` fetches all `order_items` for that order and computes:
1. Any item `cancelled` → order `cancelled`
2. All items `served` → order `complete`
3. All items `ready` or `served` → order `ready`
4. Any item `preparing` → order `preparing`
5. Any item `confirmed` → order `confirmed`
6. Otherwise → `pending`

**Honest Edge Case:** Currently, if 1 out of 3 items is cancelled (e.g., kitchen ran out of dessert) while 2 mains are cooking, `itemStatuses.includes("cancelled")` marks the *entire* order `cancelled`. In production, I would refine this so the order is only `cancelled` if *all* items are cancelled—otherwise exclude cancelled items from the rollup and recalculate `orders.total_amount`.

### Q12. Why create the restaurant row via a database trigger on signup instead of doing two inserts from the client?
**Answer:**  
In `src/lib/auth/signup.ts`, `signUpWithRestaurant` passes `owner_name`, `restaurant_name`, `phone`, `address`, and `upi_id` inside `supabase.auth.signUp({ options: { data: ... } })`. A Postgres trigger on `auth.users` creates the `restaurants` record atomically.  
Why? If email verification is required, the user doesn't have an active session immediately after `signUp()`, so a client-side `INSERT` into `restaurants` would fail RLS or leave an orphaned auth user if the browser closed mid-request.

---

## 5. Next.js 15, React 19, Auth & Session Questions

### Q13. How did you decide between Server Components and Client Components?
**Answer:**  
- **Server Components** (`orders/[Code]/page.tsx`, `OrderHistory.tsx`) fetch initial data on the server using `createServerClient()` and awaited `cookies()`. This eliminates client loading spinners on initial navigation, keeps query logic off the client bundle, and validates `restaurant.slug === restaurantSlug` before rendering (`notFound()`).
- **Client Components** (`StatusClient.tsx`, `LiveOrders.tsx`, `Cart.tsx`, `analytics/page.tsx`) handle browser APIs, Zustand state, polling intervals, Supabase Realtime WebSocket channels, and interactive forms.

### Q14. What changed in Next.js 15 for `cookies()` and dynamic route `params`, and how did you handle it?
**Answer:**  
In Next.js 15, `cookies()` from `next/headers` and dynamic route `params` became asynchronous Promises. In `src/lib/supabase/server.ts`, I `await cookies()`, and across all dynamic Route Handlers and Pages (e.g., `[orderId]/status/route.ts`, `orders/[Code]/page.tsx`), `params` is typed as `Promise<{ ... }>` and awaited before destructuring.

### Q15. Explain the difference between `supabase.auth.getSession()` in `middleware.ts` vs `supabase.auth.getUser()` in your API routes.
**Answer:**  
- `getSession()` reads the JWT from cookies locally without contacting the Supabase Auth server. It's fast and suitable for refreshing cookies in `src/middleware.ts`, **but should not be trusted alone for authorization** because a cookie payload could be stale or tampered with.
- `getUser()` validates the JWT directly against Supabase Auth on every request, which is why all sensitive API routes (`/api/orders`, `/api/menu`, `/api/tables`, `/api/profile`) call `getUser()` and fail closed with `401 Unauthorized`.

### Q16. How does your middleware protect `/dashboard/*` routes?
**Answer:**  
Right now, `src/middleware.ts` refreshes the Supabase session cookie across matched routes, while individual pages/components check auth via `useProtectedRoute()` (`src/lib/hooks/useProtectedRoute.ts`) or server-side `getUser()` + `redirect('/login')` (as in `OrderHistory.tsx`).  
*Production improvement*: Add an explicit check in `middleware.ts` for `request.nextUrl.pathname.startsWith('/dashboard')` so unauthenticated users are redirected to `/login` at the edge before any dashboard React bundle loads.

### Q17. Why do you have `AuthListener.tsx` in the root `layout.tsx`?
**Answer:**  
`AuthListener.tsx` runs client-side on mount, calls `supabase.auth.getSession()` guarded by a 6-second `AbortController` timeout (so a flaky network doesn't hang app initialization), and subscribes to `supabase.auth.onAuthStateChange()` to react cleanly to token refreshes or sign-outs across tabs.

---

## 6. Frontend State Management, UX & Media Pipeline Questions

### Q18. Why did you choose Zustand for the customer cart instead of React Context or Redux?
**Answer:**  
- Context causes every consumer to re-render when any value changes and requires provider boilerplate in layouts.
- Redux is overkill for a focused client cart (`items`, `addItem`, `removeItem`, `clearCart`, `totalItems`, `totalPrice`).
- Zustand (`src/app/(customer-end-pages)/store/cartStore.ts`) gives minimal boilerplate, selector-based subscriptions, and direct store access outside React trees if needed.

### Q19. What happens to the cart if a customer refreshes the page or scans a QR at a different restaurant?
**Answer:**  
*Honest critique & fix*: Currently `useCartStore` is in-memory only, so a browser refresh clears the cart, and there is no `restaurantSlug`/`tableNumber` lock on the cart state. To harden this, I would add Zustand's `persist` middleware (`sessionStorage` or `localStorage`) keyed or validated by `restaurantId` + `tableNumber` so refreshing preserves the cart while scanning a new restaurant/table prompts or resets cleanly.

### Q20. How do you prevent double-order submissions if a diner taps "Pay on Table" twice on slow restaurant Wi-Fi?
**Answer:**  
In `Cart.tsx`:
1. I use a synchronous `useRef` (`isProcessingRef.current = true`) *before* async calls, because React state updates (`setIsLoading`) are batched/asynchronous and wouldn't block two taps within the same frame.
2. The button disables when `items.length === 0 || !!isLoading || orderSuccess || isProcessingRef.current`.
3. Closing the drawer is also disabled while `isLoading === 'table'`.
*Server-side companion*: To protect against network timeouts + manual retries, I would also send a client-generated UUID **idempotency key** stored with a `UNIQUE` constraint on `orders`.

### Q21. Explain your image upload pipeline. Why compress in the browser?
**Answer:**  
In `src/components/menu/ImageUpload.tsx`:
1. Owner drops/selects an image via `react-dropzone`.
2. `URL.createObjectURL(file)` shows an instant preview (and `URL.revokeObjectURL` cleans it up on `onLoad` to prevent memory leaks).
3. `compressImage(file)` (`browser-image-compression`) shrinks large smartphone photos client-side before upload.
4. `startUpload([compressedFile])` uploads to **UploadThing** (`menuItemImage`, `maxFileSize: "4MB"`).  
*Why?* Faster uploads on poor restaurant Wi-Fi, guarantees staying under UploadThing's 4MB limit, reduces storage costs, and makes the customer menu load much faster on mobile 4G.

### Q22. Why is `images.unoptimized: true` configured in `next.config.ts`?
**Answer:**  
UploadThing (`utfs.io` / `uploadthing.com`) hosts pre-compressed menu images. Setting `unoptimized: true` bypasses Next.js's built-in `/_next/image` proxy server, avoiding Vercel image-optimization quota limits and extra proxy latency—while client-side compression keeps file sizes small.

---

## 7. Real-Time Updates, Polling & Web Push Questions

### Q23. Why does the Kitchen Dashboard use Supabase Realtime WebSockets while the Customer Status page uses 6-second polling?
**Answer:**  
This is a deliberate scalability trade-off:
- **Kitchen (`LiveOrders.tsx`)**: One logged-in staff device stays open for hours. A persistent WebSocket (`supabase.channel('orders-' + rid).on('postgres_changes', ...)`) gives instant order alerts with minimal connection count (~1 per active restaurant).
- **Diners (`StatusClient.tsx`)**: Hundreds or thousands of anonymous guests scan QRs briefly. Holding open WebSockets for every guest would quickly hit Supabase's Realtime concurrent connection limit (500 connections on the Team plan). 6-second HTTP polling avoids persistent socket overhead—and can be further optimized by pausing when `document.hidden` is true and stopping once status reaches `complete` or `cancelled`.

### Q24. Look closely at `LiveOrders.tsx`—what happens during a heavy dinner rush when 20 orders update per second?
**Answer:**  
*Great self-critique*: Right now, `postgres_changes` calls `fetchLiveOrders()` on every `*` event, which re-fetches all active orders with nested joins (`tables`, `restaurants`, `order_items`, `menu_items`). At high frequency, that creates a self-inflicted query burst.  
*Fix*: Either patch only the affected order in local state using `payload.new` / `payload.old`, or debounce `fetchLiveOrders` (e.g., 500ms–1s trailing debounce) so burst updates collapse into a single query.

### Q25. How do Web Push notifications work in QuickBite QR?
**Answer:**  
1. The client registers `/sw.js` (`ServiceWorkerRegistration.tsx`) and subscribes via the Browser Push API using `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
2. `POST /api/push/subscribe` upserts `{ order_id, endpoint, p256dh, auth }` into `web_push_subscriptions` (`onConflict: 'endpoint'`).
3. When sending an update (`POST /api/push/notify`), the server uses `web-push` with VAPID credentials and `Promise.allSettled` across all subscriptions for that `orderId`.
4. If a push service returns `404` or `410` (expired/unsubscribed browser), the server automatically deletes that dead subscription from `web_push_subscriptions`.
5. `public/sw.js` handles the `push` event by showing a native OS notification *and* broadcasting `ORDER_UPDATE` via `clients.matchAll()` so open React tabs can display an in-app toast.

---

## 8. Offline-First & PWA Architecture Questions

### Q26. How did you implement offline support, and what lives in IndexedDB?
**Answer:**  
In `src/lib/offline/offlineStorage.ts`, `OfflineStorage` manages an IndexedDB database (`QuickBiteOfflineDB`, version 1) with two object stores:
1. **`cachedData`** (`keyPath: 'key'`, indexed by `expiresAt`): Stores API responses with a TTL (`getCachedData` returns `null` if `expiresAt <= Date.now()`).
2. **`pendingActions`** (`keyPath: 'id'`, indexed by `type`, `timestamp`): Queues offline mutations (`create_order`, `update_menu`, `delete_menu_item`, `update_profile`) with `crypto.randomUUID()` IDs and `retryCount`.

In `src/lib/offline/offlineSync.ts`, `OfflineSync` uses an `isSyncing` lock to prevent parallel sync races, replays queued actions sequentially against the REST endpoints, removes succeeded items, and increments `retryCount` (removing after 3 failed attempts).

### Q27. What are the real-world edge cases of your offline sync implementation?
**Answer:**  
1. **Silent drop after 3 retries**: Currently `if (retry >= 3) removePendingAction(id)` drops the action. In production, I'd move it to a `failedActions` dead-letter store and surface a UI banner so staff can inspect or retry manually.
2. **Stale menu prices / availability**: A customer queuing an order offline might order a dish that just sold out or changed price. Server-side validation on sync must reject unavailable items cleanly and notify the user.
3. **Auth expiration offline**: Protected dashboard mutations (`update_menu`, `update_profile`) will return `401` if the session expired while offline—sync should pause and prompt re-login before retrying.

---

## 9. Security, Data Integrity & "Senior Code Review" Questions

> **Why this section matters:** Senior interviewers often look at your code (or probe for common pitfalls) to see if you understand production security and concurrency. Mentioning these proactively—or answering calmly when asked—demonstrates high engineering maturity.

### Q28. What stops a user from tampering with the `Cart.tsx` POST body in DevTools and sending `totalAmount: 1` for a ₹2,000 order?
**Answer:**  
*Honest assessment*: In the current MVP implementation of `POST /api/orders/postpaid` and `POST /api/orders`, `totalAmount` and `price` are read from the request payload.  
*Production fix*: Never trust client prices. The client should only send `{ restaurantId, tableNumber, items: [{ menuItemId, quantity }] }`. The server queries `menu_items` for those IDs (also verifying `restaurant_id` matches and `available === true`), validates `quantity > 0` as a positive integer, computes line totals and `total_amount` on the server, and inserts those authoritative prices.

### Q29. Are there any API routes currently missing authentication or ownership checks?
**Answer:**  
Yes—knowing these gaps and how to close them is critical:
1. **`src/app/api/uploadthing/core.ts`**: Currently uses a placeholder `const auth = () => ({ id: "fake-user-id" })`. Fix: check `supabase.auth.getUser()` inside UploadThing's `.middleware()` and throw if unauthenticated.
2. **`POST /api/push/notify`**: Currently accepts any `orderId` without verifying the caller owns that order's restaurant. Fix: authenticate the restaurant owner (or trigger notifications internally inside `PUT /api/orders/[orderId]/status`).
3. **`POST /api/orders/[orderId]/magic-link`**: Currently checks `order.status === "payment_pending"`, but doesn't verify `user` owns `order.restaurant_id`. Fix: add the same `getUser()` + restaurant ownership check used in `status/route.ts`.
4. **Magic link single-use race (`GET /api/magic/[token]`)**: Currently reads `link.used` and later runs `.update({ used: true })`—two concurrent requests could both pass before the update commits. Fix: perform an atomic conditional update (`UPDATE payment_links SET used = true WHERE token = $1 AND used = false AND expires_at > NOW() RETURNING ...`).

### Q30. Look at `/api/orders/enhanced/route.ts`. How would you optimize its database queries?
**Answer:**  
Currently `enhanced/route.ts` executes an **N+1 query pattern**: it fetches `page` orders (e.g., 10) and then runs a `for (const order of orders)` loop issuing a separate `supabase.from("order_items").select(...)` query for each order (11+ round trips per page).  
*Fix*: Either fetch nested relations in a single PostgREST query (`select('..., order_items(..., menu_item:menu_items(...))')`) or batch fetch with `.in('order_id', orders.map(o => o.id))` and group in a `Map` in memory (2 queries total, `O(1)` round trips regardless of page size).

### Q31. How does `orders/postpaid/route.ts` handle partial failures, and how would you make it truly atomic?
**Answer:**  
Currently it inserts into `orders`, then inserts into `order_items`, and manually runs `supabase.from('orders').delete().eq('id', order.id)` as a compensating rollback if `order_items` fails. If the serverless function crashes or times out between the two queries, an orphan empty order remains.  
*Fix*: Move order + order_items creation into a single Postgres **`PL/pgSQL` RPC function** (`create_postpaid_order(...)`) so both inserts execute inside one ACID database transaction.

### Q32. What happens in `dashboard/analytics/page.tsx` and `OrderStatsCards.tsx` as a restaurant accumulates 100,000+ orders?
**Answer:**  
Right now both components fetch *every* order row (`id, status, total_amount, created_at`) to the browser and compute totals, averages, and 7-day buckets in JavaScript. At 100k rows, that's megabytes of payload, slow client CPU work, and memory pressure.  
*Fix*: Compute `SUM(total_amount)`, `COUNT(*)`, status breakdowns, and `DATE_TRUNC('day', created_at)` inside Postgres via an indexed SQL RPC / materialized view, returning only ~10 aggregated JSON objects to the client.

### Q33. Are there any mismatches or cleanup items you'd resolve before production?
**Answer:**  
Yes:
- **`StatusClient.tsx` vs `/api/public/orders/[track_code]/status`**: `StatusClient` expects `estimated_time`, `total_amount`, `created_at`, and `items` in the polling response, while the endpoint currently only selects and returns `{ status }`. Expanding that `select` keeps ETAs and item-level updates live without a full reload.
- **`public/sw.js` `notificationclick`**: Opens `/orders/${orderId}`, whereas the actual customer tracking route is `/restaurant/${restaurantSlug}/orders/${trackCode}`.
- **Duplicate/legacy files**: Consolidate `LiveOrders` vs `EnhancedLiveOrders`, remove the duplicate `src/app/api/orders/[orderId]/items/routes.ts` typo file, and strip debug/test pages (`/test`, `/simple-test`, `/api/debug/session`) before production builds.

---

## 10. System Design, Performance & Scaling (500+ Restaurants)

In `SAAS_COST_BREAKDOWN.md` and `SUPABASE_LIMITS_AND_CONSTRAINTS.md`, you sized the platform for **500 restaurants × 100 customers/day (~50,000 orders/day, ~1.5M orders/month, ~15–20M API requests/month)**. Be ready to defend how the system behaves at that scale:

### Q34. At 50,000 orders/day (~1.5M orders/month), what breaks first and how do you scale it?
**Answer:**
1. **Supabase Realtime Concurrent Connections (500 limit on Team Plan)**:  
   If 500 restaurants each open 2–3 tabs (kitchen display + manager laptop + phone), that's 1,000–1,500 connections—exceeding 500.  
   *Fix*: Encourage single-session kitchen kiosk tabs, use Broadcast channels efficiently, or offload Realtime fan-out to a horizontally scalable WebSocket service (e.g., Ably / Pusher / Redis Pub/Sub + WS server).
2. **Polling Traffic from `StatusClient` (~10M+ requests/month)**:  
   50k diners polling every 6 seconds for 20 minutes = ~200 requests/order = 10M requests/month hitting Postgres.  
   *Fix*: Cache order status in Redis (invalidated on status write), return `ETag` / `304 Not Modified`, pause polling when `document.hidden` is true, and stop polling once `complete`/`cancelled`.
3. **Database Growth & Query Latency (~8–10 GB/month)**:  
   `orders` (~1.5M rows/mo) and `order_items` (~4.5M rows/mo) grow rapidly.  
   *Fix*:
   - Add composite B-tree indexes: `orders(restaurant_id, created_at DESC)`, `orders(track_code)`, `order_items(order_id)`, `tables(restaurant_id, table_number)`, `menu_items(restaurant_id, available)`.
   - Partition `orders` / `order_status_events` by month (`created_at`) or archive orders older than 6–12 months to cold storage.
4. **Menu Read Caching**:  
   Menus rarely change compared to how often 50k daily diners scan QRs. Cache `getPublicMenuItems(slug)` at the edge (`Next.js` ISR / `revalidateTag` on menu `POST`/`PUT`/`DELETE`) so 99% of menu loads never hit Postgres.

### Q35. How do database connections work when deploying Next.js serverless functions on Vercel?
**Answer:**  
Serverless functions spin up many short-lived instances under burst traffic, which can exhaust Postgres's direct connection limit (e.g., 200 direct connections). Because this app communicates with Supabase over its HTTP/PostgREST API (`@supabase/ssr`), Supabase's API layer handles connection pooling automatically—avoiding connection exhaustion.

### Q36. Why did you generate QR codes via a Supabase Edge Function (`/api/create-table` → `generate-table-qr`)?
**Answer:**  
Offloading QR generation + storage upload to an edge function keeps heavy image/buffer work off the Next.js API route and colocates it close to Supabase Storage/Postgres. Calling it through Next.js `/api/create-table` keeps the endpoint URL and auth handling abstracted behind a server route rather than exposing function details directly in browser components. *(Improvement: enforce owner auth inside `/api/create-table` and pass a scoped token rather than `NEXT_PUBLIC_SUPABASE_ANON_KEY`.)*

---

## 11. Behavioral, Debugging & Ownership Questions

### Q37. What was the hardest technical bug you solved while building QuickBite QR?
**Strong Answer Options (pick whichever you remember best—all are evidenced in your repo):**
1. **Next.js 15 + `@supabase/ssr` Cookie & Async Params Migration**: Upgrading to Next.js 15 broke server auth because `cookies()` and route `params` became Promises; I refactored `createServerClient()` and dynamic API routes to `await cookies()` and `await params`, and added `middleware.ts` to keep SSR sessions fresh.
2. **PostgREST Nested Relation Shape Inconsistency**: In `orders/enhanced/route.ts`, Supabase joins for `menu_item`, `restaurants`, and `tables` could return either an object or a single-element array depending on schema relationships, causing runtime property access errors. I wrote defensive normalization guards handling both shapes and isolated per-order item parsing so one bad item never crashes the whole dashboard.
3. **Order Status Vocabulary Mismatch**: The UI used labels like `"Serve"` / `"Served"` / `"Confirmed"` while Postgres expected lowercase enums (`"ready"`, `"served"`, `"confirmed"`). I introduced explicit `CLIENT_TO_DB_STATUS` normalization maps and a deterministic `calculateOverallStatus` rollup so item-level kitchen updates stay synchronized with customer-facing order status.

### Q38. If you had 2 weeks to prepare this product for 1,000 paying restaurants, what would you prioritize first?
**Answer (Ordered by Impact & Risk):**
1. **Security & Financial Integrity**: Server-side price recalculation in `postpaid/route.ts`, real Supabase auth in `uploadthing/core.ts`, ownership checks on `magic-link` & `push/notify`, strict Supabase RLS audit, and `/dashboard` redirect guard in `middleware.ts`.
2. **Atomicity & Performance**: Postgres RPC for atomic order creation, eliminate the N+1 loop in `enhanced/route.ts`, move `analytics` aggregations to SQL, and patch `LiveOrders` state incrementally from Realtime payloads.
3. **Payments & Idempotency**: Complete Razorpay order creation + HMAC webhook signature verification + checkout idempotency keys.
4. **Reliability & Testing**: Playwright E2E tests covering QR scan → Cart → Order → Kitchen status update, Sentry error tracking, and removing debug/test routes.

### Q39. How did you balance shipping fast vs over-engineering as a solo builder?
**Answer:**  
I optimized for validating the core dine-in loop first: QR scan → zero-login cart → pay-on-table order → live kitchen board → customer status tracker. Where future capabilities were needed (prepaid Razorpay/magic links, offline IndexedDB queue, item-level status tracking, cost/capacity modeling for 500 restaurants), I built clean modular boundaries (`src/lib/offline/`, `src/lib/api/`, `src/lib/auth/`) and documented limits upfront (`SAAS_COST_BREAKDOWN.md`, `DESIGN_PLAN_LIVE_ORDERS.md`) so the codebase could evolve without a full rewrite.

---

## 12. Rapid-Fire Cheat Sheet

- **How many user personas?** Two: **Guest Diners** (unauthenticated, table-QR scoped) and **Restaurant Owners/Staff** (Supabase Auth, multi-tenant via `restaurants.user_id`).
- **How does a guest track an order without logging in?** Via a generated `track_code` on `/restaurant/[restaurantSlug]/orders/[Code]`.
- **How does the kitchen get live orders?** Supabase Realtime `postgres_changes` channel `orders-${restaurantId}` in `LiveOrders.tsx`.
- **How does the customer get live updates?** Polling `GET /api/public/orders/[track_code]/status` every `6000ms` in `StatusClient.tsx` (+ optional Web Push via VAPID & `public/sw.js`).
- **Where is the cart stored?** Zustand (`useCartStore` in `cartStore.ts`).
- **How are images handled?** Compressed in-browser (`browser-image-compression`) → uploaded to UploadThing (`4MB` max).
- **What happens if the internet drops?** `QuickBiteOfflineDB` (IndexedDB) caches reads with TTL and queues mutations (`pendingActions`) with up to 3 sync retries.
- **Biggest architectural improvements you already identified?** Server-side price computation, UploadThing/push/magic-link auth checks, fixing the N+1 query in `/api/orders/enhanced`, SQL-side analytics aggregation, and incremental Realtime state updates.
