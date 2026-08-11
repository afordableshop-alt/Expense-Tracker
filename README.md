# TrackMyExp — Smart Expense & Liquidity Management Platform

**TrackMyExp** is a full-featured, privacy-focused web application for tracking personal and business expenses, managing category budgets, scheduling recurring bills, monitoring savings goals, and generating real-time AI liquidity insights.

---

## 🌐 Live Application Links

- **Production / Live Shared App URL**: [https://ais-pre-wkuqus4ethvuccwmzpnlha-435406976630.europe-west3.run.app](https://ais-pre-wkuqus4ethvuccwmzpnlha-435406976630.europe-west3.run.app)
- **Development App URL**: [https://ais-dev-wkuqus4ethvuccwmzpnlha-435406976630.europe-west3.run.app](https://ais-dev-wkuqus4ethvuccwmzpnlha-435406976630.europe-west3.run.app)

---

## 🌟 Key Features & Capabilities

- **📊 Interactive Dashboard & Daily Digest**:
  - **Daily Digest Component**: Real-time summary of today's spending vs. recommended daily allowance target with progress gauges and instant action buttons.
  - **Live Exchange Rate Ticker**: Real-time currency conversion rates (USD, EUR, GBP, JPY, CAD, AUD, CHF, INR).
  - **Financial Visualizations**: Category spending distribution, monthly velocity bar charts, and net liquid status powered by Recharts.

- **🧾 Advanced Expense Logging**:
  - **Receipt OCR Scanner**: Extract merchant name, date, total amount, and line items directly from receipt photo attachments using AI vision.
  - **Voice Expense Entry**: Natural speech recognition for logging expenses hands-free.
  - **Bulk CSV Importer**: Drag and drop bank statements with customizable column mapping.
  - **Quick Add & Manual Form**: Rich itemized forms supporting tax deduction tags, custom categories, payment methods, and notes.

- **🔍 All Expenses Hub**:
  - **Instant Search Bar**: Filter transactions instantly by title, store, tags, or notes.
  - **Category & Payment Filter Dropdowns**: Filter expenses by specific category or payment method.
  - **Receipt Attachment Gallery**: Preview high-resolution uploaded receipt thumbnails in a modal view.
  - **Inline Editing & Removal**: Edit transaction details or delete records with immediate local state updates.

- **🎯 Financial Planning Tools**:
  - **Category Budget Targets**: Visual progress gauges per category with warning thresholds (80% / 100%).
  - **Recurring Bills & Subscriptions**: Track subscription cycles, due date countdowns, and automated reminders.
  - **Savings Goals**: Track targeted savings progress for emergency funds, vacations, or debt payoff.
  - **AI Financial Insights**: Smart automated analysis on spending habits, recurring leakages, and savings opportunities.

- **🌐 Internationalization, Regional Settings & Currencies**:
  - **Regional Default Setting**: Primary cloud processing default set to `europe-west1` (Belgium).
  - **Multi-language support**: English, Spanish, French, German, Chinese, Japanese, Arabic, Hindi, Portuguese.
  - **Configurable Currency**: Primary currency symbol and live conversion display matrix.

- **🛡️ Admin Control Hub**:
  - **Passcode Authentication**: Master PIN lock screen (Default PIN: `1234` or `admin`) for administrative access.
  - **System Telemetry & Performance**: Live memory consumption, cache hit ratios, and microservice status monitors.
  - **User Feedback Inbox & Moderation**: Search, review, filter, assign status, and add internal notes to feedback submitted from the application footer.
  - **Feature Flag Matrix**: Toggle runtime features live (Voice AI, OCR Scanner, Live Ticker, Maintenance Mode).
  - **Terminal Audit Logging**: Live activity stream capturing administrative purges, status changes, and snapshot exports.
  - **Data Snapshots & Factory Recovery**: One-click full system JSON backups and emergency reset triggers.

- **💾 Privacy & Data Export**:
  - **100% Client-Side Privacy**: Data is persisted securely in local browser storage (`localStorage`).
  - **Data Export**: Export records to CSV, Google Sheets format, or printable PDF summaries.
  - **Interactive Application Footer**: Includes a live operational status indicator, quick tab navigation, and an interactive rating & feedback box.

---

## 🛠️ Project Dependencies & Tech Stack

### Framework & Runtime
- **React**: `19.0.1` — UI rendering library
- **TypeScript**: `~5.8.2` — Type-safe client and server codebase
- **Node.js & Express**: `^4.21.2` — Backend API proxy server
- **Vite**: `^6.2.3` — High-performance frontend build tool

### Core Dependencies (`package.json`)

| Package Name | Version | Purpose |
| :--- | :--- | :--- |
| `@google/genai` | `^2.4.0` | Official Google Gemini AI SDK for server-side intelligence & receipt analysis |
| `@tailwindcss/vite` | `^4.1.14` | Vite plugin for Tailwind CSS v4 |
| `@vitejs/plugin-react` | `^5.0.4` | Official React plugin for Vite |
| `dotenv` | `^17.2.3` | Environment variable loader |
| `express` | `^4.21.2` | Express HTTP server for backend proxying & static serving |
| `lucide-react` | `^0.546.0` | Icon library for UI visual design |
| `motion` | `^12.23.24` | Animation engine for smooth route and modal transitions |
| `multer` | `^2.2.0` | Multipart file upload middleware for receipt image processing |
| `react` | `^19.0.1` | React library |
| `react-dom` | `^19.0.1` | React DOM bindings |
| `recharts` | `^3.9.2` | Data visualization charts (Pie, Bar, Line) |
| `vite` | `^6.2.3` | Development server and bundler |

### Dev Dependencies (`package.json`)

| Package Name | Version | Purpose |
| :--- | :--- | :--- |
| `@types/express` | `^4.17.21` | Express TypeScript type definitions |
| `@types/multer` | `^2.2.0` | Multer TypeScript type definitions |
| `@types/node` | `^22.14.0` | Node.js runtime type definitions |
| `autoprefixer` | `^10.4.21` | PostCSS plugin to parse CSS and add vendor prefixes |
| `esbuild` | `^0.25.0` | Ultra-fast TypeScript server bundler for CJS output |
| `tailwindcss` | `^4.1.14` | Utility-first CSS framework |
| `tsx` | `^4.21.0` | TypeScript execution engine for development server (`server.ts`) |
| `typescript` | `~5.8.2` | TypeScript compiler |

---

## ⚙️ Environment Variables

Create a `.env` file at the project root (see `.env.example`):

```env
# Optional Gemini API key for server-side AI receipt scanning and insights
GEMINI_API_KEY=your_gemini_api_key_here
```

---

## 💻 Local Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/trackmyexp.git
   cd trackmyexp
   ```

2. **Install all dependencies**:
   ```bash
   npm install
   ```

3. **Run the local development server**:
   ```bash
   npm run dev
   ```
   The application will start on `http://localhost:3000`.

4. **Verify TypeScript & Linting**:
   ```bash
   npm run lint
   ```

---

## 📦 Production Build & Deployment

To build and run the production application:

1. **Compile client and bundle server**:
   ```bash
   npm run build
   ```
   *This builds static client assets in `dist/` via Vite and bundles `server.ts` into CommonJS `dist/server.cjs` via `esbuild`.*

2. **Start the production server**:
   ```bash
   npm start
   ```

---

## 📄 License & Data Privacy Statement

TrackMyExp is licensed under the MIT License. All financial transactions, receipt images, and category budgets remain encrypted in the client's local browser storage (`localStorage`) and are never stored on unauthenticated external database servers.
