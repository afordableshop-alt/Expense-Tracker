import React, { useState } from 'react';
import { DollarSign, FileText, Calendar, Receipt, TrendingUp, Sparkles, Target, Edit2, Check, X, AlertTriangle, Repeat, PiggyBank, ArrowUpRight, Plus, Mic, Camera, Coins, AlertCircle, PlusCircle, PieChart as PieChartLucide, Sliders } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Expense, ExpenseCategory, CategoryBudgets, RecurringBill, SavingsGoal } from '../types';
import { useCurrency } from '../context/CurrencyContext';
import { DEFAULT_CATEGORY_BUDGETS } from './BudgetSetup';

import { MonthlySummaryResponse } from '../types';
import DailyDigest from './DailyDigest';

interface DashboardProps {
  expenses: Expense[];
  categoryBudgets?: CategoryBudgets;
  recurringBills?: RecurringBill[];
  savingsGoals?: SavingsGoal[];
  onNavigateTab?: (tab: 'dashboard' | 'budgets' | 'recurring' | 'savings' | 'insights' | 'add' | 'list') => void;
  onAddExpense?: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Food & Dining': '#6366f1', // Indigo
  'Transportation': '#f59e0b', // Amber
  'Utilities & Bills': '#ef4444', // Red
  'Shopping & Retail': '#ec4899', // Pink
  'Entertainment': '#10b981', // Emerald
  'Healthcare & Medical': '#06b6d4', // Cyan
  'Other': '#64748b' // Slate
};

