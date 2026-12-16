# StockPilot — Next.js Enterprise Inventory Management System

A full-stack, enterprise-grade Inventory Management System converted into a unified **Next.js (App Router)** application backed by **MongoDB and Mongoose**.

Designed with an **authentic, AI-free industrial design system** (deep navy steel, rich slate, semantic emerald/amber/crimson status indicators) and **Pure React Icons** (`react-icons`) with **zero** Lucide icons.

---

## Key Features

1. **Full-Stack Next.js (App Router)**
   - Unified fullstack application containing both server API Route Handlers (`/api/*`) and client pages (`/`, `/products`, `/categories`, `/login`, `/register`).
   - Caching Mongoose connection pattern (`src/lib/mongodb.ts`) optimized for Next.js.
   - JWT authentication with HTTP-only cookies and Authorization headers, bcrypt password hashing.

2. **MongoDB & Mongoose Data Layer**
   - **`Product`**: SKU (unique index), Name, Category (ObjectId reference), Quantity, Unit Price, Supplier Name, Status (`In Stock`, `Low Stock`, `Out of Stock`), Low Stock Threshold, timestamps.
   - **Status is auto-computed**: Derived directly on save from `quantity` vs `lowStockThreshold`. Prevents out-of-sync status.
   - **`Category`**: Unique Name, Description, product aggregation count, cascading delete prevention guard.
   - **`InventoryTransaction`**: Dedicated audit log tracking every increase/reduce/initial event with before/after numbers, delta quantities, performer, and reason.
   - **`User`**: Role-based access control (`admin` / `user`).

3. **Strictly Pure React Icons (`react-icons`)**
   - **100% Free of `lucide-react`**: Uses `react-icons/fi`, `react-icons/md`, `react-icons/bi`, and `react-icons/fa6`.

4. **"AI-Free" Industrial Color Palette & UI Design**
   - Purposeful warehouse & operations colorway: Deep Steel Navy (`#27659a`), dark slate borders (`#0f172a`, `#334155`), high-contrast tabular layouts.
   - Semantic inventory status pills:
     - **In Stock**: Forest Emerald badge with status indicator dot.
     - **Low Stock**: Industrial Amber warning badge.
     - **Out of Stock**: Crimson Alert badge.
   - Zero generic purple AI gradients, no floating glitter cards, real data density.

5. **Operational Capabilities**
   - **Real-Time Analytics Dashboard**: Key metric cards, Products per Category Bar Chart (Recharts), Stock Health Donut Chart, and Priority Restock Alerts feed with quick inline stock adjustment.
   - **Inventory Master**: Live debounced search (by SKU or Name), Category and Status filtering, sortable columns, server-side pagination, CSV export download.
   - **Stock Adjustment & Audit History**: Separate Quick Stock In (+ Receive) / Stock Out (- Dispatch) flow with negative stock prevention, and transaction timeline modal.
   - **Category Management**: Grid cards with assigned SKU counts and safety guards.
   - **Dark Mode**: High-contrast theme toggle persisted to `localStorage`.

---

## Project Structure

```
inventory-nextjs/
├── scripts/
│   └── seed.mjs                    # Standalone CLI database seeder
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/route.ts
│   │   │   │   ├── logout/route.ts
│   │   │   │   ├── me/route.ts
│   │   │   │   └── register/route.ts
│   │   │   ├── categories/
│   │   │   │   ├── [id]/route.ts
│   │   │   │   └── route.ts
│   │   │   ├── dashboard/
│   │   │   │   └── summary/route.ts
│   │   │   ├── inventory/
│   │   │   │   └── [productId]/
│   │   │   │       ├── adjust/route.ts
│   │   │   │       └── history/route.ts
│   │   │   ├── products/
│   │   │   │   ├── [id]/route.ts
│   │   │   │   ├── export/csv/route.ts
│   │   │   │   └── route.ts
│   │   │   └── seed/route.ts       # In-app seed API trigger
│   │   ├── categories/page.tsx     # Categories management
│   │   ├── login/page.tsx          # Sign In page
│   │   ├── products/page.tsx       # Products master table
│   │   ├── register/page.tsx       # Register page
│   │   ├── globals.css
│   │   ├── layout.tsx              # Root Next.js layout
│   │   └── page.tsx                # Dashboard analytics
│   ├── components/
│   │   ├── CategoryFormModal.tsx
│   │   ├── ConfirmDialog.tsx
│   │   ├── FormControls.tsx
│   │   ├── Layout.tsx              # Sidebar + Topbar layout
│   │   ├── Modal.tsx
│   │   ├── Pagination.tsx
│   │   ├── ProductFormModal.tsx
│   │   ├── StatCard.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── StockAdjustModal.tsx
│   │   └── StockHistoryModal.tsx   # Stock audit trail
│   ├── context/
│   │   └── AuthContext.tsx         # User authentication & token context
│   ├── lib/
│   │   ├── auth.ts                 # JWT signing & request authorization
│   │   └── mongodb.ts              # Cached Mongoose connection
│   ├── models/
│   │   ├── Category.ts
│   │   ├── InventoryTransaction.ts
│   │   ├── Product.ts
│   │   └── User.ts
│   └── types/
│       └── index.ts
├── .env.example
├── next.config.mjs
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## Getting Started

### 1. Requirements
- Node.js 18+ (tested on Node v24)
- MongoDB instance (local `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/inventory_management
JWT_SECRET=super_secret_stockpilot_jwt_key_2026_inventory_management
LOW_STOCK_THRESHOLD=10
NEXT_PUBLIC_APP_NAME=StockPilot
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Seed Demo Data
Populate demo categories, products, stock logs, and admin user:
```bash
npm run seed
```
*Or click the **Seed Sample Data** button directly inside the app sidebar.*

**Demo Admin Credentials:**
- **Email:** `admin@example.com`
- **Password:** `password123`

### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Production Build
```bash
npm run build
npm start
```
