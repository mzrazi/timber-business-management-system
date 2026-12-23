# Timber Business Management System (Kerala, India)

A private, web-based **Timber Inventory, Sales, Payment, and GST Billing Management System** custom-built for a small family-owned timber business and wood depot in Kerala, India.

---

## 🪵 Key Capabilities

1. **Shared Business Access**
   - Single shared login for business owner and partner, initialized from private environment variables.
   - Secure bcrypt password hashing with server-side JWT session cookies.

2. **Replaceable Timber Calculation Engine & Interactive Calculator**
   - **Cut Timber (Sawn Wood)**: $\text{CFT} = \frac{\text{Thickness}'' \times \text{Width}'' \times \text{Length}'}{144}$
   - **Raw Logs (Quarter Girth / Hoppus Rule)**: $\text{CFT} = \left(\frac{\text{Girth}''}{4}\right)^2 \times \frac{\text{Length}'}{144}$
   - **Raw Logs (Metric Cylinder)**: $\text{m}^3 = \pi \times r^2 \times h$
   - Independent calculation modules in `src/lib/calculations/` isolated from database and UI.

3. **Inventory & Immutable Audit Ledger**
   - Cut timber and raw log categorization by wood species (*Teak/തേക്ക്*, *Anjili/ആഞ്ഞിലി*, *Mahogany*, etc.).
   - Stock adjustments with mandatory audit reason logging (`STOCK_IN`, `SALE`, `ADJUSTMENT_ADD`, `ADJUSTMENT_SUB`, `DAMAGED_LOST`, `SALE_RETURN`).
   - Automatic low-stock yard warnings.

4. **Customer Ledger & Dynamic Account Settlement**
   - Full customer directory with contact information, Kerala GSTIN, PAN, and address.
   - Dynamic outstanding due balance computation without mutable drift ($\sum \text{Billed} - \sum \text{Paid}$).

5. **Sales Engine & Atomic Multi-Item Checkout**
   - Customer snapshot preservation (historical integrity).
   - Real-time stock validation preventing sales exceeding yard inventory.
   - Automatic invoice numbering (`INV-0001`, `INV-0002`).
   - Intra-state (Kerala: CGST 9% + SGST 9%) vs Inter-state (IGST 18%) tax computation and mathematical rounding.
   - Atomic inventory quantity decrements with immutable `SALE` audit entries.

6. **Payment Processing & Outstanding Dues Management**
   - Multi-stage installments: Full payment, partial payments, pay later (₹0), and subsequent receipts.
   - Payment modes: Cash (*പണം*), UPI / GPay / PhonePe, Bank Transfer (NEFT/RTGS), Cheque.
   - Outstanding customer receivables dashboard.

7. **GST Tax Invoices & Printable A4 Layout**
   - Compliant Indian GST Tax Invoice with company profile, Kerala GSTIN (32), HSN codes (4407/4403), item volume (CFT), tax breakdown, and amount in words.
   - Print-ready layout (`@media print`) for A4 inkjet/laser printing and PDF export.

8. **Business Reports & Analytics Dashboard**
   - Stock Valuation Report by species.
   - Sales & Revenue Analysis with date range filters.
   - Payment Collections Breakdown by payment mode.
   - Stock Movement Inflow/Outflow Audit Ledger.
   - Real-time Executive KPI cards on the Home Dashboard.

---

## 🚀 Quick Start & Development

### 1. Installation
```bash
npm install
```

### 2. Environment Variables
Copy `.env.example` to `.env.local`, generate a private `AUTH_SECRET`, and set the initial shared login credentials before the first login:
```env
MONGODB_URI=mongodb://localhost:27017/timber_db
AUTH_SECRET=<random-secret-at-least-32-bytes>
INITIAL_ADMIN_USERNAME=<private-username>
INITIAL_ADMIN_PASSWORD=<private-password>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Run Development Server
```bash
npm run dev
```

### 4. Initial Business Login
On the first login, the app creates the shared account from `INITIAL_ADMIN_USERNAME` and `INITIAL_ADMIN_PASSWORD`. Once created, remove those two values from the runtime environment.

---

## 🧪 Testing & Build Verification

```bash
# Run all Vitest unit test suites
npm test

# Run TypeScript typecheck
npx tsc --noEmit

# Build production bundle
npm run build
```
