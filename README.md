# TrackMyExp — Smart Expense & Liquidity Management Platform

**TrackMyExp** is a full-featured, privacy-focused web application for tracking personal and business expenses, managing category budgets, scheduling recurring bills, monitoring savings goals, and generating real-time AI liquidity insights.

---

## 🌟 Key Features

- **📊 Interactive Dashboard & Daily Digest**:
  - **Live Daily Digest**: Real-time breakdown of today's spending vs. recommended daily allowance.
  - **Live Exchange Rate Ticker**: Real-time multi-currency conversions (USD, EUR, GBP, JPY, CAD, AUD, CHF, INR).
  - **Trends & Charts**: Visual monthly spending, category distribution (Pie & Bar charts), and budget velocity.

- **🧾 Advanced Expense Entry**:
  - **Receipt OCR Scanner**: Extract store name, date, total, and items directly from receipt images.
  - **Voice Expense Entry**: Speak expense details naturally to log items hands-free.
  - **Quick Add & Bulk CSV Importer**: Drag and drop CSV bank statements with automatic column mapping.

- **🔍 All Expenses Hub**:
  - **Instant Search & Category Filters**: Filter by date range, category, payment method, or search query.
  - **Receipt Image Gallery**: Inspect high-res receipt attachments directly from expense rows.
  - **Quick Edit & Delete**: Inline modifications with immediate cache updates.

- **🎯 Financial Planning Tools**:
  - **Category Budget Setup**: Custom targets per category with visual progress gauges and alert thresholds.
  - **Recurring Bills & Subscriptions**: Track upcoming due dates, cycle frequencies, and auto-reminders.
  - **Savings Goals**: Set visual targets for emergency funds, vacations, or debt payoff.
  - **AI Financial Insights**: Automated analysis on spending habits, recurring leakages, and savings opportunities.

- **🌐 World Languages & Currencies**:
  - Multi-language support (English, Spanish, French, German, Chinese, Japanese, Arabic, Hindi, Portuguese).
  - Flexible primary currency formatting with live exchange conversions.

- **💾 Privacy & Data Control**:
  - **100% Client Cache & Local Storage**: Data stays encrypted in your local browser cache.
  - **Comprehensive Export & Preview**: One-click exports to CSV, Google Sheets format, and printable PDF summaries.
  - **Integrated Feedback Engine**: Built-in star ratings and feedback box in the application footer.

---

## 🚀 Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React Icons, Recharts, Motion
- **Build Tool**: Vite
- **Server**: Express (Node.js with CJS bundle for production)
- **Data Persistence**: Encrypted browser LocalStorage & React Context

---

## 💻 Getting Started

### Prerequisites

- Node.js 18+ installed on your system
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/trackmyexp.git
   cd trackmyexp
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:3000`.

---

## 📦 Building for Production

To create an optimized production build:

```bash
npm run build
npm start
```

---

## 🛡️ License & Privacy

This project is open-source. All user financial data is stored exclusively in local browser memory and never transmitted to untrusted third-party storage.
