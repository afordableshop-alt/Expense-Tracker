import React, { useState } from 'react';
import { 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  Globe, 
  TrendingUp, 
  AlertCircle, 
  CheckSquare, 
  DollarSign, 
  Calendar, 
  Tag, 
  ArrowRight,
  Layers,
  Zap,
  RefreshCw
} from 'lucide-react';
import { Expense, RecurringBill, CategoryBudgets, MonthlySummaryResponse } from '../types';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage, WORLD_MAJOR_LANGUAGES } from '../context/LanguageContext';
import Insights from './Insights';

interface DrawdownMenuProps {
  expenses: Expense[];
  recurringBills: RecurringBill[];
  categoryBudgets: CategoryBudgets;
  onNavigateTab: (tab: string) => void;
  onDeleteExpense: (id: string) => void;
}

export default function DrawdownMenu({
  expenses,
  recurringBills,
  categoryBudgets,
  onNavigateTab,
  onDeleteExpense
}: DrawdownMenuProps) {
  const { selectedCurrency, currencies, convertAmount, formatAmount, refreshRates, isLoadingRates, ratesSource } = useCurrency();
  const { selectedLanguage, languages, changeLanguage, t } = useLanguage();
  const [activeSection, setActiveSection] = useState<'all' | 'summary' | 'forex' | 'mom' | 'bills' | 'bulk'>('all');

  // AI Monthly summary state
  const [summaryData, setSummaryData] = useState<MonthlySummaryResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const handleGenerateSummary = async () => {
    if (expenses.length === 0) return;
    setIsGenerating(true);
    setSummaryError(null);
    try {
      const res = await fetch('/api/monthly-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expenses,
          monthName: 'August',
          year: '2026'
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate monthly summary.');
      }
      setSummaryData(data.summary);
    } catch (err: any) {
      setSummaryError(err.message || 'Error generating monthly summary.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Find 3-day due soon bills
  const dueSoonBills = recurringBills
    .filter(b => b.isActive)
    .map(b => {
      const day = b.dueDay;
      const todayDate = new Date().getDate();
      let daysLeft = day - todayDate;
      if (daysLeft < 0) daysLeft += 30;
      return { ...b, daysLeft };
    })
    .filter(b => b.daysLeft <= 3)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  return (
    <div className="space-y-6" id="drawdown-menu-container">
      {/* Drawdown Menu Feature Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-950 text-white rounded-2xl p-6 shadow-xl border border-indigo-800/60 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 backdrop-blur-md shrink-0">
              <Layers className="h-6 w-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold text-white">Drawdown Feature Hub</h2>
                <span className="text-xxs px-2.5 py-0.5 rounded-full font-extrabold bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 uppercase tracking-wider">
                  Unified Module Menu
                </span>
              </div>
              <p className="text-xs text-indigo-200/80 mt-0.5">
                Consolidated drawer for AI summaries, live FX conversion, MoM trends, bill alerts & bulk workflows.
              </p>
            </div>
          </div>

          {/* Quick Filter Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 bg-white/10 p-2 rounded-xl border border-white/15 text-xs">
            <button
              onClick={() => setActiveSection('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeSection === 'all' ? 'bg-indigo-600 text-white shadow-xs' : 'text-indigo-200 hover:text-white'
              }`}
            >
              All Features
            </button>
            <button
              onClick={() => setActiveSection('summary')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeSection === 'summary' ? 'bg-indigo-600 text-white shadow-xs' : 'text-indigo-200 hover:text-white'
              }`}
            >
              AI Summary
            </button>
            <button
              onClick={() => setActiveSection('forex')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeSection === 'forex' ? 'bg-indigo-600 text-white shadow-xs' : 'text-indigo-200 hover:text-white'
              }`}
            >
              Live Forex
            </button>
            <button
              onClick={() => setActiveSection('mom')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeSection === 'mom' ? 'bg-indigo-600 text-white shadow-xs' : 'text-indigo-200 hover:text-white'
              }`}
            >
              MoM Trends
            </button>
            <button
              onClick={() => setActiveSection('bills')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeSection === 'bills' ? 'bg-indigo-600 text-white shadow-xs' : 'text-indigo-200 hover:text-white'
              }`}
            >
              3-Day Bills ({dueSoonBills.length})
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: Monthly Spending Summary */}
      {(activeSection === 'all' || activeSection === 'summary') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-slate-800 dark:text-white text-base">
                  Monthly Spending Summary (Gemini AI)
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Automated textual analysis of velocity, rhythm, and actionable optimizations
                </p>
              </div>
            </div>

            <button
              onClick={handleGenerateSummary}
              disabled={isGenerating || expenses.length === 0}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Sparkles className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Analyzing Month...' : 'Generate Textual Summary'}</span>
            </button>
          </div>

          {summaryError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs mb-4">
              {summaryError}
            </div>
          )}

          {summaryData ? (
            <div className="space-y-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                "{summaryData.narrativeSummary}"
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700">
                  <span className="font-bold text-slate-400 block uppercase tracking-wider text-xxs mb-1">Velocity</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{summaryData.spendingVelocity}</span>
                </div>
                <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700">
                  <span className="font-bold text-slate-400 block uppercase tracking-wider text-xxs mb-1">Key Advice</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{summaryData.monthlyActionableAdvice}</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Click "Generate Textual Summary" to review Gemini's deep monthly spending breakdown.</p>
          )}
        </div>
      )}

      {/* SECTION 2: Real-time FX Rates Hub */}
      {(activeSection === 'all' || activeSection === 'forex') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-slate-800 dark:text-white text-base">
                  Real-time Currency FX Rate Converter
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Live FX rates source: <strong className="text-slate-700 dark:text-slate-300 capitalize">{ratesSource} API</strong>
                </p>
              </div>
            </div>

            <button
              onClick={refreshRates}
              disabled={isLoadingRates}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingRates ? 'animate-spin text-emerald-600' : ''}`} />
              <span>Refresh Rates</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {currencies.map(c => (
              <div key={c.code} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800 text-center">
                <span className="text-lg mb-1 block">{c.flag}</span>
                <span className="text-xs font-bold text-slate-800 dark:text-white block">{c.code}</span>
                <span className="text-xxs font-mono text-indigo-600 dark:text-indigo-400 font-bold">1 USD = {c.rate.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: Month-over-Month Category Trend Chart */}
      {(activeSection === 'all' || activeSection === 'mom') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors">
          <Insights expenses={expenses} categoryBudgets={categoryBudgets} />
        </div>
      )}

      {/* SECTION 4: 3-Day Upcoming Recurring Bill Alerts */}
      {(activeSection === 'all' || activeSection === 'bills') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-800 dark:text-white text-base">
                Upcoming Bills (Due in 3 Days)
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">Proactive notification engine for active recurring subscriptions</p>
            </div>
          </div>

          {dueSoonBills.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {dueSoonBills.map(b => (
                <div key={b.id} className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-xs text-slate-800 dark:text-white block">{b.title}</span>
                    <span className="text-xxs text-amber-700 dark:text-amber-300 font-semibold">
                      Due in {b.daysLeft === 0 ? 'Today' : `${b.daysLeft} days`}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">{formatAmount(b.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No recurring bills are due in the next 3 days. All accounts in good standing!</p>
          )}
        </div>
      )}
    </div>
  );
}