export default function Dashboard({ expenses, categoryBudgets, recurringBills = [], savingsGoals = [], onNavigateTab, onAddExpense }: DashboardProps) {
  const { selectedCurrency, currencies, convertAmount, formatAmount, lastUpdated, isFluctuating, toggleFluctuation } = useCurrency();
  
  // Quick FAB & Manual Modal states
  const [fabOpen, setFabOpen] = useState(false);
  const [quickManualModalOpen, setQuickManualModalOpen] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickCategory, setQuickCategory] = useState<ExpenseCategory>('Food & Dining');

  // Budget goal state inside Dashboard component (persisted with local storage)
  const [budgetGoal, setBudgetGoal] = React.useState<number>(() => {
    const saved = localStorage.getItem('expenses_monthly_budget_goal');
    if (saved) {
      const parsed = parseFloat(saved);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    return 1000; // Default budget goal
  });

  const [isEditingGoal, setIsEditingGoal] = React.useState(false);
  const [goalInputValue, setGoalInputValue] = React.useState(budgetGoal.toString());

  // Monthly Spending Summary (Gemini Textual Analysis)
  const [monthlySummary, setMonthlySummary] = useState<MonthlySummaryResponse | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const generateMonthlySummary = async () => {
    if (expenses.length === 0) return;
    setIsGeneratingSummary(true);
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
        throw new Error(data.error || 'Failed to generate monthly textual spending summary.');
      }
      setMonthlySummary(data.summary);
    } catch (err: any) {
      console.error('Monthly Summary error:', err);
      setSummaryError(err.message || 'Error generating textual analysis.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  React.useEffect(() => {
    if (expenses.length > 0 && !monthlySummary && !isGeneratingSummary) {
      generateMonthlySummary();
    }
  }, [expenses.length]);

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(goalInputValue);
    if (!isNaN(val) && val > 0) {
      setBudgetGoal(val);
      localStorage.setItem('expenses_monthly_budget_goal', val.toString());
      setIsEditingGoal(false);
    }
  };

  // 1. Calculate main metrics
  const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const receiptsCount = expenses.filter(exp => exp.type === 'receipt').length;
  const billsCount = expenses.filter(exp => exp.type === 'bill').length;
  const aiScannedCount = expenses.filter(exp => exp.type === 'receipt' || exp.type === 'bill' || exp.type === 'voice' || exp.type === 'text-command').length;

  // Calculate recurring bills monthly outflow
  const activeRecurringMonthly = recurringBills
    .filter(b => b.isActive)
    .reduce((sum, bill) => {
      if (bill.frequency === 'monthly') return sum + bill.amount;
      if (bill.frequency === 'yearly') return sum + (bill.amount / 12);
      if (bill.frequency === 'weekly') return sum + (bill.amount * 4.33);
      return sum + bill.amount;
    }, 0);

  // 3-Day Due Soon Recurring Bills Calculation
  const getDaysUntilDue = (dueDay: number) => {
    const now = new Date();
    const todayDate = now.getDate();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    let target = new Date(year, month, dueDay);
    if (dueDay < todayDate) {
      target = new Date(year, month + 1, dueDay);
    }
    const diffMs = target.getTime() - new Date(year, month, todayDate).getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const dueSoonBills = recurringBills
    .filter(b => b.isActive)
    .map(b => ({
      ...b,
      daysLeft: getDaysUntilDue(b.dueDay)
    }))
    .filter(b => b.daysLeft >= 0 && b.daysLeft <= 3)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  // Net Disposable Income Projection = Current Total Savings - Upcoming Monthly Recurring Bills
  const totalSavings = savingsGoals.reduce((sum, goal) => sum + goal.currentAmount, 0);
  const netDisposableIncomeProjection = totalSavings - activeRecurringMonthly;

  // Projected upcoming month outflow = total current month spend + recurring commitments
  const upcomingMonthProjection = totalSpent + activeRecurringMonthly;

  const remainingBudget = budgetGoal - totalSpent;
  const percentUsed = budgetGoal > 0 ? (totalSpent / budgetGoal) * 100 : 0;
  const percentUsedClamped = Math.min(100, Math.max(0, percentUsed));

  // 2. Prepare Category Breakdown Data for Pie Chart
  const categoryTotals = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<ExpenseCategory, number>);

  const pieChartData = Object.entries(categoryTotals).map(([name, value]) => ({
    name: name as ExpenseCategory,
    value: parseFloat(convertAmount(value).toFixed(2))
  })).sort((a, b) => b.value - a.value);

  // 3. Prepare continuous 30-day spending trend over the last 30 calendar days
  const dailyTotals = expenses.reduce((acc, exp) => {
    const dateLabel = exp.date;
    acc[dateLabel] = (acc[dateLabel] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 29);

  const thirtyDayTrendData = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(thirtyDaysAgo);
    d.setDate(thirtyDaysAgo.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const dayAmount = dailyTotals[dateStr] || 0;
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    thirtyDayTrendData.push({
      fullDate: dateStr,
      date: label,
      amount: parseFloat(convertAmount(dayAmount).toFixed(2))
    });
  }

  return (
    <div className="space-y-6" id="dashboard-module">
      {/* Daily Digest Component - Summary of Today's Expenses & Budget Status */}
      <DailyDigest
        expenses={expenses}
        monthlyBudgetGoal={budgetGoal}
        categoryBudgets={categoryBudgets}
        onNavigateTab={onNavigateTab}
        onQuickAdd={() => setQuickManualModalOpen(true)}
      />

      {/* Live Exchange Rates Ticker */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors duration-300">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isFluctuating ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isFluctuating ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Simulated Real-Time Forex Rates</span>
          <span className="text-xxs text-slate-400 dark:text-slate-500">
            Last updated: {lastUpdated.toLocaleTimeString()} 
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono justify-center sm:justify-end">
          {currencies.filter(c => c.code !== 'USD').map(curr => (
            <div key={curr.code} className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-100/80 dark:border-slate-800 transition-colors">
              <span>{curr.flag}</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">1 USD =</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-bold">{curr.rate.toFixed(2)}</span>
              <span className="text-slate-400 dark:text-slate-500 text-xxs">{curr.code}</span>
            </div>
          ))}
          <button
            onClick={toggleFluctuation}
            className={`text-xxs font-sans px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
              isFluctuating 
                ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/30 hover:bg-amber-100/80 dark:hover:bg-amber-950/40' 
                : 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/30 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/40'
            }`}
          >
            {isFluctuating ? 'Pause Live' : 'Resume Live'}
          </button>
        </div>
      </div>

      {/* 3-Day Due Soon Recurring Bills Warning Banner */}
      {dueSoonBills.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0 shadow-2xs">
              <AlertCircle className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs uppercase tracking-wider text-amber-800 dark:text-amber-300">Upcoming Bill Warning</span>
                <span className="px-2 py-0.5 rounded-full text-xxs font-extrabold bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100">
                  {dueSoonBills.length} Due in 3 Days
                </span>
              </div>
              <p className="text-xxs text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                {dueSoonBills.map(b => `${b.title} (${formatAmount(b.amount)}) in ${b.daysLeft === 0 ? 'Today' : `${b.daysLeft}d`}`).join(' • ')}
              </p>
            </div>
          </div>
          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('recurring')}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xxs font-semibold shadow-xs transition-all cursor-pointer shrink-0"
            >
              Manage Bills
            </button>
          )}
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Spend */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex items-center gap-3 shadow-xs transition-colors duration-300">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xxs font-semibold text-slate-400 block uppercase tracking-wider">Total Spent</span>
            <span className="font-display text-xl font-bold text-slate-800 dark:text-white" id="total-spent-count">
              {formatAmount(totalSpent)}
            </span>
          </div>
        </div>

        {/* Projected Upcoming Month Outflow */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex items-center gap-3 shadow-xs transition-colors duration-300">
          <div className="w-11 h-11 rounded-xl bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
            <Repeat className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xxs font-semibold text-slate-400 block uppercase tracking-wider">Next Month Projection</span>
            <span className="font-display text-xl font-bold text-slate-800 dark:text-white">
              {formatAmount(upcomingMonthProjection)}
            </span>
          </div>
        </div>

        {/* Disposable Income Projection Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 p-4 flex items-center gap-3 shadow-xs transition-colors duration-300 relative overflow-hidden">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            netDisposableIncomeProjection >= 0 
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' 
              : 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
          }`}>
            <Coins className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xxs font-semibold text-slate-400 block uppercase tracking-wider truncate">Disposable Income</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                netDisposableIncomeProjection >= 0 ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
              }`}>
                {netDisposableIncomeProjection >= 0 ? '+Liquidity' : '-Deficit'}
              </span>
            </div>
            <span className="font-display text-xl font-bold text-slate-800 dark:text-white block truncate">
              {formatAmount(netDisposableIncomeProjection)}
            </span>
          </div>
        </div>

        {/* AI Scans */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex items-center gap-3 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xxs font-semibold text-slate-400 block uppercase tracking-wider">AI Transactions</span>
            <span className="font-display text-xl font-bold text-slate-800 dark:text-white">
              {aiScannedCount} <span className="text-xxs font-normal text-slate-400">records</span>
            </span>
          </div>
        </div>

        {/* Receipts processed */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex items-center gap-3 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xxs font-semibold text-slate-400 block uppercase tracking-wider">Scanned Receipts</span>
            <span className="font-display text-xl font-bold text-slate-800 dark:text-white">
              {receiptsCount} <span className="text-xxs font-normal text-slate-400">uploaded</span>
            </span>
          </div>
        </div>

        {/* Savings Goals Total */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex items-center gap-3 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <PiggyBank className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xxs font-semibold text-slate-400 block uppercase tracking-wider">Total Savings</span>
            <span className="font-display text-xl font-bold text-slate-800 dark:text-white">
              {formatAmount(totalSavings)}
            </span>
          </div>
        </div>
      </div>

      {/* Gemini Monthly Spending Narrative Summary Card */}
      <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md border border-indigo-800/50 relative overflow-hidden" id="monthly-textual-summary-card">
        {/* Subtle background glow decorative elements */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 backdrop-blur-md">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-semibold text-white text-base">Monthly Spending Analysis</h3>
                <span className="text-xxs px-2 py-0.5 rounded-full font-extrabold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 uppercase tracking-wider">
                  Gemini AI Executive Summary
                </span>
              </div>
              <p className="text-xs text-indigo-200/80">AI-generated narrative breakdown of current month spending velocity & patterns</p>
            </div>
          </div>

          <button
            onClick={generateMonthlySummary}
            disabled={isGeneratingSummary || expenses.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50 self-start sm:self-auto shrink-0 border border-indigo-400/40"
          >
            <Sparkles className={`h-3.5 w-3.5 ${isGeneratingSummary ? 'animate-spin' : ''}`} />
            <span>{isGeneratingSummary ? 'Analyzing Month...' : 'Re-Analyze Month'}</span>
          </button>
        </div>

        {summaryError && (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs mb-4 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{summaryError}</span>
          </div>
        )}

        {isGeneratingSummary && !monthlySummary && (
          <div className="py-8 text-center text-indigo-200/90 text-xs flex flex-col items-center gap-2 animate-pulse">
            <Sparkles className="h-6 w-6 text-indigo-300 animate-spin" />
            <span>Gemini AI is reviewing all monthly receipts, bills, and category velocity...</span>
          </div>
        )}

        {monthlySummary && (
          <div className="space-y-4 relative z-10 animate-in fade-in duration-300">
            {/* Narrative text paragraph */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <p className="text-sm leading-relaxed text-indigo-100 font-medium">
                "{monthlySummary.narrativeSummary}"
              </p>
            </div>

            {/* Velocity & Actionable Advice Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-xxs font-bold uppercase tracking-wider text-indigo-300 block mb-1">Spending Velocity</span>
                <span className="text-xs font-semibold text-white bg-indigo-500/30 px-2.5 py-1 rounded-lg border border-indigo-400/30 inline-block">
                  ⚡ {monthlySummary.spendingVelocity}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30">
                <span className="text-xxs font-bold uppercase tracking-wider text-emerald-300 block mb-1">Key Monthly Takeaway</span>
                <p className="text-xs text-emerald-100 leading-snug">
                  💡 {monthlySummary.monthlyActionableAdvice}
                </p>
              </div>
            </div>

            {/* Weekly Breakdown Chips */}
            {monthlySummary.weeklyBreakdown && monthlySummary.weeklyBreakdown.length > 0 && (
              <div>
                <span className="text-xxs font-bold uppercase tracking-wider text-indigo-300 block mb-2">Weekly Spending Rhythm:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {monthlySummary.weeklyBreakdown.map((w, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <div className="flex items-center justify-between text-xxs text-indigo-200 font-semibold mb-1">
                        <span>{w.weekLabel}</span>
                        <span className="text-white font-bold">{formatAmount(w.totalSpent)}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 line-clamp-2 leading-tight">{w.keyInsight}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs" id="budget-progress-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-800 text-base">Monthly Spending Limit</h3>
              <p className="text-xs text-slate-400">Track and optimize your monthly budget boundaries</p>
            </div>
          </div>

          {/* Budget Setting Input Form / Edit toggle */}
          {isEditingGoal ? (
            <form onSubmit={handleSaveGoal} className="flex items-center gap-2 animate-in fade-in duration-200">
              <div className="relative">
                <span className="absolute left-2.5 top-1 text-xs text-slate-400 font-semibold">$</span>
                <input
                  type="number"
                  step="10"
                  required
                  min="1"
                  value={goalInputValue}
                  onChange={(e) => setGoalInputValue(e.target.value)}
                  className="w-28 pl-6 pr-2 py-1 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  placeholder="e.g. 1000"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="p-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-all cursor-pointer"
                title="Save Limit"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setGoalInputValue(budgetGoal.toString());
                  setIsEditingGoal(false);
                }}
                className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all cursor-pointer"
                title="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button
              onClick={() => {
                setGoalInputValue(budgetGoal.toString());
                setIsEditingGoal(true);
              }}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 px-3 py-1.5 rounded-xl transition-all font-medium cursor-pointer"
            >
              <Edit2 className="h-3.5 w-3.5" />
              Set Spending Goal
            </button>
          )}
        </div>

        {/* Budget stats grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-3">
            <span className="text-xxs text-slate-400 uppercase tracking-wider font-semibold block mb-0.5">Allocated Budget</span>
            <span className="text-sm font-bold text-slate-700">{formatAmount(budgetGoal)}</span>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-3">
            <span className="text-xxs text-slate-400 uppercase tracking-wider font-semibold block mb-0.5">Consumed</span>
            <span className={`text-sm font-bold ${percentUsed >= 100 ? 'text-rose-600' : 'text-slate-700'}`}>
              {formatAmount(totalSpent)} ({percentUsed.toFixed(1)}%)
            </span>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-3">
            <span className="text-xxs text-slate-400 uppercase tracking-wider font-semibold block mb-0.5">Remaining Status</span>
            <span className={`text-sm font-bold flex items-center gap-1 ${remainingBudget < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {remainingBudget < 0 ? (
                <>Over by {formatAmount(Math.abs(remainingBudget))}</>
              ) : (
                <>{formatAmount(remainingBudget)} Free</>
              )}
            </span>
          </div>
        </div>

        {/* Progress bar container */}
        <div className="space-y-2">
          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden relative">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                percentUsed >= 100
                  ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                  : percentUsed >= 75
                  ? 'bg-amber-500'
                  : 'bg-indigo-600'
              }`}
              style={{ width: `${percentUsedClamped}%` }}
            />
          </div>

          {/* AI Coach recommendation based on progress */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
            {percentUsed >= 100 ? (
              <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100 w-full">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span><strong className="font-semibold">Budget warning:</strong> You have exceeded your designated limit by {formatAmount(Math.abs(remainingBudget))}. Plan non-essential limits or consider manual auditing.</span>
              </div>
            ) : percentUsed >= 75 ? (
              <div className="flex items-center gap-1.5 text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-100 w-full">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span><strong className="font-semibold">Moderation recommended:</strong> You've consumed {percentUsed.toFixed(0)}% of your limit. Keep non-essentials in moderation for the remainder of the interval.</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-slate-600 bg-indigo-50/40 px-3 py-1.5 rounded-xl border border-indigo-100/30 w-full">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span><strong className="font-semibold">AI Budget Coach:</strong> Spend optimized! You are fully within your financial target bounds with {formatAmount(remainingBudget)} remaining.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Budget Radial Overview Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors duration-300" id="category-budget-overview-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
              <PieChartLucide className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-800 dark:text-white text-base flex items-center gap-2">
                Budget Overview
                <span className="text-xxs px-2 py-0.5 rounded-full font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900">
                  Radial Progress
                </span>
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">Real-time category spending relative to assigned monthly budgets</p>
            </div>
          </div>

          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('budgets')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-all cursor-pointer self-start sm:self-auto"
              id="btn-navigate-budgets"
            >
              <Sliders className="h-3.5 w-3.5 text-indigo-500" />
              <span>Customize Budgets</span>
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </button>
          )}
        </div>

        {/* Category Radial Progress Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {(['Food & Dining', 'Transportation', 'Utilities & Bills', 'Shopping & Retail', 'Entertainment', 'Healthcare & Medical', 'Other'] as ExpenseCategory[]).map((cat) => {
            const budget = categoryBudgets?.[cat] ?? DEFAULT_CATEGORY_BUDGETS[cat] ?? 200;
            const spent = categoryTotals[cat] || 0;
            const percent = budget > 0 ? (spent / budget) * 100 : 0;
            const clampedPercent = Math.min(100, Math.max(0, percent));
            
            // Circumference for radius r=24: 2 * Math.PI * 24 = 150.796
            const radius = 24;
            const circumference = 150.8;
            const strokeDashoffset = circumference - (clampedPercent / 100) * circumference;

            const isOver = spent > budget;
            const isNearLimit = !isOver && percent >= 80;

            const strokeColor = isOver
              ? '#ef4444' // Rose
              : isNearLimit
              ? '#f59e0b' // Amber
              : CATEGORY_COLORS[cat] || '#6366f1';

            return (
              <div 
                key={cat} 
                className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-3.5 flex flex-col items-center text-center shadow-2xs hover:shadow-xs hover:border-indigo-200 dark:hover:border-slate-700 transition-all group"
              >
                {/* SVG Radial Bar */}
                <div className="relative w-16 h-16 mb-2 flex items-center justify-center">
                  <svg className="w-16 h-16 transform -rotate-90">
                    <circle
                      cx="32"
                      cy="32"
                      r={radius}
                      className="stroke-slate-200 dark:stroke-slate-700"
                      strokeWidth="5"
                      fill="transparent"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={radius}
                      stroke={strokeColor}
                      strokeWidth="5"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className={`font-display font-extrabold text-xs ${isOver ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-white'}`}>
                      {Math.round(percent)}%
                    </span>
                  </div>
                </div>

                {/* Info Labels */}
                <div className="w-full">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
                    <span className="text-xxs font-bold text-slate-800 dark:text-slate-200 truncate">{cat}</span>
                  </div>

                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {formatAmount(spent)}
                  </div>
                  <div className="text-[9px] text-slate-400 dark:text-slate-500 font-medium">
                    of {formatAmount(budget)}
                  </div>

                  {/* Status Pill */}
                  <div className="mt-1.5">
                    {isOver ? (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 border border-rose-200/60 dark:border-rose-900/60 block truncate">
                        +{formatAmount(spent - budget)}
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-900/60 block truncate">
                        {formatAmount(budget - spent)} left
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Category breakdown (Pie Chart) */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs lg:col-span-2 flex flex-col">
          <h3 className="font-display font-semibold text-slate-800 mb-1 flex items-center gap-2">
            Category Allocation
          </h3>
          <p className="text-xs text-slate-400 mb-6">Where your money goes across categorizations.</p>

          <div className="flex-1 min-h-[260px] flex items-center justify-center">
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name as ExpenseCategory] || '#888888'} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: any) => {
                      const convertedTotal = convertAmount(totalSpent);
                      const percent = convertedTotal > 0 ? (parseFloat(value) / convertedTotal) * 100 : 0;
                      const formattedValue = selectedCurrency.code === 'JPY'
                        ? `${selectedCurrency.symbol}${Math.round(parseFloat(value)).toLocaleString('en-US')}`
                        : `${selectedCurrency.symbol}${parseFloat(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                      return [formattedValue, 'Spent'];
                    }} 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', fontFamily: 'Inter' }}
                  />
                  <Legend 
                    layout="horizontal" 
                    verticalAlign="bottom" 
                    align="center"
                    iconSize={8}
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px', fontFamily: 'Inter', paddingTop: '15px' }}
                    formatter={(value) => {
                      const item = pieChartData.find(d => d.name === value);
                      const convertedTotal = convertAmount(totalSpent);
                      const percentage = item && convertedTotal > 0 ? (item.value / convertedTotal) * 100 : 0;
                      return `${value} (${percentage.toFixed(1)}%)`;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-400 text-xs py-10">
                No expense data recorded yet. Fill details to render allocation.
              </div>
            )}
          </div>
        </div>

        {/* Spending Trends (Area Chart - Last 30 Days) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs lg:col-span-3 flex flex-col transition-colors duration-300">
          <div className="flex justify-between items-start mb-1">
            <h3 className="font-display font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              Spending Trends (30 Days)
            </h3>
            <span className="flex items-center gap-1 text-xxs font-semibold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/40">
              <TrendingUp className="h-3 w-3" />
              30-Day Outflow Timeline
            </span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">Continuous daily spending pattern over the past 30 days.</p>

          <div className="flex-1 min-h-[260px]">
            {thirtyDayTrendData.some(d => d.amount > 0) ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={thirtyDayTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" className="dark:stroke-slate-800" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#94a3b8" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    dy={10}
                    interval={3}
                  />
                  <YAxis 
                    stroke="#94a3b8" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => `${selectedCurrency.symbol}${val}`}
                  />
                  <Tooltip 
                    formatter={(value: any) => [`${selectedCurrency.symbol}${value}`, 'Outflow']} 
                    labelFormatter={(label, items) => {
                      const item = items && items[0] ? items[0].payload : null;
                      return item ? `Date: ${item.fullDate}` : `Day: ${label}`;
                    }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontFamily: 'Inter' }}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSpend)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-400 dark:text-slate-500 text-xs py-10 flex flex-col items-center justify-center h-full">
                No 30-day expense data recorded yet. Add transactions to plot trends.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Budgets Visual Progress Bars directly in Dashboard */}
      {categoryBudgets && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors duration-300">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                <Target className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Category Budget Progress Tracker
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">Live comparison of category outlay vs allocated monthly limits.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(categoryBudgets).map(([cat, limit]) => {
              const categoryKey = cat as ExpenseCategory;
              const actual = categoryTotals[categoryKey] || 0;
              const pct = limit > 0 ? (actual / limit) * 100 : 0;

              let barColor = 'bg-indigo-600 dark:bg-indigo-500';
              let badgeBg = 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/40';

              if (pct >= 100) {
                barColor = 'bg-rose-500';
                badgeBg = 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/40';
              } else if (pct >= 80) {
                barColor = 'bg-amber-500';
                badgeBg = 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/40';
              }

              return (
                <div key={cat} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex items-center justify-between mb-1.5 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{cat}</span>
                    <span className={`text-xxs px-2 py-0.5 rounded-full border font-bold ${badgeBg}`}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xxs text-slate-500 dark:text-slate-400 mb-2">
                    <span>Spent: <strong className="text-slate-700 dark:text-slate-200">{formatAmount(actual)}</strong></span>
                    <span>Limit: <strong className="text-slate-700 dark:text-slate-200">{formatAmount(limit)}</strong></span>
                  </div>

                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className={`h-full transition-all duration-500 ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Action Button (FAB) with Speed Dial Menu */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3" id="dashboard-fab-container">
        {fabOpen && (
          <div className="flex flex-col items-end gap-2 mb-2 animate-in slide-in-from-bottom-3 duration-200">
            {/* Option 1: Quick Voice Note */}
            <button
              onClick={() => {
                setFabOpen(false);
                if (onNavigateTab) onNavigateTab('add');
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-lg border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer group transition-all"
              id="fab-btn-voice"
            >
              <span className="text-xxs text-slate-500 dark:text-slate-400 group-hover:text-indigo-600">Dictate Voice Note</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Mic className="h-4 w-4" />
              </div>
            </button>

            {/* Option 2: Scan Receipt */}
            <button
              onClick={() => {
                setFabOpen(false);
                if (onNavigateTab) onNavigateTab('add');
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-lg border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer group transition-all"
              id="fab-btn-scan"
            >
              <span className="text-xxs text-slate-500 dark:text-slate-400 group-hover:text-emerald-600">Scan Receipt Document</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Camera className="h-4 w-4" />
              </div>
            </button>

            {/* Option 3: Quick Manual Entry */}
            <button
              onClick={() => {
                setFabOpen(false);
                setQuickManualModalOpen(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-lg border border-slate-200 dark:border-slate-700 hover:bg-violet-50 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer group transition-all"
              id="fab-btn-manual"
            >
              <span className="text-xxs text-slate-500 dark:text-slate-400 group-hover:text-violet-600">Quick Manual Entry</span>
              <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <PlusCircle className="h-4 w-4" />
              </div>
            </button>
          </div>
        )}

        <button
          onClick={() => setFabOpen(!fabOpen)}
          className={`w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center transition-all cursor-pointer ${
            fabOpen
              ? 'bg-slate-800 dark:bg-slate-700 rotate-45'
              : 'bg-indigo-600 hover:bg-indigo-700 hover:scale-105 active:scale-95'
          }`}
          title="Quick Add Menu"
          id="fab-main-trigger"
        >
          <Plus className="h-6 w-6" />
        </button>
      </div>

      {/* Quick Manual Entry Overlay Modal */}
      {quickManualModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-slate-800 dark:text-white text-base flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-indigo-600" />
                Quick Log Expense
              </h3>
              <button
                onClick={() => setQuickManualModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const num = parseFloat(quickAmount);
                if (!quickTitle.trim() || isNaN(num) || num <= 0) return;
                if (onAddExpense) {
                  onAddExpense({
                    title: quickTitle.trim(),
                    amount: num,
                    category: quickCategory,
                    date: new Date().toISOString().split('T')[0],
                    type: 'manual',
                    tags: ['#quick-add']
                  });
                }
                setQuickTitle('');
                setQuickAmount('');
                setQuickManualModalOpen(false);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Expense Title / Merchant</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Coffee at Starbucks"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Amount ({selectedCurrency.symbol})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Category</label>
                <select
                  value={quickCategory}
                  onChange={(e) => setQuickCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Food & Dining">Food & Dining</option>
                  <option value="Transportation">Transportation</option>
                  <option value="Utilities & Bills">Utilities & Bills</option>
                  <option value="Shopping & Retail">Shopping & Retail</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Healthcare & Medical">Healthcare & Medical</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium shadow-xs transition-all cursor-pointer"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
